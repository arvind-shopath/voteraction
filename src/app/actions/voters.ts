/* 🔒 LOCKED BY USER */
'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { autoLinkSingleVoterHousehold } from '@/lib/household-sync';

import { auth } from '@/auth';

export async function getVoters(filters: {
    search?: string;
    booth?: string;
    gender?: string;
    status?: string;
    supportSubLayer?: string;
    contactStatus?: string;
    village?: string;
    religion?: string;
    casteCategory?: string;
    caste?: string;
    subCaste?: string;
    surname?: string;
    familySize?: string;
    ageFilter?: string;
    predictedPastVote?: string;
    assemblyId?: number;
    pannaId?: number | string;
    pannaOnly?: boolean;
    verificationStatus?: string;
    eciStatus?: string;
    isHead?: string | boolean;
    isPwD?: string | boolean;
    isImportant?: string | boolean;
    isOutstation?: string | boolean;
    isInfluencer?: string | boolean;
    needsPickup?: string | boolean;
    isVoted?: string;
    votedPartyId?: string;
    page?: number;
    pageSize?: number;
}) {
    const { search, booth, gender, status, supportSubLayer, village, casteCategory, caste, subCaste, surname, familySize, ageFilter, predictedPastVote, assemblyId, pannaId, pannaOnly, verificationStatus, eciStatus, page = 1, pageSize = 25 } = filters;

    const where: any = {};

    const session = await auth();
    const user = session?.user as any;

    if (!user) {
        return { voters: [], totalCount: 0, page: 1, totalPages: 0 };
    }

    // Support for Simulation: ONLY for SUPERADMIN
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const isSuperAdmin = user?.role === 'SUPERADMIN';
    const effectiveRole = (isSuperAdmin ? cookieStore.get('effectiveRole')?.value : null) || user?.role;
    const effectiveWorkerType = isSuperAdmin ? cookieStore.get('effectiveWorkerType')?.value : (user?.workerType || null);

    const userRole = effectiveRole || user?.role;
    const workerType = effectiveWorkerType || user?.workerType;
    const isAdmin = ['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(userRole);
    const workerBoothId = user?.boothId;
    const workerId = user?.workerId;
    const workerBoothNumber = user?.boothNumber;

    if (assemblyId) {
        const parsedAssemId = parseInt(String(assemblyId));
        if (!isNaN(parsedAssemId)) {
            const targetAssem = await prisma.assembly.findFirst({
                where: { OR: [{ id: parsedAssemId }, { number: parsedAssemId }] },
                select: { id: true }
            });
            if (targetAssem) {
                where.assemblyId = targetAssem.id;
            } else {
                where.assemblyId = parsedAssemId;
            }
        }
    }

    // Role-based restrictions
    if (userRole === 'WORKER') {
        let worker: any = null;

        // If we don't have booth in session, we MUST fetch from DB
        const isActuallyAdmin = ['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(user?.role);
        if (!workerBoothNumber || (isActuallyAdmin && effectiveWorkerType) || workerType === 'POLLING_STATION_INCHARGE') {
            worker = await prisma.worker.findUnique({
                where: { userId: parseInt(user.id) },
                include: { booth: true }
            });

            // Simulation Support
            if (!worker && isActuallyAdmin) {
                worker = await prisma.worker.findFirst({
                    where: {
                        assemblyId: assemblyId || user?.assemblyId || 1,
                        type: workerType as any
                    },
                    include: { booth: true }
                });
            }
        }

        if (workerType === 'POLLING_STATION_INCHARGE') {
            const targetAsmId = where.assemblyId || assemblyId || user?.assemblyId || 1;
            let stationName = worker?.pollingStationName;
            if (!stationName && worker?.booth?.name) {
                stationName = worker.booth.name.split('(')[0].trim();
            }

            if (stationName) {
                const sBooths = await prisma.booth.findMany({
                    where: {
                        assemblyId: targetAsmId,
                        name: { contains: stationName }
                    },
                    select: { number: true }
                });
                if (sBooths.length > 0) {
                    where.boothNumber = { in: sBooths.map((b: any) => b.number) };
                } else if (worker?.booth?.number) {
                    where.boothNumber = worker.booth.number;
                }
            } else if (worker?.booth?.number) {
                where.boothNumber = worker.booth.number;
            }
        } else {
            // Enforce booth restriction
            const boothToUse = workerBoothNumber || worker?.booth?.number;
            if (boothToUse && workerType !== 'FIELD') {
                where.boothNumber = boothToUse;
            }
        }

        // Enforce Ground Worker assigned villages
        if ((workerType === 'FIELD' || workerType === 'GROUND') && worker?.assignedVillages) {
            try {
                const assignedVils = JSON.parse(worker.assignedVillages);
                if (Array.isArray(assignedVils) && assignedVils.length > 0) {
                    where.village = { in: assignedVils };
                }
            } catch (e) {}
        }

        if (workerType === 'PANNA_PRAMUKH') {
            // ONLY restrict to assigned voters if explicitly requested (Your Panna view)
            if (pannaOnly || booth === 'my-panna') {
                where.pannaPramukhId = workerId || worker?.id;
            }
        }
    }

    if (search && search.trim()) {
        const rawQ = search.trim();
        // Clean common honorifics (e.g. "श्रीवास्तव जी", "श्री अंजनी")
        const cleanQ = rawQ.replace(/\s+(जी|ji)$/i, '').replace(/^(श्री|डॉ|डॉक्टर|mr|shri|dr)\.?\s+/i, '').trim();
        const q = cleanQ || rawQ;
        const compactQ = q.replace(/\s+/g, '');
        const isEpicQuery = /^[a-zA-Z]{2,4}\d{5,9}$/i.test(compactQ);

        where.OR = [
            { name: { contains: q, mode: 'insensitive' } },
            { nameEn: { contains: q, mode: 'insensitive' } },
            { nameHi: { contains: q } },
            { epic: { contains: compactQ, mode: 'insensitive' } },
            { relativeName: { contains: q, mode: 'insensitive' } },
            { houseNumber: { contains: q, mode: 'insensitive' } },
            { village: { contains: q, mode: 'insensitive' } },
            { villageHi: { contains: q } },
            { villageEn: { contains: q, mode: 'insensitive' } },
            { area: { contains: q, mode: 'insensitive' } },
            { fullAddressHi: { contains: q } },
            { fullAddressEn: { contains: q, mode: 'insensitive' } },
            { mobile: { contains: q } }
        ];

        // 🌐 Bilingual Search: Expand Roman/English query to Hindi aliases (e.g. Alamnagar -> आलमनगर)
        try {
            const { getSearchAliases } = await import('@/lib/search-indexer');
            const aliases = getSearchAliases(q);
            aliases.forEach(alias => {
                if (alias && alias.toLowerCase() !== q.toLowerCase()) {
                    where.OR.push(
                        { name: { contains: alias, mode: 'insensitive' } },
                        { nameHi: { contains: alias } },
                        { village: { contains: alias, mode: 'insensitive' } },
                        { villageHi: { contains: alias } },
                        { fullAddressHi: { contains: alias } }
                    );
                }
            });
        } catch {}

        // Also match cross-fields when 2+ words entered (e.g. "अंजनी श्रीवास्तव", "अंजनी टिकैतगंज")
        const tokens = q.split(/\s+/).filter(Boolean);
        if (tokens.length >= 2) {
            where.OR.push({
                AND: tokens.map(tok => ({
                    OR: [
                        { name: { contains: tok, mode: 'insensitive' } },
                        { nameEn: { contains: tok, mode: 'insensitive' } },
                        { nameHi: { contains: tok } },
                        { relativeName: { contains: tok, mode: 'insensitive' } },
                        { village: { contains: tok, mode: 'insensitive' } },
                        { villageHi: { contains: tok } },
                        { area: { contains: tok, mode: 'insensitive' } },
                        { houseNumber: { contains: tok, mode: 'insensitive' } },
                        { fullAddressHi: { contains: tok } }
                    ]
                }))
            });
        }

        // If candidate or admin searches across assembly, don't restrict to selected booth
        if (isAdmin && q.length >= 2) {
            delete where.boothNumber;
        }
    }

    if (booth && booth !== 'सभी बूथ') {
        const boothNumStr = booth.toString().replace('बूथ ', '');
        const boothNum = parseInt(boothNumStr);
        if (!isNaN(boothNum)) {
            const hasActiveSearch = !!(search && search.trim().length >= 2);
            if (!hasActiveSearch || !isAdmin) {
                where.boothNumber = boothNum;
            }
        }
    }

    if (gender && gender !== 'सभी' && gender !== 'सभी लिंग') {
        where.gender = gender;
    }

    if (familySize && familySize !== 'सभी परिवार') {
        if (familySize === '7+') {
            where.familySize = { gte: 7 };
        } else if (familySize === '1-3') {
            where.familySize = { lte: 3 };
        } else if (familySize === '4-6') {
            where.familySize = { gte: 4, lte: 6 };
        }
    }

    if (ageFilter && ageFilter !== 'सभी आयु') {
        switch (ageFilter) {
            case '18-24': // पहली बार के मतदाता
                where.age = { gte: 18, lte: 24 };
                break;
            case '25-35': // युवा
                where.age = { gte: 25, lte: 35 };
                break;
            case '36-60': // मध्यम
                where.age = { gte: 36, lte: 60 };
                break;
            case '60+': // वरिष्ठ नागरिक
                where.age = { gte: 60 };
                break;
        }
    }

    if (filters.isHead === 'true' || filters.isHead === true) where.isHead = true;
    if (filters.isPwD === 'true' || filters.isPwD === true) where.isPwD = true;
    if (filters.isImportant === 'true' || filters.isImportant === true) where.isImportant = true;
    if (filters.isOutstation === 'true' || filters.isOutstation === true) where.isOutstation = true;
    if (filters.isInfluencer === 'true' || filters.isInfluencer === true) where.isInfluencer = true;
    if (filters.needsPickup === 'true' || filters.needsPickup === true) where.needsPickup = true;

    if (filters.pannaId && filters.pannaId !== 'सभी पन्ना प्रमुख') {
        const pId = parseInt(filters.pannaId.toString());
        if (!isNaN(pId)) {
            where.pannaPramukhId = pId;
        }
    }

    if (filters.isVoted) {
        if (filters.isVoted === 'true' || filters.isVoted === 'Yes') where.isVoted = true;
        else if (filters.isVoted === 'false' || filters.isVoted === 'No') where.isVoted = false;
    }

    if (filters.votedPartyId && filters.votedPartyId !== 'सभी पार्टियां' && filters.votedPartyId !== 'ALL') {
        const pId = parseInt(filters.votedPartyId);
        if (!isNaN(pId)) {
            where.votedPartyId = pId;
        }
    }

    if (['Active', 'In-active', 'Dead', 'Shifted'].includes(status)) {
        where.status = status;
    } else {
        // By default, exclude inactive, deceased, and shifted voters from regular voter queries
        where.status = { notIn: ['In-active', 'Dead', 'Shifted'] };
    }

    if (status && status !== 'समर्थन स्थिति' && status !== 'सभी स्थिति' && status !== 'ALL' && !['Active', 'In-active', 'Dead', 'Shifted'].includes(status)) {
        if (status === 'Support' || status === 'पक्ष') {
            const spCasteOr = [
                { caste: { in: ['यादव', 'यादव/अहीर', 'अहीर', 'अंसारी', 'खान', 'सिद्दीकी', 'कुरैशी', 'मंसूरी', 'सैयद', 'शेख', 'पठान', 'मुस्लिम समुदाय'] } },
                { subCaste: { in: ['यादव', 'अहीर', 'अंसारी', 'खान', 'सिद्दीकी', 'कुरैशी', 'मंसूरी', 'सैयद', 'शेख', 'पठान'] } },
                { religion: { in: ['Muslim', 'मुस्लिम', 'MUSLIM', 'Islam', 'इस्लाम'] } },
                { casteCategory: { in: ['Muslim', 'मुस्लिम', 'MUSLIM'] } }
            ];

            if (supportSubLayer === 'PARTY') {
                where.supportStatus = 'Support_Party';
            } else if (supportSubLayer === 'CANDIDATE') {
                where.supportStatus = 'Support_Candidate';
            } else if (supportSubLayer === 'BOTH') {
                where.supportStatus = 'Support';
            } else {
                where.OR = [
                    ...(where.OR || []),
                    { supportStatus: { in: ['Support', 'Support_Party', 'Support_Candidate'] } },
                    {
                        AND: [
                            { supportStatus: { notIn: ['Oppose', 'Oppose_Party', 'Oppose_Candidate'] } },
                            { OR: spCasteOr }
                        ]
                    }
                ];
            }
        } else if (status === 'Oppose' || status === 'विपक्ष') {
            const opposeCasteOr = [
                { caste: { in: ['ब्राह्मण', 'ब्राह्मण/पंडित', 'क्षत्रिय/राजपूत', 'क्षत्रिय', 'राजपूत', 'ठाकुर', 'सिंह', 'चौहान', 'राठौड़', 'वैश्य/बनिया', 'वैश्य', 'बनिया', 'गुप्ता', 'अग्रवाल', 'जायसवाल', 'कायस्थ/लाला', 'कायस्थ', 'लाला', 'श्रीवास्तव', 'भूमिहार', 'त्यागी', 'मौर्य/कुशवाहा', 'कुर्मी/पटेल', 'राजभर', 'जाटव/रविदास', 'जाटव/चमार', 'जाटव', 'चमार', 'भारती', 'गौतम', 'राम', 'वाल्मीकि', 'पासी'] } },
                { casteCategory: { in: ['General', 'सामान्य', 'GENERAL', 'GEN', 'SC', 'एससी'] } }
            ];

            if (supportSubLayer === 'PARTY') {
                where.supportStatus = 'Oppose_Party';
            } else if (supportSubLayer === 'CANDIDATE') {
                where.supportStatus = 'Oppose_Candidate';
            } else if (supportSubLayer === 'BOTH') {
                where.supportStatus = 'Oppose';
            } else {
                where.OR = [
                    ...(where.OR || []),
                    { supportStatus: { in: ['Oppose', 'Oppose_Party', 'Oppose_Candidate'] } },
                    {
                        AND: [
                            { supportStatus: { notIn: ['Support', 'Support_Party', 'Support_Candidate'] } },
                            { OR: opposeCasteOr }
                        ]
                    }
                ];
            }
        } else if (status === 'Neutral' || status === 'न्यूट्रल') {
            where.supportStatus = { in: ['Neutral', 'तटस्थ', '', null] };
        } else {
            where.supportStatus = status;
        }
    }

    if (filters.verificationStatus && filters.verificationStatus !== 'सभी') {
        where.verificationStatus = filters.verificationStatus;
    }

    if (filters.eciStatus && filters.eciStatus !== 'सभी') {
        if (filters.eciStatus === 'NEW_REQUEST' || filters.eciStatus === 'NOT_IN_LIST') {
            where.eciStatus = { in: ['NEW_REQUEST', 'NOT_IN_LIST'] };
        } else if (filters.eciStatus === 'DELETE_REQUESTED' || filters.eciStatus === 'CORRECTION_REQUIRED') {
            where.eciStatus = { in: ['DELETE_REQUESTED', 'CORRECTION_REQUIRED'] };
        } else if (filters.eciStatus === 'RESOLVED') {
            where.eciStatus = { in: ['RESOLVED_ADDED', 'RESOLVED_DELETED'] };
        } else {
            where.eciStatus = filters.eciStatus;
        }
    } else {
        // By default, exclude unapproved new card requests, deletion requests, and deleted voters from regular list
        where.eciStatus = { notIn: ['NEW_REQUEST', 'NOT_IN_LIST', 'RESOLVED_DELETED', 'DELETE_REQUESTED'] };
    }

    if (village && village !== 'सभी गांव' && village !== 'सभी गांव / वार्ड' && village !== 'ALL') {
        where.village = village;
    }

    if (filters.religion && filters.religion !== 'सभी धर्म' && filters.religion !== 'ALL') {
        const religionMap: Record<string, string[]> = {
            'हिंदू': ['Hindu', 'हिंदू', 'HINDU', 'hindu'],
            'मुस्लिम': ['Muslim', 'मुस्लिम', 'MUSLIM', 'muslim', 'Islam', 'इस्लाम'],
            'सिख': ['Sikh', 'सिख', 'SIKH', 'sikh'],
            'ईसाई': ['Christian', 'ईसाई', 'CHRISTIAN', 'christian'],
            'जैन': ['Jain', 'जैन', 'JAIN', 'jain'],
            'बौद्ध': ['Buddhist', 'बौद्ध', 'BUDDHIST', 'buddhist'],
            'अन्य': ['Other', 'अन्य', 'OTHER', 'other']
        };
        const mapped = religionMap[filters.religion] || [filters.religion];
        where.religion = { in: mapped };
    }

    if (casteCategory && casteCategory !== 'सभी वर्ग') {
        // Map Hindi UI values to English DB values (Constitutional Categories only)
        const casteCategoryMap: Record<string, string[]> = {
            'ओबीसी': ['OBC', 'ओबीसी'],
            'एससी': ['SC', 'एससी'],
            'एसटी': ['ST', 'एसटी'],
            'सामान्य': ['General', 'सामान्य', 'GENERAL', 'GEN'],
            'अज्ञात': ['Unknown', 'अज्ञात', 'UNKNOWN'],
        };
        const mappedValues = casteCategoryMap[casteCategory];
        if (mappedValues) {
            where.casteCategory = { in: mappedValues };
        } else {
            where.casteCategory = casteCategory;
        }

        // 🌟 RULE: 'अज्ञात' strictly means undetermined Hindu/other castes; Muslims belong to Religion filter!
        if (casteCategory === 'अज्ञात' || casteCategory === 'Unknown') {
            where.religion = { notIn: ['Muslim', 'मुस्लिम', 'MUSLIM', 'muslim', 'Islam', 'इस्लाम'] };
        }
    }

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

    if (caste && caste !== 'सभी जाति') {
        const variations = CASTE_ALIASES[caste] || [caste];
        where.OR = [
            ...(where.OR || []),
            { caste: { in: variations } },
            { subCaste: { in: variations } }
        ];
    }

    if (subCaste && subCaste !== 'सभी उपजाति') {
        where.OR = [
            ...(where.OR || []),
            { subCaste: subCaste },
            { surname: subCaste },
            { name: { contains: subCaste } }
        ];
    }

    if (filters.contactStatus && filters.contactStatus !== 'सभी' && filters.contactStatus !== 'सभी संपर्क स्थिति') {
        if (filters.contactStatus === 'Contacted' || filters.contactStatus === 'संपर्कित') {
            where.OR = [
                ...(where.OR || []),
                { supportStatus: { in: ['Support', 'Oppose'] } },
                { updatedByName: { not: null } },
                { notes: { not: null } }
            ];
        } else if (filters.contactStatus === 'Pending' || filters.contactStatus === 'संपर्क बाकी') {
            where.supportStatus = 'Neutral';
            where.updatedByName = null;
            where.notes = null;
        }
    }

    if (surname && surname !== 'सभी उपनाम') {
        where.surname = surname;
    }

    if (predictedPastVote && predictedPastVote !== 'सभी' && predictedPastVote !== 'ALL' && predictedPastVote !== 'सभी पिछला मतदान') {
        const { getPrismaWhereForPredictedVote } = await import('@/lib/voter-lean-engine');
        const pastVoteWhere = getPrismaWhereForPredictedVote(predictedPastVote);
        if (pastVoteWhere) {
            if (pastVoteWhere.OR) {
                where.AND = [
                    ...(where.AND || []),
                    { OR: pastVoteWhere.OR }
                ];
            } else if (pastVoteWhere.NOT) {
                where.AND = [
                    ...(where.AND || []),
                    { NOT: pastVoteWhere.NOT }
                ];
            }
        }
    }

    const campaignId = user?.campaignId;

    let canAccessMasterMobile = true;
    if (campaignId) {
        const campaign = await (prisma as any).campaign.findUnique({
            where: { id: campaignId },
            select: { allowMasterMobileAccess: true }
        });
        if (campaign && campaign.allowMasterMobileAccess === false) {
            canAccessMasterMobile = false;
        }
    }

    const isUnfilteredDefault = !search && (!booth || booth === 'सभी बूथ') && (!village || village === 'सभी गांव') && (!gender || gender === 'सभी') && (!status || status === 'सभी स्थिति') && (!casteCategory || casteCategory === 'सभी वर्ग') && (!caste || caste === 'सभी जाति') && !filters.familySize && !filters.ageFilter;

    // When searching: fetch pageSize+1 rows to determine if there's a next page (no expensive COUNT)
    const isSearching = !!(search && search.trim());
    const fetchCount = isSearching ? pageSize + 1 : pageSize;

    const [voterRows, totalCount] = await Promise.all([
        (prisma.voter as any).findMany({
            where,
            include: {
                votedParty: true,
                ...(campaignId ? {
                    feedbacks: {
                        where: { campaignId },
                        include: { votedParty: true }
                    }
                } : {})
            },
            orderBy: { id: 'asc' },
            skip: (page - 1) * pageSize,
            take: fetchCount
        }),
        isSearching
            ? Promise.resolve(-1)  // Skip expensive COUNT during search
            : (isUnfilteredDefault
                ? (where.assemblyId
                    ? prisma.assembly.findUnique({ where: { id: where.assemblyId }, select: { totalVoters: true } }).then(a => a?.totalVoters || 367797).catch(() => 367797)
                    : prisma.assembly.aggregate({ _sum: { totalVoters: true } }).then(a => a?._sum?.totalVoters || 3641917).catch(() => 3641917))
                : prisma.voter.count({ where }))
    ]);

    // For search: use the extra row to determine hasMore, then slice back to pageSize
    const hasMoreResults = isSearching && voterRows.length > pageSize;
    const voters = isSearching ? voterRows.slice(0, pageSize) : voterRows;
    // Approximate total for search: current page offset + results returned (capped display)
    const effectiveTotalCount = isSearching
        ? ((page - 1) * pageSize + voters.length + (hasMoreResults ? 1 : 0))
        : totalCount;

    // ⚡ Fast In-Memory Cached Assembly Booth Historical results & Hindi Names
    const assemKey = where.assemblyId || 0;
    const now = Date.now();
    let boothHistoryMap: Record<number, any> = {};
    let boothNameMap: Record<number, string> = {};

    if (globalThis.__boothDataCache && globalThis.__boothDataCache[assemKey] && (now - globalThis.__boothDataCache[assemKey].timestamp < 600000)) {
        boothHistoryMap = globalThis.__boothDataCache[assemKey].historyMap || {};
        boothNameMap = globalThis.__boothDataCache[assemKey].nameMap || {};
    } else {
        const distinctBoothNums = Array.from(new Set(voters.map((v: any) => v.boothNumber).filter(Boolean)));
        // If assemblyId is available, fetch all booths for that assembly to cache permanently
        const boothRows = where.assemblyId
            ? await prisma.booth.findMany({
                where: { assemblyId: where.assemblyId },
                select: { number: true, name: true, nameHi: true, historicalResults: true }
            }).catch(() => [])
            : (distinctBoothNums.length > 0 ? await prisma.booth.findMany({
                where: { number: { in: distinctBoothNums as number[] } },
                select: { number: true, name: true, nameHi: true, historicalResults: true }
            }).catch(() => []) : []);

        for (const b of boothRows) {
            if (b.number) {
                boothNameMap[b.number] = b.nameHi || b.name || `बूथ #${b.number}`;
                if (b.historicalResults) {
                    try {
                        boothHistoryMap[b.number] = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                    } catch {}
                }
            }
        }

        if (!globalThis.__boothDataCache) globalThis.__boothDataCache = {};
        globalThis.__boothDataCache[assemKey] = { timestamp: now, historyMap: boothHistoryMap, nameMap: boothNameMap };
    }

    let candidatePartyCode = 'BJP';
    if (where.assemblyId) {
        const assembly = await prisma.assembly.findUnique({
            where: { id: where.assemblyId },
            select: { party: true }
        }).catch(() => null);
        if (assembly?.party) {
            const { normalizeParty } = await import('@/lib/form20-parser');
            candidatePartyCode = normalizeParty(assembly.party).code;
        }
    }

    const { predictVoterPastVote, deriveDefaultSupportStatus } = await import('@/lib/voter-lean-engine');

    const votersWithBoothInfo = voters.map((v: any) => {
        const feedback = (v as any).feedbacks?.[0];
        const effectiveMobile = feedback?.mobile ?? (canAccessMasterMobile ? v.mobile : null);
        const pastVotePredicted = predictVoterPastVote(v, v.boothNumber ? boothHistoryMap[v.boothNumber] : null);
        const defaultSupport = deriveDefaultSupportStatus(pastVotePredicted, candidatePartyCode);
        const resolvedBoothName = v.boothNumber ? (boothNameMap[v.boothNumber] || v.villageHi || v.village || `बूथ #${v.boothNumber}`) : null;

        return {
            ...v,
            // Shadowing global fields with campaign-specific feedback if it exists
            supportStatus: feedback?.supportStatus ?? v.supportStatus,
            notes: feedback?.notes ?? v.notes,
            isVoted: feedback?.isVoted ?? v.isVoted,
            votedPartyId: feedback?.votedPartyId ?? v.votedPartyId,
            votedParty: feedback?.votedParty ?? v.votedParty,
            status: feedback?.status ?? v.status,
            mobile: effectiveMobile,
            updatedByName: feedback?.updatedByName ?? v.updatedByName,
            verificationStatus: feedback?.verificationStatus ?? v.verificationStatus,
            eciStatus: feedback?.eciStatus ?? v.eciStatus,
            boothName: resolvedBoothName,
            booth: v.boothNumber ? { number: v.boothNumber, name: resolvedBoothName, nameHi: resolvedBoothName } : null,
            pastVotePredicted,
            defaultSupport
        };
    });

    return { voters: votersWithBoothInfo, totalCount: effectiveTotalCount, page, totalPages: Math.ceil(effectiveTotalCount / pageSize) };
}

export async function upsertVoters(voterList: any[], assemblyId: number) {
    const results = { created: 0, updated: 0 };

    for (const v of voterList) {
        if (!v.epic) {
            await prisma.voter.create({
                data: {
                    ...v,
                    assemblyId,
                    supportStatus: 'Neutral',
                    status: 'Active'
                }
            });
            results.created++;
            continue;
        }

        const existing = await prisma.voter.findUnique({
            where: { epic: v.epic }
        });

        if (existing) {
            await prisma.voter.update({
                where: { epic: v.epic },
                data: {
                    name: v.name || existing.name,
                    age: v.age || existing.age,
                    gender: v.gender || existing.gender,
                    relativeName: v.relativeName || existing.relativeName,
                    relationType: v.relationType || existing.relationType,
                    houseNumber: v.houseNumber || existing.houseNumber,
                    boothNumber: v.boothNumber || existing.boothNumber,
                    village: v.village || existing.village,
                    area: v.area || existing.area,
                    caste: v.caste || existing.caste,
                    subCaste: v.subCaste || existing.subCaste,
                    surname: v.surname || existing.surname,
                    assemblyId
                }
            });
            results.updated++;
        } else {
            await prisma.voter.create({
                data: {
                    ...v,
                    assemblyId,
                    supportStatus: 'Neutral',
                    status: 'Active'
                }
            });
            results.created++;
        }
    }

    revalidatePath('/voters');
    return results;
}

// Worker/User Action: Update Voter details
export async function updateVoter(voterId: number, data: any) {
    const session = await auth();
    const user = session?.user;
    const campaignId = (user as any)?.campaignId;

    // 1. Separate shared data from isolated feedback
    const sharedFields = {
        name: data.name,
        epic: data.epic,
        age: data.age ? parseInt(data.age.toString()) : undefined,
        gender: data.gender,
        relativeName: data.relativeName,
        relationType: data.relationType,
        houseNumber: data.houseNumber,
        boothNumber: data.boothNumber ? parseInt(data.boothNumber.toString()) : undefined,
        village: data.village,
        area: data.area,
        caste: data.caste,
        subCaste: data.subCaste,
        casteCategory: data.casteCategory,
        surname: data.surname,
        mobile: data.mobile, // ALSO SAVED TO MASTER VOTER RECORD
        isHead: data.isHead !== undefined ? Boolean(data.isHead) : undefined,
        isPwD: data.isPwD !== undefined ? Boolean(data.isPwD) : undefined,
        isImportant: data.isImportant !== undefined ? Boolean(data.isImportant) : undefined,
        isOutstation: data.isOutstation !== undefined ? Boolean(data.isOutstation) : undefined,
        outstationCity: data.outstationCity !== undefined ? (data.outstationCity || null) : undefined,
        isInfluencer: data.isInfluencer !== undefined ? Boolean(data.isInfluencer) : undefined,
        influencerDesignation: data.influencerDesignation !== undefined ? (data.influencerDesignation || null) : undefined,
        needsPickup: data.needsPickup !== undefined ? Boolean(data.needsPickup) : undefined,
        // SYNC POLL DAY DATA TO GLOBAL TABLE
        isVoted: data.isVoted !== undefined ? Boolean(data.isVoted) : undefined,
        votedPartyId: data.votedPartyId !== undefined ? (data.votedPartyId ? parseInt(data.votedPartyId.toString()) : null) : undefined,
        votedSentiment: data.votedSentiment !== undefined ? (data.votedSentiment || null) : undefined,
        supportStatus: data.supportStatus !== undefined ? data.supportStatus : undefined,
        notes: data.notes !== undefined ? (data.notes || null) : undefined
    };

    const feedbackFields = {
        supportStatus: data.supportStatus,
        notes: data.notes,
        isVoted: data.isVoted,
        status: data.status,
        mobile: data.mobile,
        votedSentiment: data.votedSentiment,
        votedPartyId: data.votedPartyId ? parseInt(data.votedPartyId.toString()) : undefined,
        verificationStatus: data.verificationStatus,
        eciStatus: data.eciStatus
    };

    // CRITICAL: Poll Day Check for isVoted
    if (data.isVoted === true) {
        const userRole = (user as any)?.role;
        const isAdminOrCandidate = ['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(userRole);

        if (!isAdminOrCandidate) {
            const targetAssemblyId = (user as any)?.assemblyId || 1;
            const assembly = await prisma.assembly.findUnique({
                where: { id: targetAssemblyId },
                select: { electionDate: true }
            });

            if (!assembly?.electionDate) {
                throw new Error("मतदान की तारीख (Election Date) अभी तय नहीं की गई है।");
            } else {
                const today = new Date();
                const election = new Date(assembly.electionDate);
                const isSameDay = today.getFullYear() === election.getFullYear() &&
                    today.getMonth() === election.getMonth() &&
                    today.getDate() === election.getDate();

                if (!isSameDay) {
                    throw new Error("मतदान की स्थिति (Voted Status) केवल मतदान के दिन ही बदली जा सकती है।");
                }
            }
        }
    }

    // Filter out undefined values to avoid overwriting with null
    const cleanShared = Object.fromEntries(Object.entries(sharedFields).filter(([_, v]) => v !== undefined));
    const cleanFeedback = Object.fromEntries(Object.entries(feedbackFields).filter(([_, v]) => v !== undefined));

    // Capture who changed it
    let updatedByName = null;
    if (user && user.name) {
        const userRole = (user as any).role;
        updatedByName = user.name + (userRole && userRole !== 'ADMIN' ? ` (${userRole})` : '');
    }

    // 2. Update Shared Voter Table (Universal sync)
    if (Object.keys(cleanShared).length > 0) {
        const userRole = (user as any)?.role;

        // If Admin/Candidate, update directly
        if (['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(userRole)) {
            await prisma.voter.update({
                where: { id: voterId },
                data: {
                    ...cleanShared,
                    updatedByName: updatedByName || 'कैंडिडेट'
                }
            });
        } else {
            // Worker / Demo / Ground role:
            // Survey and operational tag fields MUST directly update the Voter table
            // so workers/booths see immediate changes!
            const operationalKeys = [
                'isOutstation', 'outstationCity', 'isInfluencer', 'influencerDesignation',
                'needsPickup', 'isPwD', 'isImportant', 'caste', 'subCaste', 'casteCategory',
                'surname', 'mobile', 'supportStatus', 'notes', 'isVoted', 'votedPartyId', 'votedSentiment', 'isHead'
            ];
            const directUpdateData: any = {};
            const requestData: any = {};

            for (const [key, val] of Object.entries(cleanShared)) {
                if (operationalKeys.includes(key)) {
                    directUpdateData[key] = val;
                } else {
                    requestData[key] = val;
                }
            }

            if (Object.keys(directUpdateData).length > 0) {
                await prisma.voter.update({
                    where: { id: voterId },
                    data: {
                        ...directUpdateData,
                        updatedByName: updatedByName || 'कार्यकर्ता'
                    }
                });
            }

            // Only core ECI legal fields (name, epic, age, relativeName, etc.) create pending edit requests for workers
            if (Object.keys(requestData).length > 0) {
                let realWorkerId = (user as any).workerId;
                if (!realWorkerId) {
                    const w = await prisma.worker.findUnique({ where: { userId: parseInt((user as any).id) } });
                    realWorkerId = w?.id;
                }

                if (realWorkerId) {
                    const assemblyId = (user as any).assemblyId;
                    if (assemblyId) {
                        await (prisma as any).voterEditRequest.create({
                            data: {
                                voterId,
                                workerId: realWorkerId,
                                assemblyId,
                                changes: JSON.stringify(requestData),
                                status: 'PENDING'
                            }
                        });
                    }
                }
            }
        }
    }

    // 3. Update Isolated Feedback
    if (campaignId) {
        // If in a campaign, we update the feedback table.
        // The user mentioned "isolation" - so we should avoid syncing supportStatus back to the global Voter record
        // if they want separate data. However, physical details (sharedFields) should still sync.
        await (prisma as any).voterFeedback.upsert({
            where: {
                voterId_campaignId: { voterId, campaignId }
            },
            create: {
                voterId,
                campaignId,
                ...cleanFeedback,
                updatedByName
            },
            update: {
                ...cleanFeedback,
                updatedByName
            }
        });
    } else {
        // Admin Mode: Update global voter record for feedback too if not in campaign
        await (prisma.voter as any).update({
            where: { id: voterId },
            data: { ...cleanFeedback, updatedByName }
        });
    }

    // Log data change in audit trail
    try {
        const { logDataChange } = await import('@/lib/data-logger');
        const userObj = user as any;
        const voterInfo = await prisma.voter.findUnique({
            where: { id: voterId },
            select: { name: true, epic: true, village: true, boothNumber: true, assemblyId: true }
        });

        const changeSummary = [];
        if (cleanFeedback.supportStatus) changeSummary.push(`समर्थन: ${cleanFeedback.supportStatus}`);
        if (cleanFeedback.mobile) changeSummary.push(`मोबाइल: ${cleanFeedback.mobile}`);
        if (cleanShared.caste) changeSummary.push(`जाति: ${cleanShared.caste}`);
        if (cleanShared.isHead !== undefined) changeSummary.push(cleanShared.isHead ? 'परिवार मुखिया बनाया' : 'मुखिया हटाया');
        if (cleanShared.village) changeSummary.push(`गांव: ${cleanShared.village}`);

        const detailsText = changeSummary.length > 0 
            ? `मतदाता ${voterInfo?.name || voterId} (${voterInfo?.epic || ''}) के आंकड़े बदले: ${changeSummary.join(', ')}`
            : `मतदाता ${voterInfo?.name || voterId} का डेटा अपडेट किया गया`;

        await logDataChange({
            assemblyId: voterInfo?.assemblyId || userObj?.assemblyId,
            userId: userObj?.id,
            userName: userObj?.name || userObj?.username,
            userRole: userObj?.workerType || userObj?.role,
            userMobile: userObj?.mobile || userObj?.phone,
            action: 'VOTER_UPDATE',
            changeType: cleanFeedback.supportStatus ? 'SUPPORT_STATUS' : 'VOTER_UPDATE',
            tableName: 'Voter',
            recordId: voterId,
            details: detailsText,
            newValue: { ...cleanShared, ...cleanFeedback }
        });
    } catch (e) {}

    revalidatePath('/voters');
    revalidatePath('/admin/logs');

    // 4. Sync Family Size for manual updates
    if (cleanShared.village !== undefined || cleanShared.houseNumber !== undefined) {
        const voter = await prisma.voter.findUnique({ where: { id: voterId } });
        if (voter && voter.houseNumber) {
            const count = await prisma.voter.count({
                where: {
                    village: voter.village || '',
                    houseNumber: voter.houseNumber,
                    assemblyId: voter.assemblyId
                }
            });
            await prisma.voter.updateMany({
                where: {
                    village: voter.village || '',
                    houseNumber: voter.houseNumber,
                    assemblyId: voter.assemblyId
                },
                data: { familySize: count }
            });
        }
    }

    // 5. Add Points
    if (user && (user as any).id) {
        const { addWorkerPoints } = await import('./worker');
        await addWorkerPoints(parseInt((user as any).id), 'VOTER_UPDATE', 20, `Updated Voter: ${voterId}`);
    }
}

export async function createVoter(data: any) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    // Prioritize assemblyId from data (for simulation) then terminal session
    const assemblyId = data.assemblyId || (session?.user as any)?.assemblyId;

    if (!assemblyId) throw new Error("Assembly mapping required");

    // Check for existing EPIC
    if (data.epic) {
        const existing = await prisma.voter.findUnique({
            where: { epic: data.epic }
        });
        if (existing) {
            throw new Error(`EPIC ${data.epic} already exists for voter: ${existing.name}`);
        }
    }

    // Capture who created it
    const userName = session?.user?.name || 'Unknown';
    const effectiveWorkerType = (session?.user as any)?.workerType;
    const isBoothManager = effectiveWorkerType === 'BOOTH_MANAGER';

    // Validation: Name is required
    if (!data.name) {
        throw new Error("Voter name is required.");
    }

    // Process Booth Number
    let processedBoothNumber: number | null = null;
    if (data.boothNumber) {
        processedBoothNumber = parseInt(data.boothNumber.toString());
        if (isNaN(processedBoothNumber)) processedBoothNumber = null;
    }

    // Process Age
    let processedAge: number | null = null;
    if (data.age) {
        processedAge = parseInt(data.age.toString());
        if (isNaN(processedAge)) processedAge = null;
    }

    const voter = await prisma.voter.create({
        data: {
            name: data.name,
            age: processedAge,
            gender: data.gender || 'M',
            relativeName: data.relativeName,
            relationType: data.relationType, // Corrected from relationshipType
            houseNumber: data.houseNumber,
            mobile: data.mobile,
            epic: data.epic || null,
            village: data.village,
            area: data.area, // Corrected from address
            supportStatus: data.supportStatus || 'Neutral',
            boothNumber: processedBoothNumber,
            assemblyId: parseInt(assemblyId.toString()),
            verificationStatus: userRole === 'ADMIN' || userRole === 'CANDIDATE' ? 'VERIFIED' : 'PENDING', // Changed MANAGER to CANDIDATE based on original
            eciStatus: data.eciStatus || 'IN_LIST',
            caste: data.caste,
            subCaste: data.subCaste,
            casteCategory: data.casteCategory,
            updatedByName: userName,
        }
    });

    // ⚡ Auto-cluster into Household, establish geo anchor & assign head
    await autoLinkSingleVoterHousehold(voter.id);

    revalidatePath('/voters');
    revalidatePath('/households');
    return { success: true, voter };
}

export async function verifyVoter(voterId: number) {
    const session = await auth();
    const user = session?.user;
    if (!user) throw new Error("Unauthorized");

    await (prisma.voter as any).update({
        where: { id: voterId },
        data: { verificationStatus: 'VERIFIED' }
    });

    // ⚡ Auto-cluster into Household, establish geo anchor & assign head
    await autoLinkSingleVoterHousehold(voterId);

    // Also update in feedback if exists
    const campaignId = (user as any)?.campaignId;
    if (campaignId) {
        await (prisma as any).voterFeedback.updateMany({
            where: { voterId, campaignId },
            data: { verificationStatus: 'VERIFIED' }
        });
    }

    revalidatePath('/voters');
    revalidatePath('/households');
    return { success: true };
}

export async function deleteVoter(id: number) {
    await prisma.voter.delete({ where: { id } });
    revalidatePath('/voters');
}

export async function moveVoterToFamily(voterId: number, houseNumber: string, village: string, area: string) {
    await prisma.voter.update({
        where: { id: voterId },
        data: { houseNumber, village, area }
    });
    revalidatePath('/voters');
}

export async function addToFamily(voterId: number, houseNumber: string, village: string, area: string) {
    return moveVoterToFamily(voterId, houseNumber, village, area);
}

export async function separateFromFamily(voterId: number, reason: string, newHouseNumber?: string, notes?: string) {
    const voter = await prisma.voter.findUnique({
        where: { id: voterId },
        select: {
            id: true,
            name: true,
            familyId: true,
            assemblyId: true,
            boothNumber: true,
            houseNumber: true,
            village: true,
            isHead: true,
            notes: true
        }
    });

    if (!voter) throw new Error('Voter not found');

    const oldFamilyId = voter.familyId;
    const cleanHouse = newHouseNumber?.trim() || `${voter.houseNumber || '1'}/A`;
    const newFamilyId = `FAM_${voter.assemblyId}_B${voter.boothNumber || 0}_SEP_${Date.now()}`;

    const separationNote = `[पारिवारिक पृथक्करण / अलग परिवार] कारण: ${reason || 'पारिवारिक बंटवारा'}${notes ? ` | टिप्पणी: ${notes}` : ''}`;
    const combinedNotes = voter.notes ? `${voter.notes}\n${separationNote}` : separationNote;

    // 1. Update the separated voter: new familyId, new houseNumber, isHead = true (new independent family)
    await prisma.voter.update({
        where: { id: voterId },
        data: {
            familyId: newFamilyId,
            houseNumber: cleanHouse,
            familySize: 1,
            isHead: true,
            notes: combinedNotes
        }
    });

    // 2. If the separated voter was the head of the old family, promote the oldest male in the old family to be the new head
    if (oldFamilyId) {
        const remainingMembers = await prisma.voter.findMany({
            where: { familyId: oldFamilyId, id: { not: voterId } },
            select: { id: true, age: true, gender: true, isHead: true }
        });

        // Update family size for old family
        await prisma.voter.updateMany({
            where: { familyId: oldFamilyId },
            data: { familySize: remainingMembers.length }
        });

        // If the old family lost its head or has no head now, pick the oldest male (or oldest female)
        const hasActiveHead = remainingMembers.some(m => m.isHead);
        if (!hasActiveHead && remainingMembers.length > 0) {
            remainingMembers.sort((a, b) => {
                const isAMale = (a.gender === 'M' || a.gender === 'Male' || a.gender === 'पुरुष') ? 1 : 0;
                const isBMale = (b.gender === 'M' || b.gender === 'Male' || b.gender === 'पुरुष') ? 1 : 0;
                if (isAMale !== isBMale) return isBMale - isAMale;
                return (b.age || 0) - (a.age || 0);
            });
            await prisma.voter.update({
                where: { id: remainingMembers[0].id },
                data: { isHead: true }
            });
        }
    }

    revalidatePath('/voters');
    return { success: true, message: 'सदस्य को नए परिवार में सफलतापूर्वक अलग कर दिया गया।' };
}

export async function removeFromFamily(voterId: number) {
    return separateFromFamily(voterId, 'पारिवारिक बंटवारा');
}

export async function searchVotersForFamily(query: string, assemblyId: number) {
    return await prisma.voter.findMany({
        where: {
            assemblyId,
            OR: [
                { name: { contains: query } },
                { epic: { contains: query } }
            ]
        },
        take: 5
    });
}

export async function exportVotersToCSV(filters: any) {
    // Only Admin can do this (verified via role in real app, here we just fetch)
    const result = await getVoters({ ...filters, pageSize: 50000 }); // Fetch large batch
    const voters = result.voters;

    const headers = ["ID", "Name", "Age", "Gender", "Epic", "Mobile", "HouseNumber", "Booth", "Village", "Caste", "SupportStatus", "Status", "Notes"];
    const rows = voters.map((v: any) => [
        v.id,
        v.name,
        v.age,
        v.gender,
        v.epic,
        v.mobile,
        v.houseNumber,
        v.boothNumber,
        v.village,
        v.caste,
        v.supportStatus,
        v.status,
        v.notes?.replace(/\n/g, ' ')
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    return csvContent;
}

// Legacy wrapper/alias for compatibility
export async function updateVoterFeedback(voterId: number, data: any) {
    return updateVoter(voterId, data);
}

export async function getVoterWithFamily(voterId: number) {
    const session = await auth();
    const campaignId = (session?.user as any)?.campaignId;

    const voter = await (prisma.voter as any).findUnique({
        where: { id: voterId },
        include: campaignId ? {
            feedbacks: { where: { campaignId } }
        } : undefined
    });

    if (!voter) return null;

    // Merge feedback
    const feedback_v = (voter as any).feedbacks?.[0];
    const mergedVoter = {
        ...voter,
        supportStatus: (feedback_v as any)?.supportStatus ?? (voter as any).supportStatus,
        notes: (feedback_v as any)?.notes ?? (voter as any).notes,
        isVoted: (feedback_v as any)?.isVoted ?? (voter as any).isVoted,
        status: (feedback_v as any)?.status ?? (voter as any).status,
        mobile: (feedback_v as any)?.mobile ?? (voter as any).mobile,
        updatedByName: (feedback_v as any)?.updatedByName ?? (voter as any).updatedByName,
    };

    // Find family members using familyId or tight booth+house+relative match
    const familyWhere: any = { assemblyId: voter.assemblyId };
    if (voter.familyId) {
        familyWhere.familyId = voter.familyId;
    } else if (voter.houseNumber && voter.village) {
        familyWhere.houseNumber = voter.houseNumber;
        familyWhere.village = voter.village;
        familyWhere.boothNumber = voter.boothNumber;
        if (voter.relativeName) {
            familyWhere.relativeName = voter.relativeName;
        }
    } else {
        familyWhere.id = voter.id;
    }

    const family = await (prisma.voter as any).findMany({
        where: familyWhere,
        include: campaignId ? {
            feedbacks: { where: { campaignId } }
        } : undefined,
        orderBy: { age: 'desc' }
    });

    const mergedFamily = family.map((f: any) => {
        const feedback = (f as any).feedbacks?.[0];
        return {
            ...f,
            supportStatus: feedback?.supportStatus ?? f.supportStatus,
            notes: feedback?.notes ?? f.notes,
            isVoted: feedback?.isVoted ?? f.isVoted,
            status: feedback?.status ?? f.status,
            mobile: feedback?.mobile ?? f.mobile,
            updatedByName: feedback?.updatedByName ?? f.updatedByName,
        };
    });

    // Map booth names
    const boothNumbers = [...new Set(family.map((f: any) => f.boothNumber).filter((n: any) => n !== null))] as number[];
    const booths = await prisma.booth.findMany({
        where: { number: { in: boothNumbers }, assemblyId: (voter as any).assemblyId }
    });
    const boothMap: Record<number, string> = {};
    booths.forEach((b: any) => boothMap[b.number] = b.nameHi || b.name || '');

    const familyWithBooth = mergedFamily.map((f: any) => ({
        ...f,
        boothName: f.boothNumber ? boothMap[f.boothNumber] : null
    }));

    // Fetch Household Info
    let householdInfo = null;
    if (voter.householdId) {
        householdInfo = await prisma.household.findUnique({
            where: { id: voter.householdId },
            include: {
                visits: {
                    orderBy: { visitDate: 'desc' },
                    take: 1
                }
            }
        });
    } else if (voter.houseNumber && voter.village && voter.boothNumber) {
        householdInfo = await prisma.household.findFirst({
            where: {
                assemblyId: voter.assemblyId,
                boothNumber: voter.boothNumber,
                houseNumber: voter.houseNumber,
                village: voter.village
            },
            include: {
                visits: {
                    orderBy: { visitDate: 'desc' },
                    take: 1
                }
            }
        });
    }

    return {
        ...mergedVoter,
        boothName: voter.boothNumber ? boothMap[voter.boothNumber] : null,
        household: householdInfo,
        family: familyWithBooth
    };
}

export async function setHeadOfFamily(voterId: number) {
    const voter = await prisma.voter.findUnique({
        where: { id: voterId },
        select: { id: true, familyId: true, boothNumber: true, houseNumber: true, assemblyId: true, village: true }
    });
    if (!voter) throw new Error('Voter not found');

    // 1. Reset isHead for all other members in this family / household
    if (voter.familyId) {
        await prisma.voter.updateMany({
            where: { familyId: voter.familyId, assemblyId: voter.assemblyId },
            data: { isHead: false }
        });
    } else if (voter.boothNumber && voter.houseNumber) {
        await prisma.voter.updateMany({
            where: {
                assemblyId: voter.assemblyId,
                boothNumber: voter.boothNumber,
                houseNumber: voter.houseNumber
            },
            data: { isHead: false }
        });
    }

    // 2. Set this voter as head
    const updated = await prisma.voter.update({
        where: { id: voterId },
        data: { isHead: true }
    });

    revalidatePath('/voters');
    return { success: true, voter: updated };
}

export async function getFilterOptions(assemblyId?: number) {
    let effectiveAssemblyId = assemblyId;
    if (!effectiveAssemblyId) {
        try {
            const session = await auth();
            if ((session?.user as any)?.assemblyId) {
                effectiveAssemblyId = Number((session.user as any).assemblyId);
            }
        } catch (e) {}
    }

    const assemKey = effectiveAssemblyId || 0;
    const now = Date.now();
    if (globalThis.__filterOptionsCache && globalThis.__filterOptionsCache[assemKey] && (now - globalThis.__filterOptionsCache[assemKey].timestamp < 300000)) {
        const cached = globalThis.__filterOptionsCache[assemKey].data;
        if (cached && Array.isArray(cached.villages) && cached.villages.length > 0) {
            return cached;
        }
    }

    const where = effectiveAssemblyId ? { assemblyId: effectiveAssemblyId } : {};

    let assemblyState = 'National';
    let assemblyName = '';
    let assemblyNumber: number | null = null;
    let fullAssemblyData: any = null;
    if (effectiveAssemblyId) {
        const assembly = await (prisma as any).assembly.findUnique({
            where: { id: effectiveAssemblyId },
            select: {
                id: true,
                name: true,
                nameHindi: true,
                number: true,
                state: true,
                candidateName: true,
                candidateImageUrl: true,
                party: true,
                logoUrl: true,
                symbolName: true,
                symbolImageUrl: true,
                candidateVoiceUrl: true,
                voiceMessageTitle: true,
                whatsappTemplateText: true,
                campaignTags: true,
                enabledFeatures: true,
            }
        });
        if (assembly) {
            fullAssemblyData = assembly;
            assemblyState = assembly.state;
            assemblyName = assembly.nameHindi || assembly.name;
            assemblyNumber = assembly.number;
        }
    }

    const [registeredBooths, allParties, pannaPramukhs, boothManagers, rawVillages, rawCastes, rawVoterBooths] = await Promise.all([
        prisma.booth.findMany({
            where,
            select: { number: true, name: true, nameHi: true, nameEn: true, villageNameHi: true, villageNameEn: true },
            orderBy: { number: 'asc' }
        }).catch(() => []),
        prisma.party.findMany({
            orderBy: { name: 'asc' }
        }).catch(() => []),
        prisma.worker.findMany({
            where: {
                ...where,
                type: 'PANNA_PRAMUKH',
                deletedAt: null
            },
            include: {
                booth: true
            },
            orderBy: { name: 'asc' }
        }).catch(() => []),
        prisma.worker.findMany({
            where: {
                ...where,
                type: 'BOOTH_MANAGER',
                deletedAt: null
            },
            include: {
                booth: true,
                user: true
            },
            orderBy: { name: 'asc' }
        }).catch(() => []),
        where.assemblyId ? prisma.$queryRaw`
            SELECT DISTINCT village FROM "Voter" 
            WHERE "assemblyId" = ${where.assemblyId} AND village IS NOT NULL AND village != ''
            ORDER BY village ASC
            LIMIT 1500
        `.catch(() => []) as Promise<any[]> : Promise.resolve([]),
        where.assemblyId ? prisma.$queryRaw`
            SELECT DISTINCT caste, "casteCategory" FROM "Voter" 
            WHERE "assemblyId" = ${where.assemblyId} AND caste IS NOT NULL AND caste != ''
            ORDER BY caste ASC
            LIMIT 500
        `.catch(() => []) as Promise<any[]> : Promise.resolve([]),
        where.assemblyId ? prisma.$queryRaw`
            SELECT DISTINCT village, "boothNumber" FROM "Voter"
            WHERE "assemblyId" = ${where.assemblyId} AND village IS NOT NULL AND village != '' AND "boothNumber" IS NOT NULL
            LIMIT 2000
        `.catch(() => []) as Promise<any[]> : Promise.resolve([])
    ]);

    const casteCategories = (rawCastes as any[]).map(c => ({ casteCategory: c.casteCategory }));
    const castes = rawCastes as any[];
    const subCastes: any[] = [];
    const surnames: any[] = [];
    
    // Extract unique villages from both booth table and voter distinct sample
    const boothVillages = registeredBooths.map(b => b.villageNameHi || b.villageNameEn).filter(Boolean);
    const voterVillages = (rawVillages as any[]).map(v => v.village).filter(Boolean);
    const combinedVillages = Array.from(new Set([...boothVillages, ...voterVillages]))
        .sort((a, b) => a.localeCompare(b, 'hi'))
        .map(v => ({ village: v }));
    const villages = combinedVillages;

    const voterBooths = registeredBooths.map(b => ({ boothNumber: b.number }));

    // Village-Booth pairs from both Booth records and Voter data
    const boothPairs = registeredBooths
        .filter(b => b.villageNameHi || b.villageNameEn)
        .map(b => ({ village: (b.villageNameHi || b.villageNameEn) as string, boothNumber: b.number }));
    const voterPairs = (rawVoterBooths as any[])
        .filter(vb => vb.village && vb.boothNumber)
        .map(vb => ({ village: vb.village as string, boothNumber: Number(vb.boothNumber) }));
    
    const pairKeySet = new Set<string>();
    const villageBoothPairs: { village: string; boothNumber: number }[] = [];
    for (const pair of [...boothPairs, ...voterPairs]) {
        if (pair.village && pair.boothNumber) {
            const key = `${pair.village}__${pair.boothNumber}`;
            if (!pairKeySet.has(key)) {
                pairKeySet.add(key);
                villageBoothPairs.push(pair);
            }
        }
    }
    const distinctReligions: any[] = [];

    const parties = (allParties || []).filter((p: any) => {
        const pState = (p.state || '').trim();
        if (!assemblyState || assemblyState === 'National') return true;
        return !pState || pState === 'National' || pState === 'All' || pState.toLowerCase() === assemblyState.toLowerCase();
    });

    // Build complete booth list mapping numbers to names
    const boothNameMap = new Map<number, string>();
    registeredBooths.forEach(b => {
        const bName = b.nameHi || b.name || b.nameEn;
        if (bName && !bName.startsWith('Booth No.')) {
            boothNameMap.set(b.number, bName);
        }
    });

    if (assemblyId) {
        const importJobs = await (prisma as any).importJob.findMany({
            where: { assemblyId, boothName: { not: null } },
            select: { boothNumber: true, boothName: true }
        });
        importJobs.forEach((ij: any) => {
            if (ij.boothNumber && ij.boothName && !boothNameMap.has(ij.boothNumber)) {
                boothNameMap.set(ij.boothNumber, ij.boothName);
            }
        });
    }

    // Combine both sources to ensure all booths with voters or registrations are shown
    const allBoothNumbers = Array.from(new Set([
        ...registeredBooths.map(b => b.number),
        ...voterBooths.map(v => v.boothNumber as number)
    ])).sort((a, b) => a - b);

    const booths = allBoothNumbers.map(num => ({
        number: num,
        name: boothNameMap.get(num) || (registeredBooths.find(b => b.number === num)?.villageNameHi || null)
    }));

    const englishToHindi: Record<string, string> = {
        'OBC': 'ओबीसी', 'SC': 'एससी', 'ST': 'एसटी',
        'General': 'सामान्य', 'GENERAL': 'सामान्य', 'GEN': 'सामान्य',
        'Muslim': 'मुस्लिम', 'MUSLIM': 'मुस्लिम',
        'Other': 'अन्य', 'OTHER': 'अन्य',
        'Unknown': 'अज्ञात', 'UNKNOWN': 'अज्ञात',
    };

    const religionEnglishToHindi: Record<string, string> = {
        'Hindu': 'हिंदू', 'HINDU': 'हिंदू', 'hindu': 'हिंदू',
        'Muslim': 'मुस्लिम', 'MUSLIM': 'मुस्लिम', 'muslim': 'मुस्लिम',
        'Sikh': 'सिख', 'SIKH': 'सिख', 'sikh': 'सिख',
        'Christian': 'ईसाई', 'CHRISTIAN': 'ईसाई', 'christian': 'ईसाई',
        'Jain': 'जैन', 'JAIN': 'जैन', 'jain': 'जैन',
        'Buddhist': 'बौद्ध', 'BUDDHIST': 'बौद्ध', 'buddhist': 'बौद्ध',
        'Other': 'अन्य', 'OTHER': 'अन्य', 'other': 'अन्य'
    };

    const dbReligions = Array.from(new Set(
        distinctReligions.map(r => r.religion as string).filter(Boolean).map(r => religionEnglishToHindi[r] || r)
    ));
    const allMasterReligions = ['हिंदू', 'मुस्लिम', 'सिख', 'ईसाई', 'जैन', 'बौद्ध', 'अन्य'];
    const finalReligions = Array.from(new Set([...dbReligions, ...allMasterReligions]));

    const result = {
        casteCategories: ['सामान्य', 'ओबीसी', 'एससी', 'एसटी'],
        castes: castes.map(c => {
            const rawCat = (c.casteCategory as string) || '';
            return {
                caste: c.caste as string,
                category: englishToHindi[rawCat] || rawCat,
                rawCategory: rawCat
            };
        }).filter(c => Boolean(c.caste)),
        subCastes: subCastes.map(s => ({ value: s.subCaste as string, parent: s.caste as string })),
        surnames: surnames.map(s => ({ value: s.surname as string, parent: s.subCaste as string })),
        villages: villages.map(v => v.village as string).filter(Boolean),
        booths: booths || [],
        villageBooths: villageBoothPairs.map(vb => ({ village: vb.village as string, boothNumber: vb.boothNumber as number })),
        religions: finalReligions,
        parties: parties || [],
        pannaPramukhs: pannaPramukhs.map((p: any) => ({ id: p.id, name: p.name, boothNumber: p.booth?.number })),
        boothManagers: boothManagers.map((bm: any) => ({
            id: bm.id,
            name: bm.name,
            mobile: bm.mobile || bm.user?.mobile || '',
            boothNumber: bm.booth?.number,
            boothName: bm.booth?.name
        })),
        assemblyName,
        assemblyNumber,
        assembly: fullAssemblyData,
        slogan: (() => {
            if (!fullAssemblyData) return '';
            const raw = (fullAssemblyData.campaignTags || '').trim();
            if (raw && raw !== '[]' && raw !== '{}') {
                if (raw.startsWith('[') || raw.startsWith('{')) {
                    try {
                        const parsed = JSON.parse(raw);
                        if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'string') {
                            return parsed.join(', ');
                        }
                    } catch (e) {
                        return raw;
                    }
                }
                return raw;
            }
            return (fullAssemblyData.whatsappTemplateText || '').trim();
        })()
    };

    if (!globalThis.__filterOptionsCache) globalThis.__filterOptionsCache = {};
    globalThis.__filterOptionsCache[assemKey] = { timestamp: now, data: result };

    return result;
}

export async function getUnassignedVoters(assemblyId: number, boothNumber: number) {
    const where: any = {
        assemblyId,
        boothNumber,
        pannaPramukhId: null
    };
    return await (prisma as any).voter.findMany({
        where,
        take: 100, // Show a batch
        orderBy: { id: 'asc' }
    });
}

export async function updateFamilySupport(data: {
    voterId?: number;
    houseNumber?: string;
    village?: string;
    assemblyId?: number;
    familyId?: string;
    supportStatus: string;
}) {
    const session = await auth();
    const user = session?.user;
    const campaignId = (user as any)?.campaignId;

    // Capture who changed it
    let updatedByName = null;
    if (user && user.name) {
        updatedByName = user.name + ((user as any).role && (user as any).role !== 'ADMIN' ? ` (${(user as any).role})` : '');
    }

    let familyWhere: any = {};
    let baseVoterName = '';

    if (data.voterId) {
        const baseVoter = await prisma.voter.findUnique({
            where: { id: data.voterId },
            select: { id: true, name: true, familyId: true, houseNumber: true, village: true, boothNumber: true, assemblyId: true }
        });
        if (baseVoter) {
            baseVoterName = baseVoter.name;
            if (baseVoter.familyId) {
                familyWhere = { familyId: baseVoter.familyId, assemblyId: baseVoter.assemblyId };
            } else if (baseVoter.houseNumber && baseVoter.village) {
                familyWhere = {
                    houseNumber: baseVoter.houseNumber,
                    village: baseVoter.village,
                    boothNumber: baseVoter.boothNumber,
                    assemblyId: baseVoter.assemblyId
                };
            } else {
                familyWhere = { id: baseVoter.id };
            }
        } else {
            familyWhere = { id: data.voterId };
        }
    } else if (data.familyId) {
        familyWhere = { familyId: data.familyId };
    } else {
        familyWhere = {
            houseNumber: data.houseNumber || '',
            village: data.village || '',
            assemblyId: data.assemblyId || (user as any)?.assemblyId
        };
    }

    // Find all family members
    const familyMembers = await prisma.voter.findMany({
        where: familyWhere,
        select: { id: true }
    });

    const results: number[] = [];
    for (const member of familyMembers) {
        // Update each member using the existing updateVoter logic (which handles campaign vs global)
        await updateVoter(member.id, { supportStatus: data.supportStatus, updatedByName });
        results.push(member.id);
    }

    revalidatePath('/voters');
    return { success: true, count: results.length, memberIds: results, headName: baseVoterName };
}

export async function updateVoterVotedStatus(voterId: number, isVoted: boolean, votedPartyId?: number, votedSentiment?: string) {
    const session = await auth();
    const user = session?.user;
    if (!user) return { success: false };

    const userRole = (user as any).role;
    const userName = user.name;
    const updatedBy = `${userName} (${userRole})`;

    await updateVoter(voterId, {
        isVoted,
        votedPartyId,
        votedSentiment,
        updatedByName: updatedBy
    });

    if (isVoted) {
        const { addWorkerPoints } = await import('./worker');
        await addWorkerPoints(parseInt((user as any).id), 'POLL_DAY_VOTE', 20, `Voter Marked Voted: ${voterId}`);
    }

    return { success: true };
}

export async function getVoterEditRequests(assemblyId: number) {
    const requests = await (prisma as any).voterEditRequest.findMany({
        where: { assemblyId, status: 'PENDING' },
        include: {
            voter: true,
            worker: true
        },
        orderBy: { createdAt: 'desc' }
    });
    return requests;
}

export async function approveVoterEditRequest(requestId: number) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (!['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(userRole)) throw new Error("Unauthorized");

    const req = await (prisma as any).voterEditRequest.findUnique({ where: { id: requestId } });
    if (!req) throw new Error("Request not found");

    const changes = JSON.parse(req.changes);

    // Apply changes
    await prisma.voter.update({
        where: { id: req.voterId },
        data: changes
    });

    // Mark Approved
    await (prisma as any).voterEditRequest.update({
        where: { id: requestId },
        data: { status: 'APPROVED' }
    });

    revalidatePath('/voters');
    return { success: true };
}

export async function rejectVoterEditRequest(requestId: number) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;
    if (!['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(userRole)) throw new Error("Unauthorized");

    await (prisma as any).voterEditRequest.update({
        where: { id: requestId },
        data: { status: 'REJECTED' }
    });

    revalidatePath('/voters');
    return { success: true };
}

export async function updateEciStatus(voterId: number, status: string) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    await prisma.voter.update({
        where: { id: voterId },
        data: {
            eciStatus: status,
            updatedByName: session.user.name + ` (ECI Update)`
        }
    });

    revalidatePath('/voters');
    revalidatePath('/eci-updates');
    return { success: true };
}

export async function requestEciDeletion(voterId: number, reason: string, notes?: string) {
    const session = await auth();
    const userName = session?.user?.name || 'कार्यकर्ता';

    const noteText = notes ? `[विलोपन कारण: ${reason}] ${notes}` : `[विलोपन कारण: ${reason}]`;

    const updated = await prisma.voter.update({
        where: { id: voterId },
        data: {
            eciStatus: 'DELETE_REQUESTED',
            notes: noteText,
            status: 'In-active',
            updatedByName: userName
        },
        select: { assemblyId: true }
    });

    if (updated?.assemblyId) {
        await prisma.assembly.update({
            where: { id: updated.assemblyId },
            data: { totalVoters: { decrement: 1 } }
        }).catch(() => {});
    }

    revalidatePath('/voters');
    revalidatePath('/eci-updates');
    return { success: true, message: 'मतदाता को ECI से हटवाने हेतु सफलतापूर्वक दर्ज किया गया।' };
}

export async function resolveEciAddition(voterId: number, epic: string, boothNumber?: number) {
    const session = await auth();
    const userName = session?.user?.name || 'ECI Team';

    if (!epic || !epic.trim()) {
        throw new Error("EPIC नंबर अनिवार्य है।");
    }

    const cleanEpic = epic.trim();

    // Check existing EPIC
    const existing = await prisma.voter.findUnique({
        where: { epic: cleanEpic }
    });
    if (existing && existing.id !== voterId) {
        throw new Error(`EPIC ${cleanEpic} पहले से मतदाता "${existing.name}" के पास दर्ज है।`);
    }

    const updateData: any = {
        epic: cleanEpic,
        eciStatus: 'RESOLVED_ADDED',
        verificationStatus: 'VERIFIED',
        status: 'Active',
        updatedByName: `${userName} (कार्ड जारी)`
    };

    if (boothNumber) {
        updateData.boothNumber = parseInt(boothNumber.toString());
    }

    await prisma.voter.update({
        where: { id: voterId },
        data: updateData
    });

    revalidatePath('/voters');
    revalidatePath('/eci-updates');
    return { success: true, message: 'कार्ड बन गया! मतदाता को सक्रिय मतदाता सूची में सफलतापूर्वक जोड़ दिया गया।' };
}

export async function resolveEciDeletion(voterId: number) {
    const session = await auth();
    const userName = session?.user?.name || 'ECI Team';

    await prisma.voter.update({
        where: { id: voterId },
        data: {
            eciStatus: 'RESOLVED_DELETED',
            status: 'Dead',
            updatedByName: `${userName} (नाम हटाया गया)`
        }
    });

    revalidatePath('/voters');
    revalidatePath('/eci-updates');
    return { success: true, message: 'मतदाता का नाम ECI से सफलतापूर्वक हटा दिया गया।' };
}

export async function rejectEciRequest(voterId: number) {
    const session = await auth();
    const userName = session?.user?.name || 'ECI Team';

    const voter = await prisma.voter.findUnique({ where: { id: voterId } });
    if (!voter) throw new Error("Voter not found");

    if (voter.eciStatus === 'NEW_REQUEST' || voter.eciStatus === 'NOT_IN_LIST') {
        // Delete pending addition request
        await prisma.voter.delete({ where: { id: voterId } });
    } else {
        // Revert deletion request back to active in-list
        const updated = await prisma.voter.update({
            where: { id: voterId },
            data: {
                eciStatus: 'IN_LIST',
                status: 'Active',
                updatedByName: `${userName} (अनुरोध अस्वीकृत/सक्रिय)`
            },
            select: { assemblyId: true }
        });

        if (updated?.assemblyId) {
            await prisma.assembly.update({
                where: { id: updated.assemblyId },
                data: { totalVoters: { increment: 1 } }
            }).catch(() => {});
        }
    }

    revalidatePath('/voters');
    revalidatePath('/eci-updates');
    return { success: true, message: 'अनुरोध निरस्त कर दिया गया।' };
}
export async function getAllVotersForExport(assemblyId: number, filters?: any) {
    const session = await auth();
    const user = session?.user as any;
    if (!user || !['ADMIN', 'SUPERADMIN', 'CANDIDATE', 'ELECTION_MANAGER'].includes(user.role)) {
        throw new Error("Unauthorized");
    }

    const where: any = {
        assemblyId,
        status: { notIn: ['In-active', 'Dead', 'Shifted'] },
        eciStatus: { notIn: ['NEW_REQUEST', 'NOT_IN_LIST', 'RESOLVED_DELETED', 'DELETE_REQUESTED'] }
    };

    if (filters?.booth && filters.booth !== 'सभी बूथ' && filters.booth !== 'ALL') {
        const bNum = parseInt(filters.booth.toString().match(/\d+/)?.[0] || '');
        if (!isNaN(bNum)) where.boothNumber = bNum;
    }

    if (filters?.village && filters.village !== 'सभी गांव' && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'ALL') {
        where.village = filters.village;
    }

    if (filters?.casteCategory && filters.casteCategory !== 'सभी वर्ग' && filters.casteCategory !== 'ALL') {
        const catMap: Record<string, string[]> = {
            'सामान्य': ['General', 'सामान्य', 'GEN'],
            'ओबीसी': ['OBC', 'ओबीसी'],
            'एससी': ['SC', 'एससी'],
            'एसटी': ['ST', 'एसटी'],
            'अज्ञात': ['Unknown', 'अज्ञात']
        };
        const mapped = catMap[filters.casteCategory] || [filters.casteCategory];
        where.casteCategory = { in: mapped };
    }

    if (filters?.caste && filters.caste !== 'सभी जाति' && filters.caste !== 'ALL') {
        where.caste = filters.caste;
    }

    if (filters?.gender && filters.gender !== 'सभी' && filters.gender !== 'ALL') {
        const g = filters.gender.toUpperCase();
        if (g === 'M' || g === 'MALE' || g === 'पुरुष') where.gender = { in: ['M', 'Male', 'पुरुष'] };
        else if (g === 'F' || g === 'FEMALE' || g === 'महिला') where.gender = { in: ['F', 'Female', 'महिला'] };
        else where.gender = filters.gender;
    }

    if (filters?.status && filters.status !== 'सभी स्थिति' && filters.status !== 'समर्थन स्थिति' && filters.status !== 'ALL') {
        if (['Support', 'Oppose', 'Neutral'].includes(filters.status)) {
            where.supportStatus = filters.status;
        }
    }

    if (filters?.search && filters.search.trim()) {
        const q = filters.search.trim();
        where.OR = [
            { name: { contains: q, mode: 'insensitive' } },
            { relativeName: { contains: q, mode: 'insensitive' } },
            { epic: { contains: q, mode: 'insensitive' } },
            { mobile: { contains: q } }
        ];
    }

    const voters = await (prisma.voter as any).findMany({
        where,
        select: {
            serialNo: true,
            epic: true,
            name: true,
            relativeName: true,
            relationType: true,
            age: true,
            gender: true,
            houseNumber: true,
            village: true,
            boothNumber: true,
            caste: true,
            subCaste: true,
            casteCategory: true,
            mobile: true,
            supportStatus: true
        },
        orderBy: [
            { boothNumber: 'asc' },
            { serialNo: 'asc' },
            { id: 'asc' }
        ]
    });

    return voters;
}

/**
 * 🏷️ 1. Update Voter Special Tags (Outstation, Influencer, Pickup)
 */
export async function updateVoterTags(voterId: number | string, data: {
    isOutstation?: boolean;
    outstationCity?: string | null;
    willVoteStatus?: string;
    isInfluencer?: boolean;
    influencerDesignation?: string | null;
    influencerVoteImpact?: number;
    influencerContacted?: boolean;
    needsPickup?: boolean;
    pickupStatus?: string;
    isPwD?: boolean;
    isImportant?: boolean;
}) {
    try {
        const numericVoterId = parseInt(String(voterId), 10);
        if (isNaN(numericVoterId)) {
            return { success: false, error: 'अमान्य मतदाता ID' };
        }

        const session = await auth();
        const userName = session?.user?.name || 'Worker';

        const updateData: any = {
            updatedByName: `${userName} (टैग अपडेट)`
        };

        if (data.isOutstation !== undefined) updateData.isOutstation = Boolean(data.isOutstation);
        if (data.outstationCity !== undefined) updateData.outstationCity = data.outstationCity || null;
        if (data.willVoteStatus !== undefined) updateData.willVoteStatus = data.willVoteStatus || 'unconfirmed';
        if (data.isInfluencer !== undefined) updateData.isInfluencer = Boolean(data.isInfluencer);
        if (data.influencerDesignation !== undefined) updateData.influencerDesignation = data.influencerDesignation || null;
        if (data.influencerVoteImpact !== undefined) updateData.influencerVoteImpact = parseInt(String(data.influencerVoteImpact)) || 0;
        if (data.influencerContacted !== undefined) updateData.influencerContacted = Boolean(data.influencerContacted);
        if (data.needsPickup !== undefined) updateData.needsPickup = Boolean(data.needsPickup);
        if (data.pickupStatus !== undefined) updateData.pickupStatus = data.pickupStatus || 'pending';
        if (data.isPwD !== undefined) updateData.isPwD = Boolean(data.isPwD);
        if (data.isImportant !== undefined) updateData.isImportant = Boolean(data.isImportant);

        const updated = await (prisma.voter as any).update({
            where: { id: numericVoterId },
            data: updateData
        });

        revalidatePath('/voters');
        revalidatePath('/dashboard');
        revalidatePath('/households');
        revalidatePath('/poll-day');
        return { success: true, voter: updated };
    } catch (err: any) {
        console.error('updateVoterTags error:', err);
        return { success: false, error: err.message || 'टैग अपडेट में त्रुटि' };
    }
}

/**
 * 📞 2. Record Native Call Feedback
 */
export async function recordCallFeedback(voterId: number, data: {
    supportStatus?: string;
    notes?: string;
    willVoteStatus?: string;
}) {
    const session = await auth();
    const userName = session?.user?.name || 'Caller';

    const voter = await (prisma.voter as any).findUnique({ where: { id: voterId } });
    if (!voter) throw new Error("Voter not found");

    const newNotes = data.notes 
        ? `${voter.notes ? voter.notes + ' | ' : ''}[कॉल: ${new Date().toLocaleDateString('hi-IN')}] ${data.notes}`
        : voter.notes;

    const updated = await (prisma.voter as any).update({
        where: { id: voterId },
        data: {
            supportStatus: data.supportStatus || voter.supportStatus,
            willVoteStatus: data.willVoteStatus || voter.willVoteStatus,
            notes: newNotes,
            updatedByName: `${userName} (कॉल फीडबैक)`
        }
    });

    revalidatePath('/voters');
    revalidatePath('/dashboard');
    return { success: true, voter: updated };
}

/**
 * 💰 3. ECI Expenses Server Actions
 */
export async function getEciExpenses(assemblyId: number) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    const expenses = await (prisma as any).eciExpense.findMany({
        where: { assemblyId },
        orderBy: { expenseDate: 'desc' }
    });

    const totalAmountRes = await prisma.$queryRaw`SELECT SUM(amount) as total FROM "EciExpense" WHERE "assemblyId" = ${assemblyId}` as any[];
    const totalSpent = Number(totalAmountRes[0]?.total ?? 0);

    return { expenses, totalSpent };
}

export async function addEciExpense(data: {
    assemblyId: number;
    expenseDate: string;
    category: string;
    subCategory?: string;
    amount: number;
    vendorName?: string;
    billVoucherNo?: string;
    billPhotoUrl?: string;
    paymentMode?: string;
    notes?: string;
}) {
    const session = await auth();
    const userId = (session?.user as any)?.id ? parseInt(String((session?.user as any)?.id)) : null;

    const expense = await (prisma as any).eciExpense.create({
        data: {
            assemblyId: data.assemblyId,
            expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date(),
            category: data.category,
            subCategory: data.subCategory,
            amount: parseFloat(String(data.amount)) || 0,
            vendorName: data.vendorName,
            billVoucherNo: data.billVoucherNo,
            billPhotoUrl: data.billPhotoUrl,
            paymentMode: data.paymentMode || 'cash',
            createdById: userId,
            notes: data.notes
        }
    });

    revalidatePath('/expenses');
    return { success: true, expense };
}

export async function deleteEciExpense(id: number) {
    const session = await auth();
    const user = session?.user as any;
    if (!user || !['ADMIN', 'SUPERADMIN', 'CANDIDATE'].includes(user.role)) {
        throw new Error("Unauthorized");
    }

    await (prisma as any).eciExpense.delete({ where: { id } });
    revalidatePath('/expenses');
    return { success: true };
}

/**
 * 🚨 4. Vigilance Alerts Server Actions
 */
export async function getVigilanceAlerts(assemblyId: number) {
    const session = await auth();
    if (!session?.user) throw new Error("Unauthorized");

    const alerts = await (prisma as any).vigilanceAlert.findMany({
        where: { assemblyId },
        orderBy: { createdAt: 'desc' }
    });
    return alerts;
}

export async function reportVigilanceAlert(data: {
    assemblyId: number;
    boothNumber: number;
    alertType: string;
    description?: string;
    evidencePhotoUrl?: string;
    location?: string;
}) {
    const session = await auth();
    const userId = (session?.user as any)?.id ? parseInt(String((session?.user as any)?.id)) : null;
    const userName = session?.user?.name || 'Booth Worker';

    const alert = await (prisma as any).vigilanceAlert.create({
        data: {
            assemblyId: data.assemblyId,
            boothNumber: parseInt(String(data.boothNumber)) || 1,
            reportedById: userId,
            reportedByName: userName,
            alertType: data.alertType,
            description: data.description,
            evidencePhotoUrl: data.evidencePhotoUrl,
            location: data.location,
            status: 'active'
        }
    });

    revalidatePath('/poll-day');
    return { success: true, alert };
}

export async function updateVigilanceAlertStatus(id: number, status: string) {
    const session = await auth();
    const user = session?.user as any;
    if (!user || !['ADMIN', 'SUPERADMIN', 'CANDIDATE', 'ELECTION_MANAGER'].includes(user.role)) {
        throw new Error("Unauthorized");
    }

    const updated = await (prisma as any).vigilanceAlert.update({
        where: { id },
        data: { status }
    });

    revalidatePath('/poll-day');
    return { success: true, alert: updated };
}

/**
 * 🔍 Fetch change history/audit log for a single voter
 * For Candidate role: hides SuperAdmin/Admin edits so Candidate only sees worker edits.
 */
export async function getVoterAuditHistory(voterId: number) {
    try {
        const session = await auth();
        const user = session?.user as any;
        const userRole = (user?.role || '').toUpperCase();
        const isSuperAdmin = userRole === 'SUPERADMIN' || userRole === 'ADMIN';

        const logs = await (prisma as any).systemLog.findMany({
            where: {
                recordId: String(voterId),
                tableName: 'Voter',
                ...(isSuperAdmin ? {} : {
                    userRole: { notIn: ['SUPERADMIN', 'ADMIN', 'SuperAdmin', 'Admin'] }
                })
            },
            orderBy: { createdAt: 'desc' },
            take: 30
        });

        return {
            success: true,
            totalChanges: logs.length,
            logs: logs.map((l: any) => ({
                id: l.id,
                action: l.action,
                changeType: l.changeType,
                details: l.details,
                userName: l.userName || 'कार्यकर्ता',
                userRole: l.userRole,
                userMobile: l.userMobile,
                createdAt: l.createdAt ? new Date(l.createdAt).toISOString() : null,
                oldValue: l.oldValue,
                newValue: l.newValue,
                platform: l.platform
            }))
        };
    } catch (err: any) {
        console.error('getVoterAuditHistory error:', err);
        return { success: false, totalChanges: 0, logs: [] };
    }
}

