const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function cleanupCommercialDemo() {
    console.log('=== 🧹 CLEANING DEMO COMMERCIAL DATA ===\n');

    // 1. Delete all payments, installments, and verification requests
    const deletedPayments = await prisma.candidatePayment.deleteMany({});
    const deletedInstallments = await prisma.paymentInstallment.deleteMany({});
    const deletedRequests = await prisma.paymentVerificationRequest.deleteMany({});
    console.log(`[CLEANED] Deleted ${deletedPayments.count} payments, ${deletedInstallments.count} installments, ${deletedRequests.count} verification requests.`);

    // 2. Reset Candidate commercial fields
    const resetCandidates = await prisma.user.updateMany({
        where: { role: 'CANDIDATE' },
        data: {
            dealPrice: 0,
            paymentDueDate: null,
            expiryDate: null,
            adminUpiId: null
        }
    });
    console.log(`[CLEANED] Reset commercial fields for ${resetCandidates.count} candidates.`);

    // 3. Set Master UPI ID on SuperAdmin Arvind Shukla
    const superAdmin = await prisma.user.updateMany({
        where: { role: 'SUPERADMIN' },
        data: {
            adminUpiId: 'voteraction@slc'
        }
    });
    console.log(`[CONFIGURED] Master SuperAdmin UPI ID set to 'voteraction@slc'.`);

    console.log('\n=== ✅ DEMO DATA FULLY REMOVED. 100% CLEAN FOR REAL ENTRIES ===');
    await prisma.$disconnect();
}

cleanupCommercialDemo().catch(console.error);
