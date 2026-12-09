const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const assemblies = await prisma.assembly.findMany({
        select: { id: true, number: true, name: true, nameHindi: true, totalVoters: true }
    });

    for (const asm of assemblies) {
        const voterCount = await prisma.voter.count({ where: { assemblyId: asm.id } });
        if (voterCount === 0) continue;

        const withRealAddr = await prisma.voter.count({
            where: {
                assemblyId: asm.id,
                fullAddressHi: { not: null, notIn: ['0', '00', 'स॑ख्या : 0', 'संख्या : 0', ''] },
                village: { not: null, notIn: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] }
            }
        });

        const sampleVoter = await prisma.voter.findFirst({
            where: { assemblyId: asm.id, fullAddressHi: { not: null } },
            select: { fullAddressHi: true, village: true, area: true, boothNumber: true }
        });

        const sampleBooth = await prisma.booth.findFirst({
            where: { assemblyId: asm.id },
            select: { number: true, name: true, villageNameHi: true }
        });

        console.log(`Assembly ${asm.number} (${asm.nameHindi || asm.name}) [ID ${asm.id}]:`);
        console.log(`  Total Voters: ${voterCount}, Real Addr Count: ${withRealAddr}`);
        console.log(`  Sample Voter:`, sampleVoter);
        console.log(`  Sample Booth:`, sampleBooth);
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
