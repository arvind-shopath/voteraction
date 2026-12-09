const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspectDetails() {
    const asm = await prisma.assembly.findFirst({ where: { number: 166 } });

    // Look at 10 voters across different booths where village = 'वार्ड'
    const voters = await prisma.voter.findMany({
        where: { assemblyId: asm.id, village: 'वार्ड' },
        select: {
            id: true,
            boothNumber: true,
            village: true,
            villageHi: true,
            villageEn: true,
            houseNoRaw: true,
            houseNoClean: true,
            fullAddressHi: true,
            name: true
        },
        take: 10
    });
    console.log("Sample voters with village = 'वार्ड':", voters);

    // Look at booth details for assembly 166
    const booths = await prisma.booth.findMany({
        where: { assemblyId: asm.id },
        select: {
            number: true,
            name: true,
            nameHi: true,
            villageNameHi: true,
            localityMohallaHi: true
        },
        take: 10
    });
    console.log("Sample Booth metadata in AC 166:", booths);
}

inspectDetails().catch(console.error).finally(() => prisma.$disconnect());
