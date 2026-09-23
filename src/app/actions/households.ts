'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';

const db = prisma as any;

async function resolveActiveAssemblyId(explicitId?: number | null, userAssemblyId?: number | null): Promise<number> {
    if (explicitId && explicitId > 0) return explicitId;
    if (userAssemblyId && userAssemblyId > 0) return userAssemblyId;
    try {
        const cookieStore = await cookies();
        const activeCookie = cookieStore.get('currentAssemblyId')?.value || cookieStore.get('effectiveAssemblyId')?.value;
        if (activeCookie) {
            const parsed = parseInt(activeCookie, 10);
            if (!isNaN(parsed) && parsed > 0) return parsed;
        }
    } catch {}
    const firstAssembly = await db.assembly.findFirst({
        where: { totalVoters: { gt: 0 } },
        select: { id: true },
        orderBy: { id: 'asc' }
    });
    return firstAssembly?.id || 16;
}

const BOOTH_CENTROIDS: Record<number, { lat: number; lng: number }> = {
    1: { lat: 25.5920, lng: 83.5680 }, // सौरी
    2: { lat: 25.5830, lng: 83.5780 }, // महुआबाग
    3: { lat: 25.5750, lng: 83.5820 }, // लंका / विशेश्वरगंज
    4: { lat: 25.5680, lng: 83.5620 }, // गोराबाजार
    5: { lat: 25.5980, lng: 83.5550 }, // रौज़ा / नुरुद्दीनपुरा
    6: { lat: 25.6050, lng: 83.5880 }, // रजदेपुर
    7: { lat: 25.5800, lng: 83.5750 }, // मिश्रबाजार
    8: { lat: 25.5600, lng: 83.5900 }, // बिंदोलिया
    9: { lat: 25.5880, lng: 83.6020 }, // सुखदेवपुर
    10: { lat: 25.5720, lng: 83.5700 }, // फतेहउल्लाहपुर
};

const CASTE_ALIASES: Record<string, string[]> = {
    'यादव': ['यादव', 'यादव/अहीर', 'अहीर'],
    'ब्राह्मण': ['ब्राह्मण', 'ब्राह्मण/पंडित'],
    'बिंद': ['बिंद', 'बिंद/निषाद', 'निषाद', 'मल्लाह', 'कश्यप', 'कश्यप/निषाद'],
    'कश्यप/निषाद': ['कश्यप/निषाद', 'निषाद', 'मल्लाह', 'कश्यप', 'बिंद', 'केवट', 'साहनी'],
    'राजभर': ['राजभर'],
    'मौर्य/कुशवाहा': ['मौर्य/कुशवाहा', 'मौर्य', 'कुशवाहा', 'सैनी', 'शाक्य'],
    'कुर्मी/पटेल': ['कुर्मी/पटेल', 'कुर्मी', 'पटेल', 'वर्मा', 'कटियार', 'गंगवार'],
    'प्रजापति/कुम्हार': ['प्रजापति/कुम्हार', 'प्रजापति', 'कुम्हार'],
    'विश्वकर्मा': ['विश्वकर्मा', 'लोहार', 'बढ़ई'],
    'पाल/बघेल': ['पाल/बघेल', 'पाल/गडरिया', 'पाल', 'गडरिया', 'बघेल'],
    'क्षत्रिय/राजपूत': ['क्षत्रिय/राजपूत', 'क्षत्रिय', 'राजपूत', 'ठाकुर', 'सिंह', 'चौहान', 'राठौड़', 'सोलंकी', 'तोमर', 'रघुवंशी'],
    'कायस्थ/लाला': ['कायस्थ/लाला', 'कायस्थ', 'लाला', 'श्रीवास्तव', 'सक्सेना', 'निगम', 'माथुर', 'भटनागर', 'अस्थाना', 'खरे'],
    'वैश्य/बनिया': ['वैश्य/बनिया', 'वैश्य', 'बनिया', 'गुप्ता', 'अग्रवाल', 'बंसल', 'जायसवाल', 'चौरसिया', 'साहू', 'केसरी', 'गर्ग', 'गोयल'],
    'जाटव/रविदास': ['जाटव/रविदास', 'जाटव/चमार', 'जाटव', 'चमार', 'भारती', 'गौतम', 'राम'],
    'पासी': ['पासी', 'सरोज', 'रावत'],
    'पासवान': ['पासवान'],
    'धोबी/कनौजिया': ['धोबी/कनौजिया', 'धोबी', 'कनौजिया'],
    'सोनकर/खटीक': ['सोनकर/खटीक', 'सोनकर', 'खटीक'],
    'वाल्मीकि': ['वाल्मीकि'],
    'कोरी': ['कोरी'],
    'मीणा': ['मीणा'],
    'गोंड': ['गोंड'],
    'खरवार': ['खरवार'],
    'अंसारी': ['अंसारी', 'अंसारी/जुलाहा'],
    'खान': ['खान', 'पठान/खान', 'पठान'],
    'सिद्दीकी': ['सिद्दीकी', 'शेख/सिद्दीकी', 'शेख'],
    'कुरैशी': ['कुरैशी', 'कुरैशी/कसाब'],
    'मंसूरी': ['मंसूरी', 'मंसूरी/धुनिया'],
    'सैयद': ['सैयद'],
    'शेख': ['शेख', 'शेख/सिद्दीकी'],
    'पठान': ['पठान', 'पठान/खान'],
    'मुस्लिम समुदाय': ['मुस्लिम समुदाय', 'अंसारी', 'खान', 'सिद्दीकी', 'कुरैशी', 'मंसूरी', 'सैयद', 'पठान', 'शेख']
};

export async function getHouseholds(filters: {
    search?: string;
    boothNumber?: number | string;
    village?: string;
    casteCategory?: string;
    caste?: string;
    familySize?: string;
    hasYouth?: boolean | string;
    locationStatus?: string;
    visitStatus?: string;
    sortBy?: string;
    assignedWorkerId?: number | string;
    page?: number;
    pageSize?: number;
    assemblyId?: number;
}) {
    const session = await auth();
    const user = session?.user as any;
    if (!user) return { households: [], totalCount: 0, page: 1, totalPages: 0, stats: null, options: { booths: [], villages: [] } };

    const targetAssemblyId = await resolveActiveAssemblyId(filters.assemblyId, user.assemblyId);

    const page = filters.page || 1;
    const pageSize = filters.pageSize || 24;
    const skip = (page - 1) * pageSize;

    const where: any = {
        assemblyId: targetAssemblyId
    };

    // If logged-in user is a worker, restrict strictly to their assigned booths
    if (user.role === 'WORKER' && user.id) {
        const workerProfile = await db.worker.findFirst({
            where: { userId: user.id }
        });
        if (workerProfile && workerProfile.assignedBooths) {
            const bNums = String(workerProfile.assignedBooths).split(',').map((x: string) => parseInt(x.trim())).filter((x: number) => !isNaN(x));
            if (bNums.length > 0) {
                where.boothNumber = { in: bNums };
            }
        }
    }

    if (filters.boothNumber && filters.boothNumber !== 'ALL' && filters.boothNumber !== 'सभी बूथ') {
        const bNum = parseInt(String(filters.boothNumber).replace('बूथ ', '').replace('बूथ #', '').replace('#', ''));
        if (!isNaN(bNum)) where.boothNumber = bNum;
    }

    if (filters.village && filters.village !== 'ALL' && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव / मोहल्ले') {
        const { getSearchAliases, cleanAdministrativeSuffix } = await import('@/lib/search-indexer');
        const cleanV = filters.village.trim();
        const baseV = cleanAdministrativeSuffix(cleanV);
        const aliases = getSearchAliases(cleanV);
        if (baseV && !aliases.includes(baseV)) aliases.push(baseV);

        where.OR = aliases.flatMap(alias => [
            { village: { contains: alias } },
            { villageHi: { contains: alias } },
            { villageEn: { contains: alias } }
        ]);
    }

    if (filters.locationStatus && filters.locationStatus !== 'ALL' && filters.locationStatus !== 'सभी') {
        where.locationStatus = filters.locationStatus;
    }

    if (filters.visitStatus && filters.visitStatus !== 'ALL' && filters.visitStatus !== 'सभी') {
        if (filters.visitStatus === 'Visited' || filters.visitStatus === 'संपर्कित') {
            where.visits = { some: {} };
        } else if (filters.visitStatus === 'Pending' || filters.visitStatus === 'बाकी') {
            where.visits = { none: {} };
        }
    }

    // Caste Category Filter
    if (filters.casteCategory && filters.casteCategory !== 'ALL' && filters.casteCategory !== 'सभी वर्ग') {
        const catMap: Record<string, string[]> = {
            'सामान्य': ['General', 'सामान्य', 'GEN'],
            'ओबीसी': ['OBC', 'ओबीसी'],
            'एससी': ['SC', 'एससी'],
            'एसटी': ['ST', 'एसटी']
        };
        const mapped = catMap[filters.casteCategory] || [filters.casteCategory];
        where.voters = {
            ...(where.voters || {}),
            some: {
                ...(where.voters?.some || {}),
                casteCategory: { in: mapped }
            }
        };
    }

    // Specific Caste Filter
    if (filters.caste && filters.caste !== 'ALL' && filters.caste !== 'सभी जाति') {
        const variations = CASTE_ALIASES[filters.caste] || [filters.caste];
        where.voters = {
            ...(where.voters || {}),
            some: {
                ...(where.voters?.some || {}),
                OR: [
                    { caste: { in: variations } },
                    { subCaste: { in: variations } }
                ]
            }
        };
    }

    // Youth Filter (18-35 years)
    if (filters.hasYouth === true || filters.hasYouth === 'true' || filters.hasYouth === 'युवा') {
        where.voters = {
            ...(where.voters || {}),
            some: {
                ...(where.voters?.some || {}),
                age: { gte: 18, lte: 35 }
            }
        };
    }

    if (filters.search) {
        where.OR = [
            { householdCode: { contains: filters.search } },
            { houseNumber: { contains: filters.search } },
            { village: { contains: filters.search } },
            { fullAddress: { contains: filters.search } },
            { voters: { some: { name: { contains: filters.search } } } },
            { voters: { some: { mobile: { contains: filters.search } } } },
            { voters: { some: { epic: { contains: filters.search } } } }
        ];
    }

    // Sorting Order
    let orderBy: any = [{ boothNumber: 'asc' }, { id: 'asc' }];
    if (filters.sortBy === 'size_desc') {
        // Will be sorted in memory for count or id
        orderBy = [{ id: 'asc' }];
    } else if (filters.sortBy === 'recent_visit') {
        orderBy = [{ updatedAt: 'desc' }];
    }

    const [householdsRaw, totalCount, statsRaw, allBooths, allVillages] = await Promise.all([
        db.household.findMany({
            where,
            include: {
                voters: {
                    select: { id: true, name: true, gender: true, age: true, mobile: true, epic: true, isHead: true, caste: true, casteCategory: true, supportStatus: true }
                },
                assignedWorker: {
                    select: { id: true, name: true, mobile: true, type: true }
                },
                visits: {
                    orderBy: { visitDate: 'desc' },
                    take: 1
                }
            },
            orderBy,
            skip,
            take: pageSize
        }),
        db.household.count({ where }),
        db.household.groupBy({
            by: ['locationStatus'],
            where: { assemblyId: targetAssemblyId },
            _count: { id: true }
        }),
        db.household.findMany({
            where: { assemblyId: targetAssemblyId },
            select: { boothNumber: true },
            distinct: ['boothNumber'],
            orderBy: { boothNumber: 'asc' }
        }),
        db.household.findMany({
            where: { assemblyId: targetAssemblyId },
            select: { village: true },
            distinct: ['village'],
            orderBy: { village: 'asc' }
        })
    ]);

    let households = householdsRaw.map((h: any) => {
        const voters = h.voters || [];
        const youthCount = voters.filter((v: any) => v.age >= 18 && v.age <= 35).length;
        const headVoter = voters.find((v: any) => v.isHead) || voters[0] || null;
        
        return {
            ...h,
            voterCount: voters.length,
            youthCount,
            headVoter,
            primaryCaste: headVoter?.caste || voters[0]?.caste || 'सामान्य',
            lastVisit: h.visits?.[0] || null
        };
    });

    // Client-level family size filter if requested
    if (filters.familySize && filters.familySize !== 'ALL' && filters.familySize !== 'सभी परिवार') {
        if (filters.familySize === 'large' || filters.familySize === '7+') {
            households = households.filter((h: any) => h.voterCount >= 7);
        } else if (filters.familySize === 'medium' || filters.familySize === '4-6') {
            households = households.filter((h: any) => h.voterCount >= 4 && h.voterCount <= 6);
        } else if (filters.familySize === 'small' || filters.familySize === '1-3') {
            households = households.filter((h: any) => h.voterCount >= 1 && h.voterCount <= 3);
        }
    }

    if (filters.sortBy === 'size_desc') {
        households.sort((a: any, b: any) => b.voterCount - a.voterCount);
    } else if (filters.sortBy === 'size_asc') {
        households.sort((a: any, b: any) => a.voterCount - b.voterCount);
    } else if (filters.sortBy === 'youth_desc') {
        households.sort((a: any, b: any) => b.youthCount - a.youthCount);
    }

    const totalInAssembly = await db.household.count({ where: { assemblyId: targetAssemblyId } });
    const visitedCount = await db.household.count({
        where: {
            assemblyId: targetAssemblyId,
            visits: { some: {} }
        }
    });

    const statusCounts: Record<string, number> = {
        Field_Verified: 0,
        Geocoded: 0,
        Approximate: 0,
        Unmapped: 0
    };

    statsRaw.forEach((s: any) => {
        if (s.locationStatus) statusCounts[s.locationStatus] = s._count.id;
    });

    return {
        households,
        totalCount,
        page,
        totalPages: Math.ceil(totalCount / pageSize),
        options: {
            booths: allBooths.map((b: any) => b.boothNumber),
            villages: allVillages.map((v: any) => v.village).filter(Boolean)
        },
        stats: {
            total: totalInAssembly,
            fieldVerified: statusCounts.Field_Verified || 0,
            geocoded: statusCounts.Geocoded || 0,
            approximate: statusCounts.Approximate || 0,
            unmapped: statusCounts.Unmapped || 0,
            visited: visitedCount,
            pending: Math.max(0, totalInAssembly - visitedCount)
        }
    };
}

export async function getAssemblyVillagePoints(assemblyIdRaw?: number) {
    const session = await auth();
    const user = session?.user as any;
    const targetAssemblyId = await resolveActiveAssemblyId(assemblyIdRaw, user?.assemblyId);

    // 1. Resolve candidate party
    let candidatePartyCode = 'SP';
    try {
        if (user?.id) {
            const dbUser = await db.user.findUnique({
                where: { id: parseInt(user.id.toString(), 10) },
                select: {
                    campaign: { select: { party: true } },
                    assembly: { select: { party: true } }
                }
            });
            const partyRaw = dbUser?.campaign?.party || dbUser?.assembly?.party || 'SP';
            const { normalizeParty } = await import('@/lib/form20-parser');
            const norm = normalizeParty(partyRaw);
            candidatePartyCode = norm.code;
        }
    } catch {}

    // 2. Fetch Booth results for this assembly
    const boothsData = await db.booth.findMany({
        where: { assemblyId: targetAssemblyId },
        select: {
            number: true,
            nameHi: true,
            villageNameHi: true,
            historicalResults: true,
            status: true
        }
    });

    const boothFavMap: Record<number, { status: 'Support' | 'Oppose' | 'Neutral'; percent: number; party: string }> = {};
    for (const b of boothsData) {
        let bStatus: 'Support' | 'Oppose' | 'Neutral' = 'Neutral';
        let bPercent = 0;
        let bParty = 'SP';
        if (b.historicalResults) {
            try {
                const hist = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                if (hist && Array.isArray(hist.parties) && hist.parties.length > 0) {
                    const top = hist.parties[0];
                    const candP = hist.parties.find((p: any) => p.partyCode === candidatePartyCode || (p.party && p.party.includes(candidatePartyCode)));
                    if (candP) {
                        bPercent = candP.percent || 0;
                        bParty = candP.partyCode || 'SP';
                        if (candP.rank === 1 || candP.percent >= 40) {
                            bStatus = 'Support';
                        } else if (candP.rank === 2 && candP.percent >= 28) {
                            bStatus = 'Neutral';
                        } else {
                            bStatus = 'Oppose';
                        }
                    } else {
                        bStatus = 'Oppose';
                        bParty = top.partyCode || 'OTH';
                    }
                }
            } catch {}
        } else if (b.status) {
            if (b.status === 'Favorable' || b.status === 'Strong') bStatus = 'Support';
            else if (b.status === 'Weak' || b.status === 'Critical') bStatus = 'Oppose';
        }
        boothFavMap[b.number] = { status: bStatus, percent: bPercent, party: bParty };
    }

    // 3. Aggregate villages from Voter and Household table with coordinates
    const villageStats: any[] = await db.$queryRaw`
        SELECT 
            TRIM(COALESCE(NULLIF(v.village, ''), NULLIF(v."villageHi", ''), NULLIF(h.village, ''), 'अज्ञात')) as village,
            COUNT(DISTINCT v.id) as voter_count,
            COUNT(DISTINCT v."familyId") as household_count,
            AVG(h.latitude) as avg_lat,
            AVG(h.longitude) as avg_lng,
            MIN(v."boothNumber") as min_booth,
            MAX(v."boothNumber") as max_booth
        FROM "Voter" v
        LEFT JOIN "Household" h ON v."householdId" = h.id
        WHERE v."assemblyId" = ${targetAssemblyId}
          AND v.village IS NOT NULL
          AND v.village != ''
          AND v.village != 'वार्ड'
        GROUP BY TRIM(COALESCE(NULLIF(v.village, ''), NULLIF(v."villageHi", ''), NULLIF(h.village, ''), 'अज्ञात'))
        ORDER BY voter_count DESC
    `;

    const { getAssemblyCentroid } = await import('@/lib/household-sync');
    const centroid = getAssemblyCentroid(targetAssemblyId);

    const result = villageStats.map((v: any) => {
        const vName = String(v.village || '').trim();
        const vCount = Number(v.voter_count || 0);
        const hCount = Number(v.household_count || 0);
        const minB = Number(v.min_booth || 1);
        const maxB = Number(v.max_booth || minB);

        // Determine dominant support for this village
        let favStatus: 'Support' | 'Oppose' | 'Neutral' = 'Neutral';
        let reason = 'कड़ा मुकाबला / स्विंग';
        const boothFav = boothFavMap[minB] || boothFavMap[maxB];
        if (boothFav) {
            favStatus = boothFav.status;
            reason = favStatus === 'Support' ? `जीत (${boothFav.percent}%)` : favStatus === 'Oppose' ? `विपक्षी बढ़त` : `कड़ा मुकाबला`;
        }

        const pinColor = favStatus === 'Support' ? '#16A34A' : favStatus === 'Oppose' ? '#DC2626' : '#EAB308';

        const lat = v.avg_lat ? parseFloat(Number(v.avg_lat).toFixed(6)) : centroid.lat;
        const lng = v.avg_lng ? parseFloat(Number(v.avg_lng).toFixed(6)) : centroid.lng;

        return {
            name: vName,
            voterCount: vCount,
            householdCount: hCount,
            booths: minB === maxB ? `बूथ #${minB}` : `बूथ #${minB} - #${maxB}`,
            minBooth: minB,
            maxBooth: maxB,
            dominantSupport: favStatus,
            reason,
            pinColor,
            lat,
            lng
        };
    });

    return {
        villages: result,
        totalVillages: result.length,
        assemblyId: targetAssemblyId
    };
}

export async function getHouseholdMapPoints(filters?: {
    assemblyId?: number;
    boothNumber?: number | string;
    village?: string;
    casteCategory?: string;
    familySize?: string;
    visitStatus?: string;
    hasYouth?: boolean | string;
    locationStatus?: string;
    status?: string;
}) {
    const session = await auth();
    const user = session?.user as any;
    const targetAssemblyId = await resolveActiveAssemblyId(filters?.assemblyId, user?.assemblyId);

    const where: any = {
        assemblyId: targetAssemblyId
    };

    // Worker role restriction
    if (user?.role === 'WORKER' && user?.id) {
        const workerProfile = await db.worker.findFirst({
            where: { userId: user.id }
        });
        if (workerProfile && workerProfile.assignedBooths) {
            const bNums = String(workerProfile.assignedBooths).split(',').map((x: string) => parseInt(x.trim())).filter((x: number) => !isNaN(x));
            if (bNums.length > 0) {
                where.boothNumber = { in: bNums };
            }
        }
    }

    if (filters?.boothNumber && (filters.boothNumber as any) !== 'ALL' && (filters.boothNumber as any) !== 'सभी बूथ') {
        const bNum = typeof filters.boothNumber === 'number' ? filters.boothNumber : parseInt(String(filters.boothNumber), 10);
        if (!isNaN(bNum)) {
            where.boothNumber = bNum;
        }
    }

    if (filters?.village && filters.village !== 'ALL' && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव / मोहल्ले') {
        const { getSearchAliases, cleanAdministrativeSuffix } = await import('@/lib/search-indexer');
        const cleanV = filters.village.trim();
        const baseV = cleanAdministrativeSuffix(cleanV);
        const aliases = getSearchAliases(cleanV);
        if (baseV && !aliases.includes(baseV)) aliases.push(baseV);

        where.OR = aliases.flatMap(alias => [
            { village: { contains: alias } },
            { villageHi: { contains: alias } },
            { villageEn: { contains: alias } }
        ]);
    }

    if (filters?.locationStatus && filters.locationStatus !== 'ALL' && filters.locationStatus !== 'सभी') {
        where.locationStatus = filters.locationStatus;
    }

    if (filters?.casteCategory && filters.casteCategory !== 'ALL' && filters.casteCategory !== 'सभी वर्ग') {
        const catMap: Record<string, string[]> = {
            'सामान्य': ['General', 'सामान्य', 'GEN'],
            'ओबीसी': ['OBC', 'ओबीसी'],
            'एससी': ['SC', 'एससी'],
            'एसटी': ['ST', 'एसटी']
        };
        const mapped = catMap[filters.casteCategory] || [filters.casteCategory];
        where.voters = {
            some: {
                casteCategory: { in: mapped }
            }
        };
    }

    if (filters?.hasYouth === true || filters?.hasYouth === 'true') {
        where.voters = {
            some: {
                age: { gte: 18, lte: 35 }
            }
        };
    }

    let households: any[] = [];
    const totalCount = await db.household.count({ where });

    // 1. Resolve candidate party
    let candidatePartyCode = 'SP';
    try {
        if (user?.id) {
            const dbUser = await db.user.findUnique({
                where: { id: parseInt(user.id.toString(), 10) },
                select: {
                    campaign: { select: { party: true } },
                    assembly: { select: { party: true } }
                }
            });
            const partyRaw = dbUser?.campaign?.party || dbUser?.assembly?.party || 'SP';
            const { normalizeParty } = await import('@/lib/form20-parser');
            const norm = normalizeParty(partyRaw);
            candidatePartyCode = norm.code;
        }
    } catch {}

    // 2. Fetch Booth results and Area names for this assembly
    const boothsData = await db.booth.findMany({
        where: { assemblyId: targetAssemblyId },
        select: {
            number: true,
            name: true,
            nameHi: true,
            villageNameHi: true,
            historicalResults: true,
            status: true
        }
    });

    const boothFavorabilityMap: Record<number, { status: 'Support' | 'Oppose' | 'Neutral'; reason: string }> = {};
    const boothAreaMap: Record<number, string> = {};

    for (const b of boothsData) {
        // Extract clean neighborhood/mohalla from booth name if villageNameHi is missing
        let areaName = b.villageNameHi;
        if (!areaName && (b.nameHi || b.name)) {
            const raw = b.nameHi || b.name || '';
            areaName = raw
                .replace(/^(।\d+|\d+|॥\d+)\s*[-–]\s*/g, '')
                .replace(/^(प्राथमिक विद्यालय|जूनियर हाईस्कूल|पूर्व माध्यमिक विद्यालय|कन्या प्राथमिक विद्यालय|कंपोजिट विद्यालय|इण्टर कॉलेज|पब्लिक स्कूल|कॉलेज|स्कूल)\s*/gi, '')
                .replace(/कक्ष\s*संख्या[-–\s]*\d+/gi, '')
                .replace(/रूम\s*नं[-–\s]*\d+/gi, '')
                .replace(/संख्या\s*:\s*.*$/gi, '')
                .replace(/[-–]\s*$/g, '')
                .trim();
        }
        if (areaName) {
            boothAreaMap[b.number] = areaName;
        }

        let bStatus: 'Support' | 'Oppose' | 'Neutral' = 'Neutral';
        let reason = 'तटस्थ / स्विंग बूथ';
        if (b.historicalResults) {
            try {
                const hist = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                if (hist && Array.isArray(hist.parties) && hist.parties.length > 0) {
                    const topParty = hist.parties[0];
                    const candParty = hist.parties.find((p: any) => p.partyCode === candidatePartyCode || (p.party && p.party.includes(candidatePartyCode)));
                    
                    if (candParty) {
                        if (candParty.rank === 1 || candParty.percent >= 40) {
                            bStatus = 'Support';
                            reason = `पिछले चुनाव में जीत (${candParty.percent}%)`;
                        } else if (candParty.rank === 2 && candParty.percent >= 28) {
                            bStatus = 'Neutral';
                            reason = `कड़ा मुकाबला (${candParty.percent}%)`;
                        } else {
                            bStatus = 'Oppose';
                            reason = `विपक्षी गढ़ (${topParty.partyNameHi || topParty.party} जीत)`;
                        }
                    } else {
                        bStatus = 'Oppose';
                        reason = `विपक्षी गढ़ (${topParty.partyNameHi || topParty.party} जीत)`;
                    }
                }
            } catch {}
        } else if (b.status) {
            if (b.status === 'Favorable' || b.status === 'Strong') {
                bStatus = 'Support';
                reason = 'मजबूत समर्थक बूथ';
            } else if (b.status === 'Weak' || b.status === 'Critical') {
                bStatus = 'Oppose';
                reason = 'कमजोर / विरोधी बूथ';
            }
        }
        boothFavorabilityMap[b.number] = { status: bStatus, reason };
    }

    const voterSelect = {
        id: true,
        name: true,
        caste: true,
        age: true,
        isHead: true,
        supportStatus: true,
        votedSentiment: true,
        contactStatus: true,
        isContacted: true
    };

    const isSpecificFilter = (filters?.boothNumber && (filters.boothNumber as any) !== 'ALL' && (filters.boothNumber as any) !== 'सभी बूथ') ||
                            (filters?.village && filters.village !== 'ALL' && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव') ||
                            (filters?.casteCategory && filters.casteCategory !== 'ALL' && filters.casteCategory !== 'सभी वर्ग') ||
                            (filters?.visitStatus && filters.visitStatus !== 'ALL' && filters.visitStatus !== 'सभी');

    if (isSpecificFilter) {
        // Specific filter: Fetch all matching households up to 3500
        households = await db.household.findMany({
            where,
            select: {
                id: true,
                householdCode: true,
                boothNumber: true,
                village: true,
                houseNumber: true,
                latitude: true,
                longitude: true,
                locationStatus: true,
                fullAddress: true,
                voters: {
                    select: voterSelect
                },
                visits: {
                    orderBy: { visitDate: 'desc' },
                    take: 1,
                    select: { status: true, visitDate: true }
                }
            },
            take: 3500,
            orderBy: { id: 'asc' }
        });
    } else {
        // Wide Assembly View: Uniformly distributed across ALL booths and villages so no area is left empty
        try {
            const sampled: any[] = await db.$queryRawUnsafe(`
                WITH ranked_households AS (
                    SELECT 
                        h.id,
                        ROW_NUMBER() OVER (PARTITION BY h."boothNumber" ORDER BY h.id ASC) as rn
                    FROM "Household" h
                    WHERE h."assemblyId" = ${targetAssemblyId}
                      AND h.latitude IS NOT NULL
                      AND h.longitude IS NOT NULL
                )
                SELECT id
                FROM ranked_households
                WHERE rn <= 12
                LIMIT 4000;
            `);

            const sampledIds = sampled.map((s: any) => s.id);

            // Also include any Field_Verified households
            const verified = await db.household.findMany({
                where: { assemblyId: targetAssemblyId, locationStatus: 'Field_Verified' },
                select: { id: true },
                take: 1000
            });
            const verifiedIds = verified.map((v: any) => v.id);

            const allIds = Array.from(new Set([...verifiedIds, ...sampledIds]));

            if (allIds.length > 0) {
                households = await db.household.findMany({
                    where: { id: { in: allIds } },
                    select: {
                        id: true,
                        householdCode: true,
                        boothNumber: true,
                        village: true,
                        houseNumber: true,
                        latitude: true,
                        longitude: true,
                        locationStatus: true,
                        fullAddress: true,
                        voters: {
                            select: voterSelect
                        },
                        visits: {
                            orderBy: { visitDate: 'desc' },
                            take: 1,
                            select: { status: true, visitDate: true }
                        }
                    }
                });
            } else {
                households = await db.household.findMany({
                    where,
                    select: {
                        id: true,
                        householdCode: true,
                        boothNumber: true,
                        village: true,
                        houseNumber: true,
                        latitude: true,
                        longitude: true,
                        locationStatus: true,
                        fullAddress: true,
                        voters: {
                            select: voterSelect
                        },
                        visits: {
                            orderBy: { visitDate: 'desc' },
                            take: 1,
                            select: { status: true, visitDate: true }
                        }
                    },
                    take: 3500
                });
            }
        } catch (err) {
            console.error('Error in sampled map query, falling back to standard findMany:', err);
            households = await db.household.findMany({
                where,
                select: {
                    id: true,
                    householdCode: true,
                    boothNumber: true,
                    village: true,
                    houseNumber: true,
                    latitude: true,
                    longitude: true,
                    locationStatus: true,
                    fullAddress: true,
                    voters: {
                        select: voterSelect
                    },
                    visits: {
                        orderBy: { visitDate: 'desc' },
                        take: 1,
                        select: { status: true, visitDate: true }
                    }
                },
                take: 3500
            });
        }
    }

    let mapped = households.map((h: any) => {
        const voters = h.voters || [];
        const youthCount = voters.filter((v: any) => v.age >= 18 && v.age <= 35).length;
        const headVoter = voters.find((v: any) => v.isHead) || voters[0] || null;

        // Check if household was actually visited by a ground worker
        const isFieldVerified = h.locationStatus === 'Field_Verified' || (h.visits && h.visits.length > 0);

        // Check if ANY voter was manually contacted and verified in person
        const explicitlyContactedVoter = voters.find((v: any) => 
            (v.contactStatus === 'Contacted' || v.isContacted === true) &&
            (v.supportStatus === 'Support' || v.supportStatus === 'Oppose')
        );

        let effectiveStatus: 'Support' | 'Oppose' | 'Neutral' = 'Neutral';
        let statusSource: 'Worker_Verified' | 'Booth_Result' | 'Predicted_Vote' = 'Booth_Result';
        let statusLabel = 'संभावित तटस्थ';

        if (explicitlyContactedVoter || isFieldVerified) {
            // Genuine ground worker verified status!
            statusSource = 'Worker_Verified';
            const s = explicitlyContactedVoter?.supportStatus || (h.locationStatus === 'Field_Verified' ? 'Support' : 'Neutral');
            if (s === 'Support') {
                effectiveStatus = 'Support';
                statusLabel = 'समर्थक (कार्यकर्ता सत्यापित)';
            } else if (s === 'Oppose') {
                effectiveStatus = 'Oppose';
                statusLabel = 'विरोधी (कार्यकर्ता सत्यापित)';
            } else {
                effectiveStatus = 'Neutral';
                statusLabel = 'तटस्थ (कार्यकर्ता सत्यापित)';
            }
        } else {
            // Default until worker verifies it: Fallback to Booth's Past Election Result / Predicted
            const boothFav = boothFavorabilityMap[h.boothNumber];
            if (boothFav) {
                effectiveStatus = boothFav.status;
                statusSource = 'Booth_Result';
                statusLabel = boothFav.status === 'Support'
                    ? `संभावित समर्थक (${boothFav.reason})`
                    : boothFav.status === 'Oppose'
                        ? `संभावित विरोधी (${boothFav.reason})`
                        : `संभावित तटस्थ (${boothFav.reason})`;
            } else {
                statusSource = 'Predicted_Vote';
                statusLabel = 'संभावित (अंसत्यापित)';
            }
        }

        // Color logic:
        // 🟢 Green = #16A34A (समर्थक / Favor)
        // 🔴 Red = #DC2626 (विरोधी / Oppose)
        // 🟡 Yellow = #EAB308 (तटस्थ / Neutral / Swing)
        const pinColor = effectiveStatus === 'Support' ? '#16A34A' : effectiveStatus === 'Oppose' ? '#DC2626' : '#EAB308';

        // Resolve display village / mohalla name
        const rawVillage = (h.village || '').trim();
        const isNumericVillage = !rawVillage || /^\d+$/.test(rawVillage);
        const displayVillage = isNumericVillage ? (boothAreaMap[h.boothNumber] || `वार्ड / क्षेत्र #${h.boothNumber}`) : h.village;

        const rawAddr = (h.fullAddress || '').trim();
        const hasValidAddress = rawAddr && rawAddr !== '0' && rawAddr !== '00' && !rawAddr.startsWith('स॑ख्या : 0') && !rawAddr.startsWith('संख्या : 0');
        const hasInvalidHouse = !h.houseNumber || h.houseNumber === '0' || h.houseNumber === '00' || h.houseNumber === '0/0';

        // Filter out phantom coordinates where neither address, house number nor valid village exists
        const isValidLocation = isFieldVerified || hasValidAddress || !isNumericVillage || !hasInvalidHouse;

        return {
            id: h.id,
            code: h.householdCode,
            boothNumber: h.boothNumber,
            village: displayVillage,
            houseNumber: h.houseNumber && h.houseNumber !== '0' ? h.houseNumber : 'मकान',
            lat: h.latitude || 26.870,
            lng: h.longitude || 80.890,
            locationStatus: h.locationStatus,
            address: hasValidAddress ? h.fullAddress : `${displayVillage}, बूथ #${h.boothNumber}`,
            voterCount: voters.length,
            youthCount,
            headName: headVoter?.name || 'परिवार',
            caste: headVoter?.caste || voters[0]?.caste || 'सामान्य',
            lastVisitStatus: h.visits?.[0]?.status || 'Not_Visited',
            lastVisitDate: h.visits?.[0]?.visitDate || null,
            effectiveStatus,
            statusSource,
            statusLabel,
            pinColor,
            isValidLocation,
            voters: voters.map((v: any) => ({
                id: v.id,
                name: v.name,
                caste: v.caste,
                age: v.age,
                isHead: v.isHead,
                supportStatus: v.supportStatus
            }))
        };
    });

    // 🛑 Filter out phantom pins where location is not valid
    mapped = mapped.filter((h: any) => h.isValidLocation !== false);

    // Optional Filter by Support Status
    if (filters?.status && filters.status !== 'ALL' && filters.status !== 'सभी' && filters.status !== 'सभी स्थिति') {
        mapped = mapped.filter((h: any) => h.effectiveStatus === filters.status);
    }

    if (filters?.familySize && filters.familySize !== 'ALL' && filters.familySize !== 'सभी') {
        if (filters.familySize === 'large' || filters.familySize === '7+') {
            mapped = mapped.filter((h: any) => h.voterCount >= 7);
        } else if (filters.familySize === 'medium' || filters.familySize === '4-6') {
            mapped = mapped.filter((h: any) => h.voterCount >= 4 && h.voterCount <= 6);
        } else if (filters.familySize === 'small' || filters.familySize === '1-3') {
            mapped = mapped.filter((h: any) => h.voterCount >= 1 && h.voterCount <= 3);
        }
    }

    if (mapped.length === 0 && (filters?.village || filters?.boothNumber)) {
        try {
            const voterWhere: any = { assemblyId: targetAssemblyId };
            if (filters?.boothNumber && (filters.boothNumber as any) !== 'ALL' && (filters.boothNumber as any) !== 'सभी बूथ') {
                const bNum = typeof filters.boothNumber === 'number' ? filters.boothNumber : parseInt(String(filters.boothNumber), 10);
                if (!isNaN(bNum)) {
                    voterWhere.boothNumber = bNum;
                }
            }
            if (filters?.village && filters.village !== 'ALL' && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव / मोहल्ले') {
                const cleanV = filters.village.trim();
                voterWhere.OR = [
                    { village: { contains: cleanV } },
                    { villageHi: { contains: cleanV } },
                    { villageEn: { contains: cleanV } }
                ];
            }

            const voterGroups = await db.voter.groupBy({
                by: ['familyId', 'village', 'houseNumber', 'boothNumber'],
                where: voterWhere,
                _count: { id: true },
                take: 1000
            });

            const { getAssemblyCentroid } = await import('@/lib/household-sync');
            const centroid = getAssemblyCentroid(targetAssemblyId);

            mapped = voterGroups.map((g, idx) => ({
                id: `v_${idx}`,
                code: g.familyId || `FAM_${idx}`,
                boothNumber: g.boothNumber || 1,
                village: g.village || 'गांव',
                houseNumber: g.houseNumber || '1',
                voterCount: g._count.id,
                headName: 'मुख्य मतदाता',
                effectiveStatus: 'Neutral',
                statusLabel: 'तटस्थ',
                pinColor: '#EAB308',
                locationStatus: 'Approximate',
                lat: centroid.lat + ((idx % 20) - 10) * 0.001,
                lng: centroid.lng + (Math.floor(idx / 20) - 10) * 0.001
            }));
        } catch (e) {
            console.error('[Voter Map Fallback Error]:', e);
        }
    }

    return {
        points: mapped,
        totalCount: mapped.length || totalCount
    };
}

export async function getHouseholdDetails(id: number) {
    const household = await db.household.findUnique({
        where: { id },
        include: {
            voters: {
                orderBy: [{ isHead: 'desc' }, { age: 'desc' }]
            },
            assignedWorker: {
                select: { id: true, name: true, mobile: true, type: true }
            },
            visits: {
                include: {
                    worker: { select: { id: true, name: true, mobile: true } }
                },
                orderBy: { visitDate: 'desc' }
            },
            assembly: {
                select: { id: true, number: true, name: true, district: true, state: true }
            }
        }
    });

    return household;
}

export async function verifyHouseholdLocation(data: {
    householdId: number;
    latitude: number;
    longitude: number;
    workerId?: number;
    notes?: string;
}) {
    const session = await auth();
    const user = session?.user as any;
    const workerId = data.workerId || user?.workerId || null;

    const updated = await db.household.update({
        where: { id: data.householdId },
        data: {
            latitude: data.latitude,
            longitude: data.longitude,
            locationStatus: 'Field_Verified',
            verifiedAt: new Date(),
            verifiedByWorkerId: workerId,
            notes: data.notes ? data.notes : undefined
        }
    });

    revalidatePath('/households');
    revalidatePath('/households/map');
    return { success: true, household: updated };
}

export async function recordHouseholdVisit(arg1: any, arg2?: any) {
    const session = await auth();
    const user = session?.user as any;

    let householdId: number;
    let status: string = 'Visited';
    let supportStatus: string | undefined;
    let notes: string | undefined;
    let latitude: number | undefined;
    let longitude: number | undefined;
    let workerId: number | undefined = user?.workerId || null;
    let eventId: number | undefined;

    if (typeof arg1 === 'number') {
        householdId = arg1;
        if (typeof arg2 === 'object') {
            status = arg2.status || arg2.visitStatus || 'Visited';
            supportStatus = arg2.supportStatus;
            notes = arg2.notes;
            latitude = arg2.latitude;
            longitude = arg2.longitude;
            eventId = arg2.eventId;
            if (arg2.workerId) workerId = arg2.workerId;
        } else if (typeof arg2 === 'string') {
            status = arg2;
        }
    } else if (typeof arg1 === 'object' && arg1 !== null) {
        householdId = arg1.householdId;
        status = arg1.status || arg1.visitStatus || 'Visited';
        supportStatus = arg1.supportStatus;
        notes = arg1.notes;
        latitude = arg1.latitude;
        longitude = arg1.longitude;
        eventId = arg1.eventId;
        if (arg1.workerId) workerId = arg1.workerId;
    } else {
        return { success: false, error: 'Invalid arguments' };
    }

    const visit = await db.householdVisit.create({
        data: {
            householdId,
            workerId,
            status: status || 'Visited',
            notes: notes || null,
            latitude: latitude || null,
            longitude: longitude || null,
            eventId: eventId || null
        }
    });

    // If coordinates were submitted with visit, update household location
    if (latitude && longitude) {
        await db.household.update({
            where: { id: householdId },
            data: {
                latitude,
                longitude,
                locationStatus: 'Field_Verified',
                verifiedAt: new Date(),
                verifiedByWorkerId: workerId
            }
        });
    }

    // If support status provided, update all voters in that household!
    if (supportStatus) {
        const updateData: any = { supportStatus };
        if (arg2?.votedPartyId !== undefined || (arg1 as any)?.votedPartyId !== undefined) {
            const rawPartyId = arg2?.votedPartyId ?? (arg1 as any)?.votedPartyId;
            updateData.votedPartyId = rawPartyId ? parseInt(rawPartyId.toString()) : null;
        }
        await db.voter.updateMany({
            where: { householdId },
            data: updateData
        });
    }

    revalidatePath('/households');
    revalidatePath('/households/map');
    revalidatePath('/voters');
    return { success: true, visit };
}

export async function recordVoterDirectVisit(data: {
    voterId: number;
    householdId?: number | null;
    latitude?: number | null;
    longitude?: number | null;
    supportStatus?: string;
    votedPartyId?: number | null;
    notes?: string;
}) {
    const session = await auth();
    const user = session?.user as any;
    const workerId = user?.workerId || null;

    const voter = await db.voter.findUnique({
        where: { id: data.voterId }
    });
    if (!voter) return { success: false, error: 'Voter not found' };

    let hId = data.householdId || voter.householdId;

    if (!hId) {
        // Find existing or create household
        const cleanHouse = voter.houseNumber || '1';
        const village = voter.village || 'ग्राम';
        const booth = voter.boothNumber || 1;

        const existing = await db.household.findFirst({
            where: {
                assemblyId: voter.assemblyId,
                boothNumber: booth,
                houseNumber: cleanHouse,
                village: village
            }
        });

        if (existing) {
            hId = existing.id;
        } else {
            const hCode = `H-${booth}-${Date.now().toString().slice(-4)}`;
            const created = await db.household.create({
                data: {
                    assemblyId: voter.assemblyId,
                    householdCode: hCode,
                    boothNumber: booth,
                    houseNumber: cleanHouse,
                    village: village,
                    latitude: data.latitude || null,
                    longitude: data.longitude || null,
                    locationStatus: (data.latitude && data.longitude) ? 'Field_Verified' : 'Estimated',
                    verifiedAt: (data.latitude && data.longitude) ? new Date() : null,
                    verifiedByWorkerId: workerId
                }
            });
            hId = created.id;
        }

        // Link voter and family to household
        await db.voter.update({
            where: { id: voter.id },
            data: { householdId: hId }
        });
    }

    // Call recordHouseholdVisit
    return await recordHouseholdVisit(hId, {
        status: 'Visited',
        supportStatus: data.supportStatus || voter.supportStatus,
        votedPartyId: data.votedPartyId,
        notes: data.notes,
        latitude: data.latitude || undefined,
        longitude: data.longitude || undefined,
        workerId
    });
}

export async function resetVoterVisit(voterId: number) {
    const voter = await db.voter.findUnique({
        where: { id: voterId },
        include: { household: true }
    });
    if (!voter) return { success: false, error: 'Voter not found' };

    if (voter.householdId) {
        // Delete visits for this household
        await db.householdVisit.deleteMany({
            where: { householdId: voter.householdId }
        });
        // Reset household location to Estimated
        await db.household.update({
            where: { id: voter.householdId },
            data: {
                locationStatus: 'Estimated',
                latitude: null,
                longitude: null,
                verifiedAt: null,
                verifiedByWorkerId: null
            }
        });
    }

    // Reset voter status to Neutral
    await db.voter.update({
        where: { id: voterId },
        data: {
            supportStatus: 'Neutral',
            votedPartyId: null
        }
    });

    revalidatePath('/households');
    revalidatePath('/households/map');
    revalidatePath('/voters');
    return { success: true, message: 'विजिट व फील्ड लोकेशन सफलतापूर्वक रीसेट हो गई।' };
}

/**
 * 🗺️ Assembly Boundary GeoJSON Generator (Based on ECI village and booth anchors)
 */
function computeConvexHullWithBuffer(points: [number, number][], bufferPercent: number = 0.03): [number, number][] {
    if (points.length <= 3) return points;
    const sorted = points.slice().sort((a, b) => a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]);
    
    function cross(a: [number, number], b: [number, number], c: [number, number]) {
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    }

    const lower: [number, number][] = [];
    for (const p of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
            lower.pop();
        }
        lower.push(p);
    }
    const upper: [number, number][] = [];
    for (let i = sorted.length - 1; i >= 0; i--) {
        const p = sorted[i];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
            upper.pop();
        }
        upper.push(p);
    }
    lower.pop();
    upper.pop();
    const hull = lower.concat(upper);

    if (hull.length === 0) return points;

    const centerLng = hull.reduce((sum, p) => sum + p[0], 0) / hull.length;
    const centerLat = hull.reduce((sum, p) => sum + p[1], 0) / hull.length;

    const expandedHull: [number, number][] = hull.map(([lng, lat]) => {
        const dLng = lng - centerLng;
        const dLat = lat - centerLat;
        return [
            Number((centerLng + dLng * (1 + bufferPercent)).toFixed(6)),
            Number((centerLat + dLat * (1 + bufferPercent)).toFixed(6))
        ];
    });

    expandedHull.push(expandedHull[0]);
    return expandedHull;
}

export async function getAssemblyBoundary(assemblyId?: number) {
    try {
        const session = await auth();
        const user = session?.user as any;
        const targetId = await resolveActiveAssemblyId(assemblyId, user?.assemblyId);

        const assembly = await db.assembly.findUnique({
            where: { id: targetId },
            select: { id: true, number: true, name: true, nameHindi: true, nameEnglish: true, district: true, isDemoAssembly: true }
        });
        if (!assembly) return { success: false, error: 'विधानसभा नहीं मिली' };

        // 1. Check statically bundled boundary GeoJSON
        const { getBoundaryGeoJson } = await import('@/data/boundaries');
        const staticGeoJson = getBoundaryGeoJson(assembly.number) || getBoundaryGeoJson(targetId);
        if (staticGeoJson) {
            return { success: true, geoJson: staticGeoJson, assembly };
        }

        // 2. Fallback: Group by village & booth points to get convex hull boundary
        const villages = await db.household.groupBy({
            by: ['village'],
            where: {
                assemblyId: targetId,
                latitude: { not: null },
                longitude: { not: null }
            },
            _avg: { latitude: true, longitude: true },
            _min: { latitude: true, longitude: true },
            _max: { latitude: true, longitude: true }
        });

        const points: [number, number][] = [];
        villages.forEach((v: any) => {
            if (v._avg.latitude && v._avg.longitude) points.push([v._avg.longitude, v._avg.latitude]);
            if (v._min.latitude && v._min.longitude) points.push([v._min.longitude, v._min.latitude]);
            if (v._max.latitude && v._max.longitude) points.push([v._max.longitude, v._max.latitude]);
        });

        if (points.length < 3) {
            return { success: false, error: 'पर्याप्त बिंदु उपलब्ध नहीं हैं' };
        }

        const hullCoords = computeConvexHullWithBuffer(points, 0.04);

        const geoJson = {
            type: 'FeatureCollection',
            features: [
                {
                    type: 'Feature',
                    properties: {
                        assemblyId: assembly.id,
                        number: assembly.number,
                        name: assembly.nameHindi || assembly.name,
                        title: `${assembly.number ? assembly.number + ' ' : ''}${assembly.nameHindi || assembly.name} विधानसभा सीमा`,
                        stroke: '#1D4ED8',
                        strokeWidth: 4,
                        fillColor: '#2563EB',
                        fillOpacity: 0.18
                    },
                    geometry: {
                        type: 'Polygon',
                        coordinates: [hullCoords]
                    }
                }
            ]
        };

        return { success: true, geoJson, assembly };
    } catch (e: any) {
        console.error('getAssemblyBoundary error:', e);
        return { success: false, error: e.message };
    }
}



