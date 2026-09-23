'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { DEFAULT_ADMIN_UPI_ID } from '@/lib/commercial-utils';

const prisma = prismaClient as any;

export async function getUserProfile(userId?: number) {
    try {
        const session = await auth();
        let targetId = userId;

        if (!targetId && session?.user) {
            const parsed = parseInt((session.user as any).id);
            if (!isNaN(parsed)) targetId = parsed;
        }

        let user = targetId ? await prisma.user.findUnique({
            where: { id: targetId },
            select: {
                id: true,
                name: true,
                image: true,
                mobile: true,
                role: true,
                username: true,
                adminUpiId: true,
                assemblyId: true
            }
        }) : null;

        // Fallback: If not found by targetId, search by mobile/username/name from session
        if (!user && session?.user) {
            const sessionUser = session.user as any;
            const mobile = sessionUser.mobile || sessionUser.username;
            if (mobile) {
                user = await prisma.user.findFirst({
                    where: {
                        OR: [
                            { mobile: mobile },
                            { username: mobile }
                        ]
                    },
                    select: {
                        id: true,
                        name: true,
                        image: true,
                        mobile: true,
                        role: true,
                        username: true,
                        adminUpiId: true,
                        assemblyId: true
                    }
                });
            }
        }

        if (!user && session?.user?.name) {
            user = await prisma.user.findFirst({
                where: { name: session.user.name },
                select: {
                    id: true,
                    name: true,
                    image: true,
                    mobile: true,
                    role: true,
                    username: true,
                    adminUpiId: true,
                    assemblyId: true
                }
            });
        }

        // Ultimate fallback for SUPERADMIN: Find the first SUPERADMIN in system
        if (!user && (session?.user as any)?.role === 'SUPERADMIN') {
            user = await prisma.user.findFirst({
                where: { role: 'SUPERADMIN' },
                select: {
                    id: true,
                    name: true,
                    image: true,
                    mobile: true,
                    role: true,
                    username: true,
                    adminUpiId: true,
                    assemblyId: true
                }
            });
        }


        let slogan = '';
        if (user && user.assemblyId) {
            const assembly = await prisma.assembly.findUnique({
                where: { id: user.assemblyId },
                select: { whatsappTemplateText: true, campaignTags: true }
            });
            slogan = (assembly?.campaignTags && assembly.campaignTags.trim() !== '[]') ? assembly.campaignTags.trim() : (assembly?.whatsappTemplateText || '');
        }

        if (user && !user.adminUpiId) {
            user.adminUpiId = DEFAULT_ADMIN_UPI_ID;
        }

        return {
            ...user,
            slogan
        };
    } catch (e) {
        console.error(e);
        return null;
    }
}

export async function updateUserProfile(data: { name: string; image?: string | null; adminUpiId?: string; slogan?: string }) {
    const session = await auth();
    if (!session?.user) throw new Error('Unauthorized');
    
    try {
        let targetUser: any = null;
        const sessionUserId = parseInt((session.user as any).id);
        if (!isNaN(sessionUserId)) {
            targetUser = await prisma.user.findUnique({ where: { id: sessionUserId } });
        }

        if (!targetUser) {
            const sessionUser = session.user as any;
            const mobile = sessionUser.mobile || sessionUser.username;
            if (mobile) {
                targetUser = await prisma.user.findFirst({
                    where: {
                        OR: [
                            { mobile: mobile },
                            { username: mobile }
                        ]
                    }
                });
            }
        }

        if (!targetUser && session.user.name) {
            targetUser = await prisma.user.findFirst({
                where: { name: session.user.name }
            });
        }

        if (!targetUser && (session.user as any).role === 'SUPERADMIN') {
            targetUser = await prisma.user.findFirst({
                where: { role: 'SUPERADMIN' }
            });
        }

        if (!targetUser) {
            throw new Error('User record not found in database');
        }

        const updateData: any = {
            name: data.name
        };

        if (data.image !== undefined) {
            updateData.image = data.image;
        }

        if (data.adminUpiId !== undefined) {
            updateData.adminUpiId = data.adminUpiId.trim();
        }

        await prisma.user.update({
            where: { id: targetUser.id },
            data: updateData
        });

        if (data.slogan !== undefined && targetUser.assemblyId) {
            await prisma.assembly.update({
                where: { id: targetUser.assemblyId },
                data: {
                    campaignTags: data.slogan.trim(),
                    whatsappTemplateText: data.slogan.trim()
                }
            });
            if ((globalThis as any).__filterOptionsCache) {
                delete (globalThis as any).__filterOptionsCache[targetUser.assemblyId];
                delete (globalThis as any).__filterOptionsCache[0];
            }
        }

        revalidatePath('/profile');
        revalidatePath('/settings');
        revalidatePath('/voters');
        revalidatePath('/admin/candidates');
        revalidatePath('/dashboard');
        revalidatePath('/');
        return { success: true };
    } catch (e: any) {
        console.error(e);
        return { success: false, error: e.message };
    }
}
