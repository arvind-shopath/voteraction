const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const assemblyId = 14;
    console.log('Testing prisma queries for assembly', assemblyId);

    console.time('workers');
    const workers = await prisma.user.findMany({
        where: {
            assemblyId,
            role: 'WORKER'
        },
        include: {
            booth: true,
            _count: {
                select: { assignedVoters: true }
            }
        }
    });
    console.log('Workers:', workers.length);
    console.timeEnd('workers');

    console.time('booths');
    const booths = await prisma.booth.findMany({
        where: { assemblyId },
        include: {
            _count: {
                select: { voters: true }
            }
        }
    });
    console.log('Booths:', booths.length);
    console.timeEnd('booths');

    console.time('assembly');
    const asm = await prisma.assembly.findUnique({
        where: { id: assemblyId }
    });
    console.log('Assembly:', asm?.name);
    console.timeEnd('assembly');

    console.time('villages');
    const villages = await prisma.voter.groupBy({
        by: ['village'],
        where: {
            assemblyId,
            village: { not: null }
        },
        _count: {
            _all: true
        }
    });
    console.log('Villages:', villages.length);
    console.timeEnd('villages');

    console.log('All DB queries completed successfully!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
