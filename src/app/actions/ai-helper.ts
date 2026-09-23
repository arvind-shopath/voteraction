'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';
import { generateGeminiChatResponse, buildVoterActionSystemPrompt, ChatMessage } from '@/lib/gemini-client';
import { isDemoUser, isDemoAssembly } from '@/lib/demo-utils';

const prisma = prismaClient as any;

/**
 * Get or create active AI Chat session and its history for the logged-in user
 */
export async function getAiChatHistory() {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, error: 'अनधिकृत (Unauthorized)' };

        const userId = parseInt(String(session.user.id), 10);
        if (isNaN(userId)) return { success: false, error: 'अमान्य यूजर' };

        // Find latest active session or create one
        let chatSession = await prisma.aiChatSession.findFirst({
            where: { userId },
            orderBy: { updatedAt: 'desc' },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' },
                    take: 50
                }
            }
        });

        if (!chatSession) {
            chatSession = await prisma.aiChatSession.create({
                data: {
                    userId,
                    assemblyId: (session.user as any).assemblyId || null,
                    title: 'नई बातचीत'
                },
                include: {
                    messages: true
                }
            });
        }

        return {
            success: true,
            sessionId: chatSession.id,
            title: chatSession.title,
            messages: (chatSession.messages || []).map((m: any) => ({
                id: m.id,
                senderRole: m.senderRole,
                senderName: m.senderName,
                content: m.content,
                createdAt: m.createdAt.toISOString()
            }))
        };
    } catch (err: any) {
        console.error('getAiChatHistory error:', err);
        return { success: false, error: err.message };
    }
}

/**
 * Send a user query to AI Helper and receive streaming/generated memory-aware response
 */
export async function sendAiHelperMessage(content: string) {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, error: 'लॉगिन आवश्यक है' };

        const text = (content || '').trim();
        if (!text) return { success: false, error: 'संदेश खाली नहीं हो सकता' };

        const userId = parseInt(String(session.user.id), 10);
        if (isNaN(userId)) return { success: false, error: 'अमान्य यूजर' };

        // Fetch user with assembly and role details for rich context
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                assembly: {
                    select: { name: true, nameHindi: true, number: true, party: true }
                }
            }
        });

        if (!user) return { success: false, error: 'यूजर नहीं मिला' };

        // Find or create session
        let chatSession = await prisma.aiChatSession.findFirst({
            where: { userId },
            orderBy: { updatedAt: 'desc' },
            include: {
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 12
                }
            }
        });

        if (!chatSession) {
            chatSession = await prisma.aiChatSession.create({
                data: {
                    userId,
                    assemblyId: user.assemblyId || null,
                    title: text.substring(0, 30)
                },
                include: { messages: true }
            });
        }

        // Save User Message to Database
        const userMessage = await prisma.aiChatMessage.create({
            data: {
                sessionId: chatSession.id,
                senderRole: 'user',
                senderName: user.name || 'यूजर',
                content: text
            }
        });

        // Format conversational memory for Gemini (ordered chronologically)
        const recentMessages = (chatSession.messages || []).reverse();
        const history: ChatMessage[] = recentMessages
            .filter((m: any) => m.senderRole === 'user' || m.senderRole === 'assistant')
            .map((m: any) => ({
                role: m.senderRole === 'user' ? 'user' : 'model',
                parts: [{ text: m.content }]
            }));

        // Fetch live counts for context
        let votersCount = 0;
        let boothsCount = 0;
        let workersCount = 0;

        if (user.assemblyId) {
            try {
                const assemblyCounts = await prisma.assembly.findUnique({
                    where: { id: user.assemblyId },
                    select: {
                        _count: {
                            select: { voters: true, booths: true, users: true }
                        }
                    }
                });
                if (assemblyCounts?._count) {
                    votersCount = assemblyCounts._count.voters;
                    boothsCount = assemblyCounts._count.booths;
                    workersCount = assemblyCounts._count.users;
                }
            } catch (e) {}
        }

        const isDemo = isDemoUser(user) || isDemoAssembly(user.assembly?.number) || isDemoAssembly(user.assemblyId);

        // Build system instruction
        const systemInstruction = buildVoterActionSystemPrompt({
            name: user.name || '',
            role: user.role || 'WORKER',
            assemblyName: user.assembly?.nameHindi || user.assembly?.name,
            assemblyNumber: user.assembly?.number,
            party: user.assembly?.party,
            votersCount,
            boothsCount,
            workersCount,
            isDemo
        });

        // Call Gemini with Key Rotation
        const aiResponseText = await generateGeminiChatResponse(systemInstruction, history, text);

        // Save AI Response to Database
        const aiMessage = await prisma.aiChatMessage.create({
            data: {
                sessionId: chatSession.id,
                senderRole: 'assistant',
                senderName: 'एआई हेल्पर',
                content: aiResponseText
            }
        });

        // Update session title if default
        if (chatSession.title === 'नई बातचीत') {
            await prisma.aiChatSession.update({
                where: { id: chatSession.id },
                data: { title: text.substring(0, 35) }
            });
        }

        return {
            success: true,
            userMessage: {
                id: userMessage.id,
                senderRole: userMessage.senderRole,
                senderName: userMessage.senderName,
                content: userMessage.content,
                createdAt: userMessage.createdAt.toISOString()
            },
            aiMessage: {
                id: aiMessage.id,
                senderRole: aiMessage.senderRole,
                senderName: aiMessage.senderName,
                content: aiMessage.content,
                createdAt: aiMessage.createdAt.toISOString()
            }
        };
    } catch (err: any) {
        console.error('sendAiHelperMessage error:', err);
        return { success: false, error: 'एआई जवाब देने में असमर्थ रहा: ' + err.message };
    }
}

/**
 * Clear chat history and start a fresh session
 */
export async function clearAiChatHistory() {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false, error: 'अनधिकृत' };

        const userId = parseInt(String(session.user.id), 10);
        await prisma.aiChatSession.deleteMany({
            where: { userId }
        });

        return { success: true };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

/**
 * Update user interactive tour completion state
 */
export async function updateUserTourStatus(completed: boolean) {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: false };

        const userId = parseInt(String(session.user.id), 10);
        await prisma.user.update({
            where: { id: userId },
            data: { hasCompletedTour: !!completed }
        });

        return { success: true };
    } catch (err: any) {
        console.error('updateUserTourStatus error:', err);
        return { success: false, error: err.message };
    }
}

/**
 * Check if the user has completed tour
 */
export async function getUserTourStatus() {
    try {
        const session = await auth();
        if (!session?.user?.id) return { success: true, hasCompletedTour: true };

        const userId = parseInt(String(session.user.id), 10);
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { hasCompletedTour: true, role: true }
        });

        return {
            success: true,
            hasCompletedTour: !!user?.hasCompletedTour,
            role: user?.role || 'WORKER'
        };
    } catch (err: any) {
        return { success: false, hasCompletedTour: true };
    }
}

// ----------------------------------------------------
// 🛡️ SUPER ADMIN AI CHAT MONITORING & INTERVENTION
// ----------------------------------------------------

/**
 * Super Admin: Get all user chat sessions
 */
export async function getAdminAiSessions() {
    try {
        const session = await auth();
        if ((session?.user as any)?.role !== 'SUPERADMIN') {
            return { success: false, error: 'केवल सुपर एडमिन के लिए उपलब्ध' };
        }

        const sessions = await prisma.aiChatSession.findMany({
            orderBy: { updatedAt: 'desc' },
            take: 100,
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        role: true,
                        mobile: true,
                        image: true,
                        assembly: { select: { name: true, nameHindi: true, number: true } }
                    }
                },
                messages: {
                    orderBy: { createdAt: 'desc' },
                    take: 1
                }
            }
        });

        return {
            success: true,
            sessions: sessions.map((s: any) => ({
                id: s.id,
                title: s.title,
                updatedAt: s.updatedAt.toISOString(),
                user: s.user,
                lastMessage: s.messages[0] ? {
                    content: s.messages[0].content,
                    senderRole: s.messages[0].senderRole,
                    senderName: s.messages[0].senderName,
                    createdAt: s.messages[0].createdAt.toISOString()
                } : null
            }))
        };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

/**
 * Super Admin: Get full messages for a specific user chat session
 */
export async function getAdminSessionMessages(sessionId: string) {
    try {
        const session = await auth();
        if ((session?.user as any)?.role !== 'SUPERADMIN') {
            return { success: false, error: 'अनधिकृत' };
        }

        const chatSession = await prisma.aiChatSession.findUnique({
            where: { id: sessionId },
            include: {
                user: {
                    select: { id: true, name: true, role: true, mobile: true }
                },
                messages: {
                    orderBy: { createdAt: 'asc' }
                }
            }
        });

        if (!chatSession) return { success: false, error: 'सेशन नहीं मिला' };

        return {
            success: true,
            session: {
                id: chatSession.id,
                title: chatSession.title,
                user: chatSession.user,
                messages: chatSession.messages.map((m: any) => ({
                    id: m.id,
                    senderRole: m.senderRole,
                    senderName: m.senderName,
                    content: m.content,
                    createdAt: m.createdAt.toISOString()
                }))
            }
        };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

/**
 * Super Admin: Send direct message into a user's AI Chat session
 */
export async function sendAdminInterventionMessage(sessionId: string, content: string) {
    try {
        const session = await auth();
        if ((session?.user as any)?.role !== 'SUPERADMIN') {
            return { success: false, error: 'अनधिकृत' };
        }

        const text = (content || '').trim();
        if (!text) return { success: false, error: 'संदेश लिखें' };

        const adminName = session?.user?.name || 'सुपर एडमिन (सपोर्ट)';

        const msg = await prisma.aiChatMessage.create({
            data: {
                sessionId,
                senderRole: 'superadmin',
                senderName: `🛡️ ${adminName}`,
                content: text
            }
        });

        await prisma.aiChatSession.update({
            where: { id: sessionId },
            data: { updatedAt: new Date() }
        });

        return {
            success: true,
            message: {
                id: msg.id,
                senderRole: msg.senderRole,
                senderName: msg.senderName,
                content: msg.content,
                createdAt: msg.createdAt.toISOString()
            }
        };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

/**
 * Super Admin: Get all Gemini API keys from database / environment
 */
export async function getSystemGeminiKeys() {
    try {
        const session = await auth();
        const role = (session?.user as any)?.role;
        if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
            const userId = parseInt(String(session?.user?.id));
            if (userId) {
                const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
                if (dbUser?.role !== 'SUPERADMIN' && dbUser?.role !== 'ADMIN') {
                    return { success: false, error: 'अनधिकृत' };
                }
            } else {
                return { success: false, error: 'अनधिकृत' };
            }
        }

        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'GEMINI_API_KEYS' }
        });

        const raw = setting?.value || process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || '';
        const keys = raw
            .split(/[,\n]/)
            .map((k: string) => k.trim())
            .filter((k: string) => k.length > 5);

        return {
            success: true,
            rawText: raw,
            keys
        };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

/**
 * Super Admin: Save Gemini API keys to database
 */
export async function saveSystemGeminiKeys(keysText: string) {
    try {
        const session = await auth();
        const role = (session?.user as any)?.role;
        if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
            const userId = parseInt(String(session?.user?.id));
            if (userId) {
                const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
                if (dbUser?.role !== 'SUPERADMIN' && dbUser?.role !== 'ADMIN') {
                    return { success: false, error: 'अनधिकृत' };
                }
            } else {
                return { success: false, error: 'अनधिकृत' };
            }
        }

        const cleaned = (keysText || '')
            .split(/[,\n]/)
            .map(k => k.trim())
            .filter(k => k.length > 5)
            .join('\n');

        await prisma.systemSetting.upsert({
            where: { key: 'GEMINI_API_KEYS' },
            create: {
                key: 'GEMINI_API_KEYS',
                value: cleaned
            },
            update: {
                value: cleaned
            }
        });

        return { success: true, count: cleaned ? cleaned.split('\n').length : 0 };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

/**
 * Super Admin: Test a single Gemini API key
 */
export async function testGeminiKeyAction(key: string) {
    try {
        const session = await auth();
        const role = (session?.user as any)?.role;
        if (role !== 'SUPERADMIN' && role !== 'ADMIN') {
            const userId = parseInt(String(session?.user?.id));
            if (userId) {
                const dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
                if (dbUser?.role !== 'SUPERADMIN' && dbUser?.role !== 'ADMIN') {
                    return { success: false, error: 'अनधिकृत' };
                }
            } else {
                return { success: false, error: 'अनधिकृत' };
            }
        }

        const { testSingleGeminiKey } = await import('@/lib/gemini-client');
        const res = await testSingleGeminiKey(key);
        return { success: true, ...res };
    } catch (err: any) {
        return { success: false, error: err.message };
    }
}

