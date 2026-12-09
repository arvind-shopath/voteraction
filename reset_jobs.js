const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
    console.log('Resetting FAILED jobs for assembly 14 to PENDING...');
    const res = await p.importJob.updateMany({
        where: { assemblyId: 14, status: 'FAILED' },
        data: { status: 'PENDING', progress: 0, errorMessage: null }
    });
    console.log('Reset count:', res.count);

    const pending = await p.importJob.count({ where: { status: 'PENDING' } });
    console.log('Total pending jobs now:', pending);
}
main().finally(() => p.$disconnect());
