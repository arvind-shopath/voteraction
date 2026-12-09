const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function check() {
  console.log('=== LOCAL DATABASE VERIFICATION ===');
  const totalVoters = await p.voter.count();
  const lalaCount = await p.voter.count({ where: { caste: 'लाला' } });
  const ahirCount = await p.voter.count({ where: { caste: 'अहीर' } });
  const kayasthaCount = await p.voter.count({ where: { caste: 'कायस्थ' } });
  const yadavCount = await p.voter.count({ where: { caste: 'यादव' } });

  console.log('Total voters in local DB:', totalVoters.toLocaleString('en-IN'));
  console.log('Total लाला (should be 0):', lalaCount);
  console.log('Total अहीर (should be 0):', ahirCount);
  console.log('Total कायस्थ:', kayasthaCount.toLocaleString('en-IN'));
  console.log('Total यादव:', yadavCount.toLocaleString('en-IN'));

  console.log('\n--- ASSEMBLIES WITH CASTE EQUATIONS ---');
  const assemblies = await p.assembly.findMany({
    select: { id: true, number: true, name: true, casteEquation: true, totalVoters: true },
    orderBy: { number: 'asc' }
  });

  for (const a of assemblies) {
    let eqCount = 0;
    try {
      eqCount = a.casteEquation ? JSON.parse(a.casteEquation).length : 0;
    } catch {}
    console.log(`✓ [${a.number}] ${a.name}: ${a.totalVoters ? a.totalVoters.toLocaleString('en-IN') : 0} voters | ${eqCount} caste equation groups configured`);
  }
}

check().catch(console.error).finally(() => p.$disconnect());
