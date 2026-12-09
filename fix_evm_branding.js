const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('Ensuring EVM Config has official party logo and photo...');
    await prisma.assembly.updateMany({
        where: { id: 14 },
        data: {
            candidateName: 'अखिलेश यादव',
            candidateImageUrl: '/uploads/1787490339709-467594053-akhilesh.webp',
            party: 'समाजवादी पार्टी',
            logoUrl: '/uploads/1769944379318_sp.png'
        }
    });

    await prisma.evmConfig.updateMany({
        where: { assemblyId: 14 },
        data: {
            candidateName: 'अखिलेश यादव',
            partyName: 'समाजवादी पार्टी',
            partySymbol: '/uploads/1769944379318_sp.png',
            candidateNumber: 2,
            isActive: true
        }
    });

    await prisma.user.updateMany({
        where: { id: { in: [84, 96] } },
        data: {
            name: 'अखिलेश यादव',
            image: '/uploads/1787490339709-467594053-akhilesh.webp'
        }
    });

    console.log('EVM data successfully set with official logo & photo!');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
