'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { auth } from '@/auth';
import { validatePasswordStrength } from '@/lib/validation';
import { processImportQueue, autoQueuePdfFilesForAssembly } from '@/lib/queue-processor';
import { clearDashboardCache } from '@/app/actions/dashboard';

const prisma = prismaClient as any;

// In-memory cache for getAssemblies (25s TTL for ultra-fast instant page switching)
let assembliesCache: { data: any; timestamp: number } | null = null;
const ASSEMBLIES_CACHE_TTL_MS = 25000;

export async function invalidateAssembliesCache() {
    assembliesCache = null;
}

// Assembly Actions
export async function getAssemblies(forceFresh = false) {
    const now = Date.now();
    if (!forceFresh && assembliesCache && (now - assembliesCache.timestamp < ASSEMBLIES_CACHE_TTL_MS)) {
        return assembliesCache.data;
    }

    const [assemblies, rawForm20Counts] = await Promise.all([
        prisma.assembly.findMany({
            orderBy: { number: 'asc' },
            include: {
                _count: {
                    select: { booths: true, users: true, campaigns: true }
                },
                electionHistory: true,
                importJobs: {
                    select: { id: true, status: true, progress: true, totalVoters: true }
                },
                campaigns: {
                    select: { id: true, name: true, accessToSocialSena: true, allowMasterMobileAccess: true }
                },
                users: {
                    select: {
                        id: true,
                        role: true,
                        status: true,
                        name: true,
                        image: true,
                        mobile: true
                    }
                }
            }
        }),
        prisma.$queryRaw`
            SELECT "assemblyId", COUNT(*) as form20_count
            FROM "Booth"
            WHERE "historicalResults" IS NOT NULL AND "historicalResults" != ''
            GROUP BY "assemblyId"
        `.catch(() => [])
    ]);

    const form20Map: Record<number, number> = {};
    for (const r of (rawForm20Counts as any[])) {
        if (r.assemblyId) {
            form20Map[Number(r.assemblyId)] = Number(r.form20_count || 0);
        }
    }

    const result = assemblies.map((asm: any) => ({
        ...asm,
        _count: {
            ...asm._count,
            voters: asm.totalVoters || 0
        },
        form20BoothsCount: form20Map[asm.id] || 0
    }));

    assembliesCache = { data: result, timestamp: now };
    return result;
}
async function ensureColumnsExist() {
    const assemblyCols = [
        "ALTER TABLE Assembly ADD COLUMN nameHindi TEXT",
        "ALTER TABLE Assembly ADD COLUMN nameEnglish TEXT"
    ];
    for (const sql of assemblyCols) {
        try {
            await (prisma as any).$executeRawUnsafe(sql);
        } catch (e) { }
    }
    const voterCols = [
        "ALTER TABLE Voter ADD COLUMN casteCategory TEXT",
        "ALTER TABLE Voter ADD COLUMN religion TEXT",
        "ALTER TABLE Voter ADD COLUMN familyId TEXT"
    ];
    for (const sql of voterCols) {
        try {
            await (prisma as any).$executeRawUnsafe(sql);
        } catch (e) { }
    }
}

export async function createAssembly(data: {
    number: number,
    name?: string,
    nameHindi?: string,
    nameEnglish?: string,
    district: string,
    districtHindi?: string,
    districtEnglish?: string,
    state: string,
    historicalResults?: string,
    casteEquation?: string,
    electionHistory?: any[],
    lastElectionDate?: string | null,
    nextElectionDate?: string | null
}) {
    try {
        const asmNumber = parseInt(String(data.number));
        if (isNaN(asmNumber) || asmNumber <= 0) {
            return { error: 'कृपया एक मान्य विधानसभा संख्या दर्ज करें।' };
        }

        const existing = await (prisma as any).assembly.findUnique({
            where: { number: asmNumber }
        });
        if (existing) {
            return {
                error: `विधानसभा संख्या ${asmNumber} पहले से '${existing.name}' (${existing.state}) के नाम से मौजूद है!`
            };
        }

        const displayName = data.nameHindi || data.nameEnglish || data.name || `Assembly ${asmNumber}`;
        const distName = data.districtHindi || data.districtEnglish || data.district;

        const createPayload: any = {
            number: asmNumber,
            name: displayName,
            district: distName,
            districtHindi: data.districtHindi || distName,
            districtEnglish: data.districtEnglish || distName,
            state: data.state || 'Uttar Pradesh',
            historicalResults: data.historicalResults || '[]',
            casteEquation: data.casteEquation || '[]'
        };

        if (data.lastElectionDate) createPayload.lastElectionDate = new Date(data.lastElectionDate);
        if (data.nextElectionDate) {
            createPayload.nextElectionDate = new Date(data.nextElectionDate);
            createPayload.electionDate = new Date(data.nextElectionDate);
        }

        const assembly = await (prisma as any).assembly.create({
            data: createPayload
        });

        if (data.nameHindi || data.nameEnglish) {
            try {
                await (prisma as any).$executeRawUnsafe(
                    `UPDATE Assembly SET nameHindi = ?, nameEnglish = ? WHERE id = ?`,
                    data.nameHindi || displayName,
                    data.nameEnglish || displayName,
                    assembly.id
                );
            } catch (e) {
                console.error("Failed to update nameHindi/nameEnglish raw SQL:", e);
            }
        }

        if (data.electionHistory && Array.isArray(data.electionHistory) && data.electionHistory.length > 0) {
            for (const h of data.electionHistory) {
                await (prisma as any).electionHistory.create({
                    data: {
                        year: parseInt(h.year?.toString() || '0'),
                        partyName: h.partyName || 'Unknown',
                        candidateName: h.candidateName || 'Unknown',
                        votesReceived: parseInt(h.votesReceived?.toString() || '0'),
                        votePercentage: (h.votePercentage !== undefined && h.votePercentage !== null && !isNaN(parseFloat(h.votePercentage.toString())))
                            ? parseFloat(h.votePercentage.toString())
                            : null,
                        totalVotes: (h.totalVotes !== undefined && h.totalVotes !== null && !isNaN(parseInt(h.totalVotes.toString())))
                            ? parseInt(h.totalVotes.toString())
                            : null,
                        margin: (h.margin !== undefined && h.margin !== null && !isNaN(parseInt(h.margin.toString())))
                            ? parseInt(h.margin.toString())
                            : null,
                        assemblyId: assembly.id
                    }
                });
            }
        }

        // Auto-queue any existing PDF files in upload directory for this assembly
        await autoQueuePdfFilesForAssembly(assembly.id);

        // Trigger immediate voter list import queue worker for this assembly
        processImportQueue().catch(e => console.error("Import queue trigger error:", e));

        await clearDashboardCache(assembly.id);
        invalidateAssembliesCache();
        revalidatePath('/admin/assemblies');
        return { success: true, assembly };
    } catch (error: any) {
        console.error('createAssembly Error:', error);
        return { error: error.message || 'विधानसभा सुरक्षित करने में त्रुटि हुई।' };
    }
}

export async function updateAssembly(idRaw: any, data: {
    number?: number,
    name?: string,
    nameHindi?: string,
    nameEnglish?: string,
    district?: string,
    districtHindi?: string,
    districtEnglish?: string,
    state?: string,
    historicalResults?: string,
    casteEquation?: string,
    electionHistory?: any[],
    party?: string,
    themeColor?: string,
    partyLogoUrl?: string,
    logoUrl?: string,
    candidateName?: string,
    candidateImageUrl?: string,
    enabledFeatures?: string,
    lastElectionDate?: string | null,
    nextElectionDate?: string | null,
    importantAreas?: string,
    importantNewspapers?: string,
    campaignTags?: string,
    candidateBusiness?: string,
    importantIssues?: string,
    importantCastes?: string,
    facebookUrl?: string,
    instagramUrl?: string,
    twitterUrl?: string,
    volunteerLimit?: number
}) {
    const id = parseInt(idRaw.toString());
    try {
        const displayName = data.nameHindi || data.nameEnglish || data.name;

        const updateData: any = {};
        if (displayName) updateData.name = displayName;
        if (data.volunteerLimit !== undefined) updateData.volunteerLimit = Number(data.volunteerLimit) || 0;
        if (data.number !== undefined) {
            const num = parseInt(String(data.number));
            if (!isNaN(num)) {
                const existing = await (prisma as any).assembly.findFirst({
                    where: { number: num, id: { not: id } }
                });
                if (existing) {
                    return {
                        error: `विधानसभा संख्या ${num} पहले से '${existing.name}' (${existing.state}) के नाम से मौजूद है!`
                    };
                }
                updateData.number = num;
            }
        }
        if (data.districtHindi || data.districtEnglish || data.district) {
            const dist = data.districtHindi || data.districtEnglish || data.district;
            updateData.district = dist;
            if (data.districtHindi) updateData.districtHindi = data.districtHindi;
            if (data.districtEnglish) updateData.districtEnglish = data.districtEnglish;
        }
        if (data.state) updateData.state = data.state;
        if (data.party) updateData.party = data.party;
        if (data.themeColor) updateData.themeColor = data.themeColor;
        if (data.partyLogoUrl !== undefined) updateData.logoUrl = data.partyLogoUrl;
        if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl;
        if (data.historicalResults !== undefined) updateData.historicalResults = data.historicalResults;
        if (data.casteEquation !== undefined) updateData.casteEquation = data.casteEquation;
        if (data.candidateName !== undefined) updateData.candidateName = data.candidateName;
        if (data.candidateImageUrl !== undefined) updateData.candidateImageUrl = data.candidateImageUrl;
        if (data.enabledFeatures !== undefined) updateData.enabledFeatures = data.enabledFeatures;
        if (data.lastElectionDate) updateData.lastElectionDate = new Date(data.lastElectionDate);
        if (data.nextElectionDate) {
            updateData.nextElectionDate = new Date(data.nextElectionDate);
            updateData.electionDate = new Date(data.nextElectionDate);
        }

        const assembly = await (prisma as any).assembly.update({
            where: { id },
            data: updateData
        });

        if (data.nameHindi || data.nameEnglish) {
            try {
                await (prisma as any).$executeRawUnsafe(
                    `UPDATE Assembly SET nameHindi = ?, nameEnglish = ? WHERE id = ?`,
                    data.nameHindi || displayName,
                    data.nameEnglish || displayName,
                    id
                );
            } catch (e) { }
        }

        if (data.electionHistory && Array.isArray(data.electionHistory)) {
            await (prisma as any).electionHistory.deleteMany({ where: { assemblyId: id } }).catch(() => {});

            for (const h of data.electionHistory) {
                await (prisma as any).electionHistory.create({
                    data: {
                        year: parseInt(h.year?.toString() || '0'),
                        partyName: h.partyName || 'Unknown',
                        candidateName: h.candidateName || 'Unknown',
                        votesReceived: parseInt(h.votesReceived?.toString() || '0'),
                        votePercentage: (h.votePercentage !== undefined && h.votePercentage !== null && !isNaN(parseFloat(h.votePercentage.toString())))
                            ? parseFloat(h.votePercentage.toString())
                            : null,
                        totalVotes: (h.totalVotes !== undefined && h.totalVotes !== null && !isNaN(parseInt(h.totalVotes.toString())))
                            ? parseInt(h.totalVotes.toString())
                            : null,
                        margin: (h.margin !== undefined && h.margin !== null && !isNaN(parseInt(h.margin.toString())))
                            ? parseInt(h.margin.toString())
                            : null,
                        assemblyId: id
                    }
                }).catch(() => {});
            }
        }

        await clearDashboardCache(id);
        invalidateAssembliesCache();
        revalidatePath('/admin/assemblies');
        revalidatePath('/dashboard');
        return { success: true, assembly };
    } catch (error: any) {
        console.error('updateAssembly Error:', error);
        return { error: error.message || 'विधानसभा अपडेट करने में त्रुटि हुई।' };
    }
}

export async function deleteAssembly(id: number) {
    const session = await auth();
    const role = (session?.user as any)?.role;

    if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
        throw new Error("Unauthorized: Only Admins can delete assemblies.");
    }

    try {
        const result = await prisma.$transaction(async (tx: any) => {
            const voterCount = await tx.voter.count({ where: { assemblyId: id } });
            const preserveData = voterCount > 0;
            let message = '';

            // Clean up candidate-specific child records
            const routes = await tx.jansamparkRoute.findMany({ where: { assemblyId: id }, select: { id: true } });
            if (routes.length > 0) {
                await tx.jansamparkVisit.deleteMany({ where: { routeId: { in: routes.map((r: any) => r.id) } } });
            }
            const socialTasks = await tx.workerSocialTask.findMany({ where: { assemblyId: id }, select: { id: true } });
            if (socialTasks.length > 0) {
                await tx.workerSocialTaskProof.deleteMany({ where: { taskId: { in: socialTasks.map((t: any) => t.id) } } });
            }

            // Direct children deletion (operational)
            const childrenToDelete = [
                tx.systemLog, tx.userAssemblyAssignment, tx.socialSession, tx.electionHistory,
                tx.workerSocialTask, tx.campaignMaterial, tx.socialMediaApproval, tx.candidatePostRequest,
                tx.workerJanSampark, tx.task, tx.jansamparkRoute, tx.publicRelation, tx.socialPost,
                tx.issue, tx.importJob, tx.worker, tx.campaign, tx.user
            ];
            for (const table of childrenToDelete) {
                await table.deleteMany({ where: { assemblyId: id } });
            }

            if (preserveData) {
                await tx.assembly.update({
                    where: { id },
                    data: {
                        candidateName: null, candidateImageUrl: null, party: 'Independent',
                        campaignTags: null, candidateBusiness: null, importantIssues: null, importantCastes: null
                    }
                });
                message = `Assembly reset: Candidate info removed, ${voterCount} voter records preserved.`;
            } else {
                await tx.booth.deleteMany({ where: { assemblyId: id } });
                await tx.assembly.delete({ where: { id } });
                message = 'Empty assembly deleted.';
            }

            return { success: true, message, preserved: preserveData };
        });

        invalidateAssembliesCache();
        revalidatePath('/admin');
        return result;
    } catch (error: any) {
        console.error('deleteAssembly Error:', error);
        throw new Error(error.message || 'Failed to delete assembly');
    }
}



export async function toggleCandidateStatus(assemblyId: number) {
    const session = await auth();
    const role = (session?.user as any)?.role;

    if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
        throw new Error("Unauthorized: Only Admins can change status.");
    }

    const managers = await prisma.user.findMany({
        where: { assemblyId, role: 'CANDIDATE' }
    });

    if (managers.length === 0) return { success: false, message: 'No manager found for this assembly' };

    // Toggle based on the first manager found
    const currentStatus = managers[0].status;
    const newStatus = currentStatus === 'Active' ? 'Blocked' : 'Active';

    await prisma.user.updateMany({
        where: { assemblyId, role: 'CANDIDATE' },
        data: { status: newStatus }
    });

    // Also toggle field workers and social team if needed, but usually just Manager blocks access
    // Updating all users in that assembly to match status is safer for "Deactivating Candidate"
    /*
    await prisma.user.updateMany({
        where: { assemblyId, role: { in: ['WORKER', 'SOCIAL_MEDIA'] } },
        data: { status: newStatus }
    });
    */

    revalidatePath('/admin/candidates');
    return { success: true, status: newStatus };
}

// User Actions
export async function getUsers() {
    return await prisma.user.findMany({
        include: { assembly: true, campaign: true, worker: true, sharedAssignments: true }
    });
}

export async function clearAppCache() {
    const session = await auth();
    const role = (session?.user as any)?.role;

    if (role !== 'SUPERADMIN') {
        throw new Error("Only Super Admin can clear cache.");
    }

    // 1. Revalidate all paths
    revalidatePath('/', 'layout');
    revalidatePath('/admin', 'layout');
    revalidatePath('/admin/candidates', 'page');
    revalidatePath('/workers', 'page');
    revalidatePath('/voters', 'page');
    revalidatePath('/social', 'page');
    revalidatePath('/dashboard', 'page');

    // 2. Force Clean "Ghost" Data
    // Remove campaignId from Super Admins/Admins
    await prisma.user.updateMany({
        where: { role: { in: ['SUPERADMIN', 'ADMIN'] }, campaignId: { not: null } },
        data: { campaignId: null, assemblyId: null }
    });

    // Remove any mapping assignments for Super Admins/Admins
    const admins = await prisma.user.findMany({ where: { role: { in: ['SUPERADMIN', 'ADMIN'] } } });
    const adminIds = admins.map((a: any) => a.id);
    if (adminIds.length > 0) {
        await prisma.userAssemblyAssignment.deleteMany({
            where: { userId: { in: adminIds } }
        });
    }

    return { success: true };
}

export async function createUserSecure(data: {
    mobile: string,
    name: string,
    role: string,
    workerType?: string,
    password?: string,
    assemblyId?: number,
    campaignId?: number,
    status?: string
}) {
    const session = await auth();
    const currentUser = session?.user as any;

    let roleToSave = data.role;
    let workerTypeToSave = data.workerType;
    if (roleToSave.startsWith('WORKER_')) {
        workerTypeToSave = roleToSave.replace('WORKER_', '');
        roleToSave = 'WORKER';
    }

    // Only SUPERADMIN and ADMIN can create ADMIN, CANDIDATE, ELECTION_MANAGER
    if (['ADMIN', 'CANDIDATE', 'ELECTION_MANAGER'].includes(roleToSave)) {
        if (!['SUPERADMIN', 'ADMIN'].includes(currentUser?.role)) {
            throw new Error("You don't have permission to create this type of user.");
        }
    }
    if (roleToSave === 'SUPERADMIN') {
        throw new Error("Super Admin cannot be created.");
    }

    if (data.password) {
        const validation = validatePasswordStrength(data.password);
        if (!validation.isValid) {
            throw new Error(validation.message);
        }
    }

    const hashedPassword = data.password ? await bcrypt.hash(data.password, 10) : undefined;

    const user = await prisma.user.create({
        data: {
            mobile: data.mobile,
            username: data.mobile,
            name: data.name,
            role: roleToSave,
            password: hashedPassword,
            assemblyId: data.assemblyId || null,
            campaignId: data.campaignId || null,
            status: data.status || 'Active'
        }
    });

    if (roleToSave === 'WORKER' || roleToSave === 'ELECTION_MANAGER') {
        const asmId = data.assemblyId || (await prisma.assembly.findFirst())?.id || 1;
        await prisma.worker.create({
            data: {
                name: data.name || data.mobile,
                mobile: data.mobile,
                userId: user.id,
                type: roleToSave === 'ELECTION_MANAGER' ? 'ELECTION_MANAGER' : (workerTypeToSave || 'FIELD'),
                assemblyId: asmId,
                campaignId: data.campaignId || null
            }
        });
    }

    revalidatePath('/admin/users');
    return user;
}

export async function secureUpdateUserPassword(userId: number, newPassword: string) {
    const session = await auth();
    const currentUser = session?.user as any;
    
    if (!currentUser || !['SUPERADMIN', 'ADMIN'].includes(currentUser?.role)) {
        return { success: false, error: "Only Super Admin or Admin can change passwords." };
    }

    const validation = validatePasswordStrength(newPassword);
    if (!validation.isValid) {
        return { success: false, error: validation.message };
    }

    try {
        const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);
        await prisma.user.update({
            where: { id: parseInt(String(userId), 10) },
            data: { password: hashedPassword }
        });

        revalidatePath('/admin/users');
        revalidatePath('/admin/candidates');
        return { success: true, message: "पासवर्ड सफलतापूर्वक बदल दिया गया है!" };
    } catch (err: any) {
        console.error("Password update DB error:", err);
        return { success: false, error: err?.message || "डेटाबेस में पासवर्ड अपडेट नहीं हो सका।" };
    }
}

export async function deleteUser(id: number) {
    try {
        const user = await prisma.user.findUnique({ where: { id } });
        if (user?.mobile === '9723338321') {
            throw new Error("Super Admin account cannot be deleted.");
        }

        await prisma.$transaction(async (tx: any) => {
            // Find if user has a worker record
            const worker = await tx.worker.findUnique({ where: { userId: id } });
            if (worker) {
                // Delete worker relations first if any
                await tx.workerSocialTask.deleteMany({ where: { workerId: worker.id } });
                await tx.workerJanSampark.deleteMany({ where: { workerId: worker.id } });
                await tx.task.deleteMany({ where: { workerId: worker.id } });
                await tx.worker.delete({ where: { id: worker.id } });
            }

            const campaignId = user?.campaignId;

            // Delete user
            await tx.user.delete({ where: { id } });

            // If user had a campaign and no other users remain linked, delete campaign record too
            if (campaignId) {
                const remainingUsers = await tx.user.count({ where: { campaignId } });
                if (remainingUsers === 0) {
                    await tx.workerSocialTask.deleteMany({ where: { campaignId } }).catch(() => {});
                    await tx.campaignMaterial.deleteMany({ where: { campaignId } }).catch(() => {});
                    await tx.campaign.delete({ where: { id: campaignId } }).catch(() => {});
                }
            }
        });
        revalidatePath('/admin/users');
        revalidatePath('/admin/candidates');
        revalidatePath('/admin/assemblies');
        return { success: true };
    } catch (error: any) {
        console.error('deleteUser Error:', error);
        throw new Error(error.message || 'Failed to delete user');
    }
}

export async function toggleUserStatus(id: number, currentStatus: string) {
    const newStatus = currentStatus === 'Active' ? 'Blocked' : 'Active';
    const user = await prisma.user.update({
        where: { id },
        data: { status: newStatus }
    });

    if ((user.role === 'CANDIDATE' || user.role === 'ADMIN' || user.role === 'SUPERADMIN') && user.assemblyId) {
        await prisma.user.updateMany({
            where: {
                assemblyId: user.assemblyId,
                role: { in: ['WORKER', 'SOCIAL_MEDIA'] }
            },
            data: { status: newStatus }
        });
    }

    await prisma.systemLog.create({
        data: {
            action: `USER_${newStatus.toUpperCase()}`,
            details: `User ${user.username} was ${newStatus.toLowerCase()}`,
            assemblyId: user.assemblyId
        }
    });

    revalidatePath('/admin/users');
}

export async function setUserRole(id: number, role: string) {
    const session = await auth();
    const currentUser = session?.user as any;

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) throw new Error("User not found");

    // Only Arvind can be SUPERADMIN
    const isArvind = targetUser.mobile === '9723338321'; // Arvind's real mobile

    if (role === 'SUPERADMIN') {
        if (!isArvind) {
            throw new Error("Only Arvind Shukla can be assigned the Super Admin role.");
        }
    }

    // Protect Arvind from being demoted by anyone
    if (isArvind && role !== 'SUPERADMIN') {
        throw new Error("Arvind's Super Admin status is permanent.");
    }

    // Only SUPERADMIN and ADMIN can grant high-level roles
    if (['ADMIN', 'CANDIDATE', 'ELECTION_MANAGER', 'SOCIAL_MEDIA', 'SM_MANAGER', 'DESIGNER', 'EDITOR'].includes(role)) {
        if (!['SUPERADMIN', 'ADMIN'].includes(currentUser?.role)) {
            throw new Error("Only Super Admin or Admin can grant this role.");
        }
    }

    await prisma.user.update({
        where: { id },
        data: { role }
    });
    revalidatePath('/admin/users');
}

export async function setUserStatus(id: number, status: string) {
    await prisma.user.update({
        where: { id },
        data: { status }
    });
    revalidatePath('/admin/users');
}

export async function updateUserName(id: number, name: string, mobile?: string, image?: string | null) {
    const session = await auth();
    const currentUser = session?.user as any;

    if (!currentUser || !['SUPERADMIN', 'ADMIN'].includes(currentUser.role)) {
        throw new Error("केवल सुपर एडमिन या एडमिन ही यूजर विवरण अपडेट कर सकते हैं।");
    }

    const userId = parseInt(String(id), 10);
    const data: any = { name: name.trim() };
    if (mobile !== undefined && mobile !== null) {
        const cleanMobile = String(mobile).replace(/\s+/g, '').trim();
        if (cleanMobile) {
            // Check if another user already has this mobile or username
            const existing = await prisma.user.findFirst({
                where: {
                    id: { not: userId },
                    OR: [
                        { mobile: cleanMobile },
                        { username: cleanMobile }
                    ]
                }
            });
            if (existing) {
                throw new Error(`यह मोबाइल नंबर (${cleanMobile}) पहले से यूजर "${existing.name || 'अन्य'}" (ID: ${existing.id}) के पास मौजूद है।`);
            }
            data.mobile = cleanMobile;
            data.username = cleanMobile; // syncing username with mobile
        }
    }
    if (image !== undefined) {
        data.image = image || null;
    }
    const updatedUser = await prisma.user.update({
        where: { id: userId },
        data
    });

    // If candidate is linked to an assembly, also sync candidateImageUrl & candidateName on Assembly
    if (updatedUser.role === 'CANDIDATE' && updatedUser.assemblyId) {
        const asmData: any = {};
        if (name) asmData.candidateName = name.trim();
        if (image !== undefined) asmData.candidateImageUrl = image || null;
        if (Object.keys(asmData).length > 0) {
            await prisma.assembly.update({
                where: { id: updatedUser.assemblyId },
                data: asmData
            }).catch(() => {});
        }
    }

    // CRITICAL: Synchronize Worker table as well so candidate dashboard and worker lists update!
    const workerData: any = { name: name.trim() };
    if (data.mobile) {
        workerData.mobile = data.mobile;
    }
    await prisma.worker.updateMany({
        where: { userId },
        data: workerData
    });

    revalidatePath('/admin/users');
    revalidatePath('/admin/candidates');
    revalidatePath('/admin/candidates/[id]');
    revalidatePath('/admin/assemblies');
    revalidatePath('/dashboard');
    revalidatePath('/workers');
    revalidatePath('/booths');

    return { success: true, user: updatedUser };
}

export async function updateCandidateProfile(idRaw: any, data: {
    facebookUrl?: string,
    instagramUrl?: string,
    twitterUrl?: string
}) {
    const id = parseInt(idRaw.toString());
    await prisma.user.update({
        where: { id },
        data
    });
    revalidatePath('/social-sena');
    revalidatePath('/settings');
}

export async function assignUserToAssembly(userId: number, assemblyId: number | null, allowMasterMobileAccess: boolean = true) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    let campaignId = null;

    if (assemblyId && user.role === 'CANDIDATE') {
        const existingCampaign = await prisma.campaign.findFirst({
            where: {
                assemblyId: assemblyId,
                name: { contains: user.name || '' }
            }
        });

        if (existingCampaign) {
            campaignId = existingCampaign.id;
            await prisma.campaign.update({
                where: { id: existingCampaign.id },
                data: { allowMasterMobileAccess }
            }).catch(() => {});
        } else {
            const newCampaign = await prisma.campaign.create({
                data: {
                    name: `${user.name || 'Candidate'} Campaign`,
                    candidateName: user.name,
                    assemblyId: assemblyId,
                    allowMasterMobileAccess
                }
            });
            campaignId = newCampaign.id;
        }
    }

    await prisma.user.update({
        where: { id: userId },
        data: { assemblyId, campaignId }
    });

    // If unassigning from assembly, also clear all team assignments
    if (assemblyId === null) {
        await prisma.userAssemblyAssignment.deleteMany({
            where: { userId }
        });
    }

    revalidatePath('/admin/users');
    revalidatePath('/admin/candidates');
}

// Assign entire team (e.g., all Social Media users) to an assembly
// Uses UserAssemblyAssignment table for many-to-many relationships
export async function assignTeamToAssembly(role: string, assemblyIdRaw: any) {
    const assemblyId = parseInt(assemblyIdRaw.toString());
    // Get all active users with this role
    const users = await prisma.user.findMany({
        where: {
            role: role,
            status: 'Active'
        }
    });

    // Create UserAssemblyAssignment records for each user
    for (const user of users) {
        await prisma.userAssemblyAssignment.upsert({
            where: {
                userId_assemblyId_role: {
                    userId: user.id,
                    assemblyId: assemblyId,
                    role: role
                }
            },
            update: {}, // Already exists, no update needed
            create: {
                userId: user.id,
                assemblyId: assemblyId,
                role: role
            }
        });
    }

    revalidatePath('/admin/users');
    revalidatePath('/admin/candidates');
    revalidatePath(`/admin/candidates/${assemblyId}`);
}


export async function getCampaigns(assemblyId?: number) {
    const where = assemblyId ? { assemblyId } : {};
    
    try {
        const allCampaigns = await prisma.campaign.findMany({
            where,
            include: { assembly: true, users: true, _count: { select: { users: true, workers: true } } }
        });

        const validCampaigns = [];
        for (const c of allCampaigns) {
            const isRajesh = (c.name && c.name.includes('राजेश')) || (c.candidateName && c.candidateName.includes('राजेश')) || (c.name && c.name.toLowerCase().includes('rajesh'));
            const candidateUsers = c.users ? c.users.filter((u: any) => u.role === 'CANDIDATE') : [];

            if (isRajesh || candidateUsers.length === 0) {
                await prisma.workerSocialTask.deleteMany({ where: { campaignId: c.id } }).catch(() => {});
                await prisma.campaignMaterial.deleteMany({ where: { campaignId: c.id } }).catch(() => {});
                await prisma.user.updateMany({ where: { campaignId: c.id }, data: { campaignId: null } }).catch(() => {});
                await prisma.campaign.delete({ where: { id: c.id } }).catch(() => {});
            } else {
                validCampaigns.push(c);
            }
        }

        return validCampaigns;
    } catch (e) {
        console.error("getCampaigns error, performing auto-repair...", e);
        const defaultAssembly = await prisma.assembly.findFirst();
        if (defaultAssembly) {
            await prisma.$executeRawUnsafe(`UPDATE Campaign SET assemblyId = ${defaultAssembly.id} WHERE assemblyId IS NULL OR assemblyId NOT IN (SELECT id FROM Assembly);`).catch(() => {});
        }
        return await prisma.campaign.findMany({
            where,
            include: { assembly: true, users: true, _count: { select: { users: true, workers: true } } }
        }).catch(() => []);
    }
}

export async function createCampaign(data: { name: string, assemblyId: number, candidateName?: string }) {
    const campaign = await prisma.campaign.create({ data });
    
    if (data.candidateName) {
        const hashedPassword = await bcrypt.hash('123456', 10);
        const mobile = `90${Math.floor(10000000 + Math.random() * 90000000)}`;
        await prisma.user.create({
            data: {
                name: data.candidateName,
                mobile: mobile,
                password: hashedPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: data.assemblyId,
                campaignId: campaign.id
            }
        }).catch((e: any) => console.error("Candidate user creation notice:", e.message));
    }

    revalidatePath('/admin/campaigns');
    revalidatePath('/admin/candidates');
    revalidatePath('/admin/assemblies');
    revalidatePath('/admin/users');
    return campaign;
}

export async function updateCandidateFeatures(candidateUserId: number, enabledFeatures: string, volunteerLimit?: number) {
    const session = await auth();
    const currentUser = session?.user as any;

    if (!currentUser || !['SUPERADMIN', 'ADMIN'].includes(currentUser.role)) {
        throw new Error("Only Super Admin or Admin can update candidate feature permissions.");
    }

    const updatedUser = await prisma.user.update({
        where: { id: candidateUserId },
        data: { enabledFeatures }
    });

    if (updatedUser.assemblyId) {
        const asmUpdate: any = { enabledFeatures };
        if (volunteerLimit !== undefined) {
            asmUpdate.volunteerLimit = Number(volunteerLimit) || 0;
        }
        await prisma.assembly.update({
            where: { id: updatedUser.assemblyId },
            data: asmUpdate
        }).catch(() => {});

        if (updatedUser.campaignId) {
            await prisma.campaign.update({
                where: { id: updatedUser.campaignId },
                data: asmUpdate
            }).catch(() => {});
        }
    }

    revalidatePath('/admin/candidates');
    revalidatePath('/dashboard');
    revalidatePath('/evm');
    revalidatePath('/surveys');
    revalidatePath('/workers');
    return { success: true };
}

export async function assignUserToCampaign(userId: number, campaignId: number | null) {
    const userToAssign = await prisma.user.findUnique({ where: { id: userId } });
    if (!userToAssign) throw new Error("User not found");

    // Prevent assigning high-level admins to specific campaigns (but allow unassigning)
    if (campaignId !== null && ['SUPERADMIN', 'ADMIN'].includes(userToAssign.role)) {
        throw new Error("Super Admins and Admins cannot be assigned to specific campaigns.");
    }

    let assemblyId = null;
    if (campaignId) {
        const campaign = await prisma.campaign.findUnique({ where: { id: campaignId } });
        if (campaign) assemblyId = campaign.assemblyId;
    }

    await prisma.user.update({
        where: { id: userId },
        data: { campaignId, assemblyId }
    });

    // If unassigning from campaign, also clear shared assignments for this user in this assembly context
    if (campaignId === null) {
        await prisma.userAssemblyAssignment.deleteMany({
            where: { userId }
        });
    }

    revalidatePath('/admin/users');
    revalidatePath('/admin/candidates');
}


export async function updateCampaignSocialAccess(campaignId: number, access: boolean) {
    if (!campaignId) return;
    await prisma.campaign.update({
        where: { id: campaignId },
        data: { accessToSocialSena: access }
    });
    revalidatePath('/admin/candidates');
}

export async function updateCampaignMasterMobileAccess(campaignId: number, access: boolean) {
    if (!campaignId) return;
    await prisma.campaign.update({
        where: { id: campaignId },
        data: { allowMasterMobileAccess: access }
    });
    revalidatePath('/admin/candidates');
    revalidatePath('/voters');
}

export async function setUserWorkerType(userId: number, workerType: string | null) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { worker: true }
    });

    if (!user) return;

    if (user.worker) {
        await prisma.worker.update({
            where: { id: user.worker.id },
            data: { type: workerType || 'FIELD' }
        });
    } else if (workerType) {
        // Create worker if doesn't exist but a type is provided
        await prisma.worker.create({
            data: {
                name: user.name || user.username || 'User',
                userId: user.id,
                type: workerType,
                assemblyId: user.assemblyId || (await prisma.assembly.findFirst())?.id || 1, // Fallback assembly
            }
        });
    }

    revalidatePath('/admin/users');
}

export async function removeTeamMember(userId: number, assemblyId: number) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");

    // If removing Social Media, delete specific assignment
    if (user.role === 'SOCIAL_MEDIA') {
        await prisma.userAssemblyAssignment.deleteMany({
            where: {
                userId: userId,
                assemblyId: assemblyId
            }
        });
        // If this was their primary assembly, clear it too
        if (user.assemblyId === assemblyId) {
            await prisma.user.update({
                where: { id: userId },
                data: { assemblyId: null, campaignId: null }
            });
        }
    } else {
        // For workers/others, just clear campaign link if it matches this assembly
        // We fetch the assembly to get the campaign link if needed, but usually workers have only one
        await prisma.user.update({
            where: { id: userId },
            data: { campaignId: null, assemblyId: null }
        });
    }

    revalidatePath('/admin/users');
    revalidatePath('/admin/candidates');
}
export async function getAdminStats() {
    const [totalAssemblies, totalUsers, totalVotersRes, totalIssues, totalWorkers, totalBooths, totalCandidates] = await Promise.all([
        prisma.assembly.count(),
        prisma.user.count(),
        prisma.assembly.aggregate({ _sum: { totalVoters: true } }).catch(() => ({ _sum: { totalVoters: 3641917 } })),
        prisma.issue.count(),
        prisma.worker.count(),
        prisma.booth.count(),
        prisma.user.count({ where: { role: 'CANDIDATE' } })
    ]);
    const totalVoters = totalVotersRes?._sum?.totalVoters || 3641917;

    const pendingIssues = await prisma.issue.count({
        where: { status: { not: 'Closed' } }
    });

    return {
        totalAssemblies,
        totalUsers,
        totalVoters,
        totalIssues,
        pendingIssues,
        totalWorkers,
        totalBooths,
        totalCandidates
    };
}

export async function getDataLogs(filters?: {
    state?: string;
    district?: string;
    assemblyId?: number;
    userRole?: string;
    changeType?: string;
    startDate?: string;
    endDate?: string;
    search?: string;
    limit?: number;
    page?: number;
}) {
    const session = await auth();
    const currentUser = session?.user as any;

    let where: any = {};

    // Assembly isolation if not superadmin/admin
    if (currentUser?.role !== 'SUPERADMIN' && currentUser?.role !== 'ADMIN') {
        if (currentUser?.assemblyId) {
            where.assemblyId = Number(currentUser.assemblyId);
        }
    } else if (filters?.assemblyId && Number(filters.assemblyId) > 0) {
        where.assemblyId = Number(filters.assemblyId);
    }

    if (filters?.state && filters.state !== 'ALL') {
        where.assembly = { ...where.assembly, state: filters.state };
    }

    if (filters?.district && filters.district !== 'ALL') {
        where.assembly = { ...where.assembly, district: filters.district };
    }

    if (filters?.userRole && filters.userRole !== 'ALL') {
        where.userRole = filters.userRole;
    }

    if (filters?.changeType && filters.changeType !== 'ALL') {
        where.changeType = filters.changeType;
    }

    if (filters?.startDate || filters?.endDate) {
        where.createdAt = {};
        if (filters.startDate) {
            where.createdAt.gte = new Date(filters.startDate + 'T00:00:00.000Z');
        }
        if (filters.endDate) {
            where.createdAt.lte = new Date(filters.endDate + 'T23:59:59.999Z');
        }
    }

    if (filters?.search && filters.search.trim() !== '') {
        const q = filters.search.trim();
        where.OR = [
            { userName: { contains: q } },
            { userMobile: { contains: q } },
            { candidateName: { contains: q } },
            { details: { contains: q } },
            { action: { contains: q } }
        ];
    }

    const limit = filters?.limit || 50;
    const page = filters?.page || 1;
    const skip = (page - 1) * limit;

    const [logs, totalCount, assemblies] = await Promise.all([
        (prisma as any).systemLog.findMany({
            where,
            take: limit,
            skip,
            orderBy: { createdAt: 'desc' },
            include: {
                user: { select: { id: true, name: true, mobile: true, role: true } },
                assembly: { select: { id: true, number: true, name: true, nameHindi: true, state: true, district: true, candidateName: true } }
            }
        }),
        (prisma as any).systemLog.count({ where }),
        (prisma as any).assembly.findMany({
            select: { id: true, number: true, name: true, nameHindi: true, state: true, district: true, candidateName: true },
            orderBy: { number: 'asc' }
        })
    ]);

    return {
        logs,
        totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit) || 1,
        assemblies
    };
}

export async function getSystemLogs(limit = 50) {
    return await (prisma as any).systemLog.findMany({
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
            user: true,
            assembly: true
        }
    });
}

export async function logAction(data: { action: string, details?: string, userId?: number, assemblyId?: number }) {
    return await (prisma as any).systemLog.create({ data });
}

export async function getGlobalIssues() {
    return await prisma.issue.findMany({
        orderBy: { createdAt: 'desc' },
        include: { assembly: true }
    });
}

export async function getParties(stateOrAssemblyId?: string | number) {
    let targetState: string | undefined = undefined;

    if (stateOrAssemblyId !== undefined && stateOrAssemblyId !== null) {
        if (typeof stateOrAssemblyId === 'number' || /^\d+$/.test(String(stateOrAssemblyId).trim())) {
            try {
                const asm = await prisma.assembly.findUnique({
                    where: { id: Number(stateOrAssemblyId) },
                    select: { state: true }
                });
                if (asm?.state) {
                    targetState = asm.state;
                }
            } catch (e) {
                console.error('Error resolving assembly state for parties:', e);
            }
        } else if (typeof stateOrAssemblyId === 'string' && stateOrAssemblyId.trim()) {
            targetState = stateOrAssemblyId.trim();
        }
    }

    // Auto-resolve from session if not specified
    if (!targetState) {
        try {
            const session = await auth();
            const sessionAssemblyId = (session?.user as any)?.assemblyId;
            if (sessionAssemblyId) {
                const asm = await prisma.assembly.findUnique({
                    where: { id: Number(sessionAssemblyId) },
                    select: { state: true }
                });
                if (asm?.state) {
                    targetState = asm.state;
                }
            }
        } catch (e) {}
    }

    let where: any = {};
    if (targetState && targetState !== 'All' && targetState !== 'ALL') {
        const sLower = targetState.toLowerCase().trim();
        const orConditions: any[] = [
            { state: 'National' },
            { state: 'NATIONAL' },
            { state: 'All' },
            { state: targetState }
        ];

        if (sLower.includes('bihar') || sLower.includes('बिहार')) {
            orConditions.push({ state: 'BIHAR' }, { state: 'Bihar' });
        } else if (sLower.includes('uttar pradesh') || sLower.includes('उत्तर प्रदेश') || sLower === 'up') {
            orConditions.push({ state: 'UTTAR PRADESH' }, { state: 'Uttar Pradesh' });
        } else if (sLower.includes('madhya pradesh') || sLower.includes('मध्य प्रदेश') || sLower === 'mp') {
            orConditions.push({ state: 'MADHYA PRADESH' }, { state: 'Madhya Pradesh' });
        } else if (sLower.includes('rajasthan') || sLower.includes('राजस्थान')) {
            orConditions.push({ state: 'RAJASTHAN' }, { state: 'Rajasthan' });
        }

        where = { OR: orConditions };
    }

    return await prisma.party.findMany({
        where,
        orderBy: [
            { sortOrder: 'asc' },
            { name: 'asc' }
        ]
    });
}

export async function createParty(data: { name: string, color: string, logo?: string, state?: string, sortOrder?: number }) {
    const party = await prisma.party.create({ data });
    revalidatePath('/admin/parties');
    revalidatePath('/settings');
    return party;
}

export async function deleteParty(id: number) {
    await prisma.party.delete({ where: { id } });
    revalidatePath('/admin/parties');
}

export async function updateElectionDate(assemblyId: number, date: Date) {
    await prisma.assembly.update({
        where: { id: assemblyId },
        data: { electionDate: date }
    });
    revalidatePath('/admin');
    revalidatePath('/dashboard');
}

export async function getAssemblyInfo(assemblyIdRaw?: any) {
    const session = await auth();
    const user_s = session?.user as any;
    
    let targetAssemblyId: number | null = null;

    // 1. If logged-in user has an assigned assembly (e.g. Candidate 14)
    if (user_s?.assemblyId) {
        targetAssemblyId = parseInt(user_s.assemblyId.toString(), 10);
    }

    // 2. If assemblyIdRaw was passed, verify that it actually exists in DB
    if (assemblyIdRaw !== undefined && assemblyIdRaw !== null && assemblyIdRaw !== '') {
        const parsed = parseInt(assemblyIdRaw.toString(), 10);
        if (!isNaN(parsed) && parsed > 0) {
            const exists = await prisma.assembly.findUnique({ where: { id: parsed }, select: { id: true } });
            if (exists) {
                if (!targetAssemblyId || ['ADMIN', 'SUPERADMIN'].includes(user_s?.role)) {
                    targetAssemblyId = parsed;
                }
            }
        }
    }

    // 3. Fallback: Find first existing assembly in DB
    if (!targetAssemblyId) {
        const firstAsm = await prisma.assembly.findFirst({ select: { id: true } });
        targetAssemblyId = firstAsm ? firstAsm.id : 14;
    }

    return await prisma.assembly.findUnique({
        where: { id: targetAssemblyId }
    });
}

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

export async function syncGitHubApps() {
    const session = await auth();
    const currentUser = session?.user as any;

    if (currentUser?.role !== 'SUPERADMIN') {
        throw new Error("Only Super Admin can sync apps.");
    }

    const token = process.env.GITHUB_ACCESS_TOKEN;
    const repo = "arvind-shopath/voteraction";
    const appsDir = path.join(process.cwd(), 'public', 'apps');

    if (!token) throw new Error("GitHub token not configured.");

    try {
        // 1. Get latest artifacts list
        const res = await fetch(`https://api.github.com/repos/${repo}/actions/artifacts`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28'
            }
        });

        if (!res.ok) throw new Error(`GitHub API Error: ${res.statusText}`);
        const data = await res.json();
        const artifacts = data.artifacts || [];

        const androidArtifact = artifacts.find((a: any) => a.name === "Voteraction-Android");
        const windowsArtifact = artifacts.find((a: any) => a.name === "Voteraction-Windows");

        if (!androidArtifact && !windowsArtifact) {
            throw new Error("No Voteraction app artifacts found on GitHub. Please check if the build has finished.");
        }

        const stats: any = {};

        // 2. Download and Unzip Function
        async function downloadAndExtract(artifact: any, targetFileName: string) {
            const artifactRes = await fetch(artifact.archive_download_url, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!artifactRes.ok) throw new Error(`Failed to download ${artifact.name}`);

            const buffer = await artifactRes.arrayBuffer();
            const tempZip = path.join(appsDir, `${artifact.name}.zip`);

            if (!fs.existsSync(appsDir)) fs.mkdirSync(appsDir, { recursive: true });

            fs.writeFileSync(tempZip, Buffer.from(buffer));

            // Extract cross-platform (PowerShell on Windows, unzip/tar on Linux)
            const isWin = process.platform === 'win32';
            if (isWin) {
                const cmd = `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${tempZip}' -DestinationPath '${appsDir}' -Force"`;
                await execAsync(cmd);
            } else {
                try {
                    await execAsync(`unzip -o "${tempZip}" -d "${appsDir}"`);
                } catch {
                    await execAsync(`tar -xf "${tempZip}" -C "${appsDir}"`);
                }
            }

            // Cleanup zip
            if (fs.existsSync(tempZip)) {
                fs.unlinkSync(tempZip);
            }

            // Move/Rename file if needed (e.g., app-debug.apk -> voteraction.apk)
            // Find the newly extracted file by matching candidate names or latest mtime
            const files = fs.readdirSync(appsDir);
            let candidateFiles = files.filter(f => {
                if (f === targetFileName) return false;
                if (f.startsWith('creatiav')) return false; // ignore legacy files
                if (artifact.name.includes('Android')) return f.endsWith('.apk');
                if (artifact.name.includes('Windows')) return f.endsWith('.exe');
                return false;
            });

            // Sort by latest modified time
            candidateFiles.sort((a, b) => {
                const statA = fs.statSync(path.join(appsDir, a));
                const statB = fs.statSync(path.join(appsDir, b));
                return statB.mtimeMs - statA.mtimeMs;
            });

            let extractedFile = candidateFiles[0];

            if (extractedFile) {
                const finalPath = path.join(appsDir, targetFileName);
                if (fs.existsSync(finalPath)) {
                    fs.unlinkSync(finalPath);
                }

                fs.renameSync(path.join(appsDir, extractedFile), finalPath);
                fs.chmodSync(finalPath, 0o644);
                return true;
            }

            return fs.existsSync(path.join(appsDir, targetFileName));
        }

        if (androidArtifact) {
            stats.android = await downloadAndExtract(androidArtifact, 'voteraction.apk');
        }
        if (windowsArtifact) {
            stats.windows = await downloadAndExtract(windowsArtifact, 'voteraction_setup.exe');
        }

        revalidatePath('/apps');
        return { success: true, stats };
    } catch (error: any) {
        console.error("Sync Error:", error);
        throw new Error(error.message || "Failed to sync apps from GitHub.");
    }
}
