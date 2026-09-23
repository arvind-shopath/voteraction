'use server';

import { prisma as prismaInstance } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';

const prisma = prismaInstance as any;

/**
 * Super Admin Finance Overview
 * Calculates Candidate Inflow (Revenue), Admin Outflow (Expenses), and Net Balance.
 */
export async function getFinanceOverview() {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    if (userRole !== 'SUPERADMIN') {
        throw new Error('अनधिकृत: केवल सुपर एडमिन ही फाइनेंस देख सकते हैं।');
    }

    try {
        // 1. Fetch all Candidates with payments and installments
        const candidates = await prisma.user.findMany({
            where: { role: 'CANDIDATE' },
            include: {
                assembly: {
                    select: { id: true, number: true, name: true, party: true, candidateName: true }
                },
                payments: {
                    orderBy: { paymentDate: 'desc' }
                },
                installments: {
                    orderBy: { dueDate: 'asc' }
                }
            },
            orderBy: { id: 'desc' }
        });

        // 2. Fetch all Super Admin Expenses
        const expenses = await prisma.adminExpense.findMany({
            orderBy: { expenseDate: 'desc' }
        });

        // 3. Inflow Calculations
        let totalDealValue = 0;
        let totalInflow = 0;

        const candidateLedgers = candidates.map((c: any) => {
            const dealPrice = Number(c.dealPrice || 0);
            totalDealValue += dealPrice;

            const paidTotal = (c.payments || []).reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
            totalInflow += paidTotal;

            const balanceDue = Math.max(0, dealPrice - paidTotal);

            // Find next pending installment
            const nextInstallment = (c.installments || []).find((inst: any) => inst.status !== 'PAID');
            const lastPayment = c.payments?.[0] || null;

            return {
                id: c.id,
                name: c.name || c.assembly?.candidateName || 'प्रत्याशी',
                username: c.username || c.email || '',
                assemblyName: c.assembly ? `${c.assembly.number} - ${c.assembly.name}` : 'अनिर्धारित',
                assemblyId: c.assemblyId,
                party: c.assembly?.party || 'Independent',
                dealPrice,
                totalPaid: paidTotal,
                balanceDue,
                isTrial: c.isTrial || false,
                trialExpiryDate: c.trialExpiryDate,
                paymentDueDate: c.paymentDueDate,
                lastPaymentDate: lastPayment ? lastPayment.paymentDate : null,
                lastPaymentAmount: lastPayment ? lastPayment.amount : 0,
                nextDueDate: nextInstallment ? nextInstallment.dueDate : c.paymentDueDate,
                nextDueAmount: nextInstallment ? nextInstallment.amount : balanceDue,
                paymentsCount: (c.payments || []).length,
                payments: c.payments || [],
                installments: c.installments || []
            };
        });

        const totalBalanceDue = Math.max(0, totalDealValue - totalInflow);

        // 4. Outflow Calculations
        let totalOutflow = 0;
        const categoryTotals: Record<string, number> = {
            TRAVEL: 0,
            VPS_SERVER: 0,
            DAILY: 0,
            MARKETING: 0,
            OTHER: 0
        };

        for (const exp of expenses) {
            const amt = Number(exp.amount || 0);
            totalOutflow += amt;
            const cat = exp.category || 'OTHER';
            if (categoryTotals[cat] !== undefined) {
                categoryTotals[cat] += amt;
            } else {
                categoryTotals.OTHER += amt;
            }
        }

        const netBalance = totalInflow - totalOutflow;

        return {
            success: true,
            summary: {
                totalDealValue,
                totalInflow,
                totalBalanceDue,
                totalOutflow,
                netBalance,
                categoryTotals
            },
            candidates: candidateLedgers,
            expenses
        };

    } catch (error: any) {
        console.error('getFinanceOverview Error:', error);
        return {
            success: false,
            error: error.message || 'फाइनेंस डेटा लोड नहीं हो सका',
            summary: {
                totalDealValue: 0,
                totalInflow: 0,
                totalBalanceDue: 0,
                totalOutflow: 0,
                netBalance: 0,
                categoryTotals: { TRAVEL: 0, VPS_SERVER: 0, DAILY: 0, MARKETING: 0, OTHER: 0 }
            },
            candidates: [],
            expenses: []
        };
    }
}

/**
 * Add a new Super Admin Expense
 */
export async function createAdminExpense(data: {
    title: string;
    amount: number;
    category: string;
    expenseDate?: string | Date;
    paymentMode?: string;
    notes?: string;
}) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    if (userRole !== 'SUPERADMIN') {
        throw new Error('Unauthorized');
    }

    if (!data.title || !data.amount || isNaN(Number(data.amount))) {
        throw new Error('शीर्षक और मान्य राशि आवश्यक है।');
    }

    try {
        const expense = await prisma.adminExpense.create({
            data: {
                title: data.title.trim(),
                amount: parseFloat(String(data.amount)),
                category: data.category || 'DAILY',
                expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date(),
                paymentMode: data.paymentMode || 'UPI',
                notes: data.notes?.trim() || null
            }
        });

        revalidatePath('/admin/finance');
        return { success: true, expense };
    } catch (error: any) {
        console.error('createAdminExpense Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Update an existing Super Admin Expense
 */
export async function updateAdminExpense(id: number, data: {
    title?: string;
    amount?: number;
    category?: string;
    expenseDate?: string | Date;
    paymentMode?: string;
    notes?: string;
}) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    if (userRole !== 'SUPERADMIN') {
        throw new Error('Unauthorized');
    }

    try {
        const updateData: any = {};
        if (data.title) updateData.title = data.title.trim();
        if (data.amount !== undefined) updateData.amount = parseFloat(String(data.amount));
        if (data.category) updateData.category = data.category;
        if (data.expenseDate) updateData.expenseDate = new Date(data.expenseDate);
        if (data.paymentMode) updateData.paymentMode = data.paymentMode;
        if (data.notes !== undefined) updateData.notes = data.notes?.trim() || null;

        const expense = await prisma.adminExpense.update({
            where: { id },
            data: updateData
        });

        revalidatePath('/admin/finance');
        return { success: true, expense };
    } catch (error: any) {
        console.error('updateAdminExpense Error:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete a Super Admin Expense
 */
export async function deleteAdminExpense(id: number) {
    const session = await auth();
    const userRole = (session?.user as any)?.role;

    if (userRole !== 'SUPERADMIN') {
        throw new Error('Unauthorized');
    }

    try {
        await prisma.adminExpense.delete({
            where: { id }
        });

        revalidatePath('/admin/finance');
        return { success: true };
    } catch (error: any) {
        console.error('deleteAdminExpense Error:', error);
        return { success: false, error: error.message };
    }
}
