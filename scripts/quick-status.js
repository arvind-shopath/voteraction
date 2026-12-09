const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const aid = process.argv[2] ? parseInt(process.argv[2], 10) : 18;
  const f = await prisma.$queryRawUnsafe(`
    SELECT count(distinct "familyId") as fams, count(*) as v 
    FROM "Voter" 
    WHERE "assemblyId" = ${aid}
  `);
  const h = await prisma.household.count({ where: { assemblyId: aid } });
  const a = await prisma.assembly.findUnique({ 
    where: { id: aid },
    select: { number: true, nameHindi: true, nameEnglish: true }
  });
  console.log(`Assembly ${aid} (#${a?.number} ${a?.nameHindi}): Voters: ${f[0].v}, Families: ${f[0].fams}, Households: ${h}`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
