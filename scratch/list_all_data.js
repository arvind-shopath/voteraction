const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    console.log('=== ASSEMBLIES ===');
    const assemblies = await prisma.assembly.findMany();
    assemblies.forEach(a => {
        console.log('ID: ' + a.id + ' | Number: ' + a.number + ' | Name: ' + a.name + ' | Cand: ' + a.candidateName);
    });

    console.log('=== USERS ===');
    const users = await prisma.user.findMany();
    users.forEach(u => {
        console.log('ID: ' + u.id + ' | Name: ' + u.name + ' | Mobile: ' + u.mobile + ' | Role: ' + u.role + ' | AssemblyId: ' + u.assemblyId);
    });
    process.exit(0);
}
main();
