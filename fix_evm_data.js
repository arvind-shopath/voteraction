const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function main() {
    console.log('Fixing Ghazipur Sadar (Assembly 14) candidate, party, and EVM config...');

    // 1. Update Assembly 14
    await p.assembly.update({
        where: { id: 14 },
        data: {
            candidateName: 'अखिलेश यादव',
            party: 'समाजवादी पार्टी',
            candidateImageUrl: '/uploads/1787490339709-467594053-akhilesh.webp',
            logoUrl: '/uploads/1769944379318_sp.png'
        }
    });

    // 2. Update User 84 (Akhilesh Yadav) & User 96
    await p.user.update({
        where: { id: 84 },
        data: {
            name: 'अखिलेश यादव',
            image: '/uploads/1787490339709-467594053-akhilesh.webp'
        }
    });

    try {
        await p.user.update({
            where: { id: 96 },
            data: {
                name: 'अखिलेश यादव',
                image: '/uploads/1787490339709-467594053-akhilesh.webp'
            }
        });
    } catch (e) {}

    // 3. Update or Upsert EVM Configs for Assembly 14
    await p.evmConfig.deleteMany({
        where: { assemblyId: 14 }
    });

    await p.evmConfig.create({
        data: {
            assemblyId: 14,
            candidateId: 84,
            candidateNumber: 2,
            candidateName: 'अखिलेश यादव',
            partyName: 'समाजवादी पार्टी',
            partySymbol: '🚲',
            dummyCandidates: '[]',
            isActive: true
        }
    });

    console.log('Successfully updated Ghazipur Sadar and EVM Config!');
}

main().finally(() => p.$disconnect());
