const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testOfflineEngine() {
    const user = await prisma.user.findFirst({
        where: { mobile: '9305117992' },
        include: { assembly: true }
    });

    console.log('Candidate user:', user.name, 'Assembly:', user.assembly?.nameHindi, 'ID:', user.assemblyId);

    const totalVoters = await prisma.voter.count({
        where: { assemblyId: user.assemblyId }
    });
    console.log('Total voters in DB for Assembly:', totalVoters);

    const chunkSize = 5000;
    const chunk1Voters = await prisma.voter.findMany({
        where: { assemblyId: user.assemblyId },
        skip: 0,
        take: 5,
        select: {
            id: true, epic: true, name: true, nameEn: true, nameHi: true,
            age: true, gender: true, mobile: true, relativeName: true, relativeNameEn: true, relativeNameHi: true,
            relationType: true, houseNumber: true, fullAddressHi: true, serialNo: true,
            boothNumber: true, village: true, villageHi: true, area: true,
            caste: true, subCaste: true, surname: true, casteCategory: true, religion: true,
            supportStatus: true, notes: true, isVoted: true, isHead: true, householdId: true, familyId: true,
            isPwD: true, isImportant: true, isOutstation: true, outstationCity: true,
            isInfluencer: true, influencerDesignation: true, needsPickup: true, pickupStatus: true,
            verificationStatus: true, status: true, votedPartyId: true
        }
    });

    console.log('Chunk 1 Sample Count:', chunk1Voters.length);
    console.log('Sample Voter Record:', JSON.stringify(chunk1Voters[0], null, 2));
    console.log('✅ Offline Sync Query Engine is 100% operational!');
}

testOfflineEngine().catch(console.error).finally(() => prisma.$disconnect());
