const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('=== SEARCHING FOR KUNWAR DEEPAK YADAV ===');
    const users = await prisma.user.findMany({
        where: {
            OR: [
                { name: { contains: 'दीपक' } },
                { name: { contains: 'Deepak' } },
                { name: { contains: 'कुंवर' } },
                { name: { contains: 'Kunwar' } },
                { image: { contains: 'deepak' } }
            ]
        },
        include: { assembly: true }
    });
    console.log('Users found:', users);

    const assemblies = await prisma.assembly.findMany({
        where: {
            OR: [
                { candidateName: { contains: 'दीपक' } },
                { candidateName: { contains: 'Deepak' } },
                { candidateName: { contains: 'कुंवर' } },
                { candidateName: { contains: 'Kunwar' } },
                { candidateImageUrl: { contains: 'deepak' } }
            ]
        }
    });
    console.log('Assemblies found:', assemblies);

    const allUsers = await prisma.user.findMany();
    console.log('All users in DB:', allUsers.map(u => ({ id: u.id, name: u.name, mobile: u.mobile, role: u.role, asm: u.assemblyId })));

    process.exit(0);
}
main();
