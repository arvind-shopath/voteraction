const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const parties = await prisma.party.findMany({
        select: { id: true, name: true, state: true, sortOrder: true },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }]
    });
    console.table(parties);

    const stats = await prisma.voter.groupBy({
        by: ['votedPartyId'],
        _count: { id: true }
    });
    console.log('Voted by Party ID stats:', stats);
}

main().catch(console.error).finally(() => prisma.$disconnect());
