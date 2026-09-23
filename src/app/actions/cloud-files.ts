'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { deleteFromDrive } from '@/lib/cloudStorage';
import { revalidatePath } from 'next/cache';

const db = prisma as any;

export async function getCloudFiles(filterUserId?: number) {
    const session = await auth();
    const user = session?.user as any;
    if (!user) return [];

    const isSuperAdmin = user.role === 'SUPERADMIN' || user.role === 'ADMIN';

    const where: any = {};
    if (isSuperAdmin) {
        // SuperAdmin: filter by specific candidate userId if selected
        if (filterUserId) {
            where.userId = filterUserId;
        }
    } else {
        // Candidate/EM: only their own files
        where.userId = Number(user.id);
    }

    const files = await db.cloudFile.findMany({
        where,
        orderBy: { createdAt: 'desc' }
    });

    // Fetch uploader names from User table (batch)
    const userIds = [...new Set(files.map((f: any) => f.userId).filter(Boolean))] as number[];
    let userMap: Record<number, { name: string; role: string }> = {};
    if (userIds.length > 0) {
        const users = await db.user.findMany({
            where: { id: { in: userIds } },
            select: { id: true, name: true, role: true }
        });
        users.forEach((u: any) => { userMap[u.id] = { name: u.name, role: u.role }; });
    }

    return files.map((f: any) => {
        const uploaderUser = f.userId ? userMap[f.userId] : null;
        const uploaderName = uploaderUser
            ? `${uploaderUser.name} (${uploaderUser.role === 'CANDIDATE' ? 'प्रत्याशी' : uploaderUser.role === 'ELECTION_MANAGER' ? 'इलेक्शन मैनेजर' : uploaderUser.role})`
            : (f.uploaderName || 'अज्ञात');

        return {
            id: f.id,
            fileName: f.fileName,
            fileSize: f.fileSize,
            mimeType: f.mimeType,
            category: f.category || 'दस्तावेज (Document)',
            uploaderName,
            userId: f.userId,
            assemblyId: f.assemblyId,
            proxiedUrl: f.proxiedUrl || `/api/cloud/download/${f.id}`,
            createdAt: f.createdAt.toISOString()
        };
    });
}

export async function getCandidatesForFileFilter() {
    const session = await auth();
    const user = session?.user as any;
    if (!user || !['SUPERADMIN', 'ADMIN'].includes(user.role)) return [];

    const candidates = await db.user.findMany({
        where: { role: { in: ['CANDIDATE', 'ELECTION_MANAGER'] } },
        select: { id: true, name: true, role: true, assemblyId: true },
        orderBy: { name: 'asc' }
    });

    return candidates.map((c: any) => ({
        id: c.id,
        name: c.name,
        role: c.role,
        assemblyId: c.assemblyId,
        label: `${c.name} (${c.role === 'CANDIDATE' ? 'प्रत्याशी' : 'इलेक्शन मैनेजर'})`
    }));
}

export async function deleteCloudFileAction(id: string) {
    const session = await auth();
    const user = session?.user as any;
    if (!user) throw new Error("Unauthorized");

    const file = await db.cloudFile.findUnique({ where: { id } });
    if (!file) throw new Error("File not found");

    const isSuperAdmin = user.role === 'SUPERADMIN' || user.role === 'ADMIN';
    if (!isSuperAdmin && file.userId !== Number(user.id) && file.assemblyId !== user.assemblyId) {
        throw new Error("Unauthorized to delete this file");
    }

    try {
        if (file.externalId) {
            await deleteFromDrive(file.externalId);
        }
    } catch (e) {
        console.warn("Drive delete warning:", e);
    }

    await db.cloudFile.delete({ where: { id } });
    revalidatePath('/uploads-manager');
    revalidatePath('/admin/cloud-files');
    return { success: true };
}
