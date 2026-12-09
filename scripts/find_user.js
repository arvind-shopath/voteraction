const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const users = await prisma.user.findMany({
    where: {
      OR: [
        { name: { contains: 'वरुण' } },
        { mobile: { contains: '8601661665' } },
        { username: { contains: '8601661665' } }
      ]
    },
    include: { assembly: true, worker: true }
  });
  console.log('Found users count:', users.length);
  users.forEach(u => {
    console.log({
      id: u.id,
      name: u.name,
      mobile: u.mobile,
      username: u.username,
      role: u.role,
      status: u.status,
      assemblyId: u.assemblyId,
      assemblyName: u.assembly?.name,
      worker: u.worker ? { id: u.worker.id, name: u.worker.name, type: u.worker.type } : null
    });
  });
}

run().catch(console.error).finally(() => prisma.$disconnect());
