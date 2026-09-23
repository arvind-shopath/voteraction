'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath, unstable_noStore as noStore } from 'next/cache';
import { headers } from 'next/headers';

const prisma = prismaClient as any;

export interface SurveyOptionItem {
    id: number;
    name: string;
    headline2?: string;
    partyName?: string; // backwards compat
    photoUrl?: string;
    partyLogoUrl?: string;
    color?: string; // custom hex color for option
}

const DEFAULT_OPTIONS: SurveyOptionItem[] = [
    {
        id: 0,
        name: 'अरविंद शुक्ला',
        headline2: 'सपा (SP)',
        photoUrl: '',
        partyLogoUrl: '/uploads/1769944379318_sp.png'
    },
    {
        id: 1,
        name: 'अशोक कुमार शर्मा',
        headline2: 'भारतीय जनता पार्टी',
        photoUrl: '',
        partyLogoUrl: '/uploads/1769868177357_898_8987765_bharatiya_janata_party_bjp_symbol_1.png'
    },
    {
        id: 2,
        name: 'राजेश सिंह चौहान',
        headline2: 'बहुजन समाज पार्टी',
        photoUrl: '',
        partyLogoUrl: '/uploads/1769944397756_bsp.avif'
    },
    {
        id: 3,
        name: 'मोहम्मद इरफान',
        headline2: 'भारतीय राष्ट्रीय कांग्रेस',
        photoUrl: '',
        partyLogoUrl: '/uploads/1769868136432_congress_party_logo_png_images__thumbnail_1665114830.png'
    }
];

async function getClientIp(): Promise<string> {
    try {
        const h = await headers();
        const forwarded = h.get('x-forwarded-for');
        if (forwarded) {
            return forwarded.split(',')[0].trim();
        }
        return h.get('x-real-ip') || '127.0.0.1';
    } catch {
        return '127.0.0.1';
    }
}

/**
 * Get All Surveys for an Assembly with breakdown for candidate overview
 */
export async function getAllSurveys(assemblyId?: number | null) {
    try {
        const session = await auth();
        const role = (session?.user as any)?.role;
        const currentUserId = (session?.user as any)?.id ? parseInt(String((session?.user as any)?.id)) : null;

        let whereClause: any = {};

        if (role === 'SUPERADMIN' || role === 'ADMIN') {
            if (assemblyId) {
                whereClause = { assemblyId: parseInt(String(assemblyId)) };
            } else {
                // Super Admin's own surveys (surveys created by Super Admin)
                whereClause = { creatorId: currentUserId };
            }
        } else if (role === 'CANDIDATE' || role === 'ELECTION_MANAGER') {
            // For Candidate / Manager: show only surveys created by their team
            let assmId = assemblyId ? parseInt(String(assemblyId)) : (session?.user as any)?.assemblyId;
            if (!assmId) assmId = 14;
            whereClause = {
                assemblyId: assmId,
                creatorId: currentUserId
            };
        } else {
            // For Field Workers: show active surveys of their assigned candidate/assembly
            let assmId = assemblyId ? parseInt(String(assemblyId)) : (session?.user as any)?.assemblyId;
            if (!assmId) assmId = 14;
            whereClause = { assemblyId: assmId };
        }

        const surveys = await prisma.pollSurvey.findMany({
            where: whereClause,
            orderBy: { createdAt: 'desc' },
            include: {
                votes: {
                    select: { selectedOptionIndex: true }
                }
            }
        });

        const formattedSurveys = surveys.map((s: any) => {
            let options: SurveyOptionItem[] = [];
            try {
                options = JSON.parse(s.options || '[]');
            } catch {
                options = [];
            }

            const totalVotes = s.votes?.length || 0;
            const countsMap: Record<number, number> = {};
            s.votes?.forEach((v: any) => {
                countsMap[v.selectedOptionIndex] = (countsMap[v.selectedOptionIndex] || 0) + 1;
            });

            const breakdown = options.map((opt, idx) => {
                const count = countsMap[idx] || 0;
                const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                return {
                    name: opt.name,
                    headline2: opt.headline2 || opt.partyName,
                    photoUrl: opt.photoUrl,
                    partyLogoUrl: opt.partyLogoUrl,
                    color: opt.color,
                    votes: count,
                    percentage
                };
            });

            const isExpired = s.expiresAt ? new Date() > new Date(s.expiresAt) : false;

            return {
                id: s.id,
                assemblyId: s.assemblyId,
                title: s.title,
                question: s.question,
                options: breakdown,
                isActive: s.isActive && !isExpired,
                isExpired,
                durationDays: s.durationDays,
                expiresAt: s.expiresAt,
                createdAt: s.createdAt,
                totalVotes,
                breakdown
            };
        });

        return { success: true, surveys: formattedSurveys };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

/**
 * Get Survey Details
 */
export async function getSurveyDetails(surveyId?: number | null, assemblyId?: number | null, voterFp?: string) {
    noStore(); // ⚡ Always fetch fresh data, never serve from cache
    try {
        const clientIp = await getClientIp();

        let survey = null;
        const session = await auth();
        const role = (session?.user as any)?.role;
        const currentUserId = (session?.user as any)?.id ? parseInt(String((session?.user as any)?.id), 10) : null;
        let assmId = assemblyId ? parseInt(String(assemblyId), 10) : ((session?.user as any)?.assemblyId ? parseInt(String((session?.user as any).assemblyId), 10) : null);

        if (surveyId && parseInt(String(surveyId), 10) > 0) {
            survey = await prisma.pollSurvey.findUnique({
                where: { id: parseInt(String(surveyId), 10) },
                include: { assembly: true }
            });
        } else {
            if (assmId && role !== 'SUPERADMIN' && role !== 'ADMIN') {
                survey = await prisma.pollSurvey.findFirst({
                    where: { assemblyId: assmId, isActive: true },
                    orderBy: { createdAt: 'desc' },
                    include: { assembly: true }
                });
            }

            if (!survey && currentUserId && (role === 'SUPERADMIN' || role === 'ADMIN')) {
                survey = await prisma.pollSurvey.findFirst({
                    where: { creatorId: currentUserId, isActive: true },
                    orderBy: { createdAt: 'desc' },
                    include: { assembly: true }
                });
            }
        }

        // STRICT ISOLATION: If no survey exists for this assembly, return a clean Dummy / Sample Survey localized to this assembly
        if (!survey) {
            let asmName = 'विधानसभा';
            if (assmId) {
                const targetAssm = await prisma.assembly.findUnique({
                    where: { id: assmId },
                    select: { id: true, name: true, nameHindi: true }
                });
                if (targetAssm) {
                    asmName = targetAssm.nameHindi || targetAssm.name || 'विधानसभा';
                }
            }

            const dummyOptions: SurveyOptionItem[] = [
                { id: 0, name: 'विकास व रोजगार', headline2: 'प्रत्याशी "क" (विकास मंच)', photoUrl: '', partyLogoUrl: '', color: '#3B82F6' },
                { id: 1, name: 'सड़क व बुनियादी ढांचा', headline2: 'प्रत्याशी "ख" (जनहित दल)', photoUrl: '', partyLogoUrl: '', color: '#10B981' },
                { id: 2, name: 'शिक्षा व स्वास्थ्य सुविधाएं', headline2: 'प्रत्याशी "ग" (प्रगति मोर्चा)', photoUrl: '', partyLogoUrl: '', color: '#F59E0B' },
                { id: 3, name: 'सुरक्षा व कानून व्यवस्था', headline2: 'प्रत्याशी "घ" (स्वतंत्र)', photoUrl: '', partyLogoUrl: '', color: '#EC4899' }
            ];

            return {
                success: true,
                survey: {
                    id: 0,
                    assemblyId: assmId || 0,
                    assemblyName: asmName,
                    title: `[नमूना] जनमत सर्वे (${asmName})`,
                    question: `[डेमो सर्वे] आगामी चुनाव में ${asmName} विधानसभा क्षेत्र के विकास हेतु आपकी सर्वोच्च प्राथमिकता क्या है?`,
                    options: dummyOptions,
                    durationDays: 30,
                    expiresAt: null,
                    isExpired: false,
                    isActive: false,
                    isDummy: true,
                    createdAt: new Date()
                },
                hasVoted: false,
                votedOptionIndex: null,
                results: {
                    totalVotes: 1000,
                    breakdown: [
                        { id: 0, index: 0, name: 'विकास व रोजगार', headline2: 'प्रत्याशी "क" (विकास मंच)', votes: 400, percentage: 40, color: '#3B82F6', photoUrl: '', partyLogoUrl: '' },
                        { id: 1, index: 1, name: 'सड़क व बुनियादी ढांचा', headline2: 'प्रत्याशी "ख" (जनहित दल)', votes: 280, percentage: 28, color: '#10B981', photoUrl: '', partyLogoUrl: '' },
                        { id: 2, index: 2, name: 'शिक्षा व स्वास्थ्य सुविधाएं', headline2: 'प्रत्याशी "ग" (प्रगति मोर्चा)', votes: 200, percentage: 20, color: '#F59E0B', photoUrl: '', partyLogoUrl: '' },
                        { id: 3, index: 3, name: 'सुरक्षा व कानून व्यवस्था', headline2: 'प्रत्याशी "घ" (स्वतंत्र)', votes: 120, percentage: 12, color: '#EC4899', photoUrl: '', partyLogoUrl: '' }
                    ]
                }
            };
        }

        let options: SurveyOptionItem[] = [];
        try {
            options = JSON.parse(survey.options || '[]');
        } catch {
            options = DEFAULT_OPTIONS;
        }

        const orConditions: any[] = [];
        if (clientIp && clientIp !== '127.0.0.1') {
            orConditions.push({ ipAddress: clientIp });
        }
        if (voterFp) {
            orConditions.push({ deviceFingerprint: voterFp.trim() });
        }

        let existingVote = null;
        if (orConditions.length > 0) {
            existingVote = await prisma.pollSurveyVote.findFirst({
                where: {
                    surveyId: survey.id,
                    OR: orConditions
                }
            });
        }

        const isExpired = survey.expiresAt ? new Date() > new Date(survey.expiresAt) : false;
        const results = await getSurveyResultsInternal(survey.id, options);

        return {
            success: true,
            survey: {
                id: survey.id,
                assemblyId: survey.assemblyId,
                assemblyName: survey.assembly?.nameHindi || survey.assembly?.name || 'विधानसभा',
                title: survey.title,
                question: survey.question,
                options,
                durationDays: survey.durationDays,
                expiresAt: survey.expiresAt,
                isExpired,
                isActive: survey.isActive && !isExpired,
                isDummy: false,
                createdAt: survey.createdAt
            },
            hasVoted: !!existingVote,
            votedOptionIndex: existingVote?.selectedOptionIndex ?? null,
            results
        };
    } catch (e: any) {
        console.error('getSurveyDetails error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Submit Survey Vote
 */
export async function submitSurveyVote(data: {
    surveyId: number;
    selectedOptionIndex: number;
    deviceFingerprint: string;
    referrerUserId?: number | null;
}) {
    try {
        const clientIp = await getClientIp();
        const sId = parseInt(String(data.surveyId));
        const optIndex = parseInt(String(data.selectedOptionIndex));

        const survey = await prisma.pollSurvey.findUnique({
            where: { id: sId }
        });

        if (!survey || !survey.isActive) {
            return { success: false, error: 'यह जनमत सर्वे अब समाप्त हो चुका है।' };
        }

        if (survey.expiresAt && new Date() > new Date(survey.expiresAt)) {
            return { success: false, error: 'यह जनमत सर्वे की निर्धारित समय-सीमा पूर्ण हो चुकी है।' };
        }

        const orConditions: any[] = [];
        if (clientIp && clientIp !== '127.0.0.1') {
            orConditions.push({ ipAddress: clientIp });
        }
        if (data.deviceFingerprint) {
            orConditions.push({ deviceFingerprint: data.deviceFingerprint.trim() });
        }

        if (orConditions.length > 0) {
            const existing = await prisma.pollSurveyVote.findFirst({
                where: {
                    surveyId: sId,
                    OR: orConditions
                }
            });

            if (existing) {
                let options: SurveyOptionItem[] = [];
                try {
                    options = JSON.parse(survey.options || '[]');
                } catch {
                    options = DEFAULT_OPTIONS;
                }
                const results = await getSurveyResultsInternal(sId, options);
                return {
                    success: false,
                    alreadyVoted: true,
                    error: 'आप इस डिवाइस या नेटवर्क (IP) से पहले ही अपना वोट दर्ज कर चुके हैं। आपका मत पहले से शामिल है।',
                    votedOptionIndex: existing.selectedOptionIndex,
                    results
                };
            }
        }

        let refType = 'DIRECT';
        let refUserId = data.referrerUserId ? parseInt(String(data.referrerUserId)) : null;

        if (refUserId) {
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

        await prisma.pollSurveyVote.create({
            data: {
                surveyId: sId,
                assemblyId: survey.assemblyId,
                selectedOptionIndex: optIndex,
                ipAddress: clientIp,
                deviceFingerprint: data.deviceFingerprint || null,
                referrerUserId: refUserId,
                referrerType: refType
            }
        });

        let options: SurveyOptionItem[] = [];
        try {
            options = JSON.parse(survey.options || '[]');
        } catch {
            options = DEFAULT_OPTIONS;
        }

        const results = await getSurveyResultsInternal(sId, options);

        return {
            success: true,
            votedOptionIndex: optIndex,
            results
        };
    } catch (e: any) {
        console.error('submitSurveyVote error:', e);
        return { success: false, error: e.message };
    }
}

async function getSurveyResultsInternal(surveyId: number, options: SurveyOptionItem[]) {
    const totalVotes = await prisma.pollSurveyVote.count({
        where: { surveyId }
    });

    const voteCounts = await prisma.pollSurveyVote.groupBy({
        by: ['selectedOptionIndex'],
        where: { surveyId },
        _count: { id: true }
    });

    const countsMap: Record<number, number> = {};
    voteCounts.forEach((v: any) => {
        countsMap[v.selectedOptionIndex] = v._count.id;
    });

    const breakdown = options.map((opt, idx) => {
        const count = countsMap[idx] || 0;
        const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
        return {
            ...opt,
            index: idx,
            name: opt.name,
            headline2: opt.headline2 || opt.partyName,
            color: opt.color,
            votes: count,
            percentage
        };
    });

    return {
        totalVotes,
        breakdown
    };
}

/**
 * Create New Survey (Dynamic 2, 3, or 4 options + Duration selection)
 */
export async function createSurvey(data: {
    assemblyId: number;
    title: string;
    question: string;
    options: SurveyOptionItem[];
    voteCounts?: number[];
    durationDays?: number | null; // e.g. 1, 3, 7, 30, or null/0 for permanent
}) {
    try {
        const session = await auth();
        if (!session?.user) {
            return { success: false, error: 'अनधिकृत: कृपया लॉग इन करें।' };
        }

        const role = (session.user as any).role;
        if (role !== 'CANDIDATE' && role !== 'ELECTION_MANAGER' && role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'सर्वे बनाने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।' };
        }

        let assmId = data.assemblyId ? parseInt(String(data.assemblyId)) : null;
        if (!assmId) {
            const firstAssm = await prisma.assembly.findFirst({ select: { id: true } });
            assmId = firstAssm?.id || 14;
        }
        const rawUserId = (session.user as any).id;
        const creatorId = rawUserId ? parseInt(String(rawUserId)) : null;

        const validOptions = (data.options || [])
            .filter(opt => opt && opt.name && opt.name.trim().length > 0)
            .map((opt, idx) => ({
                id: idx,
                name: opt.name.trim(),
                headline2: opt.headline2?.trim() || opt.partyName?.trim() || '',
                photoUrl: opt.photoUrl?.trim() || '',
                partyLogoUrl: opt.partyLogoUrl?.trim() || '',
                color: opt.color?.trim() || undefined
            }));

        if (validOptions.length < 2) {
            return { success: false, error: 'सर्वे में कम से कम 2 विकल्प होने आवश्यक हैं।' };
        }

        // Calculate Expiry Date based on durationDays
        let expiresAt: Date | null = null;
        const days = data.durationDays ? parseInt(String(data.durationDays)) : null;
        if (days && days > 0) {
            expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
        }

        const survey = await prisma.pollSurvey.create({
            data: {
                assemblyId: assmId,
                creatorId,
                title: data.title || 'जनमत सर्वे 2026',
                question: data.question.trim(),
                options: JSON.stringify(validOptions),
                durationDays: days,
                expiresAt,
                isActive: true
            }
        });

        // 👑 SUPER ADMIN VOTE MANIPULATION ON CREATION
        if (role === 'SUPERADMIN' && Array.isArray(data.voteCounts)) {
            const initialVotes = [];
            for (let idx = 0; idx < validOptions.length; idx++) {
                const desiredCount = Math.max(0, parseInt(String(data.voteCounts[idx])) || 0);
                for (let k = 0; k < desiredCount; k++) {
                    initialVotes.push({
                        surveyId: survey.id,
                        assemblyId: survey.assemblyId,
                        selectedOptionIndex: idx,
                        referrerUserId: null,
                        referrerType: 'DIRECT',
                        ipAddress: null,
                        deviceFingerprint: null
                    });
                }
            }
            if (initialVotes.length > 0) {
                await prisma.pollSurveyVote.createMany({ data: initialVotes });
            }
        }

        // NOTIFY WORKERS OF THE ASSEMBLY
        if (assmId) {
            try {
                const { createNotification } = await import('./notifications');
                await createNotification({
                    assemblyId: assmId,
                    title: '📊 नया जनमत सर्वे प्रकाशित हुआ',
                    message: `कैंडिडेट ने नया सर्वे बनाया है: "${data.question.trim()}"। कृपया इसे मतदाताओं तक प्रसारित करें और अधिक से अधिक वोट डलवाएं!`,
                    type: 'SURVEY',
                    url: '/surveys'
                });
            } catch (notifErr) {
                console.error('Notification dispatch error:', notifErr);
            }
        }

        revalidatePath('/surveys');
        return { success: true, surveyId: survey.id };
    } catch (e: any) {
        console.error('createSurvey error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Update Existing Survey (With Super Admin Vote Count Override)
 */
export async function updateSurvey(surveyId: number, data: {
    title?: string;
    question: string;
    options: SurveyOptionItem[];
    voteCounts?: number[];
    durationDays?: number | null;
}) {
    try {
        const session = await auth();
        if (!session?.user) {
            return { success: false, error: 'अनधिकृत: कृपया लॉग इन करें।' };
        }

        const role = (session.user as any).role;
        if (role !== 'CANDIDATE' && role !== 'ELECTION_MANAGER' && role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'सर्वे एडिट करने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।' };
        }

        const sId = parseInt(String(surveyId));

        const validOptions = (data.options || [])
            .filter(opt => opt && opt.name && opt.name.trim().length > 0)
            .map((opt, idx) => ({
                id: idx,
                name: opt.name.trim(),
                headline2: opt.headline2?.trim() || opt.partyName?.trim() || '',
                photoUrl: opt.photoUrl?.trim() || '',
                partyLogoUrl: opt.partyLogoUrl?.trim() || '',
                color: opt.color?.trim() || undefined
            }));

        if (validOptions.length < 2) {
            return { success: false, error: 'सर्वे में कम से कम 2 विकल्प होने आवश्यक हैं।' };
        }

        let expiresAt: Date | null = null;
        const days = data.durationDays ? parseInt(String(data.durationDays)) : null;
        if (days && days > 0) {
            expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
        }

        const updated = await prisma.pollSurvey.update({
            where: { id: sId },
            data: {
                title: data.title || 'जनमत सर्वे 2026',
                question: data.question.trim(),
                options: JSON.stringify(validOptions),
                durationDays: days,
                expiresAt,
                updatedAt: new Date()
            },
            include: { votes: true }
        });

        // 👑 SUPER ADMIN VOTE MANIPULATION ON UPDATE
        if (role === 'SUPERADMIN' && Array.isArray(data.voteCounts)) {
            const currentVotes = updated.votes || [];
            for (let idx = 0; idx < validOptions.length; idx++) {
                const desiredCount = Math.max(0, parseInt(String(data.voteCounts[idx])) || 0);
                const currentOptionVotes = currentVotes.filter((v: any) => v.selectedOptionIndex === idx);
                const currentCount = currentOptionVotes.length;

                if (desiredCount > currentCount) {
                    const diff = desiredCount - currentCount;
                    const newVotes = [];
                    for (let k = 0; k < diff; k++) {
                        newVotes.push({
                            surveyId: sId,
                            assemblyId: updated.assemblyId,
                            selectedOptionIndex: idx,
                            referrerUserId: null,
                            referrerType: 'DIRECT',
                            ipAddress: null,
                            deviceFingerprint: null
                        });
                    }
                    if (newVotes.length > 0) {
                        await prisma.pollSurveyVote.createMany({ data: newVotes });
                    }
                } else if (desiredCount < currentCount) {
                    const diff = currentCount - desiredCount;
                    const toDelete = currentOptionVotes
                        .sort((a: any, b: any) => (a.referrerUserId ? 1 : -1))
                        .slice(0, diff)
                        .map((v: any) => v.id);

                    if (toDelete.length > 0) {
                        await prisma.pollSurveyVote.deleteMany({
                            where: { id: { in: toDelete } }
                        });
                    }
                }
            }
        }

        revalidatePath('/surveys');
        revalidatePath(`/survey/${sId}`);
        revalidatePath('/survey');
        revalidatePath('/', 'layout');
        return { success: true, survey: updated };
    } catch (e: any) {
        console.error('updateSurvey error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Delete Survey
 */
export async function deleteSurvey(surveyId: number) {
    try {
        const session = await auth();
        if (!session?.user) return { success: false, error: 'लॉग इन आवश्यक है।' };

        const role = (session.user as any).role;
        if (role !== 'CANDIDATE' && role !== 'ELECTION_MANAGER' && role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'सर्वे हटाने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।' };
        }

        const sId = parseInt(String(surveyId));
        await prisma.pollSurvey.delete({
            where: { id: sId }
        });

        revalidatePath('/surveys');
        return { success: true };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

/**
 * Toggle Survey Status
 */
export async function toggleSurveyStatus(surveyId: number) {
    try {
        const session = await auth();
        if (!session?.user) return { success: false, error: 'लॉग इन आवश्यक है।' };

        const role = (session.user as any).role;
        if (role !== 'CANDIDATE' && role !== 'ELECTION_MANAGER' && role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'सर्वे स्थिति बदलने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।' };
        }

        const sId = parseInt(String(surveyId));
        const current = await prisma.pollSurvey.findUnique({ where: { id: sId } });
        if (!current) return { success: false, error: 'सर्वे नहीं मिला।' };

        const updated = await prisma.pollSurvey.update({
            where: { id: sId },
            data: { isActive: !current.isActive }
        });

        revalidatePath('/surveys');
        return { success: true, isActive: updated.isActive };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

/**
 * 👑 SUPER ADMIN EXCLUSIVE: Get Candidates and their Surveys for Super Admin Editor
 */
export async function superAdminGetSurveyControlData() {
    try {
        const session = await auth();
        const { cookies } = await import('next/headers');
        const cookieStore = await cookies();
        const role = (session?.user as any)?.role;
        const effectiveRole = cookieStore.get('effectiveRole')?.value || role;

        const isAllowed = ['SUPERADMIN', 'ADMIN'].includes(role) || ['SUPERADMIN', 'ADMIN'].includes(effectiveRole);
        if (!isAllowed) {
            return { success: false, error: 'अनधिकृत: यह फीचर केवल एडमिन के लिए आरक्षित है।' };
        }

        const currentUserId = (session?.user as any)?.id ? parseInt(String((session?.user as any)?.id)) : null;

        // 1. Fetch Super Admin's own / central surveys
        const saSurveys = currentUserId ? await prisma.pollSurvey.findMany({
            where: {
                creatorId: currentUserId
            },
            orderBy: { createdAt: 'desc' },
            include: {
                votes: {
                    select: { id: true, selectedOptionIndex: true, referrerType: true }
                }
            }
        }) : [];

        const formattedSaSurveys = saSurveys.map((s: any) => {
            let options: SurveyOptionItem[] = [];
            try {
                options = JSON.parse(s.options || '[]');
            } catch {
                options = [];
            }

            const countsMap: Record<number, number> = {};
            s.votes?.forEach((v: any) => {
                countsMap[v.selectedOptionIndex] = (countsMap[v.selectedOptionIndex] || 0) + 1;
            });

            const optionCounts = options.map((opt, idx) => ({
                index: idx,
                name: opt.name,
                headline2: opt.headline2 || opt.partyName || '',
                photoUrl: opt.photoUrl || '',
                partyLogoUrl: opt.partyLogoUrl || '',
                color: opt.color || undefined,
                voteCount: countsMap[idx] || 0
            }));

            return {
                id: s.id,
                assemblyId: s.assemblyId,
                title: s.title,
                question: s.question,
                durationDays: s.durationDays,
                expiresAt: s.expiresAt,
                isActive: s.isActive,
                totalVotes: s.votes?.length || 0,
                options: optionCounts
            };
        });

        // 2. Fetch Assembly Candidates' Surveys
        const assemblies = await prisma.assembly.findMany({
            select: {
                id: true,
                number: true,
                name: true,
                nameHindi: true,
                candidateName: true,
                party: true,
                surveys: {
                    orderBy: { createdAt: 'desc' },
                    include: {
                        votes: {
                            select: { id: true, selectedOptionIndex: true, referrerType: true }
                        }
                    }
                }
            }
        });

        const formattedAssemblies = assemblies.map((assm: any) => {
            const surveys = (assm.surveys || []).map((s: any) => {
                let options: SurveyOptionItem[] = [];
                try {
                    options = JSON.parse(s.options || '[]');
                } catch {
                    options = [];
                }

                const countsMap: Record<number, number> = {};
                s.votes?.forEach((v: any) => {
                    countsMap[v.selectedOptionIndex] = (countsMap[v.selectedOptionIndex] || 0) + 1;
                });

                const optionCounts = options.map((opt, idx) => ({
                    index: idx,
                    name: opt.name,
                    headline2: opt.headline2 || opt.partyName || '',
                    photoUrl: opt.photoUrl || '',
                    partyLogoUrl: opt.partyLogoUrl || '',
                    color: opt.color || undefined,
                    voteCount: countsMap[idx] || 0
                }));

                return {
                    id: s.id,
                    assemblyId: s.assemblyId,
                    title: s.title,
                    question: s.question,
                    durationDays: s.durationDays,
                    expiresAt: s.expiresAt,
                    isActive: s.isActive,
                    totalVotes: s.votes?.length || 0,
                    options: optionCounts
                };
            });

            return {
                id: assm.id,
                number: assm.number,
                name: assm.nameHindi || assm.name,
                candidateName: assm.candidateName || 'प्रत्याशी',
                party: assm.party,
                surveys
            };
        });

        const allCandidates = [
            {
                id: 0,
                number: 0,
                name: '👑 सुपर एडमिन (केंद्रीय जनमत सर्वे)',
                candidateName: 'सुपर एडमिन सर्वे',
                party: 'सेंट्रल कंट्रोल',
                surveys: formattedSaSurveys
            },
            ...formattedAssemblies
        ];

        return { success: true, candidates: allCandidates };
    } catch (e: any) {
        console.error('superAdminGetSurveyControlData error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * 👑 SUPER ADMIN EXCLUSIVE: Full Survey & Vote Numbers Override Editor
 */
export async function superAdminUpdateSurveyAndVotes(data: {
    surveyId: number;
    title?: string;
    question: string;
    options: SurveyOptionItem[];
    voteCounts: number[]; // Exact desired vote count for each option index [opt0_count, opt1_count, ...]
    durationDays?: number | null;
    isActive?: boolean;
}) {
    try {
        const session = await auth();
        const { cookies } = await import('next/headers');
        const cookieStore = await cookies();
        const role = (session?.user as any)?.role;
        const effectiveRole = cookieStore.get('effectiveRole')?.value || role;

        const isAllowed = ['SUPERADMIN', 'ADMIN'].includes(role) || ['SUPERADMIN', 'ADMIN'].includes(effectiveRole);
        if (!isAllowed) {
            return { success: false, error: 'अनधिकृत: यह कार्रवाई केवल एडमिन ही कर सकते हैं।' };
        }

        const sId = parseInt(String(data.surveyId));
        const survey = await prisma.pollSurvey.findUnique({
            where: { id: sId },
            include: { votes: true }
        });

        if (!survey) return { success: false, error: 'सर्वे नहीं मिला।' };

        const validOptions = (data.options || [])
            .filter(opt => opt && opt.name && opt.name.trim().length > 0)
            .map((opt, idx) => ({
                id: idx,
                name: opt.name.trim(),
                headline2: opt.headline2?.trim() || opt.partyName?.trim() || '',
                photoUrl: opt.photoUrl?.trim() || '',
                partyLogoUrl: opt.partyLogoUrl?.trim() || '',
                color: opt.color?.trim() || undefined
            }));

        let expiresAt = survey.expiresAt;
        const days = data.durationDays !== undefined ? (data.durationDays ? parseInt(String(data.durationDays)) : null) : survey.durationDays;
        if (data.durationDays !== undefined) {
            expiresAt = days && days > 0 ? new Date(Date.now() + days * 24 * 60 * 60 * 1000) : null;
        }

        // 1. UPDATE SURVEY DETAILS
        await prisma.pollSurvey.update({
            where: { id: sId },
            data: {
                title: data.title || survey.title,
                question: data.question.trim(),
                options: JSON.stringify(validOptions),
                durationDays: days,
                expiresAt,
                isActive: data.isActive !== undefined ? data.isActive : survey.isActive,
                updatedAt: new Date()
            }
        });

        // 2. ADJUST VOTE COUNTS PER OPTION (ADD OR REMOVE DIRECT PUBLIC VOTES)
        if (Array.isArray(data.voteCounts)) {
            for (let idx = 0; idx < validOptions.length; idx++) {
                const desiredCount = Math.max(0, parseInt(String(data.voteCounts[idx])) || 0);
                const currentVotes = survey.votes.filter((v: any) => v.selectedOptionIndex === idx);
                const currentCount = currentVotes.length;

                if (desiredCount > currentCount) {
                    // Inject difference as unassigned DIRECT public votes
                    const diff = desiredCount - currentCount;
                    const newVotes = [];
                    for (let k = 0; k < diff; k++) {
                        newVotes.push({
                            surveyId: sId,
                            assemblyId: survey.assemblyId,
                            selectedOptionIndex: idx,
                            referrerUserId: null,
                            referrerType: 'DIRECT',
                            ipAddress: null,
                            deviceFingerprint: null
                        });
                    }
                    if (newVotes.length > 0) {
                        for (const v of newVotes) {
                            await prisma.pollSurveyVote.create({
                                data: v
                            });
                        }
                    }
                } else if (desiredCount < currentCount) {
                    // Remove difference (preferring DIRECT / unassigned votes first)
                    const diff = currentCount - desiredCount;
                    const toDelete = currentVotes
                        .sort((a: any, b: any) => (a.referrerUserId ? 1 : -1)) // delete direct votes first
                        .slice(0, diff)
                        .map((v: any) => v.id);

                    if (toDelete.length > 0) {
                        await prisma.pollSurveyVote.deleteMany({
                            where: { id: { in: toDelete } }
                        });
                    }
                }
            }
        }

        revalidatePath('/surveys');
        revalidatePath(`/survey/${sId}`);
        return { success: true };
    } catch (e: any) {
        console.error('superAdminUpdateSurveyAndVotes error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * Get Survey Leaderboard
 */
export async function getSurveyLeaderboard(surveyId: number) {
    try {
        const sId = parseInt(String(surveyId));

        const survey = await prisma.pollSurvey.findUnique({
            where: { id: sId },
            select: { id: true, assemblyId: true, question: true }
        });

        const totalVotes = await prisma.pollSurveyVote.count({
            where: { surveyId: sId }
        });

        const rawWorkerVotes = await prisma.pollSurveyVote.groupBy({
            by: ['referrerUserId', 'referrerType'],
            where: {
                surveyId: sId,
                referrerUserId: { not: null }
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

        const voteCountMap = new Map<number, number>();
        rawWorkerVotes.forEach((r: any) => {
            if (r.referrerUserId) {
                voteCountMap.set(r.referrerUserId, (voteCountMap.get(r.referrerUserId) || 0) + r._count.id);
            }
        });

        // Load all workers for this assembly
        const assemblyWorkers = await prisma.worker.findMany({
            where: { assemblyId: survey?.assemblyId || 14, deletedAt: null },
            include: {
                user: { select: { id: true, name: true, mobile: true, role: true } },
                booth: { select: { id: true, number: true, name: true } }
            }
        });

        const workerList: any[] = [];
        const seenUserIds = new Set<number>();

        assemblyWorkers.forEach((w: any) => {
            const uId = w.userId || w.user?.id;
            if (uId) {
                seenUserIds.add(uId);
                const votes = voteCountMap.get(uId) || 0;
                workerList.push({
                    userId: uId,
                    workerId: w.id,
                    userName: w.name || w.user?.name || 'कार्यकर्ता',
                    role: w.type || 'WORKER',
                    boothNumber: w.booth?.number || null,
                    boothName: w.booth?.name || null,
                    mobile: w.mobile || w.user?.mobile || '',
                    totalVotes: votes
                });
            }
        });

        // Also add any other users who referred votes but might not be in Worker table
        for (const r of rawWorkerVotes) {
            if (r.referrerUserId && !seenUserIds.has(r.referrerUserId)) {
                seenUserIds.add(r.referrerUserId);
                const u = await prisma.user.findUnique({
                    where: { id: r.referrerUserId },
                    select: { id: true, name: true, mobile: true, role: true }
                });
                workerList.push({
                    userId: r.referrerUserId,
                    workerId: null,
                    userName: u?.name || 'रेफरल यूजर',
                    role: u?.role || r.referrerType,
                    boothNumber: null,
                    mobile: u?.mobile || '',
                    totalVotes: r._count.id
                });
            }
        }

        // Sort descending by totalVotes
        workerList.sort((a, b) => b.totalVotes - a.totalVotes);

        return {
            success: true,
            totalVotes,
            assemblyId: survey?.assemblyId || 14,
            workerLeaderboard: workerList
        };
    } catch (e: any) {
        console.error('getSurveyLeaderboard error:', e);
        return { success: false, error: e.message };
    }
}
