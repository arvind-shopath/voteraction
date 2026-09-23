'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';

export async function submitLead(data: {
    name: string;
    phone: string;
    assembly: string;
    email?: string;
    party?: string;
    role?: string;
    message?: string;
}) {
    try {
        const name = data.name?.trim();
        const phone = data.phone?.trim();
        const assembly = data.assembly?.trim();
        const email = data.email?.trim() || null;
        const party = data.party?.trim() || null;
        let message = data.message?.trim() || '';

        if (!name || !phone || !assembly) {
            return { success: false, error: 'नाम, मोबाइल नंबर और विधानसभा तीनों अनिवार्य हैं।' };
        }

        const cleanPhone = phone.replace(/[^0-9]/g, '');
        if (cleanPhone.length !== 10) {
            return { success: false, error: 'मोबाइल नंबर ठीक 10 अंकों का होना चाहिए।' };
        }

        if (!/^[6-9]/.test(cleanPhone)) {
            return { success: false, error: 'कृपया 6, 7, 8 या 9 से शुरू होने वाला मान्य भारतीय मोबाइल नंबर दर्ज करें।' };
        }

        // Repeating digits check (e.g. 9999999999, 8888888888, 0000000000)
        if (/^(\d)\1{9}$/.test(cleanPhone)) {
            return { success: false, error: 'कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें (एक ही अंक दोहराया नहीं जा सकता)।' };
        }

        // Common fake sequential patterns
        const fakePatterns = ['0123456789', '1234567890', '9876543210', '0987654321', '1122334455', '1212121212'];
        if (fakePatterns.includes(cleanPhone)) {
            return { success: false, error: 'कृपया अपना वास्तविक व सक्रिय मोबाइल नंबर दर्ज करें।' };
        }

        // Email validation if provided
        if (email) {
            const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(email)) {
                return { success: false, error: 'कृपया एक वैध ईमेल पता दर्ज करें।' };
            }
            const fakeEmails = ['test@test.com', 'a@b.com', 'abc@gmail.com', 'xyz@gmail.com', 'none@none.com'];
            if (fakeEmails.includes(email.toLowerCase())) {
                return { success: false, error: 'कृपया अपना वास्तविक ईमेल पता दर्ज करें।' };
            }
            message = message ? `ईमेल: ${email} | ${message}` : `ईमेल: ${email}`;
        }

        const lead = await prisma.lead.create({
            data: {
                name,
                phone: cleanPhone,
                assembly,
                party,
                role: data.role || null,
                message: message || null,
                status: 'PENDING'
            }
        });

        revalidatePath('/admin/logs');
        revalidatePath('/admin/leads');
        return { success: true, leadId: lead.id };
    } catch (err: any) {
        console.error('Error submitting lead:', err);
        return { success: false, error: err.message || 'लीड सबमिट करने में विफल रहे।' };
    }
}

export async function getLeads() {
    try {
        const session = await auth();
        const userRole = (session?.user as any)?.role;
        if (userRole !== 'ADMIN' && userRole !== 'SUPERADMIN') {
            return { success: false, error: 'अनधिकृत एक्सेस', data: [] };
        }

        const leads = await prisma.lead.findMany({
            orderBy: { createdAt: 'desc' }
        });

        return { success: true, data: leads };
    } catch (err: any) {
        console.error('Error fetching leads:', err);
        return { success: false, error: err.message, data: [] };
    }
}

export async function updateLeadStatus(id: number, status: string) {
    try {
        const session = await auth();
        const userRole = (session?.user as any)?.role;
        if (userRole !== 'ADMIN' && userRole !== 'SUPERADMIN') {
            return { success: false, error: 'अनधिकृत एक्सेस' };
        }

        await prisma.lead.update({
            where: { id },
            data: { status }
        });

        revalidatePath('/admin/logs');
        return { success: true };
    } catch (err: any) {
        console.error('Error updating lead status:', err);
        return { success: false, error: err.message };
    }
}

export async function deleteLead(id: number) {
    try {
        const session = await auth();
        const userRole = (session?.user as any)?.role;
        if (userRole !== 'ADMIN' && userRole !== 'SUPERADMIN') {
            return { success: false, error: 'अनधिकृत एक्सेस' };
        }

        await prisma.lead.delete({
            where: { id }
        });

        revalidatePath('/admin/logs');
        return { success: true };
    } catch (err: any) {
        console.error('Error deleting lead:', err);
        return { success: false, error: err.message };
    }
}
