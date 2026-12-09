const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
    const asm = await prisma.assembly.findFirst({ where: { number: 166 } });
    console.log("Assembly:", asm?.id, asm?.name);
    if (!asm) return;

    const count = await prisma.voter.count({ where: { assemblyId: asm.id, boothNumber: 1 } });
    console.log("Total voters in Booth #1:", count);

    const booth = await prisma.booth.findFirst({ where: { assemblyId: asm.id, number: 1 } });
    console.log("Booth record:", booth);

    const voters = await prisma.voter.findMany({
        where: { assemblyId: asm.id, boothNumber: 1 },
        select: { id: true, name: true, epic: true, village: true, villageHi: true, houseNumber: true },
        take: 10
    });
    console.log("Sample voters in Booth #1:", voters);

    // Also check all distinct villages in AC 166 where boothNumber = 1
    const villages = await prisma.voter.findMany({
        where: { assemblyId: asm.id, boothNumber: 1 },
        select: { village: true },
        distinct: ['village']
    });
    console.log("Distinct villages for Booth #1:", villages);
}

check().catch(console.error).finally(() => prisma.$disconnect());
