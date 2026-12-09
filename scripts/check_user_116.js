const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const u116 = await prisma.user.findUnique({ where: { id: 116 } });
  if (!u116) {
    console.log('User 116 not found.');
    return;
  }
  const workers = await prisma.worker.count({ where: { userId: 116 } });
  const logs = await prisma.systemLog.count({ where: { details: { contains: '116' } } });
  const tasks = await prisma.task.count({ where: { worker: { userId: 116 } } });
  console.log('User 116 checks:', { u116, workers, logs, tasks });
}

run().catch(console.error).finally(() => prisma.$disconnect());
