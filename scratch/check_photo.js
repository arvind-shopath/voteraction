const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');
const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findFirst({
        where: { mobile: '9723338321' }
    });
    console.log('User in DB:', user.id, user.name, user.mobile, user.image);

    if (user.image) {
        const localPath = path.join('/var/www/voteraction/public', user.image);
        console.log('Checking file at:', localPath, 'Exists:', fs.existsSync(localPath));
    }

    const uploadsDir = '/var/www/voteraction/public/uploads';
    if (fs.existsSync(uploadsDir)) {
        const files = fs.readdirSync(uploadsDir);
        console.log('Files in /public/uploads:', files);
    } else {
        console.log('/public/uploads does not exist!');
    }
    process.exit(0);
}
main();
