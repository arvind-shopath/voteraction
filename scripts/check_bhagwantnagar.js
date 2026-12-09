const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const assemblies = await prisma.assembly.findMany({
    select: { id: true, number: true, name: true, nameHindi: true }
  });
  console.log('--- Assemblies in DB ---');
  console.log(JSON.stringify(assemblies, null, 2));

  const bhagwantnagar = assemblies.find(a => 
    a.number === 166 || 
    (a.name && a.name.toLowerCase().includes('bhagwant')) || 
    (a.nameHindi && a.nameHindi.includes('भगवंत'))
  );

  if (!bhagwantnagar) {
    console.log('Bhagwantnagar assembly not found in database!');
    return;
  }

  const assemblyId = bhagwantnagar.id;
  console.log(`\n========================================`);
  console.log(`Analysis for: ${bhagwantnagar.nameHindi || bhagwantnagar.name} (AC #${bhagwantnagar.number}, ID: ${assemblyId})`);
  console.log(`========================================\n`);

  const totalVoters = await prisma.voter.count({ where: { assemblyId } });
  console.log(`Total Voters in Assembly: ${totalVoters}`);

  if (totalVoters === 0) {
    console.log('No voters found for this assembly ID.');
    return;
  }

  // 1. Religion (धर्म)
  const byReligion = await prisma.voter.groupBy({
    by: ['religion'],
    where: { assemblyId },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } }
  });
  console.log('\n--- 1. Religion (धर्म) Distribution ---');
  let unknownReligion = 0;
  byReligion.forEach(r => {
    const name = r.religion || '(रिक्त / Blank / Null)';
    const pct = ((r._count.id / totalVoters) * 100).toFixed(2);
    if (!r.religion || r.religion === 'Unknown' || r.religion === 'अज्ञात') {
      unknownReligion += r._count.id;
    }
    console.log(`  - ${name}: ${r._count.id.toLocaleString('en-IN')} (${pct}%)`);
  });
  console.log(`  => कुल अज्ञात धर्म: ${unknownReligion.toLocaleString('en-IN')} (${((unknownReligion / totalVoters) * 100).toFixed(2)}%)`);

  // 2. Category / Varg (वर्ग)
  const byCategory = await prisma.voter.groupBy({
    by: ['casteCategory'],
    where: { assemblyId },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } }
  });
  console.log('\n--- 2. Category (वर्ग - General, OBC, SC, ST, Muslim, etc.) Distribution ---');
  let unknownCategory = 0;
  byCategory.forEach(c => {
    const name = c.casteCategory || '(रिक्त / Blank / Null)';
    const pct = ((c._count.id / totalVoters) * 100).toFixed(2);
    if (!c.casteCategory || c.casteCategory === 'Unknown' || c.casteCategory === 'अज्ञात') {
      unknownCategory += c._count.id;
    }
    console.log(`  - ${name}: ${c._count.id.toLocaleString('en-IN')} (${pct}%)`);
  });
  console.log(`  => कुल अज्ञात वर्ग: ${unknownCategory.toLocaleString('en-IN')} (${((unknownCategory / totalVoters) * 100).toFixed(2)}%)`);

  // 3. Caste (जाति)
  const unknownCasteCount = await prisma.voter.count({
    where: {
      assemblyId,
      OR: [
        { caste: null },
        { caste: '' },
        { caste: 'Unknown' },
        { caste: 'अज्ञात' },
        { caste: 'अन्य' }
      ]
    }
  });

  const topCastes = await prisma.voter.groupBy({
    by: ['caste'],
    where: { assemblyId },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 30
  });

  console.log('\n--- 3. Top Castes (जाति) ---');
  topCastes.forEach((c, idx) => {
    const name = c.caste || '(रिक्त / Blank / Null)';
    const pct = ((c._count.id / totalVoters) * 100).toFixed(2);
    console.log(`  ${idx + 1}. ${name}: ${c._count.id.toLocaleString('en-IN')} (${pct}%)`);
  });
  console.log(`\n  => कुल अज्ञात जाति (Blank/Unknown/अज्ञात/अन्य): ${unknownCasteCount.toLocaleString('en-IN')} (${((unknownCasteCount / totalVoters) * 100).toFixed(2)}%)`);
  console.log(`  => ज्ञात जाति (Mapped Castes): ${(totalVoters - unknownCasteCount).toLocaleString('en-IN')} (${(((totalVoters - unknownCasteCount) / totalVoters) * 100).toFixed(2)}%)`);

  // 4. Sub-Caste (उपजाति)
  const unknownSubcasteCount = await prisma.voter.count({
    where: {
      assemblyId,
      OR: [
        { subCaste: null },
        { subCaste: '' },
        { subCaste: 'Unknown' },
        { subCaste: 'अज्ञात' }
      ]
    }
  });

  const topSubcastes = await prisma.voter.groupBy({
    by: ['subCaste'],
    where: { 
      assemblyId,
      AND: [
        { subCaste: { not: null } },
        { subCaste: { not: '' } },
        { subCaste: { not: 'Unknown' } },
        { subCaste: { not: 'अज्ञात' } }
      ]
    },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 20
  });

  console.log('\n--- 4. Top Mapped Sub-Castes (उपजाति) ---');
  topSubcastes.forEach((s, idx) => {
    const name = s.subCaste;
    const pct = ((s._count.id / totalVoters) * 100).toFixed(2);
    console.log(`  ${idx + 1}. ${name}: ${s._count.id.toLocaleString('en-IN')} (${pct}%)`);
  });
  console.log(`\n  => कुल अज्ञात उपजाति (Blank/Unknown/अज्ञात): ${unknownSubcasteCount.toLocaleString('en-IN')} (${((unknownSubcasteCount / totalVoters) * 100).toFixed(2)}%)`);
  console.log(`  => ज्ञात उपजाति (Mapped Subcastes): ${(totalVoters - unknownSubcasteCount).toLocaleString('en-IN')} (${(((totalVoters - unknownSubcasteCount) / totalVoters) * 100).toFixed(2)}%)`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
