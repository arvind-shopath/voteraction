const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const asms = await prisma.assembly.findMany({
    select: { id: true, number: true, name: true, nameEnglish: true, district: true, totalBooths: true, totalVoters: true },
    orderBy: { id: 'asc' }
  });
  console.log(JSON.stringify(asms, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
