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

        // --- 1. STRICT NAME VALIDATION ---
        if (name.length < 3) {
            return { success: false, error: 'कृपया अपना वास्तविक नाम दर्ज करें (कम से कम 3 अक्षर)।' };
        }
        if (name.length > 50) {
            return { success: false, error: 'नाम बहुत लंबा है।' };
        }
        if (/[0-9]/.test(name)) {
            return { success: false, error: 'नाम में अंक (numbers) नहीं हो सकते, कृपया अपना वास्तविक नाम दर्ज करें।' };
        }
        if (/[!@#$%^&*()_=+{}[\]|;:",.<>?/\\~`-]/.test(name)) {
            return { success: false, error: 'नाम में विशेष चिन्ह नहीं हो सकते, केवल वास्तविक नाम दर्ज करें।' };
        }
        if (/(.)\1{2,}/i.test(name)) {
            return { success: false, error: 'नाम में अक्षरों का दोहराव अमान्य है, कृपया वास्तविक नाम दर्ज करें।' };
        }
        const lowerName = name.toLowerCase().trim();
        const fakeNames = [
            'test', 'testing', 'demo', 'fake', 'asdf', 'qwerty', 'abc', 'xyz', 'none',
            'admin', 'user', 'null', 'na', 'n/a', 'aaa', 'bbb', 'ccc', 'xxx', 'yyy', 'zzz',
            'फर्जी', 'फ़र्जी', 'टेस्ट', 'डेमो', 'नाम', 'कोई नहीं', 'अबीसी', 'कखग',
            'guest', 'candidate', 'mla', 'mp', 'neta', 'netaji', 'unknown'
        ];
        if (fakeNames.some(f => lowerName === f || lowerName.startsWith(f + ' ') || lowerName.endsWith(' ' + f))) {
            return { success: false, error: 'कृपया अपना वास्तविक नाम दर्ज करें (परीक्षण या काल्पनिक नाम मान्य नहीं है)।' };
        }

        // --- 2. STRICT PHONE VALIDATION ---
        const cleanPhone = phone.replace(/[^0-9]/g, '');
        if (cleanPhone.length !== 10) {
            return { success: false, error: 'मोबाइल नंबर ठीक 10 अंकों का होना चाहिए।' };
        }

        if (!/^[6-9]/.test(cleanPhone)) {
            return { success: false, error: 'कृपया 6, 7, 8 या 9 से शुरू होने वाला मान्य भारतीय मोबाइल नंबर दर्ज करें।' };
        }

        // Repeating identical digit (e.g. 9999999999, 8888888888, 7777777777, 6666666666)
        if (/^(\d)\1{9}$/.test(cleanPhone)) {
            return { success: false, error: 'कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें (एक ही अंक दोहराया नहीं जा सकता)।' };
        }

        // 6 or more identical consecutive digits (e.g. 9800000012, 9999991234)
        if (/(.)\1{5,}/.test(cleanPhone)) {
            return { success: false, error: 'कृपया अपना वास्तविक और सक्रिय 10-अंकीय मोबाइल नंबर दर्ज करें।' };
        }

        // Alternating 2-digit pairs repeated (e.g. 9898989898, 9191919191, 9090909090)
        if (/^(\d{2})\1{4}$/.test(cleanPhone) || /^(\d)\1(\d)\2(\d)\3(\d)\4(\d)\5$/.test(cleanPhone)) {
            return { success: false, error: 'कृपया अपना वास्तविक और सक्रिय मोबाइल नंबर दर्ज करें।' };
        }

        // Common fake sequential patterns
        const fakePhonePatterns = [
            '0123456789', '1234567890', '2345678901', '3456789012', '4567890123',
            '5678901234', '6789012345', '7890123456', '8901234567', '9012345678',
            '9876543210', '8765432109', '7654321098', '6543210987', '5432109876',
            '4321098765', '3210987654', '2109876543', '1098765432', '0987654321',
            '9123456789', '9876501234', '9876598765', '9876512345', '9000000000',
            '8000000000', '7000000000', '6000000000', '9111111111', '9222222222',
            '9333333333', '9444444444', '9555555555'
        ];
        if (fakePhonePatterns.includes(cleanPhone)) {
            return { success: false, error: 'कृपया अपना वास्तविक व सक्रिय 10-अंकीय मोबाइल नंबर दर्ज करें।' };
        }

        // --- 3. STRICT ASSEMBLY VALIDATION ---
        if (assembly.length < 3) {
            return { success: false, error: 'कृपया विधानसभा या जिले का सही नाम दर्ज करें (कम से कम 3 अक्षर)।' };
        }
        if (assembly.length > 60) {
            return { success: false, error: 'विधानसभा का नाम बहुत लंबा है।' };
        }
        if (/^\d+$/.test(assembly)) {
            return { success: false, error: 'विधानसभा केवल संख्या नहीं हो सकती, कृपया विधानसभा क्षेत्र का नाम दर्ज करें।' };
        }
        if (/[!@#$%^&*()_=+{}[\]|;:",.<>?/\\~`]/.test(assembly)) {
            return { success: false, error: 'विधानसभा नाम में विशेष चिन्ह नहीं हो सकते।' };
        }
        if (/(.)\1{2,}/i.test(assembly)) {
            return { success: false, error: 'विधानसभा नाम में अक्षरों का दोहराव अमान्य है, कृपया वास्तविक क्षेत्र का नाम लिखें।' };
        }
        const lowerAssembly = assembly.toLowerCase().trim();
        const fakeAssemblies = [
            'test', 'testing', 'demo', 'fake', 'asdf', 'qwerty', 'abc', 'xyz', 'none',
            'na', 'n/a', 'up', 'mp', 'bihar', 'delhi', 'विधानसभा', 'जिला', 'xxx', 'yyy', 'zzz',
            'फर्जी', 'फ़र्जी', 'पता नहीं', 'कुछ भी', 'null', 'assembly', 'constituency', 'area',
            'vidhansabha', 'jila', 'my area', 'mera'
        ];
        if (fakeAssemblies.some(f => lowerAssembly === f)) {
            return { success: false, error: 'कृपया अपनी वास्तविक विधानसभा क्षेत्र या जिले का नाम दर्ज करें।' };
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
