const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const list = await prisma.assembly.findMany({
        orderBy: { number: 'asc' },
        include: {
            _count: {
                select: { voters: true, booths: true, users: true }
            }
        }
    });
    console.log('Total Assemblies in Admin View:', list.length);
    list.forEach(a => {
        console.log('Seat #' + a.number + ' - ' + a.name + ' (' + a.district + ', ' + a.state + ') | Voters: ' + a._count.voters + ' | Booths: ' + a._count.booths + ' | Users: ' + a._count.users);
    });
    process.exit(0);
}
main();
