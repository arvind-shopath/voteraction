const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    await prisma.user.update({
        where: { id: 69 },
        data: {
            image: '/uploads/1769614187824_12121.png',
            name: 'Arvind Shukla'
        }
    });

    const user = await prisma.user.findFirst({ where: { id: 69 } });
    console.log('Updated User:', user.id, user.name, user.mobile, user.image);
    process.exit(0);
}
main();
