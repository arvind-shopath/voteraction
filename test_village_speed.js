const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Testing village query speed...');
    console.time('raw sql villages');
    const rawVillages = await prisma.$queryRaw`
        SELECT village as name, COUNT(id) as voterCount 
        FROM Voter 
        WHERE assemblyId = 14 AND village IS NOT NULL AND village != '' 
        GROUP BY village 
        ORDER BY voterCount DESC
    `;
    console.log('Raw SQL count:', rawVillages.length);
    console.timeEnd('raw sql villages');

    console.time('prisma groupBy');
    const prismaVillages = await prisma.voter.groupBy({
        by: ['village'],
        where: {
            assemblyId: 14,
            village: { not: null }
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } }
    });
    console.log('Prisma groupBy count:', prismaVillages.length);
    console.timeEnd('prisma groupBy');
}

main().catch(console.error).finally(() => prisma.$disconnect());
