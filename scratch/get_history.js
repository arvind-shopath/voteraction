const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('=== SYSTEM LOGS / USER HISTORY ===');
    const logs = await prisma.systemLog.findMany({
        take: 100,
        orderBy: { createdAt: 'desc' }
    });
    logs.forEach(l => console.log(l.action, '|', l.details, '| user:', l.userName, l.userMobile, '| cand:', l.candidateName));

    const users = await prisma.user.findMany();
    console.log('=== CURRENT USERS IN DB (' + users.length + ') ===');
    users.forEach(u => console.log(u.id, u.name, u.mobile, u.role, 'asm:', u.assemblyId));

    process.exit(0);
}
main();
