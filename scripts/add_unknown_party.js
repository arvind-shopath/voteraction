const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const unknownSvg = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"%3E%3Ccircle cx="50" cy="50" r="48" fill="%2364748B"/%3E%3Ctext x="50" y="68" text-anchor="middle" fill="white" font-size="54" font-family="sans-serif" font-weight="900"%3E%3F%3C/text%3E%3C/svg%3E';

    const existing = await prisma.party.findFirst({
        where: {
            OR: [
                { name: 'पता नहीं' },
                { name: { contains: 'पता नहीं' } }
            ]
        }
    });

    if (!existing) {
        const created = await prisma.party.create({
            data: {
                name: 'पता नहीं',
                color: '#64748B',
                logo: unknownSvg,
                state: 'National',
                sortOrder: 0
            }
        });
        console.log('Created Party "पता नहीं":', created);
    } else {
        const updated = await prisma.party.update({
            where: { id: existing.id },
            data: {
                name: 'पता नहीं',
                color: '#64748B',
                logo: unknownSvg,
                state: 'National',
                sortOrder: 0
            }
        });
        console.log('Updated existing "पता नहीं" party:', updated);
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
