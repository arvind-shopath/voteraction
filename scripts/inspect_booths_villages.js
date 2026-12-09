const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspectFields() {
    const asm = await prisma.assembly.findFirst({ where: { number: 166 } });

    // Check 10 voters across different booths where village = 'वार्ड'
    const voters = await prisma.voter.findMany({
        where: { assemblyId: asm.id, village: 'वार्ड' },
        select: { id: true, boothNumber: true, houseNumber: true, village: true, villageHi: true, fullAddressHi: true, area: true, name: true, relativeName: true },
        take: 10
    });
    console.log("Sample voters where village = 'वार्ड':", voters);

    // Check 20 Booth records
    const booths = await prisma.booth.findMany({
        where: { assemblyId: asm.id },
        select: { number: true, name: true, nameHi: true, villageNameHi: true, localityMohallaHi: true },
        orderBy: { number: 'asc' },
        take: 20
    });
    console.log("\nFirst 20 Booth records:", booths);

    // Check if there are distinct fullAddressHi values
    const addresses = await prisma.voter.findMany({
        where: { assemblyId: asm.id },
        select: { fullAddressHi: true, boothNumber: true },
        distinct: ['fullAddressHi'],
        take: 20
    });
    console.log("\nDistinct fullAddressHi samples:", addresses);
}

inspectFields().catch(console.error).finally(() => prisma.$disconnect());
