const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const fs = require('fs');
const path = require('path');

async function checkSikta() {
  const asm = await prisma.assembly.findFirst({ where: { OR: [{ number: 9 }, { id: 18 }] } });
  console.log('Sikta Assembly Details:');
  console.log('  ID:', asm?.id, 'Number:', asm?.number, 'Name:', asm?.name, 'District:', asm?.district, 'State:', asm?.state);
  console.log('  totalVoters col:', asm?.totalVoters, 'totalBooths col:', asm?.totalBooths);

  if (asm?.casteEquation) {
    try {
      const eq = JSON.parse(asm.casteEquation);
      console.log('  Caste Equation entries:', eq.length);
      console.log('  Sample castes:', eq.slice(0, 8));
    } catch (e) {
      console.log('  Raw casteEquation:', asm.casteEquation.substring(0, 200));
    }
  } else {
    console.log('  No casteEquation entered yet.');
  }

  const jobs = await prisma.importJob.findMany({ where: { assemblyId: asm.id }, orderBy: { addedAt: 'desc' } });
  console.log(`\nImport jobs count for Sikta: ${jobs.length}`);
  jobs.slice(0, 15).forEach(j => {
    console.log(`  - [${j.id}] ${j.fileName} | Status: ${j.status} | Progress: ${j.progress}% | Voters: ${j.totalVoters} | Error: ${j.errorMessage || 'none'}`);
  });

  const votersCount = await prisma.voter.count({ where: { assemblyId: asm.id } });
  const boothsCount = await prisma.booth.count({ where: { assemblyId: asm.id } });
  const householdsCount = await prisma.household.count({ where: { assemblyId: asm.id } });
  console.log(`\nLocal DB Counts for Sikta (AC ${asm?.number}):`);
  console.log(`  - Voters: ${votersCount}`);
  console.log(`  - Booths: ${boothsCount}`);
  console.log(`  - Households: ${householdsCount}`);

  // Also check public/uploads/assembly_pdfs/9 or 18
  const uploadPaths = [
    path.join(__dirname, '..', 'public', 'uploads', 'assembly_pdfs', String(asm.id)),
    path.join(__dirname, '..', 'public', 'uploads', 'assembly_pdfs', String(asm.number)),
    path.join(__dirname, '..', 'public', 'uploads', 'assembly_pdfs', '9'),
    path.join(__dirname, '..', 'public', 'uploads', 'assembly_pdfs', '18'),
    path.join(__dirname, '..', 'public', 'uploads')
  ];

  console.log('\nChecking upload directories for Sikta files:');
  for (const up of uploadPaths) {
    if (fs.existsSync(up)) {
      const files = fs.readdirSync(up);
      const matched = files.filter(f => f.includes('9') || f.includes('18') || f.includes('sikta') || f.includes('Sikta') || f.endsWith('.zip') || f.endsWith('.xlsx') || f.endsWith('.pdf'));
      console.log(`  In ${up}: ${matched.length} files found (Total files in folder: ${files.length})`);
      matched.slice(0, 5).forEach(m => console.log(`     -> ${m}`));
    }
  }
}

checkSikta().catch(console.error).finally(() => prisma.$disconnect());
