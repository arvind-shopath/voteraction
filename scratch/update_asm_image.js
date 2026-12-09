const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const bhagwantnagar = await prisma.assembly.findFirst({ where: { number: 166 } });
    await prisma.assembly.update({
        where: { id: bhagwantnagar.id },
        data: {
            candidateImageUrl: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg'
        }
    });
    console.log('Updated Bhagwantnagar candidateImageUrl!');
    process.exit(0);
}
main();
