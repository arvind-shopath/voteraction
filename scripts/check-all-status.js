const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const assemblies = await prisma.assembly.findMany({
    select: { id: true, number: true, nameEnglish: true, nameHindi: true, state: true, district: true },
    orderBy: { id: 'asc' }
  });

  console.log('\nID | No  | Name (English/Hindi)           | State / District     | Voters   | Families | Households | Mukhiya  | Unknown Caste | Avg/Fam');
  console.log('---|-----|--------------------------------|----------------------|----------|----------|------------|----------|---------------|--------');

  for (const a of assemblies) {
    const vCount = await prisma.voter.count({ where: { assemblyId: a.id } });
    if (vCount === 0) continue;

    const famRes = await prisma.$queryRawUnsafe(`
      SELECT COUNT(DISTINCT "familyId") as count
      FROM "Voter"
      WHERE "assemblyId" = ${a.id} AND "familyId" IS NOT NULL AND "familyId" != '';
    `);
    const fCount = Number(famRes[0]?.count || 0);

    const hCount = await prisma.household.count({ where: { assemblyId: a.id } });
    const mCount = await prisma.voter.count({ where: { assemblyId: a.id, isHead: true } });

    const unkRes = await prisma.$queryRawUnsafe(`
      SELECT COUNT(*) as count
      FROM "Voter"
      WHERE "assemblyId" = ${a.id} 
        AND (caste IS NULL OR caste IN ('अज्ञात', 'UNKNOWN', '', 'Unknown'));
    `);
    const unkCount = Number(unkRes[0]?.count || 0);
    const avgFam = fCount > 0 ? (vCount / fCount).toFixed(1) : '0';

    const nameStr = `${a.nameHindi || ''} (${a.nameEnglish || ''})`.trim();
    const locStr = `${a.state || ''} / ${a.district || ''}`.trim();

    console.log([
      a.id.toString().padEnd(2),
      a.number.toString().padEnd(3),
      nameStr.padEnd(30),
      locStr.padEnd(20),
      vCount.toLocaleString().padStart(8),
      fCount.toLocaleString().padStart(8),
      hCount.toLocaleString().padStart(10),
      mCount.toLocaleString().padStart(8),
      unkCount.toString().padStart(13),
      avgFam.padStart(7)
    ].join(' | '));
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());