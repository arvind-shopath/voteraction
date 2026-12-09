const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const candidates = await prisma.user.findMany({
    where: { role: 'CANDIDATE' },
    select: { id: true, name: true, username: true, assemblyId: true, enabledFeatures: true, assembly: { select: { id: true, name: true } } }
  });
  console.log('Candidates:', candidates);
}
run().catch(console.error).finally(() => prisma.$disconnect());
