const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const newParties = [
        { name: 'सुभासपा (SBSP)', color: '#CA8A04', logo: '/logos/sbsp.png', state: 'Uttar Pradesh', sortOrder: 7 },
        { name: 'अपना दल (एस)', color: '#9333EA', logo: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png', state: 'Uttar Pradesh', sortOrder: 8 },
        { name: 'अन्य (Other)', color: '#64748B', logo: '', state: 'National', sortOrder: 99 }
    ];

    for (const p of newParties) {
        const existing = await prisma.party.findFirst({ where: { name: p.name } });
        if (!existing) {
            await prisma.party.create({ data: p });
            console.log(`Created party: ${p.name}`);
        } else {
            console.log(`Party already exists: ${p.name}`);
        }
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
