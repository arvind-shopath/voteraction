const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const user = await prisma.user.findFirst({
        where: { mobile: '9305117992' },
        include: { assembly: true }
    });
    console.log('User Details:', {
        id: user?.id,
        name: user?.name,
        role: user?.role,
        mobile: user?.mobile,
        assemblyId: user?.assemblyId,
        assemblyName: user?.assembly?.nameHindi || user?.assembly?.name,
        assemblyNumber: user?.assembly?.number
    });

    const totalVoters = await prisma.voter.count({
        where: { assemblyId: user?.assemblyId }
    });
    console.log('Total Voters for Assembly ID ' + user?.assemblyId + ':', totalVoters);
}

main().catch(console.error).finally(() => prisma.$disconnect());
