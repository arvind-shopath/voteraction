const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function run() {
    const mobiles = ['0000000000', '0000000001', '0000000002', '0000000003', '91512 95129', '9838000355'];
    const users = await prisma.user.findMany({
        where: {
            OR: [
                { mobile: { in: mobiles } },
                { mobile: '9151295129' }
            ]
        },
        include: { assembly: true }
    });

    const commonPasswords = [
        '123456', '12345678', 'admin123', 'demo123', '000000',
        '9838000355', '9151295129', 'password', 'Voter@123',
        'Brijesh@123', 'brijesh123', 'Prateek@123', 'prateek123',
        '1234', '111111'
    ];

    for (const u of users) {
        let matched = 'NOT_IN_LIST';
        for (const p of commonPasswords) {
            if (u.password && bcrypt.compareSync(p, u.password)) {
                matched = p;
                break;
            }
        }
        console.log(`Mobile: "${u.mobile}" | Name: "${u.name}" | Role: "${u.role}" | Assembly: "${u.assembly?.nameHindi}" | Password: "${matched}"`);
    }
}

run().catch(console.error).finally(() => prisma.$disconnect());
