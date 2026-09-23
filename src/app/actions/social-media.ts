'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';

const prisma = prismaClient as any;

async function resolveAssemblyId(assemblyIdRaw?: any) {
    if (assemblyIdRaw && !isNaN(parseInt(assemblyIdRaw))) {
        return parseInt(assemblyIdRaw);
    }
    const session = await auth();
    const user = session?.user as any;
    if (user?.assemblyId) return user.assemblyId;
    return 1;
}

// 1. Get stats for Social Media Incharge Dashboard
export async function getSocialInchargeDashboardStats(assemblyIdRaw?: any) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [
        todayJansamparks,
        upcomingEvents,
        approvalStats,
        activeTasks,
        pendingIssuesCount,
        resolvedIssuesCount
    ] = await Promise.all([
        prisma.workerJanSampark.findMany({
            where: {
                assemblyId,
                createdAt: { gte: startOfDay }
            },
            include: { worker: true },
            orderBy: { createdAt: 'desc' },
            take: 5
        }),
        prisma.socialPost.findMany({
            where: {
                assemblyId,
                postType: { in: ['EVENT', 'SABHA', 'MEETING', 'Post'] }
            },
            orderBy: { createdAt: 'desc' },
            take: 5
        }),
        prisma.socialMediaApproval.groupBy({
            by: ['status'],
            where: { assemblyId },
            _count: { _all: true }
        }),
        prisma.task.findMany({
            where: {
                assemblyId,
                status: 'Pending',
                mediaUrls: { contains: '" isSocialTask\:true' }
 },
 orderBy: { createdAt: 'desc' },
 take: 5
 }),
 prisma.issue.count({
 where: { assemblyId, status: { not: 'Resolved' } }
 }),
 prisma.issue.count({
 where: { assemblyId, status: 'Resolved' }
 })
 ]);

 let approvedCount = 0;
 let pendingCount = 0;
 let rejectedCount = 0;

 approvalStats.forEach((stat: any) => {
 if (stat.status === 'APPROVED') approvedCount = stat._count._all;
 else if (stat.status === 'PENDING') pendingCount = stat._count._all;
 else if (stat.status === 'REJECTED') rejectedCount = stat._count._all;
 });

 return {
 assemblyId,
 todayJansamparks,
 upcomingEvents,
 approvalStats: {
 approved: approvedCount,
 pending: pendingCount,
 rejected: rejectedCount,
 total: approvedCount + pendingCount + rejectedCount
 },
 activeTasks,
 issues: {
 pending: pendingIssuesCount,
 resolved: resolvedIssuesCount
 }
 };
}

// 2. Posters & Reels Approvals (List & Upload)
export async function getSocialMediaApprovals(assemblyIdRaw?: any, filterStatus?: string) {
 const assemblyId = await resolveAssemblyId(assemblyIdRaw);
 const where: any = { assemblyId };
 if (filterStatus && filterStatus !== 'ALL') {
 where.status = filterStatus.toUpperCase();
 }

 return await prisma.socialMediaApproval.findMany({
 where,
 include: {
 creator: { select: { id: true, name: true, image: true, role: true } },
 approver: { select: { id: true, name: true } }
 },
 orderBy: { createdAt: 'desc' }
 });
}

export async function uploadSocialMediaForApproval(data: {
 title: string;
 contentType: 'POSTER' | 'REEL' | 'VIDEO' | 'POST';
 mediaUrls: string;
 notes?: string;
 platform?: string;
 assemblyIdRaw?: any;
}) {
 const session = await auth();
 const user = session?.user as any;
 if (!user) throw new Error('????? ???? ????? ?????');

 const assemblyId = await resolveAssemblyId(data.assemblyIdRaw);

    const approval = await prisma.socialMediaApproval.create({
        data: {
            title: data.title,
            contentType: data.contentType,
            mediaUrls: data.mediaUrls,
            notes: data.notes || '',
            status: 'PENDING',
            assemblyId,
            createdBy: parseInt(user.id)
        }
    });

    try {
        await prisma.notification.create({
            data: {
                title: 'नया सोशल मीडिया पोस्टर/रील समीक्षा हेतु',
                message: `सोशल मीडिया इंचार्ज (${user.name || ''}) ने नई सामग्री समीक्षा हेतु भेजी है।`,
                type: 'APPROVAL_REQUEST',
                assemblyId
            }
        });
    } catch (e) {
        console.error('Failed to create notification:', e);
    }

    revalidatePath('/social/posters-reels');
    revalidatePath('/social/approvals');
    return { success: true, approval };
}

// 3. Candidate & Election Manager Review (Approve / Reject)
export async function reviewSocialMediaContent(data: {
    approvalId: number;
    status: 'APPROVED' | 'REJECTED';
    rejectionReason?: string;
}) {
    const session = await auth();
    const user = session?.user as any;
    if (!user || !['SUPERADMIN', 'ADMIN', 'CANDIDATE', 'ELECTION_MANAGER'].includes(user.role)) {
        throw new Error('अनाधिकृत: केवल उम्मीदवार या इलेक्शन मैनेजर ही अप्रूव/रिजेक्ट कर सकते हैं।');
    }

    const updated = await prisma.socialMediaApproval.update({
        where: { id: data.approvalId },
        data: {
            status: data.status,
            rejectionReason: data.status === 'REJECTED' ? (data.rejectionReason || 'संशोधन हेतु वापस भेजा गया') : null,
            approvedBy: parseInt(user.id),
            approvedAt: new Date()
        }
    });

    try {
        await prisma.notification.create({
            data: {
                title: data.status === 'APPROVED' ? '✅ सामग्री स्वीकृत (Approved)' : '❌ सामग्री अस्वीकृत (Rejected)',
                message: data.status === 'APPROVED' 
                    ? 'उम्मीदवार ने आपकी पोस्ट/रील को स्वीकृत कर दिया है।' 
                    : `कारण: ${data.rejectionReason || 'संशोधन अपेक्षित'}`,
                type: data.status === 'APPROVED' ? 'APPROVAL_SUCCESS' : 'APPROVAL_REJECTED',
                userId: updated.createdBy,
                assemblyId: updated.assemblyId
            }
        });
    } catch (e) {
        console.error('Failed to create status notification:', e);
    }

    revalidatePath('/social/posters-reels');
    revalidatePath('/social/approvals');
    return { success: true, updated };
}

// 4. Social Media Tasks for Volunteers
export async function getSocialMediaTasksList(assemblyIdRaw?: any) {
    const assemblyId = await resolveAssemblyId(assemblyIdRaw);

    const tasks = await prisma.task.findMany({
        where: {
            assemblyId,
            mediaUrls: { contains: '"isSocialTask":true' }
        },
        include: {
            worker: { select: { id: true, name: true, mobile: true, type: true } }
        },
        orderBy: { createdAt: 'desc' }
    });

    const taskGroupsMap = new Map();

    tasks.forEach((t: any) => {
        let meta: any = {};
        try {
            meta = t.mediaUrls ? JSON.parse(t.mediaUrls) : {};
        } catch {
            meta = {};
        }

        const groupKey = `${t.title}_${new Date(t.createdAt).toISOString().split('T')[0]}`;
        if (!taskGroupsMap.has(groupKey)) {
            taskGroupsMap.set(groupKey, {
                title: t.title,
                createdAt: t.createdAt,
                links: meta.links || [],
                instructions: meta.instructions || t.description,
                targetAudience: meta.targetAudience || 'सभी वालंटियर्स',
                totalAssigned: 0,
                completedCount: 0,
                likeCount: 0,
                commentCount: 0,
                shareCount: 0,
                assignedWorkers: []
            });
        }

        const group = taskGroupsMap.get(groupKey);
        group.totalAssigned += 1;
        if (t.status === 'Completed') group.completedCount += 1;

        if (meta.pointsAwarded?.like) group.likeCount += 1;
        if (meta.pointsAwarded?.comment) group.commentCount += 1;
        if (meta.pointsAwarded?.share) group.shareCount += 1;

        group.assignedWorkers.push({
            id: t.worker?.id,
            name: t.worker?.name,
            mobile: t.worker?.mobile,
            type: t.worker?.type,
            status: t.status,
            proofs: meta.proofs || {}
        });
    });

    return Array.from(taskGroupsMap.values());
}

// 5. Create Volunteer Social Media Task (From Modal Screen)
export async function createSocialMediaVolunteerTask(data: {
    title: string;
    links: string[];
    instructions: string;
    targetAudience: 'ALL' | 'BOOTH_MANAGERS' | 'PANNA_PRAMUKH' | 'GROUND' | 'SELECT';
    selectedWorkerIds?: number[];
    assemblyIdRaw?: any;
}) {
    const session = await auth();
    const user = session?.user as any;
    if (!user) throw new Error('लॉगिन आवश्यक है।');

    const assemblyId = await resolveAssemblyId(data.assemblyIdRaw);

    let whereWorker: any = { assemblyId, status: 'Active' };

    if (data.targetAudience === 'BOOTH_MANAGERS') {
        whereWorker.type = 'BOOTH_MANAGER';
    } else if (data.targetAudience === 'PANNA_PRAMUKH') {
        whereWorker.type = 'PANNA_PRAMUKH';
    } else if (data.targetAudience === 'GROUND') {
        whereWorker.type = { in: ['FIELD', 'GROUND'] };
    } else if (data.targetAudience === 'SELECT' && data.selectedWorkerIds && data.selectedWorkerIds.length > 0) {
        whereWorker.id = { in: data.selectedWorkerIds };
    }

    const workers = await prisma.worker.findMany({
        where: whereWorker,
        select: { id: true, name: true, mobile: true }
    });

    if (workers.length === 0) {
        throw new Error('चयनित श्रेणी में कोई सक्रिय कार्यकर्ता नहीं मिला।');
    }

    const payload = JSON.stringify({
        isSocialTask: true,
        links: data.links.filter(l => Boolean(l && l.trim())),
        instructions: data.instructions,
        targetAudience: data.targetAudience,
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

    const tasksToCreate = workers.map((w: any) => ({
        title: data.title || 'सोशल मीडिया पोस्ट लाइक, कमेंट व शेयर करें',
        description: data.instructions || 'कृपया दिए गए सोशल मीडिया लिंक्स पर जाएं, लाइक करें, कमेंट करें और शेयर करें।',
        priority: 'High',
        workerId: w.id,
        assemblyId,
        mediaUrls: payload,
        status: 'Pending'
    }));

    await prisma.task.createMany({ data: tasksToCreate });

    revalidatePath('/social/tasks');
    revalidatePath('/worker/tasks');
    revalidatePath('/dashboard');

    return {
        success: true,
        assignedCount: workers.length,
        message: `${workers.length} कार्यकर्ताओं को सोशल मीडिया टास्क सफलतापूर्वक सौंप दिया गया!`
    };
}

