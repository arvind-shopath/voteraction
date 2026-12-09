const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const laharpur = await prisma.assembly.findFirst({
        where: {
            OR: [
                { number: 148 },
                { name: { contains: 'लहरपुर' } },
                { nameHindi: { contains: 'लहरपुर' } },
                { name: { contains: 'Laharpur' } }
            ]
        },
        include: {
            _count: {
                select: { voters: true, booths: true, households: true }
            }
        }
    });

    console.log('=== LAHARPUR STATUS ===');
    if (!laharpur) {
        console.log('Laharpur assembly not found!');
        const allAssms = await prisma.assembly.findMany({ select: { id: true, number: true, name: true, _count: { select: { voters: true, booths: true } } } });
        console.log('All assemblies:', JSON.stringify(allAssms, null, 2));
    } else {
        console.log({
            id: laharpur.id,
            number: laharpur.number,
            name: laharpur.name,
            totalBooths: laharpur._count.booths,
            totalVoters: laharpur._count.voters,
            totalHouseholds: laharpur._count.households
        });

        const jobs = await prisma.importJob.findMany({
            where: { assemblyId: laharpur.id },
            orderBy: { createdAt: 'desc' },
            take: 10
        });
        console.log('=== RECENT IMPORT JOBS FOR LAHARPUR ===', JSON.stringify(jobs, null, 2));
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
