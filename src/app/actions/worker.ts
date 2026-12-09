'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { validatePasswordStrength } from '@/lib/validation';
import bcrypt from 'bcryptjs';
import { WORKER_ROLE_TO_FEATURE_KEY } from '@/lib/features';

const prisma = prismaClient as any;

// 🚀 In-memory caches to make /workers load in <50ms
const workersCache = new Map<string, { data: any; expiresAt: number }>();
const villagesCache = new Map<string, { data: any; expiresAt: number }>();

export async function clearWorkersCache() {
    workersCache.clear();
    villagesCache.clear();
}

export async function getWorkerTasks(workerId: number) {
    return await prisma.task.findMany({
        where: { workerId },
        orderBy: { createdAt: 'desc' }
    });
}

export async function updateTaskStatus(taskId: number, status: string, report?: string) {
    const data: any = { status };
    if (report) data.report = report;
    if (status === 'Completed') data.completedAt = new Date();

    await prisma.task.update({
        where: { id: taskId },
        data
    });

    if (status === 'Completed') {
        const task = await prisma.task.findUnique({
            where: { id: taskId }
        });
        if (task) {
            await addWorkerPoints(task.workerId, 'TASK_COMPLETED', 20, `Completed: ${task.title}`, true);
        }
    }

    revalidatePath('/worker/tasks');
}

export async function createWorkerTask(data: {
    title: string,
    description?: string,
    priority: string,
    workerId: number,
    assemblyId: number,
    dueDate?: Date
}) {
    await prisma.task.create({ data });
    revalidatePath('/workers');
}

export async function createBulkTasks(data: {
    title: string,
    description?: string,
    priority: string,
    workerIds: number[],
    assemblyId: any,
    mediaUrls?: string,
    dueDate?: Date
}) {
    let targetAssemblyId = Number(data.assemblyId);
    if (!targetAssemblyId || isNaN(targetAssemblyId)) {
        const firstAsm = await prisma.assembly.findFirst();
        targetAssemblyId = firstAsm ? firstAsm.id : 14;
    }
    const asmExists = await prisma.assembly.findUnique({ where: { id: targetAssemblyId } });
    if (!asmExists) {
        const firstAsm = await prisma.assembly.findFirst();
        targetAssemblyId = firstAsm ? firstAsm.id : 14;
    }

    const tasks = data.workerIds.map(workerId => ({
        title: data.title,
        description: data.description,
        priority: data.priority,
        workerId,
        assemblyId: targetAssemblyId,
        mediaUrls: data.mediaUrls,
        dueDate: data.dueDate
    }));

    await prisma.task.createMany({ data: tasks });
    revalidatePath('/workers');
    revalidatePath('/tasks');
    return { success: true };
}

export async function createBulkSocialTasks(data: {
    title: string,
    links: string[],
    instructions?: string,
    priority?: string,
    workerIds: number[],
    assemblyId: number,
    dueDate?: Date
}) {
    const session = await auth();
    const role = (session?.user as any)?.role;
    if (!['SUPERADMIN', 'ADMIN', 'CANDIDATE', 'ELECTION_MANAGER'].includes(role)) {
        throw new Error("Unauthorized to assign social media tasks");
    }

    const payload = JSON.stringify({
        isSocialTask: true,
        links: data.links.filter(l => Boolean(l && l.trim())),
        instructions: data.instructions || '',
        proofs: {
            like: null,
            comment: null,
            share: null
        },
        pointsAwarded: {
            like: false,
            comment: false,
            share: false
        }
    });

    let targetAssemblyId = Number(data.assemblyId);
    if (!targetAssemblyId || isNaN(targetAssemblyId)) {
        const firstAsm = await prisma.assembly.findFirst();
        targetAssemblyId = firstAsm ? firstAsm.id : 14;
    }
    const asmExists = await prisma.assembly.findUnique({ where: { id: targetAssemblyId } });
    if (!asmExists) {
        const firstAsm = await prisma.assembly.findFirst();
        targetAssemblyId = firstAsm ? firstAsm.id : 14;
    }

    const tasks = data.workerIds.map(workerId => ({
        title: data.title || 'सोशल मीडिया पोस्ट: लाइक, कमेंट और शेयर करें',
        description: data.instructions || 'दिए गए लिंक्स पर जाकर लाइक, कमेंट और शेयर करें तथा स्क्रीनशॉट अपलोड करें।',
        priority: data.priority || 'High',
        workerId,
        assemblyId: targetAssemblyId,
        mediaUrls: payload,
        dueDate: data.dueDate || null,
        status: 'Pending'
    }));

    await prisma.task.createMany({ data: tasks });
    revalidatePath('/workers');
    revalidatePath('/tasks');
    revalidatePath('/worker/tasks');
    return { success: true, count: tasks.length };
}

export async function submitSocialTaskActionProof(data: {
    taskId: number,
    workerId: number,
    actionType: 'LIKE' | 'COMMENT' | 'SHARE',
    screenshotUrl: string
}) {
    const task = await prisma.task.findUnique({
        where: { id: data.taskId }
    });

    if (!task) throw new Error("टास्क नहीं मिला");
    if (task.workerId !== data.workerId) throw new Error("अनधिकृत");

    let meta: any = {};
    try {
        meta = task.mediaUrls ? JSON.parse(task.mediaUrls) : {};
    } catch {
        meta = {};
    }

    if (!meta.proofs) meta.proofs = {};
    if (!meta.pointsAwarded) meta.pointsAwarded = {};

    const actionKey = data.actionType.toLowerCase(); // 'like' | 'comment' | 'share'
    meta.proofs[actionKey] = data.screenshotUrl;

    let pointsToAward = 0;
    let actionDesc = '';
    if (data.actionType === 'LIKE' && !meta.pointsAwarded.like) {
        pointsToAward = 1;
        meta.pointsAwarded.like = true;
        actionDesc = `सोशल मीडिया लाइक (+1 अंक): ${task.title}`;
    } else if (data.actionType === 'COMMENT' && !meta.pointsAwarded.comment) {
        pointsToAward = 2;
        meta.pointsAwarded.comment = true;
        actionDesc = `सोशल मीडिया कमेंट (+2 अंक): ${task.title}`;
    } else if (data.actionType === 'SHARE' && !meta.pointsAwarded.share) {
        pointsToAward = 3;
        meta.pointsAwarded.share = true;
        actionDesc = `सोशल मीडिया शेयर (+3 अंक): ${task.title}`;
    }

    if (pointsToAward > 0) {
        await addWorkerPoints(data.workerId, `SOCIAL_${data.actionType}`, pointsToAward, actionDesc, true);
    }

    const allCompleted = Boolean(meta.proofs.like && meta.proofs.comment && meta.proofs.share);
    const newStatus = allCompleted ? 'Completed' : 'InProgress';

    await prisma.task.update({
        where: { id: data.taskId },
        data: {
            mediaUrls: JSON.stringify(meta),
            status: newStatus,
            completedAt: allCompleted ? new Date() : undefined
        }
    });

    revalidatePath('/worker/tasks');
    revalidatePath('/tasks');
    return { success: true, pointsAwarded: pointsToAward, isCompleted: allCompleted, meta };
}

async function resolveAssemblyId(assemblyIdRaw?: any) {
    const session = await auth();
    const user_s = session?.user as any;
    
    let targetAssemblyId: number | null = null;

    if (user_s?.assemblyId) {
        targetAssemblyId = parseInt(user_s.assemblyId.toString(), 10);
    }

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

    if (!targetAssemblyId) {
        const firstAsm = await prisma.assembly.findFirst({ select: { id: true } });
        targetAssemblyId = firstAsm?.id || 14;
    }

    return targetAssemblyId;
}

export async function getWorkersInAssembly(assemblyIdRaw?: any) {
    const session = await auth();
    const user_s = session?.user as any;
    // Support for Simulation: ONLY for SUPERADMIN
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const isSuperAdmin = user_s?.role === 'SUPERADMIN';
    const effectiveRole = (isSuperAdmin ? cookieStore.get('effectiveRole')?.value : null) || user_s?.role;
    const effectiveWorkerType = isSuperAdmin ? cookieStore.get('effectiveWorkerType')?.value : (user_s?.workerType || null);

    const role = effectiveRole;
    const userId = user_s?.id;

    // Resolve target assembly ID safely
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

    const cacheKey = `${targetAssemblyId}_${role || 'anon'}_${userId || 'none'}`;
    const cached = workersCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
        return cached.data;
    }

    let whereClause: any = {
        assemblyId: targetAssemblyId,
        deletedAt: null, // Only active workers
    };

    // 🔒 STRICT CANDIDATE / CAMPAIGN ISOLATION:
    // If logged in as Candidate or Campaign Manager, show workers belonging to THIS candidate's campaign or assembly
    if (['CANDIDATE', 'ELECTION_MANAGER', 'CAMPAIGN_MANAGER'].includes(role) && userId) {
        let userCampaignId = user_s?.campaignId;
        if (!userCampaignId) {
            const dbU = await prisma.user.findUnique({
                where: { id: parseInt(userId.toString(), 10) },
                select: { campaignId: true, name: true, assemblyId: true }
            });
            userCampaignId = dbU?.campaignId;
        }

        if (userCampaignId) {
            whereClause.OR = [
                { campaignId: userCampaignId },
                { assemblyId: targetAssemblyId, campaignId: null }
            ];
        } else {
            // If candidate has no campaignId yet, check if they are the primary/only candidate in this assembly
            const otherCandidates = await prisma.user.count({
                where: {
                    role: 'CANDIDATE',
                    assemblyId: targetAssemblyId,
                    id: { not: parseInt(userId.toString(), 10) }
                }
            });

            if (otherCandidates === 0) {
                // Sole candidate in this assembly: all workers in this assembly are their team!
                whereClause.assemblyId = targetAssemblyId;
            } else {
                // No campaignId and multiple candidates in assembly:
                // Fall back to assembly-wide scoping (whereClause.assemblyId already set).
            }
        }
    }

    // Isolation: If Booth Manager, only see their own booth workers
    if (role === 'WORKER' && userId) {
        let currentUserWorker = await prisma.worker.findUnique({
            where: { userId: parseInt(userId) }
        });

        // Simulation Support for Admin: If simulating but no worker record, fetch first booth's manager
        if (!currentUserWorker) {
            const user = await prisma.user.findUnique({ where: { id: parseInt(userId) } });
            if (user && ['ADMIN', 'SUPERADMIN'].includes(user.role)) {
                currentUserWorker = await prisma.worker.findFirst({
                    where: { assemblyId: targetAssemblyId, type: 'BOOTH_MANAGER' },
                    orderBy: { id: 'asc' }
                });
            }
        }

        if (currentUserWorker?.type === 'BOOTH_MANAGER' && currentUserWorker.boothId) {
            whereClause.boothId = currentUserWorker.boothId;
            // Also only show Panna Pramukhs for this booth
            whereClause.type = 'PANNA_PRAMUKH';
        }
    }

    const workers = await prisma.worker.findMany({
        where: whereClause,
        include: {
            tasks: {
                where: { status: { not: 'Completed' } }
            },
            user: {
                select: { id: true, name: true, mobile: true, status: true }
            },
            booth: {
                select: { id: true, number: true, name: true, area: true }
            },
            _count: {
                select: {
                    assignedVoters: true
                }
            }
        },
        orderBy: { name: 'asc' }
    });

    const workerIds = workers.map((w: any) => w.id);
    let contactedMap: Record<number, number> = {};
    let votedMap: Record<number, number> = {};

    if (workerIds.length > 0) {
        // Fast targeted index search with in: workerIds
        const [contactedStats, votedStats]: [any[], any[]] = await Promise.all([
            prisma.voter.groupBy({
                by: ['pannaPramukhId'],
                where: {
                    assemblyId: targetAssemblyId,
                    pannaPramukhId: { in: workerIds },
                    OR: [
                        { mobile: { not: null } },
                        { notes: { not: null } }
                    ]
                },
                _count: { _all: true }
            }).catch(() => []),
            prisma.voter.groupBy({
                by: ['pannaPramukhId'],
                where: {
                    assemblyId: targetAssemblyId,
                    pannaPramukhId: { in: workerIds },
                    isVoted: true
                },
                _count: { _all: true }
            }).catch(() => [])
        ]);

        contactedMap = Object.fromEntries(contactedStats.map((s: any) => [s.pannaPramukhId, s._count._all]));
        votedMap = Object.fromEntries(votedStats.map((s: any) => [s.pannaPramukhId, s._count._all]));
    }

    const result = workers.map((w: any) => {
        const total = w._count?.assignedVoters || 0;
        const contacted = contactedMap[w.id] || 0;
        const voted = votedMap[w.id] || 0;

        return {
            ...w,
            stats: {
                totalVoters: total,
                contactedVoters: contacted,
                votedVoters: voted,
                progress: total > 0 ? Math.round((contacted / total) * 100) : 0,
                votingProgress: total > 0 ? Math.round((voted / total) * 100) : 0
            }
        };
    });

    // Cache for 30 seconds
    workersCache.set(cacheKey, { data: result, expiresAt: Date.now() + 30000 });
    return result;
}

export async function checkCreativeTeamStatus(assemblyIdRaw?: any) {
    try {
        const assemblyId = await resolveAssemblyId(assemblyIdRaw);
        const creativeTeam = await prisma.userAssemblyAssignment.findFirst({
            where: {
                assemblyId,
                role: 'SOCIAL_MEDIA'
            }
        });
        return !!creativeTeam;
    } catch {
        return false;
    }
}

export async function getAssemblyVillages(assemblyIdRaw?: any) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);
    const cacheKey = `villages_${assemblyId}`;
    const cached = villagesCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
        return cached.data;
    }
    try {
        // ⚡ Ultra-fast: Query distinct villages from Booth table (500 rows) instead of Voter table (367,000 rows)
        const booths = await prisma.booth.findMany({
            where: { assemblyId },
            select: { villageNameHi: true, villageNameEn: true }
        });
        const villageNames = Array.from(new Set(booths.map((b: any) => b.villageNameHi || b.villageNameEn).filter(Boolean))).sort();
        const result = villageNames.map(name => ({
            name,
            voterCount: 0
        }));
        villagesCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60000 });
        return result;
    } catch {
        return [];
    }
}

export async function createWorker(data: {
    name: string,
    mobile: string,
    type: string,
    assemblyId: number,
    boothId?: number,
    boothIds?: number[],
    assignedVillages?: string[],
    pollingStationName?: string,
    pollingStationCode?: string,
    password?: string,
    epic?: string,
    voterId?: number
}) {
    const session = await auth();
    const currentUser = session?.user as any;

    if (!['SUPERADMIN', 'ADMIN', 'CANDIDATE', 'ELECTION_MANAGER'].includes(currentUser?.role)) {
        throw new Error("You don't have permission to create workers.");
    }

    // If Candidate (MANAGER), they can only create workers for their own assembly
    if (currentUser?.role === 'CANDIDATE' && currentUser?.assemblyId !== data.assemblyId) {
        throw new Error("You can only create workers for your own assigned assembly.");
    }

    // 🛡️ Enforce Volunteer Limit & User Role Permissions for Candidate
    if (['CANDIDATE', 'ELECTION_MANAGER'].includes(currentUser?.role)) {
        const asm = await prisma.assembly.findUnique({
            where: { id: data.assemblyId },
            select: { volunteerLimit: true, enabledFeatures: true }
        });
        const limit = asm?.volunteerLimit !== undefined && asm?.volunteerLimit !== null ? asm.volunteerLimit : 100;
        if (limit > 0) {
            const currentWorkersCount = await prisma.worker.count({
                where: { assemblyId: data.assemblyId, deletedAt: null }
            });
            if (currentWorkersCount >= limit) {
                throw new Error(`आपकी कार्यकर्ता सीमा (${limit} कार्यकर्ता) पूरी हो चुकी है। अतिरिक्त कार्यकर्ता जोड़ने के लिए कृपया सुपर एडमिन से संपर्क करें।`);
            }
        }

        // 🛡️ User Role Creation Permission Check
        const roleFeatKey = WORKER_ROLE_TO_FEATURE_KEY[data.type];
        if (roleFeatKey && asm?.enabledFeatures) {
            try {
                const parsed = JSON.parse(asm.enabledFeatures);
                if (Array.isArray(parsed) && parsed.some((k: string) => k.startsWith('role_'))) {
                    if (!parsed.includes(roleFeatKey)) {
                        throw new Error(`आपके प्लान में इस पद के यूजर/कार्यकर्ता बनाने की अनुमति नहीं है। यह पद एक्टिवेट करवाने के लिए सुपर एडमिन से संपर्क करें।`);
                    }
                }
            } catch {}
        }
    }
    // 1. Create User Account if password is provided
    let userId = null;
    const isElectionManager = data.type === 'ELECTION_MANAGER';
    const targetRole = isElectionManager ? 'ELECTION_MANAGER' : 'WORKER';

    if (data.password && data.mobile) {
        const validation = validatePasswordStrength(data.password);
        if (!validation.isValid) {
            throw new Error(validation.message);
        }
        const hashedPassword = await bcrypt.hash(data.password, 10);

        // Check if user exists
        const existingUser = await prisma.user.findFirst({
            where: { OR: [{ mobile: data.mobile }, { username: data.mobile }] }
        });

        if (existingUser) {
            await prisma.user.update({
                where: { id: existingUser.id },
                data: {
                    password: hashedPassword,
                    role: targetRole,
                    status: 'Active'
                }
            });
            userId = existingUser.id;
        } else {
            const newUser = await prisma.user.create({
                data: {
                    name: data.name,
                    username: data.mobile,
                    mobile: data.mobile,
                    password: hashedPassword,
                    role: targetRole,
                    status: 'Active',
                    assemblyId: data.assemblyId
                }
            });
            userId = newUser.id;
        }
    }

    // 2. Create Worker
    const creatorCampaignId = currentUser?.campaignId;
    const idsJson = data.boothIds && data.boothIds.length > 0 ? JSON.stringify(data.boothIds) : null;
    const primaryBoothId = data.boothIds && data.boothIds.length > 0 ? data.boothIds[0] : (data.boothId || null);
    const villagesJson = data.assignedVillages && data.assignedVillages.length > 0 ? JSON.stringify(data.assignedVillages) : null;

    const worker = await prisma.worker.create({
        data: {
            name: data.name,
            mobile: data.mobile,
            type: data.type,
            assemblyId: data.assemblyId,
            campaignId: creatorCampaignId || null,
            boothId: primaryBoothId,
            boothIds: idsJson,
            assignedVillages: villagesJson,
            pollingStationName: data.pollingStationName || null,
            pollingStationCode: data.pollingStationCode || null,
            performanceScore: 0,
            userId: userId,
            epic: data.epic || null,
            voterId: data.voterId || null
        }
    });
    workersCache.clear();
    revalidatePath('/workers');
    return worker;
}

export async function findVoterByEpic(assemblyId: number, epic: string) {
    if (!epic || !epic.trim()) return { success: false, error: 'वोटर आईडी (EPIC) खाली नहीं हो सकता।' };
    const parsedAsmId = parseInt(assemblyId.toString());
    const voter = await (prisma.voter as any).findFirst({
        where: {
            assemblyId: parsedAsmId,
            epic: { equals: epic.trim(), mode: 'insensitive' }
        },
        select: {
            id: true,
            epic: true,
            name: true,
            relativeName: true,
            relationType: true,
            mobile: true,
            boothNumber: true,
            houseNumber: true,
            village: true,
            serialNo: true
        }
    });
    if (!voter) {
        return { success: false, error: `EPIC '${epic.trim()}' विधानसभा में नहीं मिला। कृपया सही EPIC दर्ज करें।` };
    }

    const booth = await prisma.booth.findFirst({
        where: {
            assemblyId: parsedAsmId,
            number: voter.boothNumber
        },
        select: {
            id: true,
            number: true,
            name: true,
            nameHi: true,
            villageNameHi: true
        }
    });

    return {
        success: true,
        voter: {
            ...voter,
            boothId: booth?.id || null,
            boothName: booth?.nameHi || booth?.name || `बूथ संख्या ${voter.boothNumber}`,
            boothVillage: booth?.villageNameHi || voter.village
        }
    };
}

export async function updateWorker(workerId: number, data: {
    name?: string;
    mobile?: string;
    type?: string;
    boothId?: number | null;
    boothIds?: number[];
    assignedVillages?: string[];
    pollingStationName?: string | null;
    pollingStationCode?: string | null;
}) {
    const worker = await prisma.worker.findUnique({
        where: { id: workerId },
        include: { user: true }
    });

    if (!worker) throw new Error("Worker not found");

    const session = await auth();
    const currentUser = session?.user as any;
    if (data.type && data.type !== worker.type && ['CANDIDATE', 'ELECTION_MANAGER'].includes(currentUser?.role)) {
        const asm = await prisma.assembly.findUnique({
            where: { id: worker.assemblyId },
            select: { enabledFeatures: true }
        });
        const roleFeatKey = WORKER_ROLE_TO_FEATURE_KEY[data.type];
        if (roleFeatKey && asm?.enabledFeatures) {
            try {
                const parsed = JSON.parse(asm.enabledFeatures);
                if (Array.isArray(parsed) && parsed.some((k: string) => k.startsWith('role_'))) {
                    if (!parsed.includes(roleFeatKey)) {
                        throw new Error(`आपके प्लान में इस पद में बदलने की अनुमति नहीं है।`);
                    }
                }
            } catch (err: any) {
                if (err.message?.includes('अनुमति नहीं है')) throw err;
            }
        }
    }

    const idsJson = data.boothIds !== undefined
        ? (data.boothIds && data.boothIds.length > 0 ? JSON.stringify(data.boothIds) : null)
        : worker.boothIds;
    const primaryBoothId = data.boothIds !== undefined
        ? (data.boothIds && data.boothIds.length > 0 ? data.boothIds[0] : (data.boothId !== undefined ? data.boothId : null))
        : (data.boothId !== undefined ? data.boothId : worker.boothId);
    const villagesJson = data.assignedVillages !== undefined
        ? (data.assignedVillages && data.assignedVillages.length > 0 ? JSON.stringify(data.assignedVillages) : null)
        : worker.assignedVillages;

    // Update Worker record
    await prisma.worker.update({
        where: { id: workerId },
        data: {
            name: data.name !== undefined ? data.name : worker.name,
            mobile: data.mobile !== undefined ? data.mobile : worker.mobile,
            type: data.type !== undefined ? data.type : worker.type,
            boothId: primaryBoothId,
            boothIds: idsJson,
            assignedVillages: villagesJson,
            pollingStationName: data.pollingStationName !== undefined ? data.pollingStationName : worker.pollingStationName,
            pollingStationCode: data.pollingStationCode !== undefined ? data.pollingStationCode : worker.pollingStationCode
        }
    });

    // Update linked User record (name, mobile/username, role)
    if (worker.userId) {
        let userRole = 'WORKER';
        if (data.type === 'ELECTION_MANAGER') {
            userRole = 'ELECTION_MANAGER';
        }
        await prisma.user.update({
            where: { id: worker.userId },
            data: {
                name: data.name !== undefined ? data.name : worker.name,
                mobile: data.mobile !== undefined ? data.mobile : worker.mobile,
                username: data.mobile !== undefined ? data.mobile : undefined,
                role: userRole
            }
        });
    }

    workersCache.clear();
    revalidatePath('/workers');
    revalidatePath('/booths');
    return { success: true };
}

export async function updateWorkerPassword(workerId: number, password: string) {
    const worker = await prisma.worker.findUnique({
        where: { id: workerId },
        include: { user: true }
    });

    if (!worker) return { success: false, message: 'Worker not found' };

    const validation = validatePasswordStrength(password);
    if (!validation.isValid) {
        return { success: false, message: validation.message };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (worker.userId) {
        await prisma.user.update({
            where: { id: worker.userId },
            data: { password: hashedPassword, status: 'Active' }
        });
    } else if (worker.mobile) {
        // Create user if not exists
        const newUser = await prisma.user.create({
            data: {
                name: worker.name,
                username: worker.mobile,
                mobile: worker.mobile,
                password: hashedPassword,
                role: 'WORKER',
                status: 'Active',
                assemblyId: worker.assemblyId
            }
        });
        await prisma.worker.update({
            where: { id: workerId },
            data: { userId: newUser.id }
        });
    }

    return { success: true };
}

export async function updateWorkerBooth(workerId: number, boothId: number | null, boothIds?: number[]) {
    const idsJson = boothIds && boothIds.length > 0 ? JSON.stringify(boothIds) : null;
    await prisma.worker.update({
        where: { id: workerId },
        data: { 
            boothId: boothIds && boothIds.length > 0 ? boothIds[0] : boothId,
            boothIds: idsJson
        }
    });
    workersCache.clear();
    revalidatePath('/workers');
}

export async function assignVotersToWorker(workerId: number, voterIds: number[]) {
    await prisma.voter.updateMany({
        where: {
            id: { in: voterIds }
        },
        data: {
            pannaPramukhId: workerId
        }
    });
    workersCache.clear();
    revalidatePath('/workers');
    revalidatePath('/voters');
}

export async function unassignVotersFromWorker(voterIds: number[]) {
    await prisma.voter.updateMany({
        where: {
            id: { in: voterIds }
        },
        data: {
            pannaPramukhId: null
        }
    });
    workersCache.clear();
    revalidatePath('/workers');
    revalidatePath('/voters');
    return { success: true };
}

export async function autoAssignVotersByCount(workerId: number, targetCount: number, assemblyId: number, boothNumber: number) {
    const parsedWorkerId = parseInt(workerId.toString());
    const parsedAssemblyId = parseInt(assemblyId.toString());
    const parsedBoothNumber = parseInt(boothNumber.toString());

    // 1. Fetch worker to check if he has an EPIC / voterId for proximity assignment
    const worker = await prisma.worker.findUnique({
        where: { id: parsedWorkerId },
        select: { id: true, epic: true, voterId: true }
    });

    let anchorVoter: any = null;
    if (worker?.voterId) {
        anchorVoter = await prisma.voter.findUnique({ where: { id: worker.voterId } });
    } else if (worker?.epic) {
        anchorVoter = await prisma.voter.findFirst({
            where: { assemblyId: parsedAssemblyId, epic: worker.epic }
        });
    }

    // 2. Fetch unassigned voters ordered by address/serial
    const unassigned = await prisma.voter.findMany({
        where: {
            assemblyId: parsedAssemblyId,
            boothNumber: parsedBoothNumber,
            pannaPramukhId: null
        },
        orderBy: [
            { village: 'asc' },
            { houseNumber: 'asc' },
            { id: 'asc' }
        ]
    });

    if (unassigned.length === 0) {
        return { success: false, message: 'इस बूथ में कोई अनअसाइन मतदाता उपलब्ध नहीं है।', count: 0, familiesCount: 0 };
    }

    // 3. Group into atomic households (Families by village + houseNumber)
    const householdMap = new Map<string, typeof unassigned>();
    for (const v of unassigned) {
        const key = `${v.village || ''}_${v.houseNumber || v.familyId || ('solo_' + v.id)}`;
        if (!householdMap.has(key)) {
            householdMap.set(key, []);
        }
        householdMap.get(key)!.push(v);
    }

    let families = Array.from(householdMap.values());

    // 4. Proximity Sorting: If anchor voter exists, sort families around anchor's village & serial
    if (anchorVoter) {
        const anchorSerial = anchorVoter.serialNo || 0;
        const anchorVillage = (anchorVoter.village || '').trim();

        families.sort((famA, famB) => {
            const vA = famA[0];
            const vB = famB[0];
            const sameVillageA = anchorVillage && (vA.village || '').trim() === anchorVillage ? 1 : 0;
            const sameVillageB = anchorVillage && (vB.village || '').trim() === anchorVillage ? 1 : 0;
            if (sameVillageA !== sameVillageB) return sameVillageB - sameVillageA;

            const distA = Math.abs((vA.serialNo || 0) - anchorSerial);
            const distB = Math.abs((vB.serialNo || 0) - anchorSerial);
            return distA - distB;
        });
    }

    // 5. Accumulate full families sequentially until ~targetCount is reached
    const selectedVoterIds: number[] = [];
    let familiesCount = 0;
    const houseNumbersSet = new Set<string>();

    for (const familyMembers of families) {
        if (selectedVoterIds.length >= targetCount) {
            break;
        }

        for (const m of familyMembers) {
            selectedVoterIds.push(m.id);
            if (m.houseNumber) houseNumbersSet.add(m.houseNumber);
        }
        familiesCount++;
    }

    if (selectedVoterIds.length > 0) {
        await prisma.voter.updateMany({
            where: { id: { in: selectedVoterIds } },
            data: { pannaPramukhId: parsedWorkerId }
        });
    }

    revalidatePath('/workers');
    revalidatePath('/voters');

    const houseList = Array.from(houseNumbersSet);
    const houseRange = houseList.length > 1 
        ? `मकान नं. ${houseList[0]} से ${houseList[houseList.length - 1]}` 
        : houseList.length === 1 ? `मकान नं. ${houseList[0]}` : '';

    return { 
        success: true, 
        count: selectedVoterIds.length, 
        familiesCount,
        houseRange,
        message: `${familiesCount} परिवारों के कुल ${selectedVoterIds.length} मतदाता (${houseRange}) सफलतापूर्वक असाइन किए गए।`
    };
}

export async function getWorkerAssignedVoters(workerId: number) {
    const session = await auth();
    const user = session?.user;
    const campaignId = (user as any)?.campaignId;

    return await prisma.voter.findMany({
        where: { pannaPramukhId: parseInt(workerId.toString()) },
        include: {
            feedbacks: campaignId ? {
                where: { campaignId }
            } : true
        },
        orderBy: [
            { village: 'asc' },
            { houseNumber: 'asc' },
            { id: 'asc' }
        ]
    });
}

export async function bulkTransferVoters(fromWorkerId: number, toWorkerId: number) {
    await prisma.voter.updateMany({
        where: { pannaPramukhId: fromWorkerId },
        data: { pannaPramukhId: toWorkerId }
    });
    revalidatePath('/workers');
}

// Soft Delete Worker - Data is preserved
export async function deleteWorker(workerId: number) {
    const worker = await prisma.worker.update({
        where: { id: workerId },
        data: {
            deletedAt: new Date() // Soft delete - mark as deleted but keep data
        }
    });

    // Also deactivate the associated user account (if exists)
    if (worker.userId) {
        await prisma.user.update({
            where: { id: worker.userId },
            data: {
                status: 'INACTIVE'
            }
        });
    }

    revalidatePath('/workers');
    return worker;
}

// Get only active (non-deleted) workers
export async function getActiveWorkers(assemblyId: number) {
    return await prisma.worker.findMany({
        where: {
            assemblyId,
            deletedAt: null // Only get workers that are NOT deleted
        },
        include: {
            booth: true,
            user: true,
            assignedVoters: true,
            tasks: true
        },
        orderBy: { name: 'asc' }
    });
}

// Restore a deleted worker
export async function restoreWorker(workerId: number) {
    const worker = await prisma.worker.update({
        where: { id: workerId },
        data: {
            deletedAt: null // Remove deletedAt to restore
        }
    });

    // Reactivate the user account
    if (worker.userId) {
        await prisma.user.update({
            where: { id: worker.userId },
            data: {
                status: 'ACTIVE'
            }
        });
    }

    revalidatePath('/workers');
    return worker;
}

export async function addWorkerPoints(id: number, action: string, points: number, description?: string, useWorkerId: boolean = false) {
    if (!id) return;

    try {
        const worker = useWorkerId
            ? await prisma.worker.findUnique({ where: { id } })
            : await prisma.worker.findUnique({ where: { userId: id } });

        if (!worker) return;

        await prisma.$transaction([
            prisma.worker.update({
                where: { id: worker.id },
                data: {
                    totalPoints: { increment: points },
                    performanceScore: { increment: points } // Sync for now
                }
            }),
            prisma.workerPointLog.create({
                data: {
                    workerId: worker.id,
                    points,
                    action,
                    description
                }
            })
        ]);

        revalidatePath('/dashboard');
        revalidatePath('/workers');
        return { success: true };
    } catch (e) {
        console.error('Failed to add points:', e);
        return { success: false };
    }
}

export async function getWorkerBooth(userId: number, assemblyId?: number) {
    const session = await auth();
    const user_s = session?.user as any;

    // Support for Simulation: ONLY for SUPERADMIN
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const isSuperAdmin = user_s?.role === 'SUPERADMIN';
    const effectiveRole = (isSuperAdmin ? cookieStore.get('effectiveRole')?.value : null) || user_s?.role;
    const effectiveWorkerType = isSuperAdmin ? cookieStore.get('effectiveWorkerType')?.value : (user_s?.workerType || null);

    let worker = await (prisma as any).worker.findUnique({
        where: { userId },
        include: { booth: true }
    });

    if (!worker || !worker.booth || (assemblyId && worker.assemblyId !== assemblyId)) {
        if (['ADMIN', 'SUPERADMIN'].includes(user_s?.role)) {
            const targetAssemblyId = assemblyId || user_s?.assemblyId || 1;
            worker = await (prisma as any).worker.findFirst({
                where: {
                    assemblyId: targetAssemblyId,
                    type: effectiveWorkerType === 'BOOTH_MANAGER' ? 'BOOTH_MANAGER' : undefined
                },
                include: { booth: true },
                orderBy: { id: 'asc' }
            });
        }
    }

    return worker?.booth || null;
}

export async function getWorkerStationInfo(userId: number, assemblyId?: number) {
    const session = await auth();
    const user_s = session?.user as any;

    let worker = await (prisma as any).worker.findUnique({
        where: { userId },
        include: { booth: true }
    });

    const targetAssemblyId = assemblyId || worker?.assemblyId || user_s?.assemblyId || 1;

    if (!worker || (assemblyId && worker.assemblyId !== assemblyId)) {
        if (['ADMIN', 'SUPERADMIN'].includes(user_s?.role)) {
            worker = await (prisma as any).worker.findFirst({
                where: {
                    assemblyId: targetAssemblyId,
                    type: 'POLLING_STATION_INCHARGE'
                },
                include: { booth: true },
                orderBy: { id: 'asc' }
            });
        }
    }

    if (!worker) return null;

    let stationName = worker.pollingStationName;
    if (!stationName && worker.booth?.name) {
        stationName = worker.booth.name.split('(')[0].trim();
    }

    if (!stationName) return null;

    const booths = await (prisma as any).booth.findMany({
        where: {
            assemblyId: targetAssemblyId,
            name: { contains: stationName }
        },
        orderBy: { number: 'asc' }
    });

    const boothNumbers = booths.map((b: any) => b.number);

    return {
        workerId: worker.id,
        pollingStationName: stationName,
        booths,
        boothNumbers: boothNumbers.length > 0 ? boothNumbers : (worker.booth ? [worker.booth.number] : []),
        connectedBoothsText: boothNumbers.length > 0
            ? `सम्बद्ध बूथ: ${boothNumbers.map((n: number) => `#${n}`).join(', ')}`
            : (worker.booth ? `सम्बद्ध बूथ: #${worker.booth.number}` : '')
    };
}

// 📊 POINTS ANALYTICS

export async function getWorkerPointsSum(workerId: number, filter: {
    type: 'LIFETIME' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM',
    month?: number, // 0-11
    year?: number
}) {
    const where: any = { workerId };

    const now = new Date();

    if (filter.type === 'THIS_MONTH') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        where.createdAt = { gte: start, lte: end };
    } else if (filter.type === 'LAST_MONTH') {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);
        where.createdAt = { gte: start, lte: end };
    } else if (filter.type === 'CUSTOM' && filter.year) {
        // If month provided, filter by month, else full year
        if (filter.month !== undefined) {
            const start = new Date(filter.year, filter.month, 1);
            const end = new Date(filter.year, filter.month + 1, 0);
            where.createdAt = { gte: start, lte: end };
        } else {
            const start = new Date(filter.year, 0, 1);
            const end = new Date(filter.year, 11, 31);
            where.createdAt = { gte: start, lte: end };
        }
    }

    const result = await prisma.workerPointLog.aggregate({
        where,
        _sum: { points: true }
    });

    return result._sum.points || 0;
}

export async function getAssemblyLeaderboard(assemblyId: number, filter: {
    type: 'LIFETIME' | 'THIS_MONTH' | 'LAST_MONTH' | 'CUSTOM',
    month?: number,
    year?: number
}) {
    // 1. Get all workers in assembly
    const workers = await prisma.worker.findMany({
        where: {
            assemblyId,
            deletedAt: null
        },
        select: { id: true, name: true, type: true, mobile: true, totalPoints: true, booth: { select: { number: true } } }
    });

    // 2. If Lifetime, just sort by totalPoints (Optimized)
    if (filter.type === 'LIFETIME') {
        return workers
            .sort((a: any, b: any) => b.totalPoints - a.totalPoints)
            .map((w: any, index: number) => ({ ...w, points: w.totalPoints, rank: index + 1 }))
            .slice(0, 10); // Top 10
    }

    // 3. For time ranges, we must aggregate logs
    const workerIds = workers.map((w: any) => w.id);

    const where: any = { workerId: { in: workerIds } };
    const now = new Date();

    if (filter.type === 'THIS_MONTH') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        where.createdAt = { gte: start, lte: end };
    } else if (filter.type === 'LAST_MONTH') {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);
        where.createdAt = { gte: start, lte: end };
    } else if (filter.type === 'CUSTOM' && filter.year) {
        if (filter.month !== undefined) {
            const start = new Date(filter.year, filter.month, 1);
            const end = new Date(filter.year, filter.month + 1, 0);
            where.createdAt = { gte: start, lte: end };
        } else {
            const start = new Date(filter.year, 0, 1);
            const end = new Date(filter.year, 11, 31);
            where.createdAt = { gte: start, lte: end };
        }
    }

    const logs = await prisma.workerPointLog.groupBy({
        by: ['workerId'],
        where,
        _sum: { points: true }
    });

    // Map scores to workers
    const scoreMap = new Map(logs.map((l: any) => [l.workerId, l._sum.points || 0]));

    const leaderboard = workers
        .map((w: any) => ({
            ...w,
            points: scoreMap.get(w.id) || 0
        }))
        .sort((a: any, b: any) => b.points - a.points)
        .slice(0, 10)
        .map((w: any, index: number) => ({ ...w, rank: index + 1 }));

    return leaderboard;
}
