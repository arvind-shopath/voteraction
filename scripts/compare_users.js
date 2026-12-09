const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const u108 = await prisma.user.findUnique({
    where: { id: 108 },
    include: { campaign: true, worker: true, sharedAssignments: true }
  });
  const u116 = await prisma.user.findUnique({
    where: { id: 116 },
    include: { campaign: true, worker: true, sharedAssignments: true }
  });
  console.log('User 108:', JSON.stringify(u108, null, 2));
  console.log('User 116:', JSON.stringify(u116, null, 2));

  // Also check workers and logins
  const workers108 = await prisma.worker.findMany({ where: { userId: 108 } });
  const workers116 = await prisma.worker.findMany({ where: { userId: 116 } });
  console.log('Workers for 108:', workers108.length);
  console.log('Workers for 116:', workers116.length);
}

run().catch(console.error).finally(() => prisma.$disconnect());
