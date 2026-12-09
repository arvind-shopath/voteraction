const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const asmStats = await prisma.assembly.findMany({
        select: {
            id: true,
            number: true,
            name: true,
            candidateName: true,
            party: true,
            totalVoters: true,
            _count: {
                select: { voters: true, booths: true, users: true, households: true }
            }
        },
        orderBy: { number: 'asc' }
    });

    console.log('=== VERIFYING LIVE ADMIN ASSEMBLY DATA ===');
    asmStats.forEach(a => {
        console.log('Seat #' + a.number + ' ' + a.name + ' | Real Voters: ' + a._count.voters.toLocaleString('en-IN') + ' | Booths: ' + a._count.booths + ' | Households: ' + a._count.households + ' | Cand: ' + (a.candidateName || 'N/A') + ' (' + a.party + ')');
    });
    process.exit(0);
}
main();
