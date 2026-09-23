'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';

const db = prisma as any;

// 🚀 Fast In-Memory Cache (3-minute TTL) for Campaign Progress Stats
const progressStatsCache = new Map<string, { data: any; timestamp: number }>();

export async function getCampaignProgressStats(assemblyId?: number, boothNum?: number) {
    const session = await auth();
    const user = session?.user as any;
    let targetAssemblyId = assemblyId ? Number(assemblyId) : (user?.assemblyId ? Number(user.assemblyId) : null);
    if (!targetAssemblyId) {
        const firstAsm = await db.assembly.findFirst({ select: { id: true }, orderBy: { id: 'asc' } }).catch(() => null);
        targetAssemblyId = firstAsm?.id || 14;
    } else {
        const asmCheck = await db.assembly.findUnique({ where: { id: targetAssemblyId }, select: { id: true } }).catch(() => null);
        if (!asmCheck) {
            const fallbackAsm = await db.assembly.findFirst({ select: { id: true }, orderBy: { id: 'asc' } }).catch(() => null);
            if (fallbackAsm) targetAssemblyId = fallbackAsm.id;
        }
    }

    // Check fast cache first if assembly-level query
    const cacheKey = `assembly_${targetAssemblyId}_${boothNum || 'all'}`;
    const cached = progressStatsCache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp < 180000)) {
        return cached.data;
    }

    // Detect worker profile if logged in as worker or passed boothNum
    let assignedBoothNumber: number | null = boothNum || null;
    let workerProfile: any = null;

    if (!assignedBoothNumber && (user?.role === 'WORKER' || user?.workerId)) {
        if (user?.workerId) {
            workerProfile = await db.worker.findUnique({
                where: { id: user.workerId },
                include: { booth: true }
            });
        }
        if (!workerProfile && user?.id) {
            workerProfile = await db.worker.findFirst({
                where: {
                    OR: [
                        { userId: Number(user.id) },
                        { mobile: user.mobile || user.phone || '' }
                    ]
                },
                include: { booth: true }
            });
        }
        if (workerProfile?.booth?.number) {
            assignedBoothNumber = workerProfile.booth.number;
        }
    }

    const boothFilter = assignedBoothNumber ? { number: assignedBoothNumber } : {};
    const householdBoothFilter = assignedBoothNumber ? { boothNumber: assignedBoothNumber } : {};
    const voterBoothFilter = assignedBoothNumber ? { boothNumber: assignedBoothNumber } : {};

    // 1. Organization & Booths
    const [booths, workers, totalVoters, assembly] = await Promise.all([
        db.booth.findMany({
            where: { assemblyId: targetAssemblyId, ...boothFilter },
            include: {
                workers: {
                    select: { id: true, name: true, type: true, mobile: true }
                }
            },
            orderBy: { number: 'asc' }
        }),
        db.worker.findMany({
            where: { 
                assemblyId: targetAssemblyId, 
                deletedAt: null,
                ...(assignedBoothNumber ? { booth: { number: assignedBoothNumber } } : {})
            },
            include: {
                booth: { select: { number: true, name: true } },
                householdVisits: { select: { id: true, status: true } },
                tasks: { select: { id: true, status: true } }
            }
        }),
        db.voter.count({ where: { assemblyId: targetAssemblyId, ...voterBoothFilter } }),
        db.assembly.findUnique({
            where: { id: targetAssemblyId },
            select: { id: true, number: true, name: true, totalBooths: true, totalVoters: true, party: true }
        })
    ]);

    // 2. Households & Field Visits
    const [totalHouseholds, verifiedHouseholds, geocodedHouseholds, visitedHouseholds, revisitHouseholds] = await Promise.all([
        db.household.count({ where: { assemblyId: targetAssemblyId, ...householdBoothFilter } }),
        db.household.count({ where: { assemblyId: targetAssemblyId, locationStatus: 'Field_Verified', ...householdBoothFilter } }),
        db.household.count({ where: { assemblyId: targetAssemblyId, locationStatus: 'Geocoded', ...householdBoothFilter } }),
        db.household.count({ where: { assemblyId: targetAssemblyId, visits: { some: {} }, ...householdBoothFilter } }),
        db.household.count({ where: { assemblyId: targetAssemblyId, visits: { some: { status: 'Revisit_Required' } }, ...householdBoothFilter } })
    ]);

    // 3. Events
    const events = await db.event.findMany({
        where: { assemblyId: targetAssemblyId },
        select: { id: true, status: true, expectedAttendance: true, actualAttendance: true }
    });

    const totalEvents = events.length;
    const completedEvents = events.filter((e: any) => e.status === 'Completed').length;
    const ongoingEvents = events.filter((e: any) => e.status === 'Ongoing').length;
    const scheduledEvents = events.filter((e: any) => e.status === 'Scheduled' || e.status === 'Upcoming').length;

    // 4. Tasks & Issues
    const [tasks, issues] = await Promise.all([
        db.task.findMany({
            where: { 
                assemblyId: targetAssemblyId,
                ...(workerProfile ? { 
                    OR: [
                        { workerId: workerProfile.id }, 
                        ...(workerProfile.boothId ? [{ worker: { boothId: workerProfile.boothId } }] : [])
                    ] 
                } : {})
            },
            select: { id: true, status: true }
        }),
        db.issue.findMany({
            where: { 
                assemblyId: targetAssemblyId,
                ...(assignedBoothNumber ? { boothNumber: assignedBoothNumber } : {})
            },
            select: { id: true, status: true, priority: true }
        })
    ]);

    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t: any) => t.status === 'Completed' || t.status === 'Resolved').length;

    const openIssues = issues.filter((i: any) => i.status !== 'Resolved').length;
    const urgentIssues = issues.filter((i: any) => i.status !== 'Resolved' && i.priority === 'Urgent').length;

    // 5. Candidate Party Resolution for Strategic Favorability
    let candidatePartyCode = 'BJP';
    let candidatePartyName = 'भाजपा (BJP)';
    try {
        let partyRaw = assembly?.party;
        if (!partyRaw && user?.id) {
            const dbUser = await db.user.findUnique({
                where: { id: parseInt(user.id.toString(), 10) },
                select: {
                    campaign: { select: { party: true } },
                    assembly: { select: { party: true } }
                }
            });
            partyRaw = dbUser?.campaign?.party || dbUser?.assembly?.party;
        }
        if (partyRaw) {
            const { normalizeParty } = await import('@/lib/form20-parser');
            const norm = normalizeParty(partyRaw);
            candidatePartyCode = norm.code;
            candidatePartyName = norm.nameHi;
        }
    } catch {}

    // 6. Booth-wise Drill-down & Strategic Focus Categorization
    const householdsByBooth = await db.household.groupBy({
        by: ['boothNumber'],
        where: { assemblyId: targetAssemblyId },
        _count: { id: true }
    });

    const visitsByBooth = await db.household.groupBy({
        by: ['boothNumber'],
        where: {
            assemblyId: targetAssemblyId,
            visits: { some: {} }
        },
        _count: { id: true }
    });

    const householdBoothMap = new Map<number, number>(householdsByBooth.map((h: any) => [Number(h.boothNumber), Number(h._count.id)]));
    const visitBoothMap = new Map<number, number>(visitsByBooth.map((v: any) => [Number(v.boothNumber), Number(v._count.id)]));

    const [casteStats, villageStats] = await Promise.all([
        db.voter.groupBy({
            by: ['boothNumber', 'caste', 'casteCategory'],
            where: {
                assemblyId: targetAssemblyId,
                caste: { not: null }
            },
            _count: { id: true },
            orderBy: { _count: { id: 'desc' } }
        }).catch(() => []),
        db.voter.groupBy({
            by: ['boothNumber', 'village'],
            where: {
                assemblyId: targetAssemblyId,
                village: { not: null }
            },
            _count: { id: true },
            orderBy: { _count: { id: 'desc' } }
        }).catch(() => [])
    ]);

    const boothDominantCasteMap = new Map<number, string>();
    const boothDominantCategoryMap = new Map<number, string>();
    for (const row of casteStats) {
        const bNum = Number(row.boothNumber);
        const casteName = (row.caste || '').trim();
        const cat = (row.casteCategory || '').trim();
        if (!bNum) continue;

        if (casteName && casteName !== 'अन्य' && casteName !== 'अज्ञात' && !boothDominantCasteMap.has(bNum)) {
            const catLabel = cat && cat !== casteName ? ` (${cat})` : '';
            boothDominantCasteMap.set(bNum, `${casteName}${catLabel}`);
        }
        if (cat && cat !== 'Unknown' && cat !== 'अज्ञात' && !boothDominantCategoryMap.has(bNum)) {
            boothDominantCategoryMap.set(bNum, cat);
        }
    }

    const boothVillageMap = new Map<number, string>();
    for (const row of villageStats) {
        const bNum = Number(row.boothNumber);
        const vName = (row.village || '').trim();
        if (bNum && vName && !boothVillageMap.has(bNum)) {
            boothVillageMap.set(bNum, vName);
        }
    }

    let highFocusCount = 0;
    let swingCount = 0;
    let strongFavorCount = 0;
    let newBoothsCount = 0;
    let weakBoothsUnassignedCount = 0;

    const boothDrillDown = booths.map((b: any) => {
        const hCount: number = householdBoothMap.get(b.number) || 0;
        const vCount: number = visitBoothMap.get(b.number) || 0;
        const visitPercent = hCount > 0 ? Math.round((vCount / hCount) * 100) : 0;
        const hasTeam = b.workers && b.workers.length > 0;
        const dominantCaste = boothDominantCasteMap.get(b.number) || boothDominantCategoryMap.get(b.number) || '-';
        const village = boothVillageMap.get(b.number) || b.villageNameHi || b.villageNameEn || '-';

        // Parse historical Form 20 results
        let pastResults: any = null;
        let winnerPartyCode = 'OTH';
        let winnerPartyColor = '#64748B';
        let winnerPartyName = 'अज्ञात';
        let candidatePartyPercent = 0;
        let candidatePartyRank = 0;
        let pastFavourability = 'New'; // Strong / Medium / Weak / New
        let focusCategory: 'High_Focus' | 'Swing' | 'Strong_Favor' | 'New_Booth' = 'New_Booth';

        if (b.historicalResults) {
            try {
                pastResults = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                if (pastResults && Array.isArray(pastResults.parties) && pastResults.parties.length > 0) {
                    const top = pastResults.parties[0];
                    winnerPartyCode = top.partyCode;
                    winnerPartyColor = top.partyColor || '#64748B';
                    winnerPartyName = top.partyNameHi || top.party;

                    const candParty = pastResults.parties.find((p: any) => p.partyCode === candidatePartyCode || p.party?.includes(candidatePartyCode));
                    if (candParty) {
                        candidatePartyPercent = candParty.percent;
                        candidatePartyRank = candParty.rank;

                        if (candParty.rank === 1 || candParty.percent >= 45) {
                            pastFavourability = 'Strong';
                            focusCategory = 'Strong_Favor';
                            strongFavorCount++;
                        } else if (candParty.rank === 2 && candParty.percent >= 30) {
                            pastFavourability = 'Medium';
                            focusCategory = 'Swing';
                            swingCount++;
                        } else {
                            pastFavourability = 'Weak';
                            focusCategory = 'High_Focus'; // ज्यादा मेहनत वाला बूथ
                            highFocusCount++;
                            if (!hasTeam) weakBoothsUnassignedCount++;
                        }
                    } else {
                        pastFavourability = 'Weak';
                        focusCategory = 'High_Focus';
                        highFocusCount++;
                        if (!hasTeam) weakBoothsUnassignedCount++;
                    }
                }
            } catch {}
        } else {
            // New booth not present in 2022 elections
            pastFavourability = 'New';
            focusCategory = 'New_Booth';
            newBoothsCount++;
        }

        return {
            boothNumber: b.number,
            name: b.nameHi || b.name || `बूथ संख्या ${b.number}`,
            dominantCaste,
            village,
            totalHouseholds: hCount,
            visitedHouseholds: vCount,
            visitPercent,
            workerCount: b.workers?.length || 0,
            workers: (b.workers || []).map((w: any) => ({ name: w.name, type: w.type, mobile: w.mobile })),
            hasTeam,
            status: visitPercent > 70 ? 'Good' : (visitPercent > 30 ? 'Average' : 'Needs_Attention'),
            // Strategic Intelligence
            pastResults,
            winnerPartyCode,
            winnerPartyColor,
            winnerPartyName,
            candidatePartyPercent,
            candidatePartyRank,
            pastFavourability,
            focusCategory
        };
    });

    // 7. Calculate Unified Strategic Readiness Score
    const { calculateElectionReadiness } = await import('@/lib/readiness-engine');

    const contactedVotersCount = await db.voter.count({
        where: {
            assemblyId: targetAssemblyId,
            OR: [
                { supportStatus: { in: ['Support', 'Oppose'] } },
                { updatedByName: { not: null } },
                { notes: { not: null } }
            ]
        }
    }).catch(() => 0);

    const assignedBoothsCount = booths.filter((b: any) => b.workers && b.workers.length > 0).length;
    const pannaCount = workers.filter((w: any) => w.type === 'PANNA_PRAMUKH' || w.type === 'PANNA').length;

    const readinessData = calculateElectionReadiness({
        totalBooths: booths.length,
        strongFavorCount,
        swingCount,
        highFocusCount,
        newBoothsCount,
        assignedBoothsCount,
        totalWorkers: workers.length,
        pannaPramukhCount: pannaCount,
        totalVoters,
        contactedVotersCount,
        totalHouseholds,
        visitedHouseholdsCount: visitedHouseholds,
        totalEvents,
        completedEvents,
        totalTasks,
        completedTasks
    });

    // 8. Worker-wise Progress
    const workerProgress = workers.map((w: any) => {
        const totalVisits = w.householdVisits?.length || 0;
        const assignedTasks = w.tasks?.length || 0;
        const completedTasksCount = (w.tasks || []).filter((t: any) => t.status === 'Completed').length;

        return {
            id: w.id,
            name: w.name,
            mobile: w.mobile,
            type: w.type,
            boothNumber: w.booth?.number || null,
            totalVisits,
            assignedTasks,
            completedTasks: completedTasksCount
        };
    });

    // Strategic Actionable Alerts
    const actionableAlerts: string[] = [];
    if (highFocusCount > 0) {
        actionableAlerts.push(`🔴 ${highFocusCount} बूथों पर ज्यादा मेहनत की जरूरत है (पिछले चुनाव में वोट कम थे)।`);
    }
    if (weakBoothsUnassignedCount > 0) {
        actionableAlerts.push(`⚠️ ${weakBoothsUnassignedCount} कमजोर बूथों पर अभी तक टीम/बूथ मैनेजर नियुक्त नहीं हैं—यहाँ प्राथमिकता से टीम तैनात करें।`);
    }
    if (swingCount > 0) {
        actionableAlerts.push(`🟡 ${swingCount} बूथ कड़े मुकाबले (स्विंग) वाले हैं—सघन जनसंपर्क से इन्हें जीता जा सकता है।`);
    }
    if (newBoothsCount > 0) {
        actionableAlerts.push(`⚪ ${newBoothsCount} नए बूथ हैं (2022 में नहीं थे)—यहाँ विशेष ग्राउंड सर्वे और टीम असाइनमेंट आवश्यक है।`);
    }

    const finalResult = {
        assembly: {
            id: assembly?.id || targetAssemblyId,
            name: assembly?.name || 'विधानसभा',
            number: assembly?.number || 1
        },
        candidatePartyCode,
        candidatePartyName,
        readinessScore: readinessData.overallScore,
        readiness: readinessData,
        strategicSummary: {
            totalBooths: booths.length,
            highFocusCount,
            swingCount,
            strongFavorCount,
            newBoothsCount,
            weakBoothsUnassignedCount,
            actionableAlerts
        },
        pillars: {
            fieldCoverage: {
                rate: readinessData.components.find(c => c.key === 'field_outreach')?.score || 0,
                visited: visitedHouseholds,
                total: totalHouseholds,
                revisit: revisitHouseholds,
                pending: Math.max(0, totalHouseholds - visitedHouseholds)
            },
            teamAssignment: {
                rate: readinessData.components.find(c => c.key === 'team_structure')?.score || 0,
                assignedBooths: assignedBoothsCount,
                totalBooths: booths.length,
                activeWorkers: workers.length
            },
            householdMapping: {
                rate: readinessData.components.find(c => c.key === 'base_strength')?.score || 0,
                total: totalHouseholds,
                verified: verifiedHouseholds,
                geocoded: geocodedHouseholds,
                unmapped: Math.max(0, totalHouseholds - (verifiedHouseholds + geocodedHouseholds))
            },
            eventExecution: {
                rate: readinessData.components.find(c => c.key === 'campaign_activity')?.score || 0,
                total: totalEvents,
                completed: completedEvents,
                ongoing: ongoingEvents,
                scheduled: scheduledEvents
            },
            taskCompletion: {
                rate: readinessData.components.find(c => c.key === 'campaign_activity')?.score || 0,
                total: totalTasks,
                completed: completedTasks,
                pending: Math.max(0, totalTasks - completedTasks)
            }
        },
        issues: {
            open: openIssues,
            urgent: urgentIssues
        },
        boothDrillDown,
        workerProgress
    };

    // Store in cache
    try {
        progressStatsCache.set(cacheKey, { data: finalResult, timestamp: Date.now() });
    } catch {}

    return finalResult;
}
