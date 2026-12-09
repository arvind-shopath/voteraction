const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const booths = await prisma.booth.findMany({
        where: { assemblyId: 20 },
        take: 20,
        select: {
            id: true,
            number: true,
            name: true,
            nameHi: true,
            villageNameHi: true,
            totalVoters: true
        }
    });
    console.log('Sample 20 booths:', JSON.stringify(booths, null, 2));

    // Check voters with non-number fullAddressHi or houseNumber
    const sampleAddrs = await prisma.voter.findMany({
        where: {
            assemblyId: 20,
            fullAddressHi: { not: null, notIn: ['0', '00', 'स॑ख्या : 0', 'संख्या : 0', ''] }
        },
        take: 20,
        select: {
            id: true,
            nameHi: true,
            houseNumber: true,
            fullAddressHi: true,
            village: true,
            boothNumber: true
        }
    });
    console.log('Voters with real fullAddressHi:', JSON.stringify(sampleAddrs, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
