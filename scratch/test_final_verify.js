const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('=== VERIFYING FINAL MAPPINGS ===');
    const users = await prisma.user.findMany({
        where: { role: { in: ['CANDIDATE', 'SUPERADMIN'] } },
        include: { assembly: true }
    });

    users.forEach(u => {
        const asm = u.assembly ? ${u.assembly.name} (#) : 'None';
        console.log(User:  | Mobile:  | Role:  | Assigned Assembly: );
    });

    const assemblies = await prisma.assembly.findMany({
        orderBy: { number: 'asc' },
        include: {
            _count: { select: { voters: true, booths: true, households: true } }
        }
    });

    console.log('\n=== ASSEMBLIES & VOTER STATS ===');
    assemblies.forEach(a => {
        console.log([ID: ] #  (, ) | Voters:  | Booths:  | Households:  | Cand: );
    });

    process.exit(0);
}
main();
