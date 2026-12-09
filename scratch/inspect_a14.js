const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    const a = await prisma.assembly.findUnique({
        where: { id: 14 },
        include: { users: true, booths: { take: 5 } }
    });
    console.log('Assembly 14:', a.id, a.name, a.number, 'candName:', a.candidateName);
    console.log('Users in Assembly 14:', a.users);
    console.log('Sample Booths in Assembly 14:', a.booths);
    process.exit(0);
}
main();
