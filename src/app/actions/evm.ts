'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { isFeatureEnabled } from '@/lib/features';

const prisma = prismaClient as any;

// 🚀 High-speed in-memory caches to prevent DB connection pool exhaustion
const evmConfigCache = new Map<string, { data: any; expiresAt: number }>();
const evmLeaderboardCache = new Map<string, { data: any; expiresAt: number }>();

export async function clearEvmCache() {
    evmConfigCache.clear();
    evmLeaderboardCache.clear();
}

export interface DummyCandidate {
    number: number;
    name: string;
    party: string;
    photoUrl?: string; // 📸 Candidate passport photo
    symbol: string;
    isTarget?: boolean;
}

const DEFAULT_MASTER_SLOTS: DummyCandidate[] = [
    { number: 1, name: 'अशोक कुमार शर्मा', party: 'भारतीय जनता पार्टी', photoUrl: '', symbol: '🪷', isTarget: false },
    { number: 2, name: 'अरविंद शुक्ला', party: 'समाजवादी पार्टी', photoUrl: '', symbol: '/uploads/1769944379318_sp.png', isTarget: false },
    { number: 3, name: 'राजेश सिंह चौहान', party: 'बहुजन समाज पार्टी', photoUrl: '', symbol: '/uploads/1769944397756_bsp.avif', isTarget: false },
    { number: 4, name: 'मोहम्मद इरफान', party: 'भारतीय राष्ट्रीय कांग्रेस', photoUrl: '', symbol: '/uploads/1769868136432_congress_party_logo_png_images__thumbnail_1665114830.png', isTarget: false },
    { number: 5, name: 'राकेश कुमार गुप्ता', party: 'आम आदमी पार्टी', photoUrl: '', symbol: '🧹', isTarget: false },
    { number: 6, name: 'दिनेश कुमार मौर्य', party: 'अपना दल (कमेरावादी)', photoUrl: '', symbol: '☕', isTarget: false },
    { number: 7, name: 'सुरेश चंद्र वर्मा', party: 'सुहेलदेव भारतीय समाज पार्टी', photoUrl: '', symbol: '🗝️', isTarget: false },
    { number: 8, name: 'संतोष कुमार पाण्डेय', party: 'निर्दलीय (Independent)', photoUrl: '', symbol: '🚗', isTarget: false },
    { number: 9, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 10, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 11, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 12, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 13, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 14, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 15, name: '', party: '', photoUrl: '', symbol: '', isTarget: false },
    { number: 16, name: '', party: '', photoUrl: '', symbol: '', isTarget: false }
];

/**
 * 👑 SUPER ADMIN EXCLUSIVE: Get Super Admin Master EVM (1-16 Slots)
 * Completely isolated from any candidate/assembly!
 */
export async function getSuperAdminMasterEvm() {
    try {
        let master = await prisma.superAdminEvmConfig.findFirst({
            where: { id: 1 }
        });

        if (!master) {
            master = await prisma.superAdminEvmConfig.create({
                data: {
                    id: 1,
                    title: 'सुपर एडमिन मास्टर ईवीएम (16 स्लॉट)',
                    slots: JSON.stringify(DEFAULT_MASTER_SLOTS),
                    isActive: true
                }
            });
        }

        let slots: DummyCandidate[] = [];
        try {
            slots = JSON.parse(master.slots || '[]');
        } catch {
            slots = DEFAULT_MASTER_SLOTS;
        }

        const candidateList: DummyCandidate[] = Array.from({ length: 16 }, (_, i) => {
            const found = slots.find(s => s.number === i + 1);
            if (found && found.name && found.name.trim().length > 0) {
                return {
                    number: i + 1,
                    name: found.name.trim(),
                    party: found.party?.trim() || '',
                    photoUrl: found.photoUrl?.trim() || '',
                    symbol: found.symbol?.trim() || '',
                    isTarget: false
                };
            }
            return { number: i + 1, name: '', party: '', photoUrl: '', symbol: '', isTarget: false };
        });

        return {
            success: true,
            isMaster: true,
            title: master.title || 'सुपर एडमिन मास्टर ईवीएम',
            isActive: master.isActive,
            candidatesList: candidateList,
            rawSlots: candidateList
        };
    } catch (e: any) {
        console.error('getSuperAdminMasterEvm error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * 👑 SUPER ADMIN EXCLUSIVE: Save Super Admin Master EVM Slots (1 to 16)
 */
export async function saveSuperAdminMasterEvm(slots: DummyCandidate[]) {
    try {
        const session = await auth();
        if ((session?.user as any)?.role !== 'SUPERADMIN') {
            return { success: false, error: 'अनधिकृत: यह अधिकार केवल सुपर एडमिन के पास है।' };
        }

        const validatedSlots: DummyCandidate[] = Array.from({ length: 16 }, (_, i) => {
            const found = slots.find(s => s.number === i + 1);
            if (found && found.name && found.name.trim().length > 0) {
                return {
                    number: i + 1,
                    name: found.name.trim(),
                    party: found.party?.trim() || '',
                    photoUrl: found.photoUrl?.trim() || '',
                    symbol: found.symbol?.trim() || '',
                    isTarget: false
                };
            }
            return { number: i + 1, name: '', party: '', photoUrl: '', symbol: '', isTarget: false };
        });

        const updated = await prisma.superAdminEvmConfig.upsert({
            where: { id: 1 },
            create: {
                id: 1,
                title: 'सुपर एडमिन मास्टर ईवीएम (16 स्लॉट)',
                slots: JSON.stringify(validatedSlots),
                isActive: true
            },
            update: {
                slots: JSON.stringify(validatedSlots),
                updatedAt: new Date()
            }
        });

        evmConfigCache.clear();
        revalidatePath('/evm');
        return { success: true, config: updated };
    } catch (e: any) {
        console.error('saveSuperAdminMasterEvm error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Check if EVM is active for a candidate/assembly
 */
export async function isEvmActive(candidateId?: number | null, assemblyId?: number | null): Promise<boolean> {
    try {
        let candId = candidateId ? parseInt(String(candidateId)) : null;
        if (candId) {
            const config = await prisma.evmConfig.findUnique({
                where: { candidateId: candId },
                select: { isActive: true }
            });
            if (config) return Boolean(config.isActive);
        }

        let assmId = assemblyId ? parseInt(String(assemblyId)) : null;
        if (!assmId) {
            const session = await auth();
            assmId = (session?.user as any)?.assemblyId || 14;
        }

        const config = await prisma.evmConfig.findFirst({
            where: { assemblyId: assmId },
            select: { isActive: true }
        });

        return config ? Boolean(config.isActive) : true;
    } catch {
        return true;
    }
}

/**
 * Toggle EVM Status (ON/OFF)
 */
export async function toggleEvmStatus(targetAssemblyOrCandidateId?: number | null, isMasterMode?: boolean) {
    try {
        const session = await auth();
        if (!session?.user) {
            return { success: false, error: 'अनधिकृत: लॉग-इन आवश्यक है' };
        }

        const role = (session.user as any).role;
        if (role !== 'CANDIDATE' && role !== 'ELECTION_MANAGER' && role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'ईवीएम ऑन/ऑफ करने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।' };
        }

        if (isMasterMode && role === 'SUPERADMIN') {
            const master = await prisma.superAdminEvmConfig.findFirst({ where: { id: 1 } });
            const newStatus = master ? !master.isActive : false;
            await prisma.superAdminEvmConfig.upsert({
                where: { id: 1 },
                create: { id: 1, isActive: false },
                update: { isActive: newStatus, updatedAt: new Date() }
            });
            revalidatePath('/evm');
            revalidatePath('/evm/vote');
            return { success: true, isActive: newStatus };
        }

        let targetId = targetAssemblyOrCandidateId ? parseInt(String(targetAssemblyOrCandidateId), 10) : null;
        let sessionUserId = (session.user as any)?.id ? parseInt(String((session.user as any).id), 10) : null;
        let sessionAssmId = (session.user as any)?.assemblyId ? parseInt(String((session.user as any).assemblyId), 10) : null;

        // Try to find by candidateId (userId) first, then by assemblyId
        let config: any = null;
        if (role === 'CANDIDATE' && sessionUserId) {
            config = await prisma.evmConfig.findUnique({ where: { candidateId: sessionUserId } });
        }
        if (!config && targetId) {
            config = await prisma.evmConfig.findUnique({ where: { candidateId: targetId } });
        }
        if (!config && targetId) {
            config = await prisma.evmConfig.findFirst({ where: { assemblyId: targetId } });
        }
        if (!config && sessionAssmId) {
            config = await prisma.evmConfig.findFirst({ where: { assemblyId: sessionAssmId } });
        }
        if (!config) {
            config = await prisma.evmConfig.findFirst();
        }

        if (!config) {
            const assmId = targetId || sessionAssmId || 14;
            config = await prisma.evmConfig.create({
                data: {
                    candidateId: role === 'CANDIDATE' ? sessionUserId : null,
                    assemblyId: assmId,
                    candidateNumber: 2,
                    candidateName: 'प्रत्याशी',
                    partyName: 'समाजवादी पार्टी',
                    partySymbol: '/uploads/1769944379318_sp.png',
                    dummyCandidates: '[]',
                    isActive: true
                }
            });
        }

        const newStatus = !config.isActive;
        const updated = await prisma.evmConfig.update({
            where: { id: config.id },
            data: {
                isActive: newStatus,
                updatedAt: new Date()
            }
        });

        evmConfigCache.clear();
        revalidatePath('/evm');
        revalidatePath('/evm/vote');
        revalidatePath('/');
        return { success: true, isActive: updated.isActive };
    } catch (e: any) {
        console.error('toggleEvmStatus error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * 🗳️ CANDIDATE-SPECIFIC EVM: Get EVM Config by Candidate ID
 * RULE:
 * 1. Each candidate user has their OWN unique EVM config!
 * 2. ONLY the candidate's row (#candidateNumber) has name, party, and logo.
 * 3. All other 15 rows (1..16) are 100% BLANK with no dummy names!
 */
export async function getEvmConfig(params?: { candidateId?: number | null; assemblyId?: number | null } | number | null) {
    try {
        let candidateId: number | null = null;
        let assemblyId: number | null = null;

        const session = await auth();
        const uRole = (session?.user as any)?.role;
        const sessionUserId = (session?.user as any)?.id ? parseInt(String((session?.user as any).id), 10) : null;
        const sessionAssmId = (session?.user as any)?.assemblyId ? parseInt(String((session?.user as any).assemblyId), 10) : null;

        // 🔐 STRICT ISOLATION FOR CANDIDATES AND WORKERS:
        // Candidates and workers ALWAYS get their own candidate and assembly config!
        if (uRole === 'CANDIDATE') {
            candidateId = sessionUserId;
            assemblyId = sessionAssmId;
        } else if (uRole === 'WORKER' || uRole === 'ELECTION_MANAGER') {
            assemblyId = sessionAssmId;
        } else if (uRole === 'SUPERADMIN' || uRole === 'ADMIN') {
            // Super Admin can preview specific candidate/assembly if explicitly requested
            if (typeof params === 'number') {
                assemblyId = parseInt(String(params), 10);
            } else if (params && typeof params === 'object') {
                candidateId = params.candidateId ? parseInt(String(params.candidateId), 10) : null;
                assemblyId = params.assemblyId ? parseInt(String(params.assemblyId), 10) : null;
            }
            if (!assemblyId && sessionAssmId) {
                assemblyId = sessionAssmId;
            }
        } else {
            // Public Route (/evm/vote?c=...)
            if (typeof params === 'number') {
                assemblyId = parseInt(String(params), 10);
            } else if (params && typeof params === 'object') {
                candidateId = params.candidateId ? parseInt(String(params.candidateId), 10) : null;
                assemblyId = params.assemblyId ? parseInt(String(params.assemblyId), 10) : null;
            }
        }

        let userCandidate: any = null;
        if (candidateId) {
            userCandidate = await prisma.user.findUnique({
                where: { id: candidateId },
                include: { assembly: true }
            });
            if (userCandidate?.assemblyId && !assemblyId) {
                assemblyId = userCandidate.assemblyId;
            }
        }

        if (!assemblyId) {
            const firstAssm = await prisma.assembly.findFirst({
                where: { totalVoters: { gt: 0 } },
                select: { id: true },
                orderBy: { id: 'asc' }
            });
            assemblyId = firstAssm?.id || 18;
        }

        const assembly = await prisma.assembly.findUnique({
            where: { id: assemblyId },
            include: {
                users: {
                    where: { role: 'CANDIDATE' },
                    select: { id: true, name: true, image: true }
                }
            }
        });

        if (!candidateId && assembly?.users?.[0]) {
            candidateId = assembly.users[0].id;
            userCandidate = assembly.users[0];
        }

        const cacheKey = `${candidateId || 'none'}_${assemblyId || 'none'}_${uRole || 'anon'}`;
        const cached = evmConfigCache.get(cacheKey);
        if (cached && Date.now() < cached.expiresAt) {
            return cached.data;
        }

        const defaultCandidateName = userCandidate?.name || assembly?.candidateName || 'प्रत्याशी';
        const defaultPartyName = assembly?.party || 'पार्टी';
        const defaultPartyLogo = assembly?.logoUrl || '/uploads/1769868177357_898_8987765_bharatiya_janata_party_bjp_symbol_1.png';
        const hindiAssemblyName = assembly?.nameHindi || assembly?.name || 'विधानसभा';

        let config: any = null;
        if (candidateId) {
            config = await prisma.evmConfig.findUnique({
                where: { candidateId },
                include: { assembly: true, candidate: true }
            });
        }

        if (!config && assemblyId) {
            config = await prisma.evmConfig.findFirst({
                where: { assemblyId },
                include: { assembly: true, candidate: true }
            });
        }

        if (!config) {
            config = await prisma.evmConfig.create({
                data: {
                    candidateId: candidateId || null,
                    assemblyId: assemblyId,
                    candidateNumber: 2,
                    candidateName: defaultCandidateName,
                    partyName: defaultPartyName,
                    partySymbol: defaultPartyLogo,
                    dummyCandidates: '[]',
                    isActive: true
                },
                include: { assembly: true, candidate: true }
            });
        }

        const candNum = config.candidateNumber || 2;
        const candidateName = config.candidateName || userCandidate?.name || assembly?.candidateName || 'प्रत्याशी';
        const partyName = config.partyName || assembly?.party || 'पार्टी';
        const partySymbol = config.partySymbol || assembly?.logoUrl || defaultPartyLogo;
        const candidatePhoto = userCandidate?.image || assembly?.candidateImageUrl || config.candidate?.image || '';

        const isSuperAdminEvmEnabled = isFeatureEnabled(assembly, 'evm_super_admin') || isFeatureEnabled(userCandidate, 'evm_super_admin');

        let rawSlots: DummyCandidate[] = [];
        let candidatesList: DummyCandidate[] = [];

        if (isSuperAdminEvmEnabled) {
            // 👑 SUPER ADMIN EVM MODE: All 16 slots customizable by Candidate!
            try {
                rawSlots = JSON.parse(config.dummyCandidates || '[]');
            } catch {
                rawSlots = [];
            }

            if (!Array.isArray(rawSlots) || rawSlots.length === 0 || !rawSlots.some(s => s.name && s.name.trim().length > 0)) {
                // Initialize template with 16 slots
                rawSlots = DEFAULT_MASTER_SLOTS.map(slot => {
                    if (slot.number === candNum) {
                        return {
                            number: slot.number,
                            name: candidateName,
                            party: partyName,
                            photoUrl: candidatePhoto,
                            symbol: partySymbol,
                            isTarget: true
                        };
                    }
                    return { ...slot, isTarget: false };
                });
            } else {
                rawSlots = Array.from({ length: 16 }, (_, i) => {
                    const found = rawSlots.find(s => s.number === i + 1);
                    if (found) {
                        return {
                            number: i + 1,
                            name: found.name || '',
                            party: found.party || '',
                            photoUrl: found.photoUrl || '',
                            symbol: found.symbol || '',
                            isTarget: Boolean(found.isTarget)
                        };
                    }
                    return { number: i + 1, name: '', party: '', photoUrl: '', symbol: '', isTarget: false };
                });
            }
            candidatesList = rawSlots;
        } else {
            // STANDARD CANDIDATE BALLOT: ONLY ROW #candNum HAS DATA. ALL OTHER 15 ROWS ARE BLANK!
            for (let i = 1; i <= 16; i++) {
                if (i === candNum) {
                    candidatesList.push({
                        number: i,
                        name: candidateName,
                        party: partyName,
                        photoUrl: candidatePhoto,
                        symbol: partySymbol,
                        isTarget: true
                    });
                } else {
                    candidatesList.push({
                        number: i,
                        name: '',
                        party: '',
                        photoUrl: '',
                        symbol: '',
                        isTarget: false
                    });
                }
            }
            rawSlots = candidatesList;
        }

        // Only return candidate list for Super Admin management
        let candidateUsers: any[] = [];
        if (uRole === 'SUPERADMIN' || uRole === 'ADMIN') {
            candidateUsers = await prisma.user.findMany({
                where: { role: 'CANDIDATE' },
                select: { id: true, name: true, assemblyId: true, assembly: { select: { id: true, number: true, name: true, nameHindi: true } } }
            });
        }

        const finalResult = {
            success: true,
            isMaster: false,
            config: {
                id: config.id,
                candidateId: config.candidateId,
                assemblyId: config.assemblyId || assemblyId,
                assemblyName: hindiAssemblyName,
                candidateNumber: candNum,
                candidateName,
                partyName,
                partySymbol,
                candidatesList,
                rawSlots,
                isSuperAdminEvmEnabled,
                isActive: config.isActive
            },
            candidateUsers
        };

        // Cache for 30 seconds
        evmConfigCache.set(cacheKey, { data: finalResult, expiresAt: Date.now() + 30000 });

        return finalResult;
    } catch (e: any) {
        console.error('getEvmConfig error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Save Candidate EVM Configuration (Supports both Single and Full 16-slot Customizable Modes)
 */
export async function saveEvmConfig(data: {
    candidateId?: number | null;
    assemblyId?: number | null;
    candidateNumber: number;
    candidateName: string;
    partyName: string;
    partySymbol?: string;
    dummyCandidates?: DummyCandidate[] | string;
}) {
    try {
        const session = await auth();
        if (!session?.user) {
            return { success: false, error: 'अनधिकृत: लॉग-इन आवश्यक है' };
        }

        const role = (session.user as any).role;
        if (role !== 'CANDIDATE' && role !== 'ELECTION_MANAGER' && role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'यह सेटिंग बदलने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।' };
        }

        let candId = data.candidateId ? parseInt(String(data.candidateId), 10) : null;
        if (!candId && (session.user as any)?.id) {
            candId = parseInt(String((session.user as any).id), 10);
        }

        let assmId = data.assemblyId ? parseInt(String(data.assemblyId), 10) : ((session.user as any)?.assemblyId ? parseInt(String((session.user as any).assemblyId), 10) : 18);
        let candNum = parseInt(String(data.candidateNumber), 10) || 2;

        const assembly = await prisma.assembly.findUnique({
            where: { id: assmId },
            include: {
                users: {
                    where: { role: 'CANDIDATE' },
                    select: { id: true, name: true, image: true }
                }
            }
        });

        let candName = data.candidateName || assembly?.users?.[0]?.name || assembly?.candidateName || 'प्रत्याशी';
        let party = data.partyName || assembly?.party || 'पार्टी';
        let symbol = (data.partySymbol && (data.partySymbol.startsWith('/') || data.partySymbol.startsWith('http'))) ? data.partySymbol : (assembly?.logoUrl || '/uploads/1769868177357_898_8987765_bharatiya_janata_party_bjp_symbol_1.png');

        // Check if 16 customizable slots were submitted
        let dummyStr: string | null = null;
        if (data.dummyCandidates) {
            let slots: DummyCandidate[] = [];
            if (typeof data.dummyCandidates === 'string') {
                try { slots = JSON.parse(data.dummyCandidates); } catch { slots = []; }
            } else if (Array.isArray(data.dummyCandidates)) {
                slots = data.dummyCandidates;
            }
            if (slots.length > 0) {
                // Check if a target candidate is marked in the slots
                const target = slots.find(s => s.isTarget);
                if (target) {
                    candNum = target.number;
                    if (target.name) candName = target.name;
                    if (target.party) party = target.party;
                    if (target.symbol) symbol = target.symbol;
                }
                dummyStr = JSON.stringify(slots);
            }
        }

        let updated: any = null;
        if (candId) {
            const existing = await prisma.evmConfig.findUnique({ where: { candidateId: candId } });
            const finalDummy = dummyStr !== null ? dummyStr : (existing?.dummyCandidates || '[]');

            updated = await prisma.evmConfig.upsert({
                where: { candidateId: candId },
                create: {
                    candidateId: candId,
                    assemblyId: assmId,
                    candidateNumber: candNum,
                    candidateName: candName,
                    partyName: party,
                    partySymbol: symbol,
                    dummyCandidates: finalDummy,
                    isActive: true
                },
                update: {
                    assemblyId: assmId,
                    candidateNumber: candNum,
                    candidateName: candName,
                    partyName: party,
                    partySymbol: symbol,
                    dummyCandidates: finalDummy,
                    updatedAt: new Date()
                }
            });
        } else {
            const existing = await prisma.evmConfig.findFirst({ where: { assemblyId: assmId } });
            const finalDummy = dummyStr !== null ? dummyStr : (existing?.dummyCandidates || '[]');

            if (existing) {
                updated = await prisma.evmConfig.update({
                    where: { id: existing.id },
                    data: {
                        candidateNumber: candNum,
                        candidateName: candName,
                        partyName: party,
                        partySymbol: symbol,
                        dummyCandidates: finalDummy,
                        updatedAt: new Date()
                    }
                });
            } else {
                updated = await prisma.evmConfig.create({
                    data: {
                        assemblyId: assmId,
                        candidateNumber: candNum,
                        candidateName: candName,
                        partyName: party,
                        partySymbol: symbol,
                        dummyCandidates: finalDummy,
                        isActive: true
                    }
                });
            }
        }

        if (candId) {
            try {
                await prisma.user.update({
                    where: { id: candId },
                    data: { name: candName }
                });
            } catch { }
        }

        evmConfigCache.clear();
        revalidatePath('/evm');
        return { success: true, config: updated };
    } catch (e: any) {
        console.error('saveEvmConfig error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Check Vote Eligibility
 */
export async function checkVoteEligibility(voterIdentifier: string, candidateId?: number | null, assemblyId?: number | null) {
    try {
        const session = await auth();
        const isLoggedInTeam = !!session?.user;

        if (isLoggedInTeam) {
            return {
                canVote: true,
                remainingVotes: 999,
                totalVoted: 0,
                isTeamMember: true
            };
        }

        if (!voterIdentifier) return { canVote: true, remainingVotes: 2, totalVoted: 0, isTeamMember: false };

        let whereClause: any = {
            voterIdentifier: voterIdentifier.trim(),
            referrerType: { not: 'TEAM_INTERNAL_TEST' }
        };

        if (candidateId) {
            whereClause.evmConfig = { candidateId: parseInt(String(candidateId)) };
        } else if (assemblyId) {
            whereClause.assemblyId = parseInt(String(assemblyId));
        }

        const voteCount = await prisma.evmDemoVote.count({
            where: whereClause
        });

        const remaining = Math.max(0, 2 - voteCount);
        return {
            canVote: remaining > 0,
            remainingVotes: remaining,
            totalVoted: voteCount,
            isTeamMember: false
        };
    } catch (e: any) {
        return { canVote: true, remainingVotes: 2, totalVoted: 0, isTeamMember: false };
    }
}

/**
 * Record Demo Vote
 */
export async function recordDemoVote(data: {
    candidateId?: number | null;
    assemblyId?: number | null;
    votedCandidateNumber: number;
    referrerUserId?: number | null;
    voterIdentifier?: string;
}) {
    try {
        const candNum = parseInt(String(data.votedCandidateNumber));

        let config: any = null;
        if (data.candidateId) {
            config = await prisma.evmConfig.findUnique({
                where: { candidateId: parseInt(String(data.candidateId)) }
            });
        }
        if (!config && data.assemblyId) {
            config = await prisma.evmConfig.findFirst({
                where: { assemblyId: parseInt(String(data.assemblyId)) }
            });
        }

        if (!config) {
            return { success: false, error: 'EVM विन्यास नहीं मिला' };
        }

        if (!config.isActive) {
            return { success: false, error: 'यह ईवीएम डेमो सत्र अभी बंद है।' };
        }

        let refType = 'DIRECT';
        let refUserId = data.referrerUserId ? parseInt(String(data.referrerUserId)) : null;

        if (data.voterIdentifier?.startsWith('TEAM_MEMBER_')) {
            refType = 'TEAM_INTERNAL_TEST';
        } else if (refUserId) {
            try {
                const user = await prisma.user.findUnique({
                    where: { id: refUserId },
                    include: { worker: true }
                });
                if (user) {
                    if (user.role === 'CANDIDATE') refType = 'CANDIDATE';
                    else if (user.role === 'WORKER') {
                        refType = user.worker?.type || 'WORKER';
                    } else if (user.role === 'ELECTION_MANAGER') {
                        refType = 'ELECTION_MANAGER';
                    }
                }
            } catch { }
        }

        const isTarget = candNum === config.candidateNumber;

        await prisma.evmDemoVote.create({
            data: {
                evmConfigId: config.id,
                assemblyId: config.assemblyId || 14,
                votedCandidateNumber: candNum,
                isTargetCandidate: isTarget,
                referrerUserId: refUserId,
                referrerType: refType,
                voterIdentifier: data.voterIdentifier || null
            }
        });

        let remainingVotes = 1;
        if (data.voterIdentifier && !data.voterIdentifier.startsWith('TEAM_MEMBER_')) {
            const count = await prisma.evmDemoVote.count({
                where: {
                    evmConfigId: config.id,
                    voterIdentifier: data.voterIdentifier,
                    referrerType: { not: 'TEAM_INTERNAL_TEST' }
                }
            });
            remainingVotes = Math.max(0, 2 - count);
        }

        evmLeaderboardCache.clear();
        return {
            success: true,
            remainingVotes
        };
    } catch (e: any) {
        console.error('recordDemoVote error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Get EVM Leaderboard for Candidate
 */
export async function getEvmLeaderboard(candidateId?: number | null, assemblyId?: number | null) {
    try {
        const cacheKey = `${candidateId || 'none'}_${assemblyId || 'none'}`;
        const cached = evmLeaderboardCache.get(cacheKey);
        if (cached && Date.now() < cached.expiresAt) {
            return cached.data;
        }

        let config: any = null;
        if (candidateId) {
            config = await prisma.evmConfig.findUnique({
                where: { candidateId: parseInt(String(candidateId)) }
            });
        }
        if (!config && assemblyId) {
            config = await prisma.evmConfig.findFirst({
                where: { assemblyId: parseInt(String(assemblyId)) }
            });
        }

        if (!config) {
            return {
                success: true,
                stats: { totalVotes: 0, targetVotes: 0, otherVotes: 0, workerLeaderboard: [] }
            };
        }

        const totalVotes = await prisma.evmDemoVote.count({
            where: {
                evmConfigId: config.id,
                referrerType: { not: 'TEAM_INTERNAL_TEST' }
            }
        });

        const targetVotes = await prisma.evmDemoVote.count({
            where: {
                evmConfigId: config.id,
                isTargetCandidate: true,
                referrerType: { not: 'TEAM_INTERNAL_TEST' }
            }
        });

        const rawWorkerVotes = await prisma.evmDemoVote.groupBy({
            by: ['referrerUserId', 'referrerType'],
            where: {
                evmConfigId: config.id,
                referrerUserId: { not: null },
                referrerType: { not: 'TEAM_INTERNAL_TEST' }
            },
            _count: {
                id: true
            },
            orderBy: {
                _count: {
                    id: 'desc'
                }
            }
        });

        const userIds = Array.from(new Set(rawWorkerVotes.map((r: any) => r.referrerUserId).filter(Boolean)));
        const users = await prisma.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, role: true, mobile: true, image: true, worker: { select: { type: true } } }
        });
        const userMap = new Map(users.map((u: any) => [u.id, u]));

        const workerLeaderboard = rawWorkerVotes.map((r: any) => {
            const user: any = userMap.get(r.referrerUserId);
            return {
                userId: r.referrerUserId,
                userName: user?.name || 'कार्यकर्ता',
                role: user?.role || r.referrerType,
                workerType: user?.worker?.type || r.referrerType,
                mobile: user?.mobile || '',
                totalVotes: r._count.id
            };
        });

        const finalResult = {
            success: true,
            stats: {
                totalVotes,
                targetVotes,
                otherVotes: totalVotes - targetVotes,
                workerLeaderboard
            }
        };

        // Cache for 15 seconds
        evmLeaderboardCache.set(cacheKey, { data: finalResult, expiresAt: Date.now() + 15000 });

        return finalResult;
    } catch (e: any) {
        console.error('getEvmLeaderboard error:', e);
        return { success: false, error: e.message };
    }
}
