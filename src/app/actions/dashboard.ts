'use server';
/* 🔒 LOCKED BY USER */

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
const prisma = prismaClient as any;

// Fast In-Memory TTL Cache for Dashboard & Analytics
const memoryCache = new Map<string, { data: any, expiresAt: number }>();

export async function clearDashboardCache(assemblyId?: number) {
    if (assemblyId) {
        for (const key of memoryCache.keys()) {
            if (key.includes(`_${assemblyId}_`) || key.endsWith(`_${assemblyId}`)) {
                memoryCache.delete(key);
            }
        }
    } else {
        memoryCache.clear();
    }
}

function getFromCache(key: string) {
    const item = memoryCache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
        memoryCache.delete(key);
        return null;
    }
    return item.data;
}

function setInCache(key: string, data: any, ttlMs: number = 30000) {
    if (memoryCache.size > 200) {
        const firstKey = memoryCache.keys().next().value;
        if (firstKey) memoryCache.delete(firstKey);
    }
    memoryCache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

export async function getBoothSentimentAnalytics(assemblyId: number) {
    const cacheKey = `sentiment_${assemblyId}`;
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    // 1. Fetch assembly party
    const assembly = await prisma.assembly.findUnique({
        where: { id: assemblyId },
        select: { party: true }
    });
    let candPartyCode = 'SP';
    if (assembly?.party) {
        const { normalizeParty } = await import('@/lib/form20-parser');
        candPartyCode = normalizeParty(assembly.party).code;
    }

    // 2. Fetch all booths with historicalResults
    const booths = await prisma.booth.findMany({
        where: { assemblyId },
        select: { number: true, historicalResults: true },
        orderBy: { number: 'asc' }
    });

    // 3. Fetch voter support aggregations
    const rows: any[] = await prisma.$queryRaw`
        SELECT 
            "boothNumber", 
            "supportStatus", 
            COUNT(*)::int as count
        FROM "Voter"
        WHERE "assemblyId" = ${assemblyId} AND "boothNumber" IS NOT NULL
        GROUP BY "boothNumber", "supportStatus"
    `.catch(() => []);

    const voterStats: Record<number, { support: number, neutral: number, oppose: number }> = {};
    rows.forEach((r: any) => {
        const bn = Number(r.boothNumber);
        if (!bn) return;
        if (!voterStats[bn]) {
            voterStats[bn] = { support: 0, neutral: 0, oppose: 0 };
        }
        const count = Number(r.count) || 0;
        const status = r.supportStatus || 'Neutral';
        if (status === 'Support') voterStats[bn].support += count;
        else if (status === 'Oppose') voterStats[bn].oppose += count;
        else voterStats[bn].neutral += count;
    });

    const res = booths.map((b: any) => {
        const bn = b.number;
        let supportPercent = 0;
        let rank = 99;
        let hasHist = false;

        if (b.historicalResults) {
            try {
                const parsed = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                const cParty = parsed?.parties?.find((p: any) => 
                    p.partyCode === candPartyCode || 
                    p.party?.toLowerCase().includes(candPartyCode.toLowerCase()) || 
                    (candPartyCode === 'SP' && (p.partyCode === 'SP' || p.party?.includes('Samajwadi') || p.party?.includes('सपा') || p.party?.includes('समाजवादी'))) ||
                    (candPartyCode === 'BJP' && (p.partyCode === 'BJP' || p.party?.includes('Bharatiya') || p.party?.includes('भाजपा') || p.party?.includes('भारतीय'))) ||
                    (candPartyCode === 'BSP' && (p.partyCode === 'BSP' || p.party?.includes('Bahujan') || p.party?.includes('बसपा') || p.party?.includes('बहुजन'))) ||
                    (candPartyCode === 'INC' && (p.partyCode === 'INC' || p.party?.includes('Congress') || p.party?.includes('कांग्रेस'))) ||
                    (candPartyCode === 'AAP' && (p.partyCode === 'AAP' || p.party?.includes('Aam') || p.party?.includes('आप')))
                );
                if (cParty) {
                    supportPercent = Math.round(cParty.percent);
                    rank = cParty.rank;
                    hasHist = true;
                } else if (parsed?.parties && parsed.parties.length > 0) {
                    // Candidate party not in historical results for this booth
                    supportPercent = 0;
                    rank = 99;
                    hasHist = true;
                }
            } catch {}
        }

        const vs = voterStats[bn];
        const totalSurveys = vs ? (vs.support + vs.neutral + vs.oppose) : 0;
        let finalSupport = supportPercent;
        if (totalSurveys >= 5) {
            const surveySupportPct = Math.round((vs.support / totalSurveys) * 100);
            finalSupport = Math.round(hasHist ? (supportPercent * 0.5 + surveySupportPct * 0.5) : surveySupportPct);
        }

        let status = 'critical';
        let dominant = 'Oppose';

        if (!hasHist && totalSurveys === 0) {
            status = 'new';
            dominant = 'Neutral';
        } else if (rank === 1 || finalSupport >= 45) {
            status = 'ready';
            dominant = 'Support';
        } else if ((rank === 2 && finalSupport >= 30) || (finalSupport >= 30 && finalSupport < 45)) {
            status = 'attention';
            dominant = 'Neutral';
        } else {
            status = 'critical';
            dominant = 'Oppose';
        }

        return {
            boothNumber: bn,
            support: finalSupport,
            neutral: Math.max(0, 100 - finalSupport),
            oppose: Math.max(0, 100 - finalSupport),
            status,
            dominant
        };
    }).sort((a: any, b: any) => a.boothNumber - b.boothNumber);

    setInCache(cacheKey, res, 45000);
    return res;
}

export async function getCasteAnalytics(assemblyId: number) {
    const cacheKey = `caste_${assemblyId}`;
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    // 1. Check if Assembly has custom configured casteEquation benchmarks saved by Super Admin / Assembly Manager
    try {
        const assembly = await prisma.assembly.findUnique({
            where: { id: assemblyId },
            select: { casteEquation: true, totalVoters: true }
        });

        if (assembly?.casteEquation) {
            const raw = typeof assembly.casteEquation === 'string' ? JSON.parse(assembly.casteEquation) : assembly.casteEquation;
            if (raw && typeof raw === 'object') {
                let list: any[] = [];
                if (raw.benchmarks && typeof raw.benchmarks === 'object') {
                    list = Object.entries(raw.benchmarks).map(([name, val]: [string, any]) => {
                        const cnt = val.count !== undefined ? Number(val.count) : (val.targetCount !== undefined ? Number(val.targetCount) : 0);
                        const pct = val.percent !== undefined ? Number(val.percent) : (val.targetPercent !== undefined ? Number(val.targetPercent) : 0);
                        return {
                            name: name || 'वर्ग',
                            count: cnt,
                            percent: pct,
                            category: val.category || 'General'
                        };
                    });
                } else if (raw.list && Array.isArray(raw.list)) {
                    list = raw.list.map((r: any) => ({
                        name: r.name || r.caste || 'वर्ग',
                        count: Number(r.count) || 0,
                        percent: Number(r.percent) || 0,
                        category: r.category || 'General'
                    }));
                } else if (Array.isArray(raw)) {
                    list = raw.map((r: any) => ({
                        name: r.name || r.caste || 'वर्ग',
                        count: Number(r.count) || 0,
                        percent: Number(r.percent) || 0,
                        category: r.category || 'General'
                    }));
                }

                // If manual data was entered in Admin panel, ALWAYS return it directly!
                if (list.length > 0) {
                    setInCache(cacheKey, list, 15000);
                    return list;
                }
            }
        }
    } catch (err) {
        console.error('Error fetching assembly casteEquation:', err);
    }

    // 2. Fallback to SQL aggregation if no custom benchmark exists
    const rows: any[] = await prisma.$queryRaw`
        SELECT 
            COALESCE(NULLIF(TRIM(caste), ''), 
                CASE 
                    WHEN religion = 'मुस्लिम' OR religion = 'Muslim' OR "casteCategory" = 'Muslim' THEN 'मुस्लिम'
                    WHEN "casteCategory" IN ('OBC', 'ओबीसी') THEN 'अन्य पिछड़ा वर्ग'
                    WHEN "casteCategory" IN ('SC', 'एससी') THEN 'अनुसूचित जाति'
                    WHEN "casteCategory" IN ('ST', 'एसटी') THEN 'अनुसूचित जनजाति'
                    WHEN "casteCategory" IN ('General', 'GENERAL', 'सामान्य') THEN 'सामान्य वर्ग'
                    ELSE 'अन्य / अनिर्धारित'
                END
            ) as "name",
            CASE 
                WHEN "casteCategory" IN ('General', 'GENERAL', 'सामान्य') THEN 'General'
                WHEN "casteCategory" IN ('OBC', 'ओबीसी') THEN 'OBC'
                WHEN "casteCategory" IN ('SC', 'एससी') THEN 'SC'
                WHEN "casteCategory" IN ('ST', 'एसटी') THEN 'ST'
                WHEN "casteCategory" IN ('EBC', 'ईबीसी') THEN 'EBC'
                WHEN "casteCategory" IN ('Minority', 'अल्पसंख्यक', 'मुस्लिम', 'Muslim') OR religion IN ('मुस्लिम', 'Muslim') OR caste = 'मुस्लिम' THEN 'Minority'
                ELSE 'Other'
            END as "category",
            COUNT(*)::int as count
        FROM "Voter"
        WHERE "assemblyId" = ${assemblyId}
        GROUP BY 1, 2
        ORDER BY count DESC
    `.catch(() => []);

    const res = rows.map((r: any) => ({
        name: String(r.name),
        count: Number(r.count) || 0,
        percent: 0,
        category: String(r.category || 'Other')
    }));

    setInCache(cacheKey, res, 45000);
    return res;
}


export async function getAgeAnalytics(assemblyId: number) {
    const cacheKey = `age_${assemblyId}`;
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    // Fast SQL CASE aggregation with PostgreSQL quoted identifiers
    const rows: any[] = await prisma.$queryRaw`
        SELECT 
            CASE 
                WHEN age <= 25 THEN '18-25 (युवा)'
                WHEN age <= 45 THEN '26-45 (युवा/प्रौढ़)'
                WHEN age <= 60 THEN '46-60 (प्रौढ़)'
                ELSE '60+ (वरिष्ठ)'
            END as range,
            COUNT(*) as count
        FROM "Voter"
        WHERE "assemblyId" = ${assemblyId} AND age IS NOT NULL AND age >= 18
        GROUP BY 1
    `.catch(() => []);

    const groupMap: Record<string, number> = {
        '18-25 (युवा)': 0,
        '26-45 (युवा/प्रौढ़)': 0,
        '46-60 (प्रौढ़)': 0,
        '60+ (वरिष्ठ)': 0
    };

    rows.forEach((r: any) => {
        if (r.range && groupMap[r.range] !== undefined) {
            groupMap[r.range] = Number(r.count) || 0;
        }
    });

    const res = Object.entries(groupMap).map(([range, count]) => ({ range, count }));
    setInCache(cacheKey, res, 45000);
    return res;
}

export async function getDashboardStats(role: string, assemblyId: number, userId?: number) {
    // If we have an assemblyId, check cache first
    if (assemblyId) {
        const cacheKey = `stats_${assemblyId}_${role}_${userId || 'all'}`;
        const cached = getFromCache(cacheKey);
        if (cached) return cached;

        const now = new Date();
        const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

        // Fetch user campaignId if candidate role
        let userCampaignId: number | null = null;
        if (userId) {
            const dbU = await prisma.user.findUnique({
                where: { id: parseInt(userId.toString(), 10) },
                select: { campaignId: true, role: true }
            }).catch(() => null);
            userCampaignId = dbU?.campaignId || null;
        }

        const workerWhere: any = { assemblyId, deletedAt: null };
        const taskWhereCompleted: any = { assemblyId, status: 'Completed' };
        const taskWherePending: any = { assemblyId, status: { in: ['Pending', 'In_Progress'] } };
        const taskWhereOverdue: any = { assemblyId, status: { notIn: ['Completed'] }, dueDate: { lt: now } };

        if (['CANDIDATE', 'ELECTION_MANAGER', 'CAMPAIGN_MANAGER'].includes(role) && userCampaignId) {
            workerWhere.campaignId = userCampaignId;
            taskWhereCompleted.worker = { campaignId: userCampaignId };
            taskWherePending.worker = { campaignId: userCampaignId };
            taskWhereOverdue.worker = { campaignId: userCampaignId };
        }

        const assembly = await prisma.assembly.findUnique({ where: { id: assemblyId } });
        const votersCountPromise = (assembly?.totalVoters && assembly.totalVoters > 0)
            ? Promise.resolve(assembly.totalVoters)
            : prisma.voter.count({ where: { assemblyId } });
        const boothsCountPromise = (assembly?.totalBooths && assembly.totalBooths > 0)
            ? Promise.resolve(assembly.totalBooths)
            : prisma.booth.count({ where: { assemblyId } });

        const [
            voters,
            booths,
            workers,
            tasks,
            totalHouseholds,
            visitedHouseholds,
            revisitHouseholds,
            boothHouseholds,
            boothVisitedRows,
            upcomingEvents,
            todayEventsCount,
            todayVisits,
            activeWorkersToday,
            pendingTasksCount,
            overdueTasks,
            criticalIssues,
            totalOpenIssues,
            topIssues,
            allBooths,
            workersList,
            contactedVotersCount,
            pannaWorkersCount,
            electionHistory,
            latestFeedback,
            partyList
        ] = await Promise.all([
            votersCountPromise,
            boothsCountPromise,
            prisma.worker.count({ where: workerWhere }),
            prisma.task.count({ where: taskWhereCompleted }),
            prisma.household.count({ where: { assemblyId } }).catch(() => 0),
            prisma.householdVisit.groupBy({ by: ['householdId'], where: { household: { assemblyId } } }).catch(() => []),
            prisma.householdVisit.count({ where: { household: { assemblyId }, status: 'Revisit_Required' } }).catch(() => 0),
            prisma.household.groupBy({ by: ['boothNumber'], where: { assemblyId }, _count: { id: true } }).catch(() => []),
            prisma.$queryRaw`
                SELECT h."boothNumber", COUNT(DISTINCT hv."householdId") as "visitedCount"
                FROM "HouseholdVisit" hv
                JOIN "Household" h ON hv."householdId" = h.id
                WHERE h."assemblyId" = ${assemblyId}
                GROUP BY h."boothNumber"
            `.catch(() => []),
            prisma.event.findMany({ where: { assemblyId, date: { gte: now } }, orderBy: { date: 'asc' }, take: 3, select: { id: true, title: true, date: true, location: true, type: true, expectedAttendance: true } }).catch(() => []),
            prisma.event.count({ where: { assemblyId, date: { gte: todayStart, lte: todayEnd } } }).catch(() => 0),
            prisma.householdVisit.count({ where: { household: { assemblyId }, createdAt: { gte: todayStart, lte: todayEnd } } }).catch(() => 0),
            prisma.worker.count({ where: { ...workerWhere, lastActiveAt: { gte: todayStart } } }).catch(() => 0),
            prisma.task.count({ where: taskWherePending }).catch(() => 0),
            prisma.task.count({ where: taskWhereOverdue }).catch(() => 0),
            prisma.issue.count({ where: { assemblyId, priority: 'Critical', status: { notIn: ['Resolved', 'Closed'] } } }).catch(() => 0),
            prisma.issue.count({ where: { assemblyId, status: { notIn: ['Resolved', 'Closed'] } } }).catch(() => 0),
            prisma.issue.findMany({ where: { assemblyId, status: { notIn: ['Resolved', 'Closed'] } }, orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }], take: 3, select: { id: true, title: true, priority: true, boothNumber: true } }).catch(() => []),
            prisma.booth.findMany({ where: { assemblyId }, select: { id: true, number: true, inchargeName: true, historicalResults: true } }).catch(() => []),
            prisma.worker.findMany({ where: workerWhere, select: { id: true, boothId: true, boothIds: true, booth: { select: { number: true } } } }).catch(() => []),
            prisma.voter.count({ where: { assemblyId, supportStatus: { in: ['Support', 'Oppose'] } } }).catch(() => 0),
            prisma.worker.count({ where: { ...workerWhere, type: { in: ['PANNA_PRAMUKH', 'PANNA'] } } }).catch(() => 0),
            prisma.electionHistory.findMany({ where: { assemblyId }, orderBy: { year: 'desc' } }).catch(() => []),
            prisma.workerJanSampark.findMany({ where: { assemblyId }, include: { worker: { select: { name: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }).catch(() => []),
            prisma.party.findMany().catch(() => [])
        ]);

        const visitedCount = visitedHouseholds.length;
        const pendingHouseholds = Math.max(0, totalHouseholds - visitedCount);

        const boothVisitedMap: Record<number, number> = {};
        (boothVisitedRows as any[]).forEach((r: any) => {
            const bn = Number(r.boothNumber);
            if (bn) boothVisitedMap[bn] = Number(r.visitedCount) || 0;
        });

        const boothCoverageBreakdown = boothHouseholds.map((b: any) => ({
            boothNumber: b.boothNumber,
            total: b._count.id,
            visited: boothVisitedMap[b.boothNumber] || 0,
            pending: b._count.id - (boothVisitedMap[b.boothNumber] || 0)
        })).sort((a: any, b: any) => (a.visited / (a.total || 1)) - (b.visited / (b.total || 1))).slice(0, 5);

        const boothWorkerMap: Record<number, number> = {};
        workersList.forEach((w: any) => {
            if (w.booth?.number) {
                boothWorkerMap[w.booth.number] = (boothWorkerMap[w.booth.number] || 0) + 1;
            } else if (w.boothId) {
                boothWorkerMap[w.boothId] = (boothWorkerMap[w.boothId] || 0) + 1;
            }
        });
        
        let strongFavorCount = 0, swingCount = 0, highFocusCount = 0, newBoothsCount = 0;
        const priorityBooths: any[] = [];

        // Determine candidate party code
        let candPartyCode = 'SP';
        if (assembly?.party) {
            const { normalizeParty } = await import('@/lib/form20-parser');
            candPartyCode = normalizeParty(assembly.party).code;
        }

        allBooths.forEach((b: any) => {
            let supportPercent = 0;
            let rank = 99;
            let hasHist = false;

            // Strategic booth classification based on Form 20
            if (b.historicalResults) {
                try {
                    const parsed = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                    const cParty = parsed?.parties?.find((p: any) => 
                        p.partyCode === candPartyCode || 
                        p.party?.toLowerCase().includes(candPartyCode.toLowerCase()) || 
                        (candPartyCode === 'SP' && (p.partyCode === 'SP' || p.party?.includes('Samajwadi') || p.party?.includes('सपा') || p.party?.includes('समाजवादी'))) ||
                        (candPartyCode === 'BJP' && (p.partyCode === 'BJP' || p.party?.includes('Bharatiya') || p.party?.includes('भाजपा') || p.party?.includes('भारतीय'))) ||
                        (candPartyCode === 'BSP' && (p.partyCode === 'BSP' || p.party?.includes('Bahujan') || p.party?.includes('बसपा') || p.party?.includes('बहुजन'))) ||
                        (candPartyCode === 'INC' && (p.partyCode === 'INC' || p.party?.includes('Congress') || p.party?.includes('कांग्रेस'))) ||
                        (candPartyCode === 'AAP' && (p.partyCode === 'AAP' || p.party?.includes('Aam') || p.party?.includes('आप')))
                    );
                    if (cParty) {
                        supportPercent = Math.round(cParty.percent);
                        rank = cParty.rank;
                        hasHist = true;
                        if (rank === 1 || supportPercent >= 45) strongFavorCount++;
                        else if (rank === 2 && supportPercent >= 30) swingCount++;
                        else highFocusCount++;
                    } else {
                        highFocusCount++;
                    }
                } catch {
                    newBoothsCount++;
                }
            } else {
                newBoothsCount++;
            }

            const workerCount = boothWorkerMap[b.number] || 0;
            if (priorityBooths.length < 5) {
                if (hasHist && (rank > 1 || supportPercent < 35)) {
                    priorityBooths.push({
                        boothNumber: b.number,
                        reason: `2022 वोट: ${supportPercent}% ${workerCount === 0 ? '(Team अनिर्धारित)' : ''}`,
                        status: supportPercent < 25 ? 'critical' : 'attention'
                    });
                }
            }
        });

        const readyBooths = strongFavorCount;
        const attentionBooths = swingCount;
        const criticalBooths = highFocusCount;
        const assignedBoothsCount = Object.keys(boothWorkerMap).length;

        // Major Caste Categories for Pie Chart
        // 🔑 Priority 1: SuperAdmin manually configured casteEquation (most accurate)
        let casteEquationList: any[] = [];

        try {
            const asmCasteRaw = assembly?.casteEquation;
            if (asmCasteRaw) {
                const parsed = typeof asmCasteRaw === 'string' ? JSON.parse(asmCasteRaw) : asmCasteRaw;
                let list: any[] = [];

                if (Array.isArray(parsed)) {
                    list = parsed;
                } else if (parsed?.list && Array.isArray(parsed.list)) {
                    list = parsed.list;
                } else if (parsed?.benchmarks && typeof parsed.benchmarks === 'object') {
                    list = Object.entries(parsed.benchmarks).map(([name, val]: [string, any]) => ({
                        name,
                        count: Number(val.count || val.targetCount || 0),
                        percent: Number(val.percent || val.targetPercent || 0),
                        category: val.category || 'General'
                    }));
                }

                // Use ALL entries from admin — even blank names (they need to fill them in admin panel)
                // Filter only Unknown/system entries but keep admin-entered blank ones
                const filteredList = list.filter((item: any) => item.count > 0);
                if (filteredList.length > 0) {
                    const totalVotersCount = voters || 1;
                    casteEquationList = filteredList.map((item: any) => ({
                        name: (item.name && item.name.trim() !== '') ? item.name : '(नाम दर्ज करें)',
                        count: Number(item.count) || 0,
                        percent: item.percent !== undefined ? Number(item.percent) : Math.round(((Number(item.count) || 0) / totalVotersCount) * 1000) / 10,
                        category: item.category || 'General'
                    }));
                }
            }
        } catch (e) {
            // ignore parse error, fall through to SQL
        }

        // 🔑 Priority 2: SQL aggregation from voter table (fallback)
        if (casteEquationList.length === 0) {
            const totalVotersCount = voters || 1;
            const casteCategoryRows: any[] = await prisma.$queryRaw`
                SELECT 
                    CASE 
                        WHEN religion = 'मुस्लिम' OR religion = 'Muslim' OR caste = 'मुस्लिम' OR "casteCategory" = 'Muslim' THEN 'मुस्लिम (Muslim)'
                        WHEN "casteCategory" IN ('OBC', 'ओबीसी') THEN 'ओबीसी (OBC)'
                        WHEN "casteCategory" IN ('SC', 'एससी') THEN 'अनुसूचित जाति (SC)'
                        WHEN "casteCategory" IN ('ST', 'एसटी') THEN 'अनुसूचित जनजाति (ST)'
                        WHEN "casteCategory" IN ('General', 'GENERAL', 'सामान्य') THEN 'सामान्य (General)'
                        ELSE 'अन्य / अनिर्धारित'
                    END as "categoryName",
                    COUNT(*) as count
                FROM "Voter"
                WHERE "assemblyId" = ${assemblyId}
                GROUP BY 1
                ORDER BY count DESC
            `.catch(() => []);

            casteEquationList = casteCategoryRows.map((r: any) => ({
                name: String(r.categoryName || r.name),
                count: Number(r.count) || 0,
                percent: Math.round(((Number(r.count) || 0) / totalVotersCount) * 1000) / 10
            }));
        }

        const { calculateElectionReadiness } = await import('@/lib/readiness-engine');
        const readinessData = calculateElectionReadiness({
            totalBooths: allBooths.length,
            strongFavorCount,
            swingCount,
            highFocusCount,
            newBoothsCount,
            assignedBoothsCount,
            totalWorkers: workers,
            pannaPramukhCount: pannaWorkersCount,
            totalVoters: voters,
            contactedVotersCount,
            totalHouseholds,
            visitedHouseholdsCount: visitedCount,
            totalEvents: upcomingEvents.length + todayEventsCount,
            completedEvents: todayEventsCount,
            totalTasks: tasks + pendingTasksCount,
            completedTasks: tasks
        });

        // Aggregate Form 20 historical results across all booths if assembly.historicalResults is not set
        let aggregatedHistorical = assembly?.historicalResults || null;
        if (!aggregatedHistorical && allBooths.length > 0) {
            const partyMap: Record<string, { party: string; partyCode: string; partyNameHi: string; votes: number; candidate?: string }> = {};
            let totalValid = 0;
            allBooths.forEach((b: any) => {
                if (b.historicalResults) {
                    try {
                        const parsed = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                        const parties = Array.isArray(parsed?.parties) ? parsed.parties : [];
                        parties.forEach((p: any) => {
                            const key = p.partyCode || p.party || 'OTH';
                            if (!partyMap[key]) {
                                partyMap[key] = {
                                    party: p.party || key,
                                    partyCode: p.partyCode || key,
                                    partyNameHi: p.partyNameHi || p.party || key,
                                    votes: 0,
                                    candidate: p.candidate || undefined
                                };
                            }
                            const v = Number(p.votes) || 0;
                            partyMap[key].votes += v;
                            totalValid += v;
                        });
                    } catch (e) {}
                }
            });

            const partiesList = Object.values(partyMap)
                .sort((a, b) => b.votes - a.votes)
                .map((p, idx) => ({
                    ...p,
                    percent: totalValid > 0 ? parseFloat(((p.votes / totalValid) * 100).toFixed(1)) : 0,
                    rank: idx + 1
                }));

            if (partiesList.length > 0) {
                aggregatedHistorical = JSON.stringify(partiesList);
            }
        }

        const result = {
            voters: voters || 0,
            booths: booths || 0,
            workers: workers || 0,
            tasks: tasks || 0,
            prevPartyVotes: assembly?.prevPartyVotes || 0,
            prevCandidateVotes: assembly?.prevCandidateVotes || 0,
            historicalResults: aggregatedHistorical,
            casteEquation: JSON.stringify(casteEquationList),
            electionHistory: (electionHistory || []).map((h: any) => ({
                id: h.id,
                year: h.year,
                partyName: h.partyName,
                candidateName: h.candidateName,
                votesReceived: h.votesReceived,
                votePercentage: h.votePercentage,
                totalVotes: h.totalVotes,
                margin: h.margin
            })),
            latestFeedback: (latestFeedback || []).map((f: any) => ({
                ...f,
                createdAt: f.createdAt ? f.createdAt.toISOString() : new Date().toISOString()
            })),
            partyDetails: (partyList as any[]).reduce((acc: any, p) => {
                acc[p.name] = { logo: p.logo, color: p.color };
                return acc;
            }, {}),
            // Strategic & Field Stats
            householdStats: { total: totalHouseholds, visited: visitedCount, pending: pendingHouseholds, revisit: revisitHouseholds, boothBreakdown: boothCoverageBreakdown },
            upcomingEvents: (upcomingEvents || []).map((ev: any) => ({
                ...ev,
                date: ev.date ? (ev.date instanceof Date ? ev.date.toISOString() : String(ev.date)) : new Date().toISOString()
            })),
            todayEventsCount,
            todayVisits,
            activeWorkersToday,
            pendingTasksCount,
            overdueTasks,
            criticalIssues,
            totalOpenIssues,
            topIssues,
            boothReadiness: { ready: readyBooths, attention: attentionBooths, critical: criticalBooths, total: allBooths.length, priorityBooths },
            electionReadiness: {
                score: readinessData.overallScore,
                grade: readinessData.grade,
                statusTextHi: readinessData.statusTextHi,
                statusColor: readinessData.statusColor,
                components: readinessData.components.map(c => ({
                    label: c.labelHi,
                    weight: c.weight,
                    score: c.score,
                    icon: c.icon,
                    description: c.description
                })),
                boothBreakdown: readinessData.boothBreakdown
            },
        };

        setInCache(cacheKey, result, 120000);
        return result;
    }


    // Fallback for global admin view without specific assembly (if needed elsewhere)
    if (role === 'ADMIN' || role === 'SUPERADMIN') {
        const [assembliesCount, usersCount, voterAgg] = await Promise.all([
            prisma.assembly.count(),
            prisma.user.count(),
            prisma.assembly.aggregate({ _sum: { totalVoters: true } }).catch(() => ({ _sum: { totalVoters: 3641917 } }))
        ]);
        const votersCount = voterAgg?._sum?.totalVoters || 3641917;
        return {
            assemblies: assembliesCount,
            users: usersCount,
            voters: votersCount,
            booths: 0, workers: 0, tasks: 0,
            prevPartyVotes: 0, prevCandidateVotes: 0,
            historicalResults: null, casteEquation: null
        };
    }

    if (role === 'WORKER' || role === 'SOCIAL_MEDIA') {
        const worker = await prisma.worker.findUnique({
            where: { userId },
            include: { tasks: true }
        });
        return {
            pendingTasks: worker?.tasks.filter((t: any) => t.status !== 'Completed').length || 0,
            completedTasks: worker?.tasks.filter((t: any) => t.status === 'Completed').length || 0,
            performance: worker?.performanceScore || 0
        };
    }

    return {};
}

export async function getBoothDashboardStats(userId: number, assemblyId?: number) {
    const uId = Number(userId);
    const aId = assemblyId ? Number(assemblyId) : undefined;
    if (!uId) return null;

    let worker = await prisma.worker.findUnique({
        where: { userId: uId },
        include: {
            booth: true,
            assignedVoters: true
        }
    }).catch(() => null);

    const user = await prisma.user.findUnique({ where: { id: uId } }).catch(() => null);
    let targetAssemblyId = aId || worker?.assemblyId || user?.assemblyId;
    if (!targetAssemblyId || targetAssemblyId === 1) {
        const firstAsm = await prisma.assembly.findFirst({
            where: { totalBooths: { gt: 0 } },
            select: { id: true },
            orderBy: { id: 'asc' }
        }).catch(() => null);
        targetAssemblyId = firstAsm?.id || targetAssemblyId || 21;
    }

    let targetBooth: any = worker?.booth;

    // If worker's booth is not directly linked or different assembly requested
    if (!targetBooth || (aId && worker?.assemblyId !== aId)) {
        if (worker?.boothId) {
            targetBooth = await prisma.booth.findUnique({ where: { id: worker.boothId } }).catch(() => null);
        }
        if (!targetBooth) {
            targetBooth = await prisma.booth.findFirst({
                where: { assemblyId: targetAssemblyId },
                orderBy: { number: 'asc' }
            }).catch(() => null);
        }
        if (!targetBooth) {
            targetBooth = await prisma.booth.findFirst({
                orderBy: { number: 'asc' }
            }).catch(() => null);
        }
        if (!targetBooth) {
            targetBooth = {
                id: 1,
                number: 1,
                name: 'बूथ क्र. 1',
                assemblyId: targetAssemblyId,
                totalVoters: 0
            };
        }
    }

    return getStatsForBooth(targetBooth, targetAssemblyId, worker?.id || null);
}

async function getStatsForBooth(booth: any, assemblyId: number, workerId: number | null) {
    const boothId = booth.id;
    const boothNumber = booth.number;
    const cacheKey = `booth_stats_${assemblyId}_${boothNumber}_${workerId || 'none'}`;
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    const now = new Date();
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

    // 1. Calculate Real-time Sentiment & Detailed Caste Breakdown for this booth
    const boothVoters = await prisma.voter.findMany({
        where: { boothNumber, assemblyId },
        select: { supportStatus: true, age: true, caste: true, casteCategory: true, surname: true }
    });

    const totalVotersInBooth = boothVoters.length;
    const sentiment = { support: 0, neutral: 0, oppose: 0 };
    const ageGroups: Record<string, number> = { '18-25': 0, '26-45': 0, '46-60': 0, '60+': 0, 'Unknown': 0 };
    const casteMap: Record<string, { count: number; category: string }> = {};
    const categoryCounts: Record<string, number> = {
        'General': 0,
        'OBC': 0,
        'SC': 0,
        'Minority': 0,
        'EBC': 0,
        'ST': 0,
        'Other': 0
    };

    boothVoters.forEach((v: any) => {
        const st = v.supportStatus || 'Neutral';
        if (st === 'Support') sentiment.support++;
        else if (st === 'Oppose') sentiment.oppose++;
        else sentiment.neutral++;

        if (!v.age) ageGroups['Unknown']++;
        else if (v.age <= 25) ageGroups['18-25']++;
        else if (v.age <= 45) ageGroups['26-45']++;
        else if (v.age <= 60) ageGroups['46-60']++;
        else ageGroups['60+']++;

        // Categorize Category
        let catKey = (v.casteCategory || 'General').trim();
        if (catKey === 'ओबीसी' || catKey === 'obc') catKey = 'OBC';
        else if (catKey === 'ईबीसी' || catKey === 'ebc' || catKey === 'EBC') catKey = 'EBC';
        else if (catKey === 'एससी' || catKey === 'sc') catKey = 'SC';
        else if (catKey === 'एसटी' || catKey === 'st') catKey = 'ST';
        else if (catKey === 'अल्पसंख्यक' || catKey === 'minority' || catKey === 'Minority' || catKey === 'मुस्लिम' || catKey === 'Muslim' || catKey === 'muslim') catKey = 'Minority';
        else if (catKey === 'सामान्य' || catKey === 'General' || catKey === 'general') catKey = 'General';
        else if (!categoryCounts[catKey]) catKey = 'Other';

        categoryCounts[catKey] = (categoryCounts[catKey] || 0) + 1;

        // Specific Caste
        const rawCaste = (v.caste && v.caste.trim() !== '') ? v.caste.trim() : ((v.surname && v.surname.trim() !== '') ? v.surname.trim() : 'अन्य / अनिर्धारित');
        if (!casteMap[rawCaste]) {
            casteMap[rawCaste] = { count: 0, category: catKey };
        }
        casteMap[rawCaste].count++;
    });

    const detailedCasteList = Object.entries(casteMap)
        .map(([name, data]) => ({
            name,
            count: data.count,
            percent: totalVotersInBooth > 0 ? parseFloat(((data.count / totalVotersInBooth) * 100).toFixed(1)) : 0,
            category: data.category
        }))
        .sort((a, b) => b.count - a.count);

    const categoryList = Object.entries(categoryCounts)
        .filter(([_, count]) => count > 0)
        .map(([category, count]) => ({
            category,
            label: category === 'General' ? 'सामान्य (General)'
                : category === 'OBC' ? 'अन्य पिछड़ा वर्ग (OBC)'
                : category === 'SC' ? 'अनुसूचित जाति (SC)'
                : category === 'Minority' ? 'अल्पसंख्यक (Minority)'
                : category === 'EBC' ? 'अत्यंत पिछड़ा वर्ग (EBC)'
                : category === 'ST' ? 'अनुसूचित जनजाति (ST)'
                : 'अन्य वर्ग (Other)',
            count,
            percent: totalVotersInBooth > 0 ? parseFloat(((count / totalVotersInBooth) * 100).toFixed(1)) : 0
        }))
        .sort((a, b) => b.count - a.count);

    // 2. Count Panna Pramukhs & Workers in this booth
    const allBoothWorkers = await prisma.worker.findMany({
        where: {
            OR: [
                { boothId },
                { boothIds: { contains: String(boothId) } },
                { boothIds: { contains: String(boothNumber) } }
            ]
        },
        select: { id: true, name: true, mobile: true, points: true, lastActiveAt: true, type: true, boothId: true, boothIds: true, assemblyId: true }
    }).catch(() => []);

    const pannaPramukhsList = allBoothWorkers.filter((w: any) => {
        if (w.assemblyId && assemblyId && w.assemblyId !== assemblyId) return false;
        const isPannaType = w.type === 'PANNA_PRAMUKH' || w.type === 'PANNA';
        if (!isPannaType) return false;
        if (w.boothId === boothId) return true;
        if (w.boothIds) {
            try {
                const ids = JSON.parse(w.boothIds).map(String);
                if (ids.includes(String(boothId)) || ids.includes(String(boothNumber))) return true;
            } catch {}
        }
        return false;
    });
    const pannaPramukhs = pannaPramukhsList.length;

    // 3. Household stats for this booth
    const totalHouseholds = await prisma.household.count({ where: { assemblyId, boothNumber } }).catch(() => 0);
    const visitedHouseholds = await prisma.householdVisit.groupBy({
        by: ['householdId'],
        where: { household: { assemblyId, boothNumber } }
    }).catch(() => []);
    const visitedCount = visitedHouseholds.length;
    const pendingHouseholds = Math.max(0, totalHouseholds - visitedCount);
    const revisitHouseholds = await prisma.householdVisit.count({
        where: { household: { assemblyId, boothNumber }, status: 'Revisit_Required' }
    }).catch(() => 0);

    // 4. Today's visits in this booth
    const todayVisits = await prisma.householdVisit.count({
        where: { household: { assemblyId, boothNumber }, createdAt: { gte: todayStart, lte: todayEnd } }
    }).catch(() => 0);

    // 5. Tasks for this booth / booth manager
    const completedTasks = workerId ? await prisma.task.count({
        where: { workerId: workerId, status: 'Completed' }
    }).catch(() => 0) : 0;
    const pendingTasksCount = workerId ? await prisma.task.count({
        where: { workerId: workerId, status: { in: ['Pending', 'In_Progress'] } }
    }).catch(() => 0) : 0;
    const overdueTasks = workerId ? await prisma.task.count({
        where: { workerId: workerId, status: { notIn: ['Completed'] }, dueDate: { lt: now } }
    }).catch(() => 0) : 0;

    // 6. Issues in this booth
    const criticalIssues = await prisma.issue.count({
        where: { assemblyId, boothNumber, priority: 'Critical', status: { notIn: ['Resolved', 'Closed'] } }
    }).catch(() => 0);
    const totalOpenIssues = await prisma.issue.count({
        where: { assemblyId, boothNumber, status: { notIn: ['Resolved', 'Closed'] } }
    }).catch(() => 0);
    const topIssues = await prisma.issue.findMany({
        where: { assemblyId, boothNumber, status: { notIn: ['Resolved', 'Closed'] } },
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
        take: 3,
        select: { id: true, title: true, priority: true, boothNumber: true }
    }).catch(() => []);

    // 7. Upcoming Events
    const upcomingEvents = await prisma.event.findMany({
        where: { assemblyId, date: { gte: now } },
        orderBy: { date: 'asc' },
        take: 3,
        select: { id: true, title: true, date: true, location: true, type: true, expectedAttendance: true }
    }).catch(() => []);

    const todayEventsCount = await prisma.event.count({
        where: { assemblyId, date: { gte: todayStart, lte: todayEnd } }
    }).catch(() => 0);

    // 8. Booth Election Readiness Score
    const hhCoverage = totalHouseholds > 0 ? Math.round((visitedCount / totalHouseholds) * 100) : null;
    const pannaReady = pannaPramukhs >= 5 ? 100 : Math.round((pannaPramukhs / 5) * 100);
    const taskReady = (completedTasks + pendingTasksCount) > 0 ? Math.round((completedTasks / (completedTasks + pendingTasksCount)) * 100) : 100;
    const readinessComponents = [
        { label: 'Household Coverage', weight: 35, score: hhCoverage, icon: '🏠' },
        { label: 'Door-to-Door Visits', weight: 25, score: hhCoverage, icon: '🚪' },
        { label: 'Panna Pramukhs', weight: 20, score: pannaReady, icon: '📋' },
        { label: 'Task Completion', weight: 20, score: taskReady, icon: '✅' },
    ];
    const availableComponents = readinessComponents.filter(c => c.score !== null);
    const totalWeight = availableComponents.reduce((s, c) => s + c.weight, 0);
    const weightedScore = totalWeight > 0
        ? Math.round(availableComponents.reduce((s, c) => s + (c.score! * c.weight), 0) / totalWeight)
        : null;

    let workerObj = null;
    if (workerId) {
        const w = await prisma.worker.findUnique({
            where: { id: workerId },
            include: {
                user: { select: { id: true, name: true, mobile: true, image: true } },
                booth: { select: { id: true, number: true, name: true } }
            }
        });
        if (w) {
            let connectedBoothsText = '';
            let pollingStationName = w.pollingStationName;
            if (!pollingStationName && w.booth?.name) {
                pollingStationName = w.booth.name.split('(')[0].trim();
            }
            if (w.type === 'POLLING_STATION_INCHARGE' && pollingStationName) {
                const sBooths = await prisma.booth.findMany({
                    where: {
                        assemblyId,
                        name: { contains: pollingStationName }
                    },
                    select: { number: true },
                    orderBy: { number: 'asc' }
                });
                if (sBooths.length > 0) {
                    connectedBoothsText = `सम्बद्ध बूथ: ${sBooths.map((b: any) => `#${b.number}`).join(', ')}`;
                }
            }
            workerObj = {
                ...w,
                booth: w.booth || (booth ? { id: booth.id, number: booth.number, name: booth.name } : null),
                name: w.user?.name || w.name,
                mobile: w.user?.mobile || w.mobile,
                image: w.user?.image || null,
                pollingStationName,
                connectedBoothsText: connectedBoothsText || (w.booth ? `सम्बद्ध बूथ: #${w.booth.number}` : '')
            };
        }
    }

    const assemblyObj = assemblyId ? await prisma.assembly.findUnique({
        where: { id: assemblyId },
        select: {
            id: true,
            number: true,
            code: true,
            name: true,
            nameEnglish: true,
            themeColor: true,
            candidateName: true,
            candidateImageUrl: true,
            party: true,
            logoUrl: true,
            casteEquation: true
        }
    }) : null;

    const result = {
        booth: booth,
        worker: workerObj,
        assembly: assemblyObj,
        stats: {
            voters: boothVoters.length,
            pannaPramukhs,
            tasks: completedTasks
        },
        householdStats: {
            total: totalHouseholds,
            visited: visitedCount,
            pending: pendingHouseholds,
            revisit: revisitHouseholds
        },
        todayVisits,
        todayEventsCount,
        pendingTasksCount,
        overdueTasks,
        criticalIssues,
        totalOpenIssues,
        topIssues,
        upcomingEvents,
        pannaPramukhsList,
        electionReadiness: {
            score: weightedScore,
            components: readinessComponents
        },
        realTimeAnalytics: {
            sentiment,
            age: Object.entries(ageGroups).map(([range, count]) => ({ range, count })),
            caste: detailedCasteList,
            categories: categoryList
        },
        historicalResults: booth.historicalResults,
        casteEquation: booth.casteEquation || (assemblyObj?.casteEquation ?? null)
    };

    setInCache(cacheKey, result, 30000);
    return result;
}

export async function getPannaDashboardStats(userId: number, assemblyId?: number) {
    const uId = Number(userId);
    const aId = assemblyId ? Number(assemblyId) : undefined;
    if (!uId) return null;

    const cacheKey = `panna_stats_${uId}_${aId || 'default'}`;
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    let worker = await prisma.worker.findUnique({
        where: { userId: uId },
        include: {
            assignedVoters: {
                select: {
                    supportStatus: true,
                    age: true,
                    caste: true
                }
            },
            tasks: {
                where: { status: { not: 'Completed' } },
                orderBy: { createdAt: 'desc' },
                take: 5
            }
        }
    });

    // Support for Admin Simulation or Worker without assigned voters
    if (!worker || (aId && worker.assemblyId !== aId) || !worker.assignedVoters || worker.assignedVoters.length === 0) {
        const user = await prisma.user.findUnique({ where: { id: uId } }).catch(() => null);
        let targetAssemblyId = aId || worker?.assemblyId || user?.assemblyId;
        if (!targetAssemblyId || targetAssemblyId === 1) {
            const firstAsm = await prisma.assembly.findFirst({
                where: { totalBooths: { gt: 0 } },
                select: { id: true },
                orderBy: { id: 'asc' }
            }).catch(() => null);
            targetAssemblyId = firstAsm?.id || targetAssemblyId || 21;
        }
        const fallbackWorker = await prisma.worker.findFirst({
            where: { assemblyId: targetAssemblyId, type: 'PANNA_PRAMUKH' },
            include: {
                assignedVoters: {
                    select: {
                        supportStatus: true,
                        age: true,
                        caste: true
                    }
                },
                tasks: {
                    where: { status: { not: 'Completed' } },
                    orderBy: { createdAt: 'desc' },
                    take: 5
                }
            }
        }).catch(() => null);

        if (fallbackWorker) {
            worker = fallbackWorker;
        } else if (!worker) {
            const firstBoothVoters = await prisma.voter.findMany({
                where: { assemblyId: targetAssemblyId },
                take: 60,
                select: {
                    supportStatus: true,
                    age: true,
                    caste: true
                }
            }).catch(() => []);
            worker = {
                id: 1,
                userId: uId,
                name: user?.name || 'पन्ना प्रमुख',
                assemblyId: targetAssemblyId,
                assignedVoters: firstBoothVoters,
                tasks: []
            } as any;
        }
    }

    const voters = worker.assignedVoters || [];
    const sentiment = { support: 0, neutral: 0, oppose: 0 };
    const ageGroups: Record<string, number> = { '18-25': 0, '26-45': 0, '46-60': 0, '60+': 0, 'Unknown': 0 };
    const casteCounts: Record<string, number> = {};

    voters.forEach((v: any) => {
        // Sentiment
        const st = v.supportStatus || 'Neutral';
        if (st === 'Support') sentiment.support++;
        else if (st === 'Oppose') sentiment.oppose++;
        else sentiment.neutral++;

        // Age
        if (!v.age) ageGroups['Unknown']++;
        else if (v.age <= 25) ageGroups['18-25']++;
        else if (v.age <= 45) ageGroups['26-45']++;
        else if (v.age <= 60) ageGroups['46-60']++;
        else ageGroups['60+']++;

        // Caste
        const c = v.caste || 'अन्य / अज्ञात';
        casteCounts[c] = (casteCounts[c] || 0) + 1;
    });

    // Recent Activity / Notifications
    const recentSocial = await prisma.workerSocialTask.findMany({
        where: { workerId: worker.id, status: 'PENDING' },
        include: { campaignMaterial: { select: { title: true } } },
        orderBy: { createdAt: 'desc' },
        take: 3
    });

    const recentPrReports = await prisma.workerJanSampark.findMany({
        where: { workerId: worker.id },
        orderBy: { createdAt: 'desc' },
        take: 3
    });

    // Fetch assembly branding data for ID card
    const workerAssemblyId = worker.assemblyId || aId;
    const assembly = workerAssemblyId ? await prisma.assembly.findUnique({
        where: { id: workerAssemblyId },
        select: {
            id: true,
            name: true,
            themeColor: true,
            candidateName: true,
            candidateImageUrl: true,
            party: true,
            logoUrl: true
        }
    }) : null;

    // Also fetch booth details for worker
    const booth = worker.boothId ? await prisma.booth.findUnique({
        where: { id: worker.boothId },
        select: { id: true, number: true, name: true }
    }) : null;

    // Fetch worker user info (name, mobile, image)
    const workerUser = await prisma.user.findUnique({
        where: { id: worker.userId },
        select: { name: true, mobile: true, image: true }
    });

    const now = new Date();
    const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);

    // Household Stats for Panna Pramukh
    const assignedHouseholdsCount = await prisma.household.count({
        where: { assignedWorkerId: worker.id }
    }).catch(() => 0);
    const visitedHouseholds = await prisma.householdVisit.groupBy({
        by: ['householdId'],
        where: { workerId: worker.id }
    }).catch(() => []);
    const visitedCount = visitedHouseholds.length;
    const totalHouseholds = assignedHouseholdsCount > 0 ? assignedHouseholdsCount : Math.ceil(voters.length / 3);
    const pendingHouseholds = Math.max(0, totalHouseholds - visitedCount);
    const revisitHouseholds = await prisma.householdVisit.count({
        where: { workerId: worker.id, status: 'Revisit_Required' }
    }).catch(() => 0);

    const todayVisits = await prisma.householdVisit.count({
        where: { workerId: worker.id, createdAt: { gte: todayStart, lte: todayEnd } }
    }).catch(() => 0);

    const completedTasks = await prisma.task.count({ where: { workerId: worker.id, status: 'Completed' } }).catch(() => 0);
    const pendingTasksCount = await prisma.task.count({ where: { workerId: worker.id, status: { in: ['Pending', 'In_Progress'] } } }).catch(() => 0);
    const overdueTasks = await prisma.task.count({ where: { workerId: worker.id, status: { notIn: ['Completed'] }, dueDate: { lt: now } } }).catch(() => 0);

    const upcomingEvents = workerAssemblyId ? await prisma.event.findMany({
        where: { assemblyId: workerAssemblyId, date: { gte: now } },
        orderBy: { date: 'asc' },
        take: 3,
        select: { id: true, title: true, date: true, location: true, type: true, expectedAttendance: true }
    }).catch(() => []) : [];

    const todayEventsCount = workerAssemblyId ? await prisma.event.count({
        where: { assemblyId: workerAssemblyId, date: { gte: todayStart, lte: todayEnd } }
    }).catch(() => 0) : 0;

    const criticalIssues = workerAssemblyId ? await prisma.issue.count({
        where: { assemblyId: workerAssemblyId, boothNumber: booth?.number, priority: 'Critical', status: { notIn: ['Resolved', 'Closed'] } }
    }).catch(() => 0) : 0;
    const totalOpenIssues = workerAssemblyId ? await prisma.issue.count({
        where: { assemblyId: workerAssemblyId, boothNumber: booth?.number, status: { notIn: ['Resolved', 'Closed'] } }
    }).catch(() => 0) : 0;
    const topIssues = workerAssemblyId ? await prisma.issue.findMany({
        where: { assemblyId: workerAssemblyId, boothNumber: booth?.number, status: { notIn: ['Resolved', 'Closed'] } },
        orderBy: [{ priority: 'asc' }, { createdAt: 'desc' }],
        take: 3,
        select: { id: true, title: true, priority: true, boothNumber: true }
    }).catch(() => []) : [];

    // Panna Readiness Score
    const voterCoverage = voters.length > 0 ? Math.round((voters.filter((v: any) => v.supportStatus !== 'Neutral').length / voters.length) * 100) : 0;
    const hhCoverage = totalHouseholds > 0 ? Math.round((visitedCount / totalHouseholds) * 100) : null;
    const taskReady = (completedTasks + pendingTasksCount) > 0 ? Math.round((completedTasks / (completedTasks + pendingTasksCount)) * 100) : 100;
    const readinessComponents = [
        { label: 'Voter Contact', weight: 40, score: voterCoverage, icon: '👥' },
        { label: 'Household Visits', weight: 35, score: hhCoverage, icon: '🚪' },
        { label: 'Task Completion', weight: 25, score: taskReady, icon: '✅' },
    ];
    const availableComponents = readinessComponents.filter(c => c.score !== null);
    const totalWeight = availableComponents.reduce((s, c) => s + c.weight, 0);
    const weightedScore = totalWeight > 0
        ? Math.round(availableComponents.reduce((s, c) => s + (c.score! * c.weight), 0) / totalWeight)
        : null;

    const result = {
        worker: {
            ...worker,
            booth: booth || worker.booth,
            name: workerUser?.name || worker.name,
            mobile: workerUser?.mobile || worker.mobile,
            image: workerUser?.image || worker.image
        },
        assembly,
        stats: {
            totalVoters: voters.length,
            completedTasks,
            pendingTasks: pendingTasksCount,
            coverage: voterCoverage
        },
        householdStats: {
            total: totalHouseholds,
            visited: visitedCount,
            pending: pendingHouseholds,
            revisit: revisitHouseholds
        },
        todayVisits,
        todayEventsCount,
        pendingTasksCount,
        overdueTasks,
        criticalIssues,
        totalOpenIssues,
        topIssues,
        upcomingEvents,
        electionReadiness: {
            score: weightedScore,
            components: readinessComponents
        },
        analytics: {
            sentiment,
            age: Object.entries(ageGroups).map(([range, count]) => ({ range, count })),
            caste: Object.entries(casteCounts).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
        },
        notifications: [
            ...worker.tasks.map((t: any) => ({ type: 'TASK', title: t.title, date: t.createdAt })),
            ...recentSocial.map((s: any) => ({ type: 'SOCIAL', title: s.campaignMaterial?.title || 'Social Task', date: s.createdAt }))
        ].sort((a: any, b: any) => b.date.getTime() - a.date.getTime()).slice(0, 5),
        recentActivity: recentPrReports
    };

    setInCache(cacheKey, result, 30000);
    return result;
}

export async function updateBoothAnalytics(boothId: number, data: { historicalResults?: string, casteEquation?: string }) {
    return await prisma.booth.update({
        where: { id: boothId },
        data
    });
}

export async function syncElectionHistory(assemblyId: number, data: Record<string, any[]>) {
    // Delete all existing for this assembly
    await prisma.electionHistory.deleteMany({ where: { assemblyId } });

    // Insert new ones
    for (const [year, lines] of Object.entries(data)) {
        const yearInt = parseInt(year);
        if (isNaN(yearInt)) continue;

        for (const line of lines) {
            await prisma.electionHistory.create({
                data: {
                    year: yearInt,
                    partyName: line.party || 'Independent',
                    candidateName: line.candidate || 'Unknown',
                    votesReceived: line.votes || 0,
                    votePercentage: line.percent || 0,
                    assemblyId
                }
            });
        }
    }
    revalidatePath('/dashboard');
    return { success: true };
}

export async function saveAssemblyCasteEquation(assemblyId: number, casteEquation: string) {
    await prisma.assembly.update({
        where: { id: assemblyId },
        data: { casteEquation }
    });
    revalidatePath('/dashboard');
    return { success: true };
}

export async function updateBoothPollingData(boothId: number, turnout: number, assemblyId?: number) {
    let booth = await prisma.booth.findUnique({ where: { id: boothId } });

    // Fallback: If boothId is actually a booth number and assemblyId is provided
    if (!booth && assemblyId) {
        booth = await prisma.booth.findFirst({
            where: { number: boothId, assemblyId }
        });
    }

    if (!booth) return { success: false };

    let history: any[] = [];
    try {
        history = JSON.parse(booth.turnoutHistory || '[]');
    } catch (e) {
        history = [];
    }

    const time = new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
    history.push({ time, turnout });

    // Keep only last 12 updates (e.g. hourly)
    if (history.length > 12) history = history.slice(-12);

    await prisma.booth.update({
        where: { id: booth.id },
        data: {
            turnout,
            turnoutHistory: JSON.stringify(history)
        }
    });

    revalidatePath('/dashboard');
    revalidatePath('/poll-day');
    return { success: true };
}

export async function reportBoothIncident(boothId: number, status: string, title: string, description: string, assemblyId?: number) {
    let booth = await prisma.booth.findUnique({ where: { id: boothId } });

    // Fallback: If boothId is actually a booth number and assemblyId is provided
    if (!booth && assemblyId) {
        booth = await prisma.booth.findFirst({
            where: { number: boothId, assemblyId }
        });
    }

    if (!booth) return { success: false };

    await prisma.booth.update({
        where: { id: booth.id },
        data: { boothStatus: status }
    });

    // Also create an Issue if it's an alert
    if (status === 'Alert') {
        const user = await prisma.user.findFirst({ where: { assemblyId: booth.assemblyId, role: 'CANDIDATE' } });
        await prisma.issue.create({
            data: {
                title: title || `Booth #${booth.number}: Issue Reported`,
                description,
                status: 'Open',
                priority: 'High',
                category: 'Poll Day',
                boothNumber: booth.number,
                assemblyId: booth.assemblyId,
                reportedBy: 'Booth Manager'
            }
        });
    }

    revalidatePath('/dashboard');
    revalidatePath('/poll-day');

    // Add Points
    const { auth } = await import('@/auth');
    const session = await auth();
    if (session?.user?.id) {
        const { addWorkerPoints } = await import('./worker');
        await addWorkerPoints(parseInt((session.user as any).id), 'BOOTH_INCIDENT', 20, `Reported Booth Incident at Booth #${booth.number}`);
    }

    return { success: true };
}

export async function getWarRoomStats(assemblyId: number) {
    const cacheKey = `warroom_${assemblyId}`;
    const cached = getFromCache(cacheKey);
    if (cached) return cached;

    const [booths, votersCount, votedCount, votedByBooth, votedByParty, supportByBooth, assembly] = await Promise.all([
        prisma.booth.findMany({
            where: { assemblyId },
            orderBy: { number: 'asc' }
        }),
        prisma.assembly.findUnique({
            where: { id: assemblyId },
            select: { totalVoters: true }
        }).then((a: any) => a?.totalVoters || 384893).catch(() => 384893),
        prisma.voter.count({ where: { assemblyId, isVoted: true } }),
        prisma.voter.groupBy({
            by: ['boothNumber'],
            _count: { id: true },
            where: { assemblyId, isVoted: true, NOT: { boothNumber: null } }
        }),
        prisma.voter.groupBy({
            by: ['votedPartyId'],
            _count: { id: true },
            where: { assemblyId, isVoted: true, NOT: { votedPartyId: null } }
        }),
        prisma.voter.groupBy({
            by: ['boothNumber', 'supportStatus'],
            _count: { id: true },
            where: { assemblyId, NOT: { boothNumber: null } }
        }),
        prisma.assembly.findUnique({ where: { id: assemblyId }, select: { state: true } })
    ]);

    const votedMap = new Map();
    votedByBooth.forEach(v => {
        if (v.boothNumber) votedMap.set(v.boothNumber, v._count.id);
    });

    const supportMap = new Map();
    supportByBooth.forEach(s => {
        if (!s.boothNumber) return;
        if (!supportMap.has(s.boothNumber)) {
            supportMap.set(s.boothNumber, { support: 0, neutral: 0, oppose: 0 });
        }
        const counts = supportMap.get(s.boothNumber);
        const status = s.supportStatus || 'Neutral';
        if (status === 'Support') counts.support += s._count.id;
        else if (status === 'Oppose') counts.oppose += s._count.id;
        else counts.neutral += s._count.id;
    });

    const assemblyState = assembly?.state || 'National';

    const parties = await prisma.party.findMany({
        where: {
            OR: [
                { state: assemblyState },
                { state: 'National' }
            ]
        },
        orderBy: [
            { sortOrder: 'asc' },
            { name: 'asc' }
        ]
    });

    const partyStats = votedByParty.map((p: any) => {
        const party = parties.find((pt: any) => pt.id === p.votedPartyId);
        return {
            id: p.votedPartyId,
            name: party?.name || (p.votedPartyId === 20 ? 'पता नहीं' : 'अन्य'),
            color: party?.color || (p.votedPartyId === 20 ? '#64748B' : '#94A3B8'),
            count: p._count.id
        };
    });

    // Also include any voters who voted with no party specified under 'पता नहीं'
    const totalCountedInParties = partyStats.reduce((sum: number, p: any) => sum + p.count, 0);
    const unassignedCount = Math.max(0, votedCount - totalCountedInParties);
    if (unassignedCount > 0) {
        const unknownParty = partyStats.find((p: any) => p.name.includes('पता नहीं') || p.id === 20);
        if (unknownParty) {
            unknownParty.count += unassignedCount;
        } else {
            partyStats.push({
                id: 20,
                name: 'पता नहीं',
                color: '#64748B',
                count: unassignedCount
            });
        }
    }

    partyStats.sort((a: any, b: any) => b.count - a.count);

    // Latest active incidents
    const [incidents, resolvedIncidents] = await Promise.all([
        prisma.issue.findMany({
            where: { assemblyId, category: 'Poll Day', status: { in: ['Open', 'In Progress'] } },
            orderBy: { createdAt: 'desc' },
            take: 10
        }),
        prisma.issue.findMany({
            where: { assemblyId, category: 'Poll Day', status: { in: ['Resolved', 'Closed'] } },
            orderBy: { updatedAt: 'desc' },
            take: 5
        })
    ]);

    const avgTurnout = booths.length > 0 ? booths.reduce((acc: number, b: any) => acc + (b.turnout || 0), 0) / booths.length : 0;

    const result = {
        booths: booths.map((b: any) => {
            const realVoted = votedMap.get(b.number) || 0;
            const supp = supportMap.get(b.number) || { support: 0, neutral: 0, oppose: 0 };
            const suppTotal = supp.support + supp.neutral + supp.oppose;
            let supportPercent = suppTotal > 0 ? Math.round((supp.support / suppTotal) * 100) : 0;
            let boothStatus = b.boothStatus || 'Normal';

            if (b.historicalResults) {
                try {
                    const parsed = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                    if (parsed?.parties && parsed.parties.length > 0) {
                        const candParty = parsed.parties[0];
                        if (supportPercent === 0) {
                            const ourParty = parsed.parties.find((p: any) => p.partyCode === 'SP' || p.partyCode === 'BJP' || p.partyCode === 'BSP' || p.partyCode === 'INC') || parsed.parties[0];
                            supportPercent = Math.round(ourParty.percent);
                            if (ourParty.rank === 1 || ourParty.percent >= 45) {
                                boothStatus = 'Ready';
                            } else if (ourParty.rank === 2 && ourParty.percent >= 30) {
                                boothStatus = 'Normal';
                            } else {
                                boothStatus = 'Critical';
                            }
                        }
                    }
                } catch {}
            }

            return {
                id: b.id,
                number: b.number,
                name: b.name,
                turnout: b.turnout || 0,
                status: boothStatus,
                voted: realVoted || Math.round(((b.turnout || 0) / 100) * (b.totalVoters || 0)),
                total: b.totalVoters || 0,
                supportPercent,
                supportStats: supp,
                lastUpdate: b.updatedAt
            };
        }),
        stats: {
            avgTurnout: Math.round(avgTurnout * 10) / 10,
            totalVoted: votedCount,
            totalVoters: votersCount,
            activeIncidents: incidents.length,
            incidents,
            resolvedIncidents,
            partyStats
        }
    };

    setInCache(cacheKey, result, 30000); // 30s fast cache
    return result;
}

export async function updateIssueStatus(issueId: number, status: string) {
    await prisma.issue.update({
        where: { id: issueId },
        data: { status }
    });

    // If resolved, update booth status back to normal if no other active issues
    if (status === 'Resolved' || status === 'Closed') {
        const issue = await prisma.issue.findUnique({ where: { id: issueId } });
        if (issue && issue.boothNumber) {
            // Check if any other open issues for this booth
            const otherIssues = await prisma.issue.count({
                where: {
                    boothNumber: issue.boothNumber,
                    assemblyId: issue.assemblyId,
                    status: { in: ['Open', 'In Progress'] },
                    id: { not: issueId }
                }
            });

            if (otherIssues === 0) {
                const booth = await prisma.booth.findFirst({
                    where: { number: issue.boothNumber, assemblyId: issue.assemblyId }
                });

                if (booth) {
                    await prisma.booth.update({
                        where: { id: booth.id },
                        data: { boothStatus: 'Normal' }
                    });
                }
            }
        }
    }

    revalidatePath('/dashboard');
    revalidatePath('/poll-day');
    return { success: true };
}

export async function getMyReportedIssues(assemblyId: number) {
    const { auth } = await import('@/auth');
    const session = await auth();
    // Assuming reports are tracked by user ID or implied by worker role logic
    // Actually Issue model has 'reportedBy' string. 
    // But we might want to filter by creating user if we tracked it properly.
    // Issue model doesn't link to User/Worker ID directly in current schema snapshot?
    // Let's check schema. If needed, I'll use a hack or just return last 5 "Open" ones for the booth if it's a specific booth worker.

    // Better: Add `userId` to Issue model? 
    // For now, let's just return poll day incidents for the assembly if we can't filter by user. 
    // But the requirement is "Worker को पता चले".

    // Let's assume we can filter by the generic "Booth Manager" or "Field Worker" context if we can't match exact user.
    // Actually, let's just fetch latest 5 incidents for the Assembly to show "Recent Updates".
    // Or closer: filtered by boothNumber if available.
    return await prisma.issue.findMany({
        where: {
            assemblyId,
            category: 'Poll Day'
        },
        orderBy: { createdAt: 'desc' },
        take: 5
    });
}

export async function getAllBooths(assemblyId: number) {
    return await prisma.booth.findMany({
        where: { assemblyId },
        select: { id: true, number: true, name: true },
        orderBy: { number: 'asc' }
    });
}

export async function getBoothWarRoomDetails(boothNumber: number, assemblyId: number) {
    const booth = await prisma.booth.findFirst({
        where: { number: boothNumber, assemblyId },
        include: {
            workers: {
                include: {
                    user: { select: { id: true, name: true, mobile: true, image: true } }
                }
            }
        }
    });

    const boothManager = booth?.workers?.find(w => w.type === 'BOOTH_MANAGER') || null;
    const pannaWorkers = booth?.workers?.filter(w => w.type === 'PANNA_PRAMUKH') || [];

    // Voters in this booth
    const voters = await prisma.voter.findMany({
        where: { boothNumber, assemblyId },
        select: { id: true, isVoted: true, pannaPramukhId: true, supportStatus: true }
    });

    const totalVoters = voters.length;
    const votedCount = voters.filter(v => v.isVoted).length;
    const pendingCount = totalVoters - votedCount;
    const turnout = totalVoters > 0 ? Math.round((votedCount / totalVoters) * 100) : 0;

    const supportCount = voters.filter(v => v.supportStatus === 'Support').length;
    const neutralCount = voters.filter(v => !v.supportStatus || v.supportStatus === 'Neutral').length;
    const opposeCount = voters.filter(v => v.supportStatus === 'Oppose').length;
    const supportPercent = totalVoters > 0 ? Math.round((supportCount / totalVoters) * 100) : 0;

    // Calculate Panna-wise progress
    const pannaDetails = pannaWorkers.map(p => {
        const pannaVoters = voters.filter(v => v.pannaPramukhId === p.id);
        const pannaTotal = pannaVoters.length;
        const pannaVoted = pannaVoters.filter(v => v.isVoted).length;
        const pannaTurnout = pannaTotal > 0 ? Math.round((pannaVoted / pannaTotal) * 100) : 0;
        return {
            id: p.id,
            name: p.name || p.user?.name || 'पन्ना प्रमुख',
            mobile: p.mobile || p.user?.mobile || '',
            totalVoters: pannaTotal,
            votedCount: pannaVoted,
            pendingCount: pannaTotal - pannaVoted,
            turnout: pannaTurnout
        };
    });

    // Active issues for this booth
    const boothIssues = await prisma.issue.findMany({
        where: { boothNumber, assemblyId, category: 'Poll Day' },
        orderBy: { createdAt: 'desc' },
        take: 5
    });

    return {
        booth: {
            id: booth?.id,
            number: boothNumber,
            name: booth?.nameHi || booth?.name || `बूथ #${boothNumber}`,
            location: booth?.villageNameHi || booth?.area || booth?.localityMohallaHi || '',
            inchargeName: boothManager?.name || booth?.inchargeName || null,
            inchargeMobile: boothManager?.mobile || booth?.inchargeMobile || null,
            totalVoters,
            votedCount,
            pendingCount,
            turnout,
            supportPercent,
            supportStats: {
                support: supportCount,
                neutral: neutralCount,
                oppose: opposeCount
            },
            boothStatus: booth?.boothStatus || 'Normal'
        },
        boothManager: boothManager ? {
            id: boothManager.id,
            name: boothManager.name || boothManager.user?.name,
            mobile: boothManager.mobile || boothManager.user?.mobile
        } : (booth?.inchargeName ? {
            id: 0,
            name: booth.inchargeName,
            mobile: booth.inchargeMobile || ''
        } : null),
        pannaPramukhs: pannaDetails,
        issues: boothIssues
    };
}

export async function sendWarRoomAlert(data: {
    assemblyId: number;
    targetType: string; // 'ALL', 'BOOTH_MANAGERS', 'PANNA_PRAMUKHS', 'BOOTH', 'WORKER'
    targetId?: number;
    boothNumber?: number;
    title: string;
    message: string;
    priority: string; // 'Urgent', 'High', 'Medium'
}) {
    const { auth } = await import('@/auth');
    const session = await auth();
    const reporter = session?.user?.name || 'वार रूम (कैंडिडेट)';

    let desc = data.message;
    if (data.targetType === 'ALL') {
        desc = `[पूरी विधानसभा टीम] ${data.message}`;
    } else if (data.targetType === 'BOOTH_MANAGERS') {
        desc = `[सभी बूथ मैनेजर्स] ${data.message}`;
    } else if (data.targetType === 'PANNA_PRAMUKHS') {
        desc = `[सभी पन्ना प्रमुख] ${data.message}`;
    } else if (data.targetType === 'BOOTH' && data.boothNumber) {
        desc = `[बूथ #${data.boothNumber} टीम] ${data.message}`;
    } else if (data.targetType === 'WORKER' && data.targetId) {
        desc = `[व्यक्तिगत निर्देश] ${data.message}`;
    }

    const issue = await prisma.issue.create({
        data: {
            title: data.title,
            description: desc,
            category: 'Poll Day',
            priority: data.priority || 'High',
            status: 'Open',
            boothNumber: data.boothNumber || null,
            reportedBy: reporter,
            assemblyId: data.assemblyId
        }
    });

    if (data.targetType === 'WORKER' && data.targetId) {
        await prisma.task.create({
            data: {
                title: `[वॉर रूम अलर्ट] ${data.title}`,
                description: data.message,
                status: 'Pending',
                priority: data.priority || 'High',
                workerId: data.targetId,
                assemblyId: data.assemblyId
            }
        });
    } else if (data.targetType === 'BOOTH' && data.boothNumber) {
        const workers = await prisma.worker.findMany({
            where: { boothNumber: data.boothNumber, assemblyId: data.assemblyId }
        });
        for (const w of workers) {
            await prisma.task.create({
                data: {
                    title: `[बूथ अलर्ट] ${data.title}`,
                    description: data.message,
                    status: 'Pending',
                    priority: data.priority || 'High',
                    workerId: w.id,
                    assemblyId: data.assemblyId
                }
            });
        }
    }

    revalidatePath('/poll-day');
    revalidatePath('/dashboard');
    return { success: true, issue };
}

export async function getAssemblyWorkersList(assemblyId: number) {
    return await prisma.worker.findMany({
        where: { assemblyId },
        select: {
            id: true,
            name: true,
            mobile: true,
            type: true,
            boothNumber: true,
            user: { select: { name: true, mobile: true } }
        },
        orderBy: [{ type: 'asc' }, { boothNumber: 'asc' }, { name: 'asc' }]
    });
}
