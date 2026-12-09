const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    const bhagwantnagar = await prisma.assembly.findFirst({ where: { number: 166 } });
    let candUser = await prisma.user.findFirst({
        where: { role: 'CANDIDATE', assemblyId: bhagwantnagar.id }
    });

    if (!candUser) {
        const hashedPassword = await bcrypt.hash('Voteraction@1010', 10);
        candUser = await prisma.user.create({
            data: {
                name: 'अरविंद त्रिपाठी \'गुड्डू\'',
                mobile: '9999000000',
                username: '9999000000',
                password: hashedPassword,
                role: 'CANDIDATE',
                status: 'Active',
                assemblyId: bhagwantnagar.id,
                image: '/uploads/1788028186746-305819811-arvind-tripathi-guddu-1.jpg'
            }
        });
        console.log('Created Candidate user:', candUser.id, candUser.name, candUser.mobile);
    } else {
        console.log('Candidate user exists:', candUser.id, candUser.name, candUser.mobile);
    }
    process.exit(0);
}
main();
