const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function check() {
  const users = await prisma.user.findMany({
    where: { name: { contains: 'विनय' } },
    include: { assembly: true }
  });
  console.log('Vinay users:', JSON.stringify(users.map(u => ({
    id: u.id,
    name: u.name,
    username: u.username,
    role: u.role,
    assemblyId: u.assemblyId,
    enabledFeatures: u.enabledFeatures,
    assemblyEnabledFeatures: u.assembly?.enabledFeatures
  })), null, 2));
}

check().catch(console.error).finally(() => prisma.$disconnect());
