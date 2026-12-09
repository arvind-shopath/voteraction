const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testAll() {
    console.log('=== VERIFYING ALL DEMO PERSONAS IN DB ===');
    const mobiles = [
        '0000000000',
        '0000000001',
        '0000000002',
        '0000000003',
        '0000000004',
        '0000000005',
        '0000000006',
        '0000000007'
    ];

    for (const m of mobiles) {
        const u = await prisma.user.findFirst({
            where: { mobile: m },
            include: { worker: { include: { booth: true } } }
        });
        console.log(
            `Mobile: ${m} | Name: ${u?.name?.padEnd(28)} | Role: ${u?.role?.padEnd(16)} | WorkerType: ${(u?.worker?.type || 'N/A').padEnd(24)} | Booth: ${u?.worker?.booth?.number || 'N/A'}`
        );
    }
}

testAll()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
