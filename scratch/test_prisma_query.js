const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testSelect() {
    try {
        const voters = await prisma.voter.findMany({
            where: { assemblyId: 21 },
            take: 5,
            select: {
                id: true, epic: true, voterId: true, name: true, nameEn: true, nameHi: true,
                age: true, gender: true, mobile: true, relativeName: true, relativeNameEn: true, relativeNameHi: true,
                relationType: true, houseNumber: true, fullAddressHi: true, serialNo: true,
                boothNumber: true, village: true, villageHi: true, area: true,
                caste: true, subCaste: true, surname: true, casteCategory: true, religion: true,
                supportStatus: true, notes: true, isVoted: true, isHead: true, householdId: true, familyId: true,
                isPwD: true, isImportant: true, isOutstation: true, outstationCity: true,
                isInfluencer: true, influencerDesignation: true, needsPickup: true, pickupStatus: true,
                contactStatus: true, verificationStatus: true, votedPartyId: true
            }
        });
        console.log('Success count:', voters.length);
    } catch (e) {
        console.error('PRISMA ERROR:', e.message);
    }
}

testSelect().finally(() => prisma.$disconnect());
