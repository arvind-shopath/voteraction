const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const booths = await prisma.booth.findMany({
    where: { assemblyId: 31 },
    take: 5,
    orderBy: { number: 'asc' },
    select: {
      number: true,
      name: true,
      nameHi: true,
      nameEn: true,
      villageNameHi: true,
      villageNameEn: true,
      localityMohallaHi: true,
      totalVoters: true
    }
  });
  console.log(JSON.stringify(booths, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
