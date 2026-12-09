const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
    const users = await prisma.user.findMany();
    console.log('=== USERS IN DATABASE ===');
    users.forEach(u => {
        console.log('ID: ' + u.id + ' | Name: ' + u.name + ' | Mobile: ' + u.mobile + ' | Role: ' + u.role + ' | Image: ' + (u.image ? u.image.substring(0, 30) : 'null') + ' | UPI: ' + u.adminUpiId);
    });
    process.exit(0);
}
main();
