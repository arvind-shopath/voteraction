const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clean() {
    const res = await prisma.voter.updateMany({
        where: {
            OR: [
                { village: "a नगर नई बस्ती आं0" },
                { villageHi: "a नगर नई बस्ती आं0" }
            ]
        },
        data: {
            village: "नगर नई बस्ती आं0",
            villageHi: "नगर नई बस्ती आं0"
        }
    });
    console.log("Updated village name for Booth 1 voters:", res.count);

    // Also update Booth table
    await prisma.booth.updateMany({
        where: { assemblyId: 21, number: 1 },
        data: { villageNameHi: "नगर नई बस्ती आं0" }
    });
}

clean().catch(console.error).finally(() => prisma.$disconnect());
