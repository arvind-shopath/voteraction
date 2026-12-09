const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    const parties = await prisma.party.findMany();
    console.log('Parties count:', parties.length);
    parties.forEach(p => console.log(p.id, p.name, p.state, p.color));
    process.exit(0);
}
main();
