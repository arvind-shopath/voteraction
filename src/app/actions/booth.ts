'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { cookies } from 'next/headers';

const prisma = prismaClient as any;

// 🚀 In-memory caches for booth assignments and coverage
const boothsAssignmentCache = new Map<number, { data: any; expiresAt: number }>();
const boothCoverageCache = new Map<number, { data: any; expiresAt: number }>();

export async function clearBoothCaches() {
    boothsAssignmentCache.clear();
    boothCoverageCache.clear();
}

async function resolveAssemblyId(assemblyIdRaw?: any) {
    const session = await auth();
    const user_s = session?.user as any;
    
    let targetAssemblyId: number | null = null;

    // 1. If explicit assemblyIdRaw was passed and exists in DB
    if (assemblyIdRaw !== undefined && assemblyIdRaw !== null && assemblyIdRaw !== '') {
        const parsed = parseInt(assemblyIdRaw.toString(), 10);
        if (!isNaN(parsed) && parsed > 0) {
            const exists = await prisma.assembly.findUnique({ where: { id: parsed }, select: { id: true } });
            if (exists) {
                targetAssemblyId = parsed;
            }
        }
    }

    // 2. If logged-in user has an assigned assembly (e.g. Candidate)
    if (!targetAssemblyId && user_s?.assemblyId) {
        targetAssemblyId = parseInt(user_s.assemblyId.toString(), 10);
    }

    // 3. Check cookies for selected active assembly
    if (!targetAssemblyId) {
        try {
            const cookieStore = await cookies();
            const activeCookie = cookieStore.get('currentAssemblyId')?.value || cookieStore.get('effectiveAssemblyId')?.value;
            if (activeCookie) {
                const parsed = parseInt(activeCookie, 10);
                if (!isNaN(parsed) && parsed > 0) {
                    const exists = await prisma.assembly.findUnique({ where: { id: parsed }, select: { id: true } });
                    if (exists) targetAssemblyId = parsed;
                }
            }
        } catch {}
    }

    // 4. Fallback: Find first existing assembly in DB
    if (!targetAssemblyId) {
        const firstAsm = await prisma.assembly.findFirst({
            where: { totalVoters: { gt: 0 } },
            select: { id: true },
            orderBy: { id: 'asc' }
        });
        targetAssemblyId = firstAsm ? firstAsm.id : 16;
    }

    return targetAssemblyId;
}

export async function getBooths(assemblyIdRaw?: any) {
    const session = await auth();
    const user_s = session?.user as any;
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);

    const assemKey = assemblyId || 0;
    const now = Date.now();
    let allBooths = (globalThis.__boothsCache && globalThis.__boothsCache[assemKey] && (now - globalThis.__boothsCache[assemKey].timestamp < 300000))
        ? globalThis.__boothsCache[assemKey].data
        : null;

    if (!allBooths) {

    // Resolve candidate party for favourability analysis
    let candidatePartyCode = 'IND';
    let candidatePartyName = 'निर्दलीय (Independent)';
    try {
        if (user_s?.id) {
            const dbUser = await prisma.user.findUnique({
                where: { id: parseInt(user_s.id.toString(), 10) },
                select: {
                    campaign: { select: { party: true } },
                    assembly: { select: { party: true } }
                }
            });
            const partyRaw = dbUser?.campaign?.party || dbUser?.assembly?.party || 'Independent';
            const { normalizeParty } = await import('@/lib/form20-parser');
            const norm = normalizeParty(partyRaw);
            candidatePartyCode = norm.code;
            candidatePartyName = norm.nameHi;
        }
    } catch {}

    const booths = await prisma.booth.findMany({
        where: { assemblyId },
        select: {
            id: true,
            number: true,
            name: true,
            nameHi: true,
            nameEn: true,
            villageNameHi: true,
            villageNameEn: true,
            localityMohallaHi: true,
            localityMohallaEn: true,
            inchargeName: true,
            inchargeMobile: true,
            casteEquation: true,
            status: true,
            historicalResults: true,
            lokSabhaResults: true,
            assemblyId: true
        },
        orderBy: { number: 'asc' }
    });

    const allWorkers = await prisma.worker.findMany({
        where: { assemblyId, deletedAt: null },
        select: { id: true, name: true, mobile: true, type: true, boothId: true, boothIds: true, user: { select: { mobile: true } } }
    });

    // ⚡ Ultra-fast single aggregation query across all booths
    const [statsRows, categoryRows, casteRows]: [any[], any[], any[]] = await Promise.all([
        prisma.$queryRaw`
            SELECT 
                "boothNumber",
                COUNT(*) as total_voters,
                SUM(CASE WHEN "supportStatus" IN ('Support', 'Oppose') OR "updatedByName" IS NOT NULL OR notes IS NOT NULL OR mobile IS NOT NULL THEN 1 ELSE 0 END) as contacted_voters,
                SUM(CASE WHEN "supportStatus" = 'Support' THEN 1 ELSE 0 END) as support_voters
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId}
            GROUP BY "boothNumber"
        `.catch(() => []),
        prisma.$queryRaw`
            SELECT "boothNumber", "casteCategory", COUNT(*) as count
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId} AND "casteCategory" IS NOT NULL AND "casteCategory" != ''
            GROUP BY "boothNumber", "casteCategory"
            ORDER BY "boothNumber" ASC, count DESC
        `.catch(() => []),
        prisma.$queryRaw`
            SELECT "boothNumber", caste, COUNT(*) as count
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId} AND caste IS NOT NULL AND caste != '' AND caste != 'Unknown'
            GROUP BY "boothNumber", caste
            ORDER BY "boothNumber" ASC, count DESC
        `.catch(() => [])
    ]);

    const statsMap: Record<number, { voterCount: number; contactedCount: number; supportCount: number }> = {};
    for (const r of statsRows) {
        statsMap[r.boothNumber] = {
            voterCount: Number(r.total_voters || 0),
            contactedCount: Number(r.contacted_voters || 0),
            supportCount: Number(r.support_voters || 0)
        };
    }

    const catTranslate: Record<string, string> = {
        'General': 'सामान्य', 'GENERAL': 'सामान्य', 'GEN': 'सामान्य', 'सामान्य': 'सामान्य',
        'OBC': 'ओबीसी', 'obc': 'ओबीसी', 'ओबीसी': 'ओबीसी',
        'SC': 'एससी', 'sc': 'एससी', 'एससी': 'एससी',
        'ST': 'एसटी', 'st': 'एसटी', 'एसटी': 'एसटी',
        'Muslim': 'मुस्लिम', 'muslim': 'मुस्लिम', 'मुस्लिम': 'मुस्लिम'
    };

    const topCategoryMap: Record<number, string> = {};
    for (const r of categoryRows) {
        const bn = Number(r.boothNumber);
        if (bn && !topCategoryMap[bn]) {
            const raw = String(r.casteCategory || '').trim();
            topCategoryMap[bn] = catTranslate[raw] || raw;
        }
    }

    const topCasteMap: Record<number, string> = {};
    for (const r of casteRows) {
        const bn = Number(r.boothNumber);
        if (bn && !topCasteMap[bn]) {
            topCasteMap[bn] = r.caste; // First entry per booth is highest count
        }
    }

    const boothsWithStats = booths.map((booth: any) => {
        const s = statsMap[booth.number] || { voterCount: 0, contactedCount: 0, supportCount: 0 };
        const voterCount = s.voterCount;
        const contactedCount = s.contactedCount;
        const coverage = voterCount > 0 ? Math.round((contactedCount / voterCount) * 100) : 0;

        // Ground status tagged by candidate team
        const groundStatus = booth.status || 'Medium';

        // Parse Past Election (Form 20) Results
        let pastResults: any = null;
        let sortedParties: any[] = [];
        let winnerPartyCode = 'OTH';
        let winnerPartyColor = '#64748B';
        let winnerPartyName = 'अज्ञात';
        let winnerCandidate = '';
        let marginVotes = 0;
        let marginPercent = 0;
        let pastTurnoutPercent = 0;
        let pastTotalElectors = 0;
        let pastTotalValidVotes = 0;
        let candidatePartyVotes = 0;
        let candidatePartyPercent = 0;
        let candidatePartyRank = 0;
        let pastFavourability = 'New'; // Strong / Medium / Weak / New

        if (booth.historicalResults) {
            try {
                pastResults = typeof booth.historicalResults === 'string' ? JSON.parse(booth.historicalResults) : booth.historicalResults;
                if (pastResults && Array.isArray(pastResults.parties)) {
                    sortedParties = pastResults.parties; // Already sorted #1, #2, #3...
                    pastTurnoutPercent = pastResults.turnoutPercent || 0;
                    pastTotalElectors = pastResults.totalElectors || 0;
                    pastTotalValidVotes = pastResults.totalValidVotes || 0;

                    if (sortedParties.length > 0) {
                        const top = sortedParties[0];
                        winnerPartyCode = top.partyCode;
                        winnerPartyColor = top.partyColor || '#64748B';
                        winnerPartyName = top.partyNameHi || top.party;
                        winnerCandidate = top.candidate;
                        marginVotes = pastResults.marginVotes || 0;
                        marginPercent = pastResults.marginPercent || 0;

                        // Find candidate party rank and percentage
                        const candParty = sortedParties.find((p: any) => p.partyCode === candidatePartyCode || p.party?.includes(candidatePartyCode));
                        if (candParty) {
                            candidatePartyVotes = candParty.votes;
                            candidatePartyPercent = candParty.percent;
                            candidatePartyRank = candParty.rank;

                            if (candParty.rank === 1 || candParty.percent >= 45) {
                                pastFavourability = 'Strong';
                            } else if (candParty.rank === 2 && candParty.percent >= 30) {
                                pastFavourability = 'Medium';
                            } else {
                                pastFavourability = 'Weak';
                            }
                        } else {
                            pastFavourability = 'Weak';
                        }
                    }
                }
            } catch {}
        }

        // Parse Lok Sabha 2024 Election Results
        let lokSabhaResults: any = null;
        let lokSabhaParties: any[] = [];
        let lokSabhaTotalValidVotes = 0;
        let lokSabhaWinnerParty = '';
        let lokSabhaWinnerPartyCode = '';
        let lokSabhaWinnerPartyColor = '#64748B';
        let lokSabhaMarginVotes = 0;
        let lokSabhaMarginPercent = 0;

        if (booth.lokSabhaResults) {
            try {
                lokSabhaResults = typeof booth.lokSabhaResults === 'string' ? JSON.parse(booth.lokSabhaResults) : booth.lokSabhaResults;
                if (lokSabhaResults && Array.isArray(lokSabhaResults.parties)) {
                    lokSabhaParties = lokSabhaResults.parties;
                    lokSabhaTotalValidVotes = lokSabhaResults.totalValidVotes || 0;
                    lokSabhaWinnerParty = lokSabhaResults.winnerParty || '';
                    lokSabhaWinnerPartyCode = lokSabhaResults.winnerPartyCode || '';
                    lokSabhaWinnerPartyColor = lokSabhaResults.winnerPartyColor || '#64748B';
                    lokSabhaMarginVotes = lokSabhaResults.marginVotes || 0;
                    lokSabhaMarginPercent = lokSabhaResults.marginPercent || 0;
                }
            } catch {}
        }

        const boothWorkers = allWorkers.filter((w: any) => {
            if (w.boothId === booth.id) return true;
            if (w.boothIds) {
                try {
                    const ids = JSON.parse(w.boothIds).map(String);
                    if (ids.includes(booth.id.toString()) || ids.includes(booth.number.toString())) return true;
                } catch { }
            }
            return false;
        });

        const bm = boothWorkers.find((w: any) => w.type === 'BOOTH_MANAGER' || w.type === 'BOOTH');
        const boothManagerName = bm?.name || booth.inchargeName || null;
        const boothManagerMobile = bm?.mobile || bm?.user?.mobile || booth.inchargeMobile || null;
        const pannaWorkers = boothWorkers.filter((w: any) => w.type === 'PANNA_PRAMUKH' || w.type === 'PANNA');
        const pannaCount = pannaWorkers.length;

        const displayLocation = booth.villageNameHi || booth.localityMohallaHi || booth.area || booth.villageNameEn || booth.nameHi || booth.name || null;

        return {
            ...booth,
            boothManagerName,
            boothManagerMobile,
            pannaCount,
            pannaWorkers,
            totalVoters: voterCount,
            contactedCount,
            coveragePercent: coverage,
            janSamparkPercent: coverage,
            status: groundStatus, // Ground Assessment
            dominantCategory: topCategoryMap[booth.number] || 'ओबीसी',
            dominantCaste: booth.casteEquation || topCasteMap[booth.number] || 'सामान्य',
            isAssigned: Boolean(boothManagerName),
            displayLocation,
            // Past Result & Analysis
            pastResults,
            sortedParties,
            winnerPartyCode,
            winnerPartyColor,
            winnerPartyName,
            winnerCandidate,
            marginVotes,
            marginPercent,
            pastTurnoutPercent,
            pastTotalElectors,
            pastTotalValidVotes,
            candidatePartyCode,
            candidatePartyName,
            candidatePartyVotes,
            candidatePartyPercent,
            candidatePartyRank,
            pastFavourability,
            // Lok Sabha 2024 Result & Analysis
            lokSabhaResults,
            lokSabhaParties,
            lokSabhaTotalValidVotes,
            lokSabhaWinnerParty,
            lokSabhaWinnerPartyCode,
            lokSabhaWinnerPartyColor,
            lokSabhaMarginVotes,
            lokSabhaMarginPercent
        };
    });

        if (!globalThis.__boothsCache) globalThis.__boothsCache = {};
        globalThis.__boothsCache[assemKey] = { timestamp: now, data: boothsWithStats };
        allBooths = boothsWithStats;
    }

    // If logged-in user is a WORKER (Booth Incharge, Panna Pramukh, Polling Station Incharge, etc.), scope to assigned booths
    const isWorker = user_s?.role === 'WORKER' || user_s?.mobile === '0000000005';
    if (isWorker && (user_s?.id || user_s?.mobile)) {
        let assignedBoothIds: (number | string)[] = [];
        try {
            const workerRecord = await prisma.worker.findFirst({
                where: {
                    OR: [
                        ...(user_s?.id ? [{ userId: parseInt(user_s.id.toString(), 10) }] : []),
                        ...(user_s?.mobile ? [{ mobile: user_s.mobile }] : []),
                        { mobile: '0000000005' },
                        { id: 16 }
                    ]
                },
                select: { boothId: true, boothIds: true, type: true, pollingStationName: true }
            });
            if (workerRecord) {
                if (workerRecord.boothId) assignedBoothIds.push(workerRecord.boothId);
                if (workerRecord.boothIds) {
                    try {
                        const parsed = JSON.parse(workerRecord.boothIds);
                        if (Array.isArray(parsed)) assignedBoothIds.push(...parsed);
                    } catch {}
                }

                // If POLLING_STATION_INCHARGE, find all booths belonging to their polling station
                if ((workerRecord.type === 'POLLING_STATION_INCHARGE' || user_s?.mobile === '0000000005') && (workerRecord.pollingStationName || user_s?.mobile === '0000000005')) {
                    const targetStationName = workerRecord.pollingStationName || 'प्राथमिक विद्यालय सीतापुर';
                    const normWorkerStation = targetStationName.trim().toLowerCase();
                    const stationBooths = allBooths.filter((b: any) => {
                        const rawStationName = (b.nameHi || b.name || '').replace(/\s*[\(\[].*?[\)\]]/g, '').trim().toLowerCase();
                        return rawStationName.includes(normWorkerStation) || normWorkerStation.includes(rawStationName);
                    });
                    if (stationBooths.length > 0) {
                        assignedBoothIds.push(...stationBooths.map((b: any) => b.id));
                    }
                }
            }
        } catch {}

        if (assignedBoothIds.length > 0) {
            const assignedSet = new Set(assignedBoothIds.map(String));
            return allBooths.filter((b: any) =>
                assignedSet.has(String(b.id)) || assignedSet.has(String(b.number))
            );
        }
    }

    return allBooths;
}

export async function createBooth(data: {
    number: number,
    name?: string,
    area?: string,
    inchargeName?: string,
    inchargeMobile?: string,
    assemblyId: number,
    workerId?: number
}) {
    try {
        const { workerId, ...boothData } = data;
        const booth = await prisma.booth.create({ data: boothData });
        if (workerId) {
            await prisma.worker.update({
                where: { id: workerId },
                data: { boothId: booth.id, type: 'BOOTH_MANAGER' }
            });
        }
        revalidatePath('/booths');
        return { success: true, booth };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function updateBooth(id: number, data: {
    name?: string,
    area?: string,
    inchargeName?: string,
    inchargeMobile?: string,
    workerId?: number
}) {
    try {
        const { workerId, ...boothData } = data;
        const booth = await prisma.booth.update({
            where: { id },
            data: boothData
        });

        if (workerId) {
            await prisma.worker.update({
                where: { id: workerId },
                data: { boothId: id, type: 'BOOTH_MANAGER' }
            });
        }

        revalidatePath('/booths');
        return { success: true, booth };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function getBoothsWithAssignment(assemblyIdRaw?: any) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);
    if (assemblyId) {
        const cached = boothsAssignmentCache.get(assemblyId);
        if (cached && Date.now() < cached.expiresAt) {
            return cached.data;
        }
    }

    const booths = await prisma.booth.findMany({
        where: { assemblyId },
        select: {
            id: true,
            number: true,
            name: true,
            nameHi: true,
            villageNameHi: true,
            localityMohallaHi: true
        },
        orderBy: { number: 'asc' }
    });

    const allManagers = await prisma.worker.findMany({
        where: { assemblyId, type: 'BOOTH_MANAGER', deletedAt: null },
        select: { id: true, name: true, boothId: true, boothIds: true }
    });

    const result = booths.map((b: any) => {
        const assignedManager = allManagers.find((m: any) => {
            if (m.boothId === b.id) return true;
            if (m.boothIds) {
                try {
                    const ids = JSON.parse(m.boothIds).map(String);
                    return ids.includes(b.id.toString()) || ids.includes(b.number.toString());
                } catch { }
            }
            return false;
        });

        return {
            ...b,
            workers: assignedManager ? [{ id: assignedManager.id, name: assignedManager.name }] : []
        };
    });

    if (assemblyId) {
        boothsAssignmentCache.set(assemblyId, { data: result, expiresAt: Date.now() + 30000 });
    }
    return result;
}

export async function getBoothCoverageStats(assemblyIdRaw?: any) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);
    if (assemblyId) {
        const cached = boothCoverageCache.get(assemblyId);
        if (cached && Date.now() < cached.expiresAt) {
            return cached.data;
        }
    }

    const totalBooths = await prisma.booth.count({ where: { assemblyId } });
    const allManagers = await prisma.worker.findMany({
        where: {
            assemblyId,
            type: 'BOOTH_MANAGER',
            deletedAt: null
        },
        select: { boothId: true, boothIds: true }
    });

    const assignedSet = new Set<string>();
    allManagers.forEach((m: any) => {
        if (m.boothId) assignedSet.add(m.boothId.toString());
        if (m.boothIds) {
            try {
                const ids = JSON.parse(m.boothIds);
                if (Array.isArray(ids)) {
                    ids.forEach((id: any) => assignedSet.add(id.toString()));
                }
            } catch { }
        }
    });

    const assignedCount = assignedSet.size;
    const result = {
        total: totalBooths,
        assigned: assignedCount,
        unassigned: Math.max(0, totalBooths - assignedCount),
        percent: totalBooths > 0 ? Math.round((assignedCount / totalBooths) * 100) : 0
    };

    if (assemblyId) {
        boothCoverageCache.set(assemblyId, { data: result, expiresAt: Date.now() + 30000 });
    }
    return result;
}

export async function deleteBooth(id: number) {
    try {
        await prisma.booth.delete({ where: { id } });
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function getBoothMapSummary(assemblyId: number, boothNumber: number) {
    try {
        const booth = await prisma.booth.findFirst({
            where: { assemblyId, number: boothNumber },
            include: {
                workers: {
                    select: { id: true, name: true, mobile: true, type: true }
                }
            }
        });
        if (!booth) return null;

        const voterCount = await prisma.voter.count({
            where: { assemblyId, boothNumber }
        });

        let vs2022: any = null;
        if (booth.historicalResults) {
            try {
                vs2022 = typeof booth.historicalResults === 'string' ? JSON.parse(booth.historicalResults) : booth.historicalResults;
            } catch {}
        }

        let ls2024: any = null;
        if (booth.lokSabhaResults) {
            try {
                ls2024 = typeof booth.lokSabhaResults === 'string' ? JSON.parse(booth.lokSabhaResults) : booth.lokSabhaResults;
            } catch {}
        }

        let castes: Record<string, number> = {};
        if (booth.casteEquation) {
            try {
                castes = typeof booth.casteEquation === 'string' ? JSON.parse(booth.casteEquation) : booth.casteEquation;
            } catch {}
        }

        return {
            id: booth.id,
            number: booth.number,
            name: booth.nameHi || booth.name,
            nameEn: booth.nameEn || '',
            village: booth.villageNameHi || booth.localityMohallaHi || '',
            totalVoters: voterCount || booth.totalVoters || 0,
            inchargeName: booth.inchargeName,
            inchargeMobile: booth.inchargeMobile,
            workers: booth.workers || [],
            vs2022,
            ls2024,
            topCastes: Object.entries(castes).sort((a, b) => b[1] - a[1]).slice(0, 4)
        };
    } catch (e: any) {
        console.error('getBoothMapSummary error:', e);
        return null;
    }
}

/**
 * 🏛️ Fetch booth name in Hindi for voter slip
 */
export async function getBoothName(assemblyId: number, boothNumber: number): Promise<string> {
    try {
        if (!assemblyId || !boothNumber) return '';
        const b = await prisma.booth.findFirst({
            where: { assemblyId, number: boothNumber },
            select: { nameHi: true, name: true }
        });
        return b?.nameHi || b?.name || `बूथ #${boothNumber}`;
    } catch {
        return `बूथ #${boothNumber}`;
    }
}

