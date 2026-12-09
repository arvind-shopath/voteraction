const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const assemblies = await prisma.assembly.findMany({
        select: { id: true, name: true, nameHindi: true, isDemoAssembly: true }
    });
    console.log('Assemblies in DB:', assemblies);

    const booths14 = await prisma.booth.findMany({
        where: { assemblyId: 14 },
        select: { villageNameHi: true, localityMohallaHi: true }
    });
    const villages14 = [...new Set(booths14.map(b => (b.villageNameHi || b.localityMohallaHi || '').trim()).filter(Boolean))];
    console.log('Assembly 14 Booth Villages:', villages14);

    const events = await prisma.event.findMany({
        select: { id: true, title: true, village: true, assemblyId: true }
    });
    console.log('Events in DB:', events);
}

main().catch(console.error).finally(() => prisma.$disconnect());
