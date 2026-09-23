'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { calculateValidityStatus, ADMIN_CONTACT_PHONE, DEFAULT_ADMIN_UPI_ID } from '@/lib/commercial-utils';
const prisma = prismaClient as any;

/**
 * Fetch candidate commercial & payment record, including installments and verifications
 */
export async function getCandidateCommercial(userId: number) {
    try {
        const uid = parseInt(String(userId), 10);
        if (isNaN(uid) || uid <= 0) return null;

        const [user, superAdmin] = await Promise.all([
            prisma.user.findUnique({
                where: { id: uid },
                include: {
                    payments: {
                        orderBy: { paymentDate: 'desc' }
                    },
                    installments: {
                        orderBy: { dueDate: 'asc' }
                    },
                    verificationRequests: {
                        orderBy: { submittedAt: 'desc' }
                    },
                    assembly: {
                        select: { id: true, name: true, number: true, nextElectionDate: true, electionDate: true }
                    }
                }
            }),
            prisma.user.findFirst({
                where: { role: 'SUPERADMIN' },
                select: { adminUpiId: true }
            })
        ]);

        if (!user) return null;

        const dealPrice = Number(user.dealPrice) || 0;
        const totalPaid = (user.payments || []).reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
        const balanceDue = Math.max(0, dealPrice - totalPaid);

        const validity = calculateValidityStatus(user.expiryDate, user.isTrial, user.trialExpiryDate);

        // Find upcoming pending installment
        const upcomingInstallment = (user.installments || []).find((inst: any) => inst.status === 'PENDING') || null;

        const activeUpiId = user.adminUpiId || superAdmin?.adminUpiId || DEFAULT_ADMIN_UPI_ID;

        return {
            userId: user.id,
            name: user.name,
            mobile: user.mobile,
            role: user.role,
            isDemoUser: Boolean(user.isDemoUser || user.mobile?.startsWith('000000000')),
            assembly: user.assembly ? {
                id: user.assembly.id,
                name: user.assembly.name,
                number: user.assembly.number,
                nextElectionDate: user.assembly.nextElectionDate ? user.assembly.nextElectionDate.toISOString() : null,
                electionDate: user.assembly.electionDate ? user.assembly.electionDate.toISOString() : null
            } : null,
            isTrial: !!user.isTrial,
            trialExpiryDate: user.trialExpiryDate ? user.trialExpiryDate.toISOString() : null,
            expiryDate: user.expiryDate ? user.expiryDate.toISOString() : null,
            dealPrice,
            adminUpiId: activeUpiId,
            paymentDueDate: user.paymentDueDate ? user.paymentDueDate.toISOString() : null,
            totalPaid,
            balanceDue,
            upcomingInstallment: upcomingInstallment ? {
                id: upcomingInstallment.id,
                title: upcomingInstallment.title,
                amount: Number(upcomingInstallment.amount),
                dueDate: upcomingInstallment.dueDate ? upcomingInstallment.dueDate.toISOString() : null,
                status: upcomingInstallment.status
            } : null,
            installments: (user.installments || []).map((inst: any) => ({
                id: inst.id,
                title: inst.title,
                amount: Number(inst.amount) || 0,
                dueDate: inst.dueDate ? inst.dueDate.toISOString() : null,
                status: inst.status,
                paidAmount: Number(inst.paidAmount) || 0,
                paidAt: inst.paidAt ? inst.paidAt.toISOString() : null,
                utrNumber: inst.utrNumber,
                notes: inst.notes
            })),
            payments: (user.payments || []).map((p: any) => ({
                id: p.id,
                amount: Number(p.amount) || 0,
                paymentDate: p.paymentDate ? p.paymentDate.toISOString() : null,
                paymentMode: p.paymentMode,
                referenceNo: p.referenceNo,
                notes: p.notes,
                createdAt: p.createdAt ? p.createdAt.toISOString() : null
            })),
            verificationRequests: (user.verificationRequests || []).map((req: any) => ({
                id: req.id,
                amount: Number(req.amount) || 0,
                utrNumber: req.utrNumber,
                paymentMode: req.paymentMode,
                status: req.status,
                submittedAt: req.submittedAt ? req.submittedAt.toISOString() : null,
                approvedAt: req.approvedAt ? req.approvedAt.toISOString() : null,
                extendedDate: req.extendedDate ? req.extendedDate.toISOString() : null,
                adminNotes: req.adminNotes
            })),
            validity,
            adminContact: ADMIN_CONTACT_PHONE
        };
    } catch (error) {
        console.error('Error fetching candidate commercial:', error);
        return null;
    }
}

/**
 * Update candidate commercial settings (Expiry Date, Deal Price, Payment Due Date, Admin UPI, Trial Mode)
 */
export async function updateCandidateCommercial(
    userId: number,
    data: {
        expiryDate?: string | null;
        dealPrice?: number;
        paymentDueDate?: string | null;
        adminUpiId?: string;
        isTrial?: boolean;
        trialExpiryDate?: string | null;
    }
) {
    try {
        const updateData: any = {};

        if (data.expiryDate !== undefined) {
            updateData.expiryDate = data.expiryDate ? new Date(data.expiryDate) : null;
        }

        if (data.dealPrice !== undefined) {
            updateData.dealPrice = Number(data.dealPrice) || 0;
        }

        if (data.paymentDueDate !== undefined) {
            updateData.paymentDueDate = data.paymentDueDate ? new Date(data.paymentDueDate) : null;
        }

        if (data.adminUpiId !== undefined) {
            updateData.adminUpiId = data.adminUpiId;
        }

        if (data.isTrial !== undefined) {
            updateData.isTrial = data.isTrial;
        }

        if (data.trialExpiryDate !== undefined) {
            updateData.trialExpiryDate = data.trialExpiryDate ? new Date(data.trialExpiryDate) : null;
        }

        const updated = await prisma.user.update({
            where: { id: userId },
            data: updateData
        });

        revalidatePath('/admin/candidates');
        revalidatePath(`/admin/candidates/${userId}`);
        revalidatePath('/dashboard');

        return { success: true, user: updated };
    } catch (error: any) {
        console.error('Error updating candidate commercial:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Add a payment installment milestone
 */
export async function addPaymentInstallment(data: {
    userId: number;
    title: string;
    amount: number;
    dueDate: string;
    notes?: string;
}) {
    try {
        const installment = await prisma.paymentInstallment.create({
            data: {
                userId: data.userId,
                title: data.title || 'किस्त',
                amount: Number(data.amount) || 0,
                dueDate: new Date(data.dueDate),
                notes: data.notes || null,
                status: 'PENDING'
            }
        });

        revalidatePath(`/admin/candidates/${data.userId}`);
        return { success: true, installment };
    } catch (error: any) {
        console.error('Error adding installment:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete a payment installment milestone
 */
export async function deletePaymentInstallment(installmentId: number) {
    try {
        const inst = await prisma.paymentInstallment.delete({
            where: { id: installmentId }
        });
        revalidatePath(`/admin/candidates/${inst.userId}`);
        return { success: true };
    } catch (error: any) {
        console.error('Error deleting installment:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Candidate submits a Payment Verification Request (with Auto-Captured or Entered UTR)
 */
export async function submitPaymentVerificationRequest(data: {
    userId: number;
    installmentId?: number;
    amount: number;
    utrNumber: string;
    paymentMode?: string;
}) {
    try {
        const req = await prisma.paymentVerificationRequest.create({
            data: {
                userId: data.userId,
                installmentId: data.installmentId || null,
                amount: Number(data.amount) || 0,
                utrNumber: data.utrNumber.trim(),
                paymentMode: data.paymentMode || 'UPI',
                status: 'PENDING'
            }
        });

        revalidatePath('/admin/candidates');
        revalidatePath(`/admin/candidates/${data.userId}`);
        revalidatePath('/dashboard');

        return { success: true, requestId: req.id };
    } catch (error: any) {
        console.error('Error submitting verification request:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Check verification request status for live polling on candidate holding screen
 */
export async function checkVerificationRequestStatus(requestId: number) {
    try {
        const req = await prisma.paymentVerificationRequest.findUnique({
            where: { id: requestId },
            select: {
                id: true,
                status: true,
                extendedDate: true,
                adminNotes: true
            }
        });

        if (!req) return { status: 'NOT_FOUND' };

        return {
            status: req.status,
            extendedDate: req.extendedDate ? req.extendedDate.toISOString() : null,
            adminNotes: req.adminNotes
        };
    } catch (error) {
        console.error('Error checking verification request:', error);
        return { status: 'ERROR' };
    }
}

/**
 * SuperAdmin approves a payment verification request
 */
export async function approvePaymentVerification(data: {
    requestId: number;
    extendUntilDate?: string;
    adminNotes?: string;
    adminId?: number;
}) {
    try {
        const req = await prisma.paymentVerificationRequest.findUnique({
            where: { id: data.requestId },
            include: { user: true }
        });

        if (!req) return { success: false, error: 'अनुरोध नहीं मिला।' };

        // 1. Mark request as APPROVED
        const extendedDate = data.extendUntilDate ? new Date(data.extendUntilDate) : null;
        await prisma.paymentVerificationRequest.update({
            where: { id: data.requestId },
            data: {
                status: 'APPROVED',
                approvedAt: new Date(),
                approvedBy: data.adminId || null,
                extendedDate: extendedDate,
                adminNotes: data.adminNotes || 'सत्यापित एवं स्वीकृत'
            }
        });

        // 2. Automatically record CandidatePayment entry
        await prisma.candidatePayment.create({
            data: {
                userId: req.userId,
                amount: req.amount,
                paymentDate: new Date(),
                paymentMode: req.paymentMode || 'UPI',
                referenceNo: req.utrNumber,
                notes: `UPI सत्यापित (अनुरोध #${req.id})`
            }
        });

        // 3. If tied to an installment, mark installment as PAID
        if (req.installmentId) {
            await prisma.paymentInstallment.update({
                where: { id: req.installmentId },
                data: {
                    status: 'PAID',
                    paidAmount: req.amount,
                    paidAt: new Date(),
                    utrNumber: req.utrNumber
                }
            });
        }

        // 4. If extended date provided, update candidate's expiryDate
        if (extendedDate) {
            await prisma.user.update({
                where: { id: req.userId },
                data: { expiryDate: extendedDate }
            });
        }

        revalidatePath('/admin/candidates');
        revalidatePath(`/admin/candidates/${req.userId}`);
        revalidatePath('/dashboard');

        return { success: true };
    } catch (error: any) {
        console.error('Error approving verification request:', error);
        return { success: false, error: error.message };
    }
}

/**
 * SuperAdmin rejects a payment verification request
 */
export async function rejectPaymentVerification(data: {
    requestId: number;
    adminNotes?: string;
}) {
    try {
        await prisma.paymentVerificationRequest.update({
            where: { id: data.requestId },
            data: {
                status: 'REJECTED',
                adminNotes: data.adminNotes || 'अमान्य UTR या भुगतान प्राप्त नहीं हुआ'
            }
        });

        revalidatePath('/admin/candidates');
        return { success: true };
    } catch (error: any) {
        console.error('Error rejecting verification request:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Record a payment made by a candidate (Manual SuperAdmin entry)
 */
export async function recordCandidatePayment(data: {
    userId: number;
    amount: number;
    paymentDate?: string;
    paymentMode: string;
    referenceNo?: string;
    notes?: string;
}) {
    try {
        const payment = await prisma.candidatePayment.create({
            data: {
                userId: data.userId,
                amount: Number(data.amount) || 0,
                paymentDate: data.paymentDate ? new Date(data.paymentDate) : new Date(),
                paymentMode: data.paymentMode || 'UPI',
                referenceNo: data.referenceNo || null,
                notes: data.notes || null
            }
        });

        revalidatePath('/admin/candidates');
        revalidatePath(`/admin/candidates/${data.userId}`);
        revalidatePath('/dashboard');

        return { success: true, payment };
    } catch (error: any) {
        console.error('Error recording payment:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Delete a payment record
 */
export async function deleteCandidatePayment(paymentId: number) {
    try {
        const payment = await prisma.candidatePayment.delete({
            where: { id: paymentId }
        });

        revalidatePath('/admin/candidates');
        revalidatePath(`/admin/candidates/${payment.userId}`);
        revalidatePath('/dashboard');

        return { success: true };
    } catch (error: any) {
        console.error('Error deleting payment:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Lightweight check for ClientLayout / Route Guards / Payment Modal
 */
export async function getSessionCommercialStatus(user: any) {
    if (!user || user.role === 'SUPERADMIN') {
        return {
            isSuperAdmin: true,
            isLocked: false,
            validity: { status: 'active', isLocked: false },
            commercial: null,
            adminContact: ADMIN_CONTACT_PHONE
        };
    }

    try {
        let candidateUserId = Number(user.id);

        if (user.role === 'WORKER' || user.role === 'ELECTION_MANAGER') {
            if (user.assemblyId) {
                const candUser = await prisma.user.findFirst({
                    where: { assemblyId: user.assemblyId, role: 'CANDIDATE' },
                    select: { id: true, expiryDate: true, dealPrice: true, paymentDueDate: true, adminUpiId: true }
                });
                if (candUser) {
                    candidateUserId = candUser.id;
                }
            }
        }

        const candidate = await prisma.user.findUnique({
            where: { id: candidateUserId },
            include: {
                payments: {
                    select: { amount: true }
                },
                installments: {
                    where: { status: 'PENDING' },
                    orderBy: { dueDate: 'asc' },
                    take: 1
                },
                assembly: {
                    select: { name: true, number: true }
                }
            }
        });

        if (!candidate) {
            return { isSuperAdmin: false, isLocked: false, validity: { status: 'active', isLocked: false }, commercial: null, adminContact: ADMIN_CONTACT_PHONE };
        }

        const validity = calculateValidityStatus(candidate.expiryDate, candidate.isTrial, candidate.trialExpiryDate);
        const dealPrice = Number(candidate.dealPrice) || 0;
        const totalPaid = (candidate.payments || []).reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
        const balanceDue = Math.max(0, dealPrice - totalPaid);

        let paymentDueDays: number | null = null;
        if (candidate.paymentDueDate) {
            const dueDate = new Date(candidate.paymentDueDate);
            const now = new Date();
            const dueTime = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate()).getTime();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
            paymentDueDays = Math.ceil((dueTime - today) / (1000 * 60 * 60 * 24));
        }

        const nextInstallment = candidate.installments?.[0] || null;
        // In Trial Mode: NO payment reminder is shown!
        const showPaymentReminder = !candidate.isTrial && (user.role === 'CANDIDATE' || user.role === 'ELECTION_MANAGER');

        return {
            isSuperAdmin: false,
            isLocked: validity.isLocked,
            validity,
            commercial: showPaymentReminder ? {
                candidateUserId: candidate.id,
                candidateName: candidate.name,
                dealPrice,
                totalPaid,
                balanceDue,
                adminUpiId: candidate.adminUpiId || '9723338321@upi',
                paymentDueDate: candidate.paymentDueDate ? candidate.paymentDueDate.toISOString() : null,
                paymentDueDays,
                assemblyName: candidate.assembly?.name,
                nextInstallment: nextInstallment ? {
                    id: nextInstallment.id,
                    title: nextInstallment.title,
                    amount: Number(nextInstallment.amount),
                    dueDate: nextInstallment.dueDate ? nextInstallment.dueDate.toISOString() : null
                } : null
            } : null,
            adminContact: ADMIN_CONTACT_PHONE
        };
    } catch (error) {
        console.error('Error checking session commercial status:', error);
        return { isSuperAdmin: false, isLocked: false, validity: { status: 'active', isLocked: false }, commercial: null, adminContact: ADMIN_CONTACT_PHONE };
    }
}
