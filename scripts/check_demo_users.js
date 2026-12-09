const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkDemoUsers() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { isDemoUser: true },
        { mobile: { in: ['0000000001', '0000000002', '0000000003', '0000000004', '0000000005'] } }
      ]
    },
    select: {
      id: true,
      name: true,
      mobile: true,
      role: true,
      assemblyId: true,
      worker: { select: { type: true, boothId: true } }
    }
  });
  console.log('Demo Users:', users);
}

checkDemoUsers().catch(console.error).finally(() => prisma.$disconnect());
