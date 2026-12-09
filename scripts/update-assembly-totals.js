const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateTotals() {
  console.log('Updating Assembly totalVoters and totalBooths from actual counts...');
  
  await prisma.$executeRawUnsafe(`
    UPDATE "Assembly" a
    SET "totalVoters" = sub.cnt
    FROM (
      SELECT "assemblyId", COUNT(*) as cnt
      FROM "Voter"
      GROUP BY "assemblyId"
    ) sub
    WHERE a.id = sub."assemblyId";
  `);

  await prisma.$executeRawUnsafe(`
    UPDATE "Assembly" a
    SET "totalBooths" = sub.cnt
    FROM (
      SELECT "assemblyId", COUNT(*) as cnt
      FROM "Booth"
      GROUP BY "assemblyId"
    ) sub
    WHERE a.id = sub."assemblyId";
  `);

  const assemblies = await prisma.assembly.findMany({
    select: { id: true, number: true, name: true, totalVoters: true, totalBooths: true },
    orderBy: { number: 'asc' }
  });

  console.log('Updated Assembly Totals (Local):');
  for (const a of assemblies) {
    console.log(`AC ${a.number} - ${a.name}: totalVoters = ${a.totalVoters}, totalBooths = ${a.totalBooths}`);
  }
}

updateTotals().catch(console.error).finally(() => prisma.$disconnect());
