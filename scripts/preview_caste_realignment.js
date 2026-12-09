const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- Realignment Preview (Safe Analysis) ---');
  
  const assemblies = await prisma.assembly.findMany({ select: { id: true, number: true, name: true, nameHindi: true } });
  const bhagwantnagar = assemblies.find(a => a.number === 166 || (a.name && a.name.includes('Bhagwant')) || (a.nameHindi && a.nameHindi.includes('भगवंत')));
  
  if (!bhagwantnagar) {
    console.log('Bhagwantnagar assembly not found.');
    return;
  }
  
  const assemblyId = bhagwantnagar.id;
  const total = await prisma.voter.count({ where: { assemblyId } });
  console.log(`Total voters in assembly: ${total}`);

  // Fetch all distinct castes currently in DB
  const distinctCastes = await prisma.voter.groupBy({
    by: ['caste'],
    where: { assemblyId },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } }
  });

  console.log('\n--- Current Caste Counts Before Migration ---');
  distinctCastes.forEach(c => {
    console.log(`  ${c.caste || '(Blank)'}: ${c._count.id}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
