'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import wardMohallasData from '@/data/ward-mohallas.json';

const prisma = prismaClient as any;

// In-memory short TTL cache to make mobile page navigation ultra-fast (< 5ms)
const coverageCache = new Map<string, { data: any, timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes in-memory cache for ultra-fast loads

function cleanVillageName(v: string | null | undefined): string {
    if (!v) return 'अन्य';
    let cleaned = v.trim().replace(/^[0-9०-९]+[-.\s/]+\s*/, '').trim();
    if (cleaned.includes('धकमुबारक मोहिउद्दीन')) {
        cleaned = 'चकमुबारक मोहिउद्दीन उर्फ जंजीरपुर';
    }
    return cleaned || 'अन्य';
}

async function resolveAssemblyId(assemblyIdRaw?: any): Promise<number> {
    const session = await auth();
    const user_s = session?.user as any;
    
    let targetAssemblyId: number | null = null;
    if (assemblyIdRaw !== undefined && assemblyIdRaw !== null && assemblyIdRaw !== '') {
        const parsed = parseInt(assemblyIdRaw.toString(), 10);
        if (!isNaN(parsed) && parsed > 0) targetAssemblyId = parsed;
    }

    if (user_s?.assemblyId) {
        const userAsm = parseInt(user_s.assemblyId.toString(), 10);
        if (!targetAssemblyId || ['CANDIDATE', 'ELECTION_MANAGER', 'WORKER'].includes(user_s.role)) {
            targetAssemblyId = userAsm;
        }
    }

    if (!targetAssemblyId) {
        const firstAsm = await prisma.assembly.findFirst();
        targetAssemblyId = firstAsm ? firstAsm.id : 14;
    }

    return targetAssemblyId;
}

async function getCandidatePartyCode(assemblyId: number): Promise<string> {
    const asm = await prisma.assembly.findUnique({
        where: { id: assemblyId },
        select: { party: true }
    });
    const party = asm?.party || '';
    if (party.includes('BJP') || party.includes('भाजपा') || party.includes('भारतीय जनता')) return 'BJP';
    if (party.includes('SP') || party.includes('सपा') || party.includes('समाजवादी')) return 'SP';
    if (party.includes('BSP') || party.includes('बसपा') || party.includes('बहुजन')) return 'BSP';
    if (party.includes('INC') || party.includes('कांग्रेस')) return 'INC';
    if (party.includes('AAP') || party.includes('आप')) return 'AAP';
    return 'SP'; // Default SP
}

export async function getJansamparkSupportStats(assemblyIdRaw?: any) {
    const coverage = await getVillageCoverageData(assemblyIdRaw);
    const stats: Record<string, { positive: number, neutral: number, negative: number }> = {};
    for (const v of coverage) {
        stats[v.village] = {
            positive: v.support.positive,
            neutral: v.support.neutral,
            negative: v.support.negative
        };
    }
    return stats;
}

export async function getJansamparkRoutes(assemblyIdRaw?: any, onlyUnmarked?: boolean) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);
    const where: any = { assemblyId };
    if (onlyUnmarked !== undefined) {
        if (onlyUnmarked) {
            where.OR = [
                { posterStatus: null },
                { posterStatus: '' }
            ];
        } else {
            where.posterStatus = { not: null };
        }
    }

    return await prisma.jansamparkRoute.findMany({
        where,
        include: {
            visits: {
                orderBy: { id: 'asc' }
            },
            posterUser: {
                select: { name: true, email: true }
            }
        },
        orderBy: { date: 'desc' }
    });
}

export async function createWorkerJanSampark(data: {
    personName: string,
    mobile?: string,
    village?: string,
    description?: string,
    imageUrl?: string,
    atmosphere?: string,
    workerId: number,
    assemblyId: number,
    voterId?: number
}) {
    await prisma.workerJanSampark.create({ data });

    if (data.voterId && data.mobile) {
        await prisma.voter.update({
            where: { id: data.voterId },
            data: { mobile: data.mobile }
        });
    }

    // Add Points: 20 per jansampark
    const { addWorkerPoints } = await import('./worker');
    await addWorkerPoints(data.workerId, 'JANSAMPARK', 20, `Public Relations with ${data.personName}`, true);

    coverageCache.clear();
    revalidatePath('/jansampark');
    revalidatePath('/dashboard');
    return { success: true };
}

export async function getWorkerJanSamparks(filters: {
    workerId?: number,
    assemblyId?: number,
    boothId?: number
}) {
    const where: any = {};
    if (filters.workerId) where.workerId = filters.workerId;
    if (filters.assemblyId) where.assemblyId = filters.assemblyId;

    return await prisma.workerJanSampark.findMany({
        where,
        include: {
            worker: true
        },
        orderBy: { createdAt: 'desc' }
    });
}

export async function createJansamparkRoute(data: {
    date: Date | string,
    assemblyId?: any,
    visits: {
        village: string,
        time?: string,
        atmosphere?: string,
        notes?: string
    }[]
}) {
    const assemblyId = await resolveAssemblyId(data.assemblyId);
    if (!assemblyId) {
        throw new Error('विधानसभा आईडी उपलब्ध नहीं है');
    }

    const route = await prisma.jansamparkRoute.create({
        data: {
            date: new Date(data.date),
            assemblyId,
            visits: {
                create: (data.visits || []).map(v => ({
                    village: v.village?.trim() || '',
                    time: v.time || '10:00',
                    atmosphere: v.atmosphere || 'Neutral',
                    notes: v.notes || ''
                }))
            }
        },
        include: {
            visits: true
        }
    });
    coverageCache.clear();
    revalidatePath('/jansampark');
    revalidatePath('/dashboard');
    return { success: true, route };
}

export async function deleteJansamparkRoute(id: number) {
    await prisma.jansamparkVisit.deleteMany({ where: { routeId: id } });
    await prisma.jansamparkRoute.delete({ where: { id } });
    coverageCache.clear();
    revalidatePath('/jansampark');
}

export async function updateJansamparkRoute(id: number, data: {
    date: Date,
    visits: {
        village: string,
        time?: string,
        atmosphere?: string,
        notes?: string
    }[]
}) {
    await prisma.jansamparkVisit.deleteMany({ where: { routeId: id } });

    await prisma.jansamparkRoute.update({
        where: { id },
        data: {
            date: data.date,
            visits: {
                create: data.visits.map(v => ({
                    village: v.village,
                    time: v.time,
                    atmosphere: v.atmosphere,
                    notes: v.notes
                }))
            }
        }
    });

    coverageCache.clear();
    revalidatePath('/jansampark');
    revalidatePath('/dashboard');
    return { success: true };
}

export async function markPosterMade(routeId: number, userId: number) {
    await prisma.jansamparkRoute.update({
        where: { id: routeId },
        data: {
            posterMade: true,
            posterMadeAt: new Date(),
            posterMadeBy: userId,
            posterStatus: 'MADE'
        }
    });
    revalidatePath('/social/content');
    revalidatePath('/jansampark');
    return { success: true };
}

export async function markPosterNotNeeded(routeId: number, userId: number) {
    await prisma.jansamparkRoute.update({
        where: { id: routeId },
        data: {
            posterNotNeeded: true,
            posterMadeAt: new Date(),
            posterMadeBy: userId,
            posterStatus: 'NOT_NEEDED'
        }
    });
    revalidatePath('/social/content');
    revalidatePath('/jansampark');
    return { success: true };
}

export async function updateJansamparkVisit(visitId: number, data: { atmosphere?: string, notes?: string }) {
    await prisma.jansamparkVisit.update({
        where: { id: visitId },
        data
    });
    coverageCache.clear();
    revalidatePath('/jansampark');
    return { success: true };
}

export async function getVillageCoverageData(assemblyIdRaw?: any, boothNumber?: number | number[]) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);

    // Auto-detect boothNumber for BOOTH_MANAGER if not provided
    if (boothNumber === undefined || boothNumber === null) {
        try {
            const session = await auth();
            const user_s = session?.user as any;
            if (user_s?.role === 'WORKER' && user_s?.workerType === 'BOOTH_MANAGER' && user_s?.boothNumber) {
                boothNumber = Number(user_s.boothNumber);
            }
        } catch {}
    }

    let boothFilterSql = '';
    let cacheBoothKey = 'all';
    if (Array.isArray(boothNumber) && boothNumber.length > 0) {
        boothFilterSql = `AND "boothNumber" IN (${boothNumber.join(',')})`;
        cacheBoothKey = boothNumber.join('-');
    } else if (typeof boothNumber === 'number' && boothNumber > 0) {
        boothFilterSql = `AND "boothNumber" = ${boothNumber}`;
        cacheBoothKey = boothNumber.toString();
    }
    const cacheKey = `village_coverage_${assemblyId}_${cacheBoothKey}`;
    const cached = coverageCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
        return cached.data;
    }

    // 1. Get candidate party for this assembly
    const candidatePartyCode = await getCandidatePartyCode(assemblyId);

    // 2. Fetch Booth historical election results (Form 20) for this assembly
    const boothStats: Record<number, { support: number, against: number, neutral: number, total: number }> = {};
    const boothWhere: any = { assemblyId };
    if (Array.isArray(boothNumber) && boothNumber.length > 0) {
        boothWhere.number = { in: boothNumber };
    } else if (typeof boothNumber === 'number' && boothNumber > 0) {
        boothWhere.number = boothNumber;
    }

    const booths = await prisma.booth.findMany({
        where: boothWhere,
        select: {
            number: true,
            totalVoters: true,
            historicalResults: true,
        }
    });

    for (const b of booths) {
        if (b.historicalResults) {
            try {
                const hist = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                const parties = hist.parties || [];
                let candVotes = 0;
                let oppVotes = 0;
                for (const p of parties) {
                    const pCode = p.partyCode || p.party || '';
                    const pVotes = Number(p.votes) || 0;
                    if (pCode === candidatePartyCode || (p.partyNameHi && p.partyNameHi.includes(candidatePartyCode))) {
                        candVotes += pVotes;
                    } else if (['BJP', 'SP', 'BSP', 'INC', 'AAP'].includes(pCode) && pCode !== candidatePartyCode) {
                        oppVotes += pVotes;
                    }
                }
                const validVotes = Number(hist.totalValidVotes) || Number(hist.totalVotes) || (candVotes + oppVotes);
                const neutralVotes = Math.max(0, validVotes - candVotes - oppVotes);
                boothStats[b.number] = {
                    support: candVotes,
                    against: oppVotes,
                    neutral: neutralVotes,
                    total: validVotes
                };
            } catch (e) {
                // Ignore parse errors
            }
        }
    }

    // 3. Fast SQL Raw Grouped Aggregation query (Sub-15ms execution directly in DB)
    const [rawVoterGroups, rawCasteGroups] = await Promise.all([
        prisma.$queryRawUnsafe(`
            SELECT 
                "village", 
                "boothNumber", 
                "supportStatus", 
                COUNT(*)::int as cnt
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId} ${boothFilterSql}
            GROUP BY "village", "boothNumber", "supportStatus"
        `),
        prisma.$queryRawUnsafe(`
            SELECT 
                "village", 
                "caste", 
                COUNT(*)::int as cnt
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId} ${boothFilterSql} AND "caste" IS NOT NULL AND "caste" != ''
            GROUP BY "village", "caste"
        `)
    ]) as [any[], any[]];

    // Build caste map per village
    const casteMap: Record<string, Record<string, number>> = {};
    for (const row of rawCasteGroups) {
        const vName = cleanVillageName(row.village);
        const caste = (row.caste || '').trim();
        const cnt = Number(row.cnt);
        if (!caste || caste === 'अज्ञात' || caste === 'अन्य') continue;
        if (!casteMap[vName]) casteMap[vName] = {};
        casteMap[vName][caste] = (casteMap[vName][caste] || 0) + cnt;
    }

    // 4. Build normalized village map
    const villageData: Record<string, {
        village: string,
        booths: Set<number>,
        totalVoters: number,
        explicitSupport: number,
        explicitAgainst: number,
        explicitNeutral: number,
        hasExplicit: boolean,
        jansamparkDone: boolean,
        lastVisit: Date | null,
        atmosphere: string | null
    }> = {};

    for (const row of rawVoterGroups) {
        const count = Number(row.cnt);
        const village = cleanVillageName(row.village);
        const boothNum = row.boothNumber ? Number(row.boothNumber) : null;
        const status = row.supportStatus || 'Neutral';

        if (!villageData[village]) {
            villageData[village] = {
                village,
                booths: new Set<number>(),
                totalVoters: 0,
                explicitSupport: 0,
                explicitAgainst: 0,
                explicitNeutral: 0,
                hasExplicit: false,
                jansamparkDone: false,
                lastVisit: null,
                atmosphere: null
            };
        }

        villageData[village].totalVoters += count;
        if (boothNum) {
            villageData[village].booths.add(boothNum);
        }

        if (status === 'Support') {
            villageData[village].explicitSupport += count;
            villageData[village].hasExplicit = true;
        } else if (status === 'Against') {
            villageData[village].explicitAgainst += count;
            villageData[village].hasExplicit = true;
        } else {
            villageData[village].explicitNeutral += count;
        }
    }

    // 5. Fetch Jansampark visit history
    const routes = await prisma.jansamparkRoute.findMany({
        where: { assemblyId },
        include: {
            visits: true
        }
    });

    for (const route of routes) {
        for (const visit of route.visits) {
            const vName = cleanVillageName(visit.village);
            if (villageData[vName]) {
                villageData[vName].jansamparkDone = true;
                const rDate = new Date(route.date);
                if (!villageData[vName].lastVisit || rDate > villageData[vName].lastVisit!) {
                    villageData[vName].lastVisit = rDate;
                    villageData[vName].atmosphere = visit.atmosphere || null;
                }
            }
        }
    }

    // 6. Compute exact Form 20 election results and ground support
    const results = Object.values(villageData).map(v => {
        const boothList = Array.from(v.booths).sort((a, b) => a - b);
        let bPos = 0; // Candidate votes (e.g. BJP)
        let bNeg = 0; // Opposition votes (e.g. SP)
        let bNeu = 0; // Others / Neutral
        let bTotalValid = 0;

        for (const bNum of boothList) {
            if (boothStats[bNum]) {
                bPos += boothStats[bNum].support;
                bNeg += boothStats[bNum].against;
                bNeu += boothStats[bNum].neutral;
                bTotalValid += (boothStats[bNum].support + boothStats[bNum].against + boothStats[bNum].neutral);
            }
        }

        let pos = bPos;
        let neg = bNeg;
        let neu = bNeu;

        if (v.hasExplicit) {
            pos = v.explicitSupport;
            neg = v.explicitAgainst;
            neu = v.explicitNeutral;
        }

        const totalVotesCounted = pos + neg + neu;
        const supportPercent = totalVotesCounted > 0 ? Math.round((pos / totalVotesCounted) * 100) : 0;

        // Top 3-4 castes for this village with count and percent
        const topCastes = casteMap[v.village]
            ? Object.entries(casteMap[v.village])
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 4)
                .map(c => ({
                    name: c.name,
                    count: c.count,
                    percent: v.totalVoters > 0 ? Math.round((c.count / v.totalVoters) * 100) : 0
                }))
            : [];

        return {
            village: v.village,
            booths: boothList,
            totalVoters: v.totalVoters,
            support: {
                positive: pos,
                neutral: neu,
                negative: neg
            },
            supportPercent,
            form20Votes: {
                candidateVotes: bPos,
                opponentVotes: bNeg,
                otherVotes: bNeu,
                totalValidVotes: bTotalValid
            },
            topCastes,
            jansamparkDone: v.jansamparkDone,
            lastVisit: v.lastVisit,
            atmosphere: v.atmosphere
        };
    });

    // Sort by largest villages (most voters) first by default
    results.sort((a, b) => (b.totalVoters || 0) - (a.totalVoters || 0));

    // Cache the processed data
    coverageCache.set(cacheKey, { data: results, timestamp: Date.now() });

    return results;
}

export async function renameVillage(assemblyIdRaw: any, oldName: string, newName: string) {
    try {
        const assemblyId = await resolveAssemblyId(assemblyIdRaw);
        if (!oldName || !newName || !newName.trim()) {
            return { success: false, message: 'अमान्य नाम' };
        }
        const cleanOld = oldName.trim();
        const cleanNew = newName.trim();

        // Update all voters matching the village in this assembly
        const res = await prisma.voter.updateMany({
            where: {
                assemblyId,
                OR: [
                    { village: cleanOld },
                    { villageHi: cleanOld },
                    { villageEn: cleanOld }
                ]
            },
            data: {
                village: cleanNew,
                villageHi: cleanNew,
                villageEn: cleanNew
            }
        });

        // Also update Booth table's villageNameHi / villageNameEn if present
        try {
            await prisma.booth.updateMany({
                where: {
                    assemblyId,
                    OR: [
                        { villageNameHi: cleanOld },
                        { villageNameEn: cleanOld }
                    ]
                },
                data: {
                    villageNameHi: cleanNew,
                    villageNameEn: cleanNew
                }
            });
        } catch (e) {}

        // Log data change
        try {
            const { logDataChange } = await import('@/lib/data-logger');
            await logDataChange({
                assemblyId,
                action: 'VILLAGE_RENAME',
                changeType: 'VILLAGE_RENAME',
                tableName: 'Voter',
                details: `गांव/वार्ड का नाम बदला: '${cleanOld}' ➡️ '${cleanNew}' (${res.count} मतदाता प्रभावित)`,
                oldValue: cleanOld,
                newValue: cleanNew
            });
        } catch (e) {}

        // Invalidate caches
        coverageCache.clear();
        try {
            revalidatePath('/jansampark');
            revalidatePath('/voters');
            revalidatePath('/dashboard');
            revalidatePath('/booths');
            revalidatePath('/admin/logs');
        } catch (e) {}

        return { success: true, count: res.count };
    } catch (err: any) {
        console.error('renameVillage error:', err);
        return { success: false, message: err.message || 'नाम बदलने में त्रुटि हुई' };
    }
}
