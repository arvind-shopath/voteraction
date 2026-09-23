'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { createNotification } from './notifications';
import fs from 'fs';
import path from 'path';

const prisma = prismaClient as any;

/**
 * Save an uploaded base64 screenshot to /public/uploads/tickets/
 */
async function saveTicketImage(base64Data: string): Promise<string | null> {
    try {
        const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
            // If already a URL or path, return as is
            if (base64Data.startsWith('http') || base64Data.startsWith('/uploads/')) {
                return base64Data;
            }
            return null;
        }

        const ext = matches[1].split('/')[1] || 'jpg';
        const buffer = Buffer.from(matches[2], 'base64');

        const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'tickets');
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }

        const fileName = `ticket_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const filePath = path.join(uploadDir, fileName);

        fs.writeFileSync(filePath, buffer);
        return `/uploads/tickets/${fileName}`;
    } catch (err) {
        console.error('Failed to save ticket image:', err);
        return null;
    }
}

/**
 * Raise a new support ticket from AI Helper / App
 */
export async function raiseSupportTicket(data: {
    subject: string;
    description: string;
    category?: string;
    priority?: string;
    screenshots?: string[]; // array of base64 data URLs or URLs
    deviceInfo?: string;
}) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return { success: false, error: 'कृपया पहले लॉगिन करें।' };
        }

        const userId = parseInt(String(session.user.id), 10);
        if (isNaN(userId)) {
            return { success: false, error: 'अमान्य यूजर आईडी।' };
        }

        const subject = (data.subject || '').trim();
        const description = (data.description || '').trim();

        if (!subject) return { success: false, error: 'कृपया समस्या का विषय दर्ज करें।' };
        if (!description) return { success: false, error: 'कृपया समस्या का विवरण दर्ज करें।' };

        // Fetch user profile with assembly and candidate relationships
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                assembly: {
                    select: { id: true, name: true, nameHindi: true, number: true, candidateName: true }
                }
            }
        });

        if (!user) return { success: false, error: 'यूजर अकाउंट नहीं मिला।' };

        // Determine Candidate Team Name (किस कैंडिडेट की टीम का है)
        let candidateTeam = user.assembly?.candidateName || null;
        if (!candidateTeam && user.assemblyId) {
            const candidateUser = await prisma.user.findFirst({
                where: {
                    assemblyId: user.assemblyId,
                    role: 'CANDIDATE'
                },
                select: { name: true }
            });
            if (candidateUser) candidateTeam = candidateUser.name;
        }

        // If user is candidate themselves
        if (user.role === 'CANDIDATE') {
            candidateTeam = `${user.name} (स्वयं प्रत्याशी)`;
        }

        // Save screenshots locally (STRICT: NEVER sent to AI)
        const savedMediaUrls: string[] = [];
        if (Array.isArray(data.screenshots)) {
            for (const img of data.screenshots) {
                if (img) {
                    const savedUrl = await saveTicketImage(img);
                    if (savedUrl) savedMediaUrls.push(savedUrl);
                }
            }
        }

        // Generate unique ticket number: TKT-1001, TKT-1002...
        const count = await prisma.supportTicket.count();
        const ticketNumber = `TKT-${1001 + count}`;

        const assemblyNameStr = user.assembly
            ? (user.assembly.nameHindi || user.assembly.name)
            : (session.user as any).assemblyName || null;

        const ticket = await prisma.supportTicket.create({
            data: {
                ticketNumber,
                userId,
                userName: user.name || 'अज्ञात यूजर',
                userPhone: user.phone || null,
                userRole: user.role || 'WORKER',
                assemblyId: user.assemblyId || null,
                assemblyName: assemblyNameStr,
                candidateName: candidateTeam,
                category: data.category || 'तकनीकी समस्या',
                subject,
                description,
                mediaUrls: savedMediaUrls.length > 0 ? JSON.stringify(savedMediaUrls) : null,
                deviceInfo: data.deviceInfo || null,
                status: 'Open',
                priority: data.priority || 'Normal',
                isDismissed: false
            }
        });

        revalidatePath('/admin/tickets');

        return {
            success: true,
            ticketNumber: ticket.ticketNumber,
            ticketId: ticket.id,
            message: `टिकट #${ticket.ticketNumber} सफलतापूर्वक दर्ज कर लिया गया है।`
        };
    } catch (err: any) {
        console.error('raiseSupportTicket error:', err);
        return { success: false, error: err.message || 'टिकट दर्ज करने में त्रुटि हुई।' };
    }
}

/**
 * Get active ticket or recently resolved ticket for the current user
 * Used by AI Helper widget to display ticket status & floating resolution card
 */
export async function getUserActiveTicket() {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, ticket: null };

        const userId = parseInt(String(session.user.id), 10);
        if (isNaN(userId)) return { success: false, ticket: null };

        // Priority 1: Check for any un-dismissed Resolved ticket (for Floating Resolution Card)
        const resolvedTicket = await prisma.supportTicket.findFirst({
            where: {
                userId,
                status: 'Resolved',
                isDismissed: false
            },
            orderBy: { resolvedAt: 'desc' }
        });

        if (resolvedTicket) {
            return {
                success: true,
                ticket: {
                    id: resolvedTicket.id,
                    ticketNumber: resolvedTicket.ticketNumber,
                    subject: resolvedTicket.subject,
                    description: resolvedTicket.description,
                    status: resolvedTicket.status,
                    resolutionNotes: resolvedTicket.resolutionNotes,
                    resolvedAt: resolvedTicket.resolvedAt?.toISOString(),
                    createdAt: resolvedTicket.createdAt.toISOString(),
                    isResolvedNotice: true
                }
            };
        }

        // Priority 2: Check for any Open or In-Progress ticket
        const activeTicket = await prisma.supportTicket.findFirst({
            where: {
                userId,
                status: { in: ['Open', 'In-Progress'] }
            },
            orderBy: { createdAt: 'desc' }
        });

        if (activeTicket) {
            return {
                success: true,
                ticket: {
                    id: activeTicket.id,
                    ticketNumber: activeTicket.ticketNumber,
                    subject: activeTicket.subject,
                    description: activeTicket.description,
                    status: activeTicket.status,
                    resolutionNotes: activeTicket.resolutionNotes,
                    resolvedAt: activeTicket.resolvedAt?.toISOString(),
                    createdAt: activeTicket.createdAt.toISOString(),
                    isResolvedNotice: false
                }
            };
        }

        return { success: true, ticket: null };
    } catch (err: any) {
        console.error('getUserActiveTicket error:', err);
        return { success: false, error: err.message, ticket: null };
    }
}

/**
 * Dismiss the floating resolution card for a resolved ticket
 */
export async function dismissResolutionCard(ticketId: number) {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, error: 'अनधिकृत' };

        const userId = parseInt(String(session.user.id), 10);
        if (isNaN(userId)) return { success: false, error: 'अमान्य यूजर' };

        await prisma.supportTicket.updateMany({
            where: {
                id: ticketId,
                userId
            },
            data: {
                isDismissed: true
            }
        });

        return { success: true };
    } catch (err: any) {
        console.error('dismissResolutionCard error:', err);
        return { success: false, error: err.message };
    }
}

/**
 * Re-open a ticket if the user reports that the problem persists
 */
export async function reopenTicket(ticketId: number, userComment?: string) {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, error: 'अनधिकृत' };

        const userId = parseInt(String(session.user.id), 10);
        if (isNaN(userId)) return { success: false, error: 'अमान्य यूजर' };

        const ticket = await prisma.supportTicket.findFirst({
            where: { id: ticketId, userId }
        });

        if (!ticket) return { success: false, error: 'टिकट नहीं मिला।' };

        const updatedDescription = userComment
            ? `${ticket.description}\n\n[पुनः खोला गया]: ${userComment}`
            : ticket.description;

        await prisma.supportTicket.update({
            where: { id: ticketId },
            data: {
                status: 'Open',
                description: updatedDescription,
                isDismissed: true // dismiss the old resolution card
            }
        });

        revalidatePath('/admin/tickets');
        return { success: true, message: 'टिकट पुनः खोल दिया गया है।' };
    } catch (err: any) {
        console.error('reopenTicket error:', err);
        return { success: false, error: err.message };
    }
}

/**
 * Get all support tickets for Admin / SuperAdmin panel
 */
export async function getAdminTickets(filters?: {
    status?: string;
    role?: string;
    assemblyId?: number;
    search?: string;
}) {
    try {
        const session = await auth();
        const role = (session?.user as any)?.role;
        if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'केवल एडमिन को अनुमति है।' };
        }

        const where: any = {};

        if (filters?.status && filters.status !== 'ALL') {
            where.status = filters.status;
        }

        if (filters?.role && filters.role !== 'ALL') {
            where.userRole = filters.role;
        }

        if (filters?.assemblyId && filters.assemblyId !== 0) {
            where.assemblyId = filters.assemblyId;
        }

        if (filters?.search) {
            const q = filters.search.trim();
            where.OR = [
                { ticketNumber: { contains: q, mode: 'insensitive' } },
                { userName: { contains: q, mode: 'insensitive' } },
                { userPhone: { contains: q } },
                { subject: { contains: q, mode: 'insensitive' } },
                { candidateName: { contains: q, mode: 'insensitive' } }
            ];
        }

        const [tickets, totalCount, openCount, inProgressCount, resolvedCount] = await Promise.all([
            prisma.supportTicket.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                take: 100
            }),
            prisma.supportTicket.count({ where }),
            prisma.supportTicket.count({ where: { ...where, status: 'Open' } }),
            prisma.supportTicket.count({ where: { ...where, status: 'In-Progress' } }),
            prisma.supportTicket.count({ where: { ...where, status: 'Resolved' } })
        ]);

        return {
            success: true,
            tickets: tickets.map((t: any) => ({
                id: t.id,
                ticketNumber: t.ticketNumber,
                userId: t.userId,
                userName: t.userName,
                userPhone: t.userPhone,
                userRole: t.userRole,
                assemblyId: t.assemblyId,
                assemblyName: t.assemblyName,
                candidateName: t.candidateName,
                category: t.category,
                subject: t.subject,
                description: t.description,
                mediaUrls: t.mediaUrls ? JSON.parse(t.mediaUrls) : [],
                deviceInfo: t.deviceInfo,
                status: t.status,
                priority: t.priority,
                resolutionNotes: t.resolutionNotes,
                resolvedAt: t.resolvedAt?.toISOString(),
                createdAt: t.createdAt.toISOString()
            })),
            counts: {
                total: totalCount,
                open: openCount,
                inProgress: inProgressCount,
                resolved: resolvedCount
            }
        };
    } catch (err: any) {
        console.error('getAdminTickets error:', err);
        return { success: false, error: err.message, tickets: [], counts: { total: 0, open: 0, inProgress: 0, resolved: 0 } };
    }
}

/**
 * Admin action: Resolve / Close a ticket with solution notes
 * Sends private in-app notification to the ticket owner and triggers floating card
 */
export async function resolveTicket(ticketId: number, resolutionNotes: string) {
    try {
        const session = await auth();
        const role = (session?.user as any)?.role;
        if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
            return { success: false, error: 'केवल एडमिन को अनुमति है।' };
        }

        const notes = (resolutionNotes || '').trim();
        if (!notes) {
            return { success: false, error: 'कृपया समाधान का विवरण दर्ज करें।' };
        }

        const ticket = await prisma.supportTicket.findUnique({
            where: { id: ticketId }
        });

        if (!ticket) return { success: false, error: 'टिकट नहीं मिला।' };

        // Update ticket to Resolved
        const updated = await prisma.supportTicket.update({
            where: { id: ticketId },
            data: {
                status: 'Resolved',
                resolutionNotes: notes,
                resolvedAt: new Date(),
                isDismissed: false // user will now see the floating card until dismissed
            }
        });

        // Send private notification strictly to the user who raised the ticket
        await createNotification({
            userId: ticket.userId,
            title: '🎉 आपकी समस्या का समाधान हो गया है!',
            message: `टिकट #${ticket.ticketNumber} (${ticket.subject}): ${notes}`,
            type: 'SUPPORT_TICKET'
        });

        revalidatePath('/admin/tickets');

        return {
            success: true,
            message: `टिकट #${ticket.ticketNumber} सफलतापूर्वक सॉल्व्ड मार्क कर दिया गया है।`
        };
    } catch (err: any) {
        console.error('resolveTicket error:', err);
        return { success: false, error: err.message };
    }
}
