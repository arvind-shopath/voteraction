const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const candidates = await prisma.user.findMany({
        where: { role: 'CANDIDATE' },
        include: {
            assembly: true,
            _count: { select: { accounts: true } }
        }
    });

    console.log('=== CANDIDATES IN DB (' + candidates.length + ') ===');
    for (const c of candidates) {
        const workers = await prisma.user.findMany({
            where: {
                role: { in: ['WORKER', 'ELECTION_MANAGER', 'SOCIAL_MEDIA'] },
                assemblyId: c.assemblyId
            }
        });
        console.log('\n[CANDIDATE] ' + c.name + ' (' + c.mobile + ') - ' + (c.assembly ? c.assembly.name + ' #' + c.assembly.number : 'No Asm'));
        console.log('Team Members (' + workers.length + '):');
        workers.forEach(w => console.log('  -> ' + w.name + ' (' + w.mobile + ') [' + w.role + ']'));
    }
    process.exit(0);
}
main();
