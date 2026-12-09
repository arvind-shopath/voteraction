const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const targetAssemblyId = 14;
    console.log('Testing worker queries on Prisma for assemblyId:', targetAssemblyId);

    console.time('findMany workers');
    const workers = await prisma.worker.findMany({
        where: {
            assemblyId: targetAssemblyId,
            deletedAt: null
        },
        include: {
            tasks: {
                where: { status: { not: 'Completed' } }
            },
            user: {
                select: { id: true, name: true, mobile: true, status: true }
            },
            booth: {
                select: { id: true, number: true, name: true, area: true }
            },
            _count: {
                select: {
                    assignedVoters: true
                }
            }
        },
        orderBy: { name: 'asc' }
    });
    console.log('Workers found:', workers.length);
    console.timeEnd('findMany workers');

    console.time('contactedStats');
    const contactedStats = await prisma.voter.groupBy({
        by: ['pannaPramukhId'],
        where: {
            assemblyId: targetAssemblyId,
            pannaPramukhId: { not: null },
            OR: [
                { mobile: { not: null } },
                { notes: { not: null } }
            ]
        },
        _count: { _all: true }
    });
    console.log('contactedStats length:', contactedStats.length);
    console.timeEnd('contactedStats');

    console.time('votedStats');
    const votedStats = await prisma.voter.groupBy({
        by: ['pannaPramukhId'],
        where: {
            assemblyId: targetAssemblyId,
            pannaPramukhId: { not: null },
            isVoted: true
        },
        _count: { _all: true }
    });
    console.log('votedStats length:', votedStats.length);
    console.timeEnd('votedStats');

    console.time('getBoothCoverageStats');
    const totalVoters = await prisma.voter.count({ where: { assemblyId: targetAssemblyId } });
    const assignedVoters = await prisma.voter.count({
        where: {
            assemblyId: targetAssemblyId,
            pannaPramukhId: { not: null }
        }
    });
    console.log('Total voters:', totalVoters, 'Assigned voters:', assignedVoters);
    console.timeEnd('getBoothCoverageStats');
}

main().catch(console.error).finally(() => prisma.$disconnect());
