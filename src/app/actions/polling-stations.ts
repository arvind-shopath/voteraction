'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';

const db = prisma as any;

function cleanPollingStationName(name: string): string {
    if (!name) return 'अज्ञात पोलिंग स्टेशन';
    let cleaned = name.trim();
    // 1. Strip bracketed room/chamber patterns: e.g. (कक्ष संख्या 1), [कमरा नं. 2], (Room No 3), (कक्ष 1), (भाग 1)
    cleaned = cleaned.replace(/\s*[\(\[\{]\s*(?:कक्ष|कमरा|रूम|भाग|room|chamber|hall)?\s*(?:संख्या|नं\.?|क्र\.?|नंबर|no\.?)?\s*[-–:.]?\s*\d*\s*[\)\]\}]\s*$/gi, '');
    // 2. Strip unbracketed room patterns: e.g. कक्ष संख्या 1, कमरा नंबर 2, Room 3
    cleaned = cleaned.replace(/\s*(?:कमरा|कक्ष|रूम|भाग|room|chamber|hall)\s*(?:संख्या|नं\.?|क्र\.?|नंबर|no\.?)?\s*[-–:.]?\s*\d*\s*$/gi, '');
    // 3. Strip standalone trailing numbers preceded by space or hyphen (e.g. "विद्यालय - 2" or "विद्यालय 2")
    cleaned = cleaned.replace(/\s+[-–:.]?\s*(?:नं\.?|no\.?)?\s*\d+\s*$/gi, '');
    // 4. Strip any leftover trailing brackets or punctuation
    cleaned = cleaned.replace(/[\(\[\{][-–:.,\s]*$/g, '').replace(/[-–,।\s]+$/, '').trim();
    return cleaned || name.trim();
}

declare global {
    var __pollingStationsCache: Record<string, { timestamp: number; data: any }> | undefined;
}

export async function clearPollingStationsCache(assemblyId?: number) {
    if (globalThis.__pollingStationsCache) {
        if (assemblyId) {
            Object.keys(globalThis.__pollingStationsCache).forEach(k => {
                if (k.startsWith(`${assemblyId}_`)) {
                    delete globalThis.__pollingStationsCache![k];
                }
            });
        } else {
            globalThis.__pollingStationsCache = {};
        }
    }
}

export async function getPollingStations(targetAssemblyId?: number) {
    try {
        const session = await auth();
        const user = session?.user as any;
        const assemblyId = targetAssemblyId || user?.assemblyId || 20;

        // Check if user is Polling Station Incharge
        const isStationIncharge = (user?.role === 'WORKER' && user?.workerType === 'POLLING_STATION_INCHARGE') || user?.mobile === '0000000005';
        let assignedStationName: string | null = null;
        if (isStationIncharge) {
            const currentWorker = await db.worker.findFirst({
                where: {
                    OR: [
                        ...(user?.id ? [{ userId: parseInt(user.id.toString(), 10) }] : []),
                        ...(user?.mobile ? [{ mobile: user.mobile }] : []),
                        { mobile: '0000000005' },
                        { id: 16 }
                    ],
                    type: 'POLLING_STATION_INCHARGE'
                },
                select: { pollingStationName: true }
            });
            if (currentWorker?.pollingStationName) {
                assignedStationName = cleanPollingStationName(currentWorker.pollingStationName);
            } else if (user?.mobile === '0000000005') {
                assignedStationName = 'प्राथमिक विद्यालय सीतापुर';
            }
        }

        const cacheRoleKey = isStationIncharge ? `ps_${user.id}` : (user?.role || 'ALL');
        const assemKey = `${assemblyId}_${cacheRoleKey}`;
        const now = Date.now();
        if (
            globalThis.__pollingStationsCache &&
            globalThis.__pollingStationsCache[assemKey] &&
            now - globalThis.__pollingStationsCache[assemKey].timestamp < 300000
        ) {
            return globalThis.__pollingStationsCache[assemKey].data;
        }

        // Resolve candidate party for favourability analysis
        let candidatePartyCode = 'IND';
        try {
            if (user?.id) {
                const dbUser = await db.user.findUnique({
                    where: { id: parseInt(user.id.toString(), 10) },
                    select: {
                        campaign: { select: { party: true } },
                        assembly: { select: { party: true } }
                    }
                });
                const partyRaw = dbUser?.campaign?.party || dbUser?.assembly?.party || 'Independent';
                const { normalizeParty } = await import('@/lib/form20-parser');
                const norm = normalizeParty(partyRaw);
                candidatePartyCode = norm.code;
            }
        } catch {}

        const [booths, incharges] = await Promise.all([
            db.booth.findMany({
                where: { assemblyId },
                select: {
                    id: true,
                    number: true,
                    name: true,
                    nameHi: true,
                    nameEn: true,
                    villageNameHi: true,
                    localityMohallaHi: true,
                    wardNo: true,
                    totalVoters: true,
                    historicalResults: true,
                    lokSabhaResults: true,
                    casteEquation: true
                },
                orderBy: { number: 'asc' }
            }),
            db.worker.findMany({
                where: {
                    assemblyId,
                    type: 'POLLING_STATION_INCHARGE'
                },
                select: {
                    id: true,
                    name: true,
                    mobile: true,
                    pollingStationName: true,
                    pollingStationCode: true,
                    user: {
                        select: {
                            image: true
                        }
                    }
                }
            })
        ]);

        const hasCasteEquation = booths.some((b: any) => !!b.casteEquation);
        const boothCasteMap = new Map<number, Array<{ caste: string; cnt: number }>>();

        if (!hasCasteEquation) {
            const casteRows = (await prisma.$queryRaw`
                SELECT "boothNumber", caste, COUNT(*)::int as cnt
                FROM "Voter"
                WHERE "assemblyId" = ${assemblyId} 
                  AND caste IS NOT NULL 
                  AND caste != '' 
                  AND caste != 'Unknown' 
                  AND caste != 'अज्ञात' 
                  AND caste != 'अन्य'
                GROUP BY "boothNumber", caste
            `.catch(() => [])) as any[];

            for (const row of casteRows) {
                const bn = Number(row.boothNumber);
                if (!boothCasteMap.has(bn)) {
                    boothCasteMap.set(bn, []);
                }
                boothCasteMap.get(bn)!.push({
                    caste: row.caste,
                    cnt: Number(row.cnt) || 0
                });
            }
        }

        const inchargeMap = new Map<string, any>();
        for (const inc of incharges) {
            if (inc.pollingStationName) {
                const cleanedIncName = cleanPollingStationName(inc.pollingStationName);
                inchargeMap.set(cleanedIncName, inc);
                inchargeMap.set(inc.pollingStationName.trim(), inc);
            }
        }

        const stationMap = new Map<string, any>();

        for (const b of booths) {
            const rawName = b.nameHi || b.name || '';
            const stationName = cleanPollingStationName(rawName);
            const boothVoters = b.totalVoters || 0;

            if (!stationMap.has(stationName)) {
                stationMap.set(stationName, {
                    id: `ps-${stationMap.size + 1}`,
                    name: stationName,
                    nameEn: cleanPollingStationName(b.nameEn || ''),
                    village: b.villageNameHi || b.localityMohallaHi || '',
                    wardNo: b.wardNo || '',
                    booths: [],
                    boothNumbers: [],
                    totalElectors: 0,
                    incharge: inchargeMap.get(stationName) || null,
                    vs2022: {
                        totalValidVotes: 0,
                        parties: {} as Record<string, { party: string; partyCode: string; candidate: string; votes: number; isWinner?: boolean }>,
                        winnerParty: '',
                        winningMargin: 0,
                        candidatePartyVotes: 0,
                        candidatePartyPercent: 0,
                        favourability: 'Weak'
                    },
                    ls2024: {
                        totalValidVotes: 0,
                        parties: {} as Record<string, { party: string; partyCode: string; candidate: string; votes: number; isWinner?: boolean }>,
                        winnerParty: '',
                        winningMargin: 0
                    },
                    castes: {} as Record<string, number>,
                    categories: {} as Record<string, number>
                });
            }

            const st = stationMap.get(stationName);
            st.booths.push({
                id: b.id,
                number: b.number,
                name: b.nameHi || b.name,
                voters: boothVoters
            });
            st.boothNumbers.push(b.number);
            st.totalElectors += boothVoters;

            // Historical Form 20 (2022 Assembly)
            if (b.historicalResults) {
                try {
                    const hr = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                    const valid = hr.totalValidVotes || hr.totalVotes || 0;
                    st.vs2022.totalValidVotes += valid;

                    if (Array.isArray(hr.parties)) {
                        for (const p of hr.parties) {
                            const pKey = p.partyCode || p.party || 'OTH';
                            if (!st.vs2022.parties[pKey]) {
                                st.vs2022.parties[pKey] = {
                                    party: p.party || pKey,
                                    partyCode: pKey,
                                    candidate: p.candidate || '',
                                    votes: 0
                                };
                            }
                            st.vs2022.parties[pKey].votes += (p.votes || 0);
                        }
                    }
                } catch {}
            }

            // Lok Sabha 2024
            if (b.lokSabhaResults) {
                try {
                    const ls = typeof b.lokSabhaResults === 'string' ? JSON.parse(b.lokSabhaResults) : b.lokSabhaResults;
                    const valid = ls.totalValidVotes || 0;
                    st.ls2024.totalValidVotes += valid;

                    if (Array.isArray(ls.parties)) {
                        for (const p of ls.parties) {
                            const pKey = p.partyCode || p.winnerPartyCode || p.party || 'OTH';
                            if (!st.ls2024.parties[pKey]) {
                                st.ls2024.parties[pKey] = {
                                    party: p.party || pKey,
                                    partyCode: pKey,
                                    candidate: p.candidate || '',
                                    votes: 0
                                };
                            }
                            st.ls2024.parties[pKey].votes += (p.votes || 0);
                        }
                    }
                } catch {}
            }

            // Aggregate Castes for this booth
            if (b.casteEquation) {
                try {
                    const ce = typeof b.casteEquation === 'string' ? JSON.parse(b.casteEquation) : b.casteEquation;
                    if (ce && typeof ce === 'object') {
                        for (const [caste, val] of Object.entries(ce)) {
                            const num = typeof val === 'number' ? val : parseInt(String(val)) || 0;
                            st.castes[caste] = (st.castes[caste] || 0) + num;
                        }
                    }
                } catch {}
            } else {
                const bCastes = boothCasteMap.get(b.number);
                if (bCastes && bCastes.length > 0) {
                    for (const c of bCastes) {
                        st.castes[c.caste] = (st.castes[c.caste] || 0) + c.cnt;
                    }
                }
            }
        }

        const stations = Array.from(stationMap.values()).map((st) => {
            const vsPartiesList = Object.values(st.vs2022.parties).sort((a: any, b: any) => b.votes - a.votes);
            const vsWinner = vsPartiesList[0] as any;
            const vsRunnerUp = vsPartiesList[1] as any;
            const vsMargin = vsWinner && vsRunnerUp ? vsWinner.votes - vsRunnerUp.votes : (vsWinner?.votes || 0);

            // Candidate Party favourability in 2022
            const candParty = vsPartiesList.find((p: any) => 
                p.partyCode === candidatePartyCode || 
                p.party?.includes(candidatePartyCode)
            ) as any;
            let favourability = 'Weak';
            let candidatePartyVotes = 0;
            let candidatePartyPercent = 0;
            if (candParty) {
                candidatePartyVotes = candParty.votes;
                candidatePartyPercent = st.vs2022.totalValidVotes > 0 
                    ? Math.round((candParty.votes / st.vs2022.totalValidVotes) * 100) 
                    : 0;
                const rank = vsPartiesList.findIndex((p: any) => p.partyCode === candParty.partyCode) + 1;
                if (rank === 1 || candidatePartyPercent >= 45) {
                    favourability = 'Strong';
                } else if (rank === 2 && candidatePartyPercent >= 30) {
                    favourability = 'Medium';
                } else {
                    favourability = 'Weak';
                }
            }

            const lsPartiesList = Object.values(st.ls2024.parties).sort((a: any, b: any) => b.votes - a.votes);
            const lsWinner = lsPartiesList[0] as any;
            const lsRunnerUp = lsPartiesList[1] as any;
            const lsMargin = lsWinner && lsRunnerUp ? lsWinner.votes - lsRunnerUp.votes : (lsWinner?.votes || 0);

            // Top 4 castes with count and percent
            const totalStationElectors = st.totalElectors || 1;
            const topCastes = Object.entries(st.castes as Record<string, number>)
                .sort((a, b) => Number(b[1]) - Number(a[1]))
                .slice(0, 4)
                .map(([name, count]) => ({
                    name,
                    count: Number(count),
                    percent: Math.round((Number(count) / totalStationElectors) * 100)
                }));

            // Dominant Category
            const topCategoryEntry = Object.entries(st.categories as Record<string, number>).sort((a, b) => Number(b[1]) - Number(a[1]))[0];
            const dominantCategory = topCategoryEntry ? topCategoryEntry[0] : 'ओबीसी';

            return {
                ...st,
                totalBooths: st.booths.length,
                dominantCategory,
                pastFavourability: favourability,
                vs2022: {
                    totalValidVotes: st.vs2022.totalValidVotes,
                    parties: vsPartiesList,
                    winnerParty: vsWinner?.partyCode || vsWinner?.party || '',
                    winningCandidate: vsWinner?.candidate || '',
                    winningMargin: vsMargin,
                    candidatePartyVotes,
                    candidatePartyPercent,
                    favourability
                },
                ls2024: {
                    totalValidVotes: st.ls2024.totalValidVotes,
                    parties: lsPartiesList,
                    winnerParty: lsWinner?.partyCode || lsWinner?.party || '',
                    winningCandidate: lsWinner?.candidate || '',
                    winningMargin: lsMargin
                },
                topCastes
            };
        });

        let finalStations = stations;
        if (isStationIncharge) {
            if (assignedStationName) {
                const normAssigned = cleanPollingStationName(assignedStationName);
                finalStations = stations.filter(st => {
                    const normSt = cleanPollingStationName(st.name);
                    return normSt === normAssigned || normSt.includes(normAssigned) || normAssigned.includes(normSt);
                });
            }
            if (finalStations.length === 0 && stations.length > 0) {
                finalStations = [stations[0]];
            }
        }

        const totalPollingStations = finalStations.length;
        const totalBooths = finalStations.reduce((acc, s) => acc + s.booths.length, 0);
        const totalElectors = finalStations.reduce((acc, s) => acc + s.totalElectors, 0);
        const assignedIncharges = finalStations.filter(s => !!s.incharge).length;
        const vacantIncharges = totalPollingStations - assignedIncharges;

        const resultData = {
            stations: finalStations,
            stats: {
                totalPollingStations,
                totalBooths,
                totalElectors,
                assignedIncharges,
                vacantIncharges
            }
        };

        if (!globalThis.__pollingStationsCache) globalThis.__pollingStationsCache = {};
        globalThis.__pollingStationsCache[assemKey] = {
            timestamp: now,
            data: resultData
        };

        return resultData;
    } catch (error: any) {
        console.error('Error fetching polling stations:', error);
        return { stations: [], stats: null, error: error.message };
    }
}

export async function assignPollingStationIncharge(data: {
    workerId: number;
    pollingStationName: string;
}) {
    try {
        const updated = await db.worker.update({
            where: { id: data.workerId },
            data: {
                type: 'POLLING_STATION_INCHARGE',
                pollingStationName: data.pollingStationName.trim()
            }
        });
        clearPollingStationsCache();
        revalidatePath('/booths');
        revalidatePath('/polling-stations');
        revalidatePath('/workers');
        return { success: true, worker: updated };
    } catch (error: any) {
        console.error('Error assigning polling station incharge:', error);
        return { success: false, error: error.message };
    }
}

export async function removePollingStationIncharge(workerId: number) {
    try {
        const updated = await db.worker.update({
            where: { id: workerId },
            data: {
                pollingStationName: null,
                pollingStationCode: null
            }
        });
        clearPollingStationsCache();
        revalidatePath('/booths');
        revalidatePath('/polling-stations');
        revalidatePath('/workers');
        return { success: true, worker: updated };
    } catch (error: any) {
        console.error('Error removing polling station incharge:', error);
        return { success: false, error: error.message };
    }
}
