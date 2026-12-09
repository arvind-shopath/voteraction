const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const voters = await prisma.voter.findMany({
        where: { assemblyId: 20 },
        take: 5,
        select: {
            id: true,
            nameHi: true,
            houseNumber: true,
            fullAddressHi: true,
            village: true,
            villageHi: true,
            area: true,
            boothNumber: true,
            verificationStatus: true,
            supportStatus: true
        }
    });
    console.log('Sample voters:', JSON.stringify(voters, null, 2));

    // Check if there are voters with fullAddressHi
    const withAddress = await prisma.voter.count({
        where: { assemblyId: 20, fullAddressHi: { not: null } }
    });
    const withArea = await prisma.voter.count({
        where: { assemblyId: 20, area: { not: null } }
    });
    const withVillage = await prisma.voter.count({
        where: { assemblyId: 20, village: { not: null } }
    });
    console.log(`With fullAddressHi: ${withAddress}, with area: ${withArea}, with village: ${withVillage}`);

    // Check verificationStatus values
    const verifCounts = await prisma.voter.groupBy({
        by: ['verificationStatus'],
        where: { assemblyId: 20 },
        _count: true
    });
    console.log('VerificationStatus distribution:', verifCounts);

    // Check distinct villages / wards
    const sampleVillages = await prisma.voter.findMany({
        where: { assemblyId: 20 },
        distinct: ['village'],
        take: 10,
        select: { village: true, villageHi: true, area: true }
    });
    console.log('Sample distinct villages/areas:', sampleVillages);
}

main().catch(console.error).finally(() => prisma.$disconnect());
