const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('=== ADDING/RESTORING CANDIDATE: कुंवर दीपक यादव ===');
    const defaultPassword = await bcrypt.hash('Voteraction@1010', 10);
    const photoPath = '/uploads/1787942136919-818673973-kunwar-deepak-singh.jpg';

    // Check if user exists
    let deepakUser = await prisma.user.findFirst({
        where: {
            OR: [
                { name: { contains: 'दीपक' } },
                { name: { contains: 'Deepak' } },
                { mobile: '9888800001' }
            ]
        }
    });

    if (deepakUser) {
        await prisma.user.update({
            where: { id: deepakUser.id },
            data: {
                name: 'कुंवर दीपक यादव',
                image: photoPath,
                role: 'CANDIDATE',
                status: 'Active'
            }
        });
        console.log('Updated existing user:', deepakUser.id);
    } else {
        deepakUser = await prisma.user.create({
            data: {
                name: 'कुंवर दीपक यादव',
                mobile: '9888800001',
                username: '9888800001',
                password: defaultPassword,
                image: photoPath,
                role: 'CANDIDATE',
                status: 'Active'
            }
        });
        console.log('Created Candidate user:', deepakUser.id, deepakUser.name, deepakUser.mobile);
    }

    process.exit(0);
}
main();
