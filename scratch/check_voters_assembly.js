const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    const voters = await prisma.voter.groupBy({
        by: ['assemblyId'],
        _count: { id: true }
    });
    console.log('Voter counts by assemblyId:', voters);
    
    const candidates = await prisma.candidate.findMany();
    console.log('Candidates in DB:', candidates);

    const assemblies = await prisma.assembly.findMany();
    console.log('Assemblies in DB:', assemblies);
    process.exit(0);
}
main();
