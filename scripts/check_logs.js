const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkLogs() {
  const logs = await prisma.systemLog.findMany({
    where: {
      OR: [
        { details: { contains: '8601661665' } },
        { details: { contains: 'वरुण' } },
        { details: { contains: '108' } }
      ]
    },
    take: 10,
    orderBy: { createdAt: 'desc' }
  });
  console.log('Logs found:', logs);
}

checkLogs().catch(console.error).finally(() => prisma.$disconnect());
