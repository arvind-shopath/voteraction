const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findUnique({
        where: { id: 69 },
        select: {
            id: true,
            name: true,
            image: true,
            mobile: true,
            role: true,
            username: true,
            adminUpiId: true,
            assemblyId: true
        }
    });
    console.log('Profile Query Output:', JSON.stringify(user, null, 2));
    process.exit(0);
}
main();
