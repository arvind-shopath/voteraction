const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const booths32 = await prisma.booth.findMany({
        where: { assemblyId: 32 },
        select: { number: true, name: true, nameHi: true, villageNameHi: true, localityMohallaHi: true }
    });
    console.log('Booths 32 count:', booths32.length);
    console.log('Booths 32 sample:', booths32);

    const voters32 = await prisma.voter.findMany({
        where: { assemblyId: 32 },
        select: { village: true },
        distinct: ['village']
    });
    console.log('Voter villages 32:', voters32);
}

main().catch(console.error).finally(() => prisma.$disconnect());
