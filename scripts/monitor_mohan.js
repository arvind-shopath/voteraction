const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const assembly = await prisma.assembly.findUnique({
    where: { number: 164 }
  });

  if (!assembly) {
    console.log('Mohan Assembly (164) not found.');
    return;
  }

  const [
    totalJobs,
    completedJobs,
    pendingJobs,
    processingJobs,
    failedJobs
  ] = await Promise.all([
    prisma.importJob.count({ where: { assemblyId: assembly.id } }),
    prisma.importJob.count({ where: { assemblyId: assembly.id, status: 'COMPLETED' } }),
    prisma.importJob.count({ where: { assemblyId: assembly.id, status: 'PENDING' } }),
    prisma.importJob.count({ where: { assemblyId: assembly.id, status: 'PROCESSING' } }),
    prisma.importJob.count({ where: { assemblyId: assembly.id, status: 'FAILED' } })
  ]);

  const [
    votersCount,
    boothsCount,
    householdsCount,
    headCount
  ] = await Promise.all([
    prisma.voter.count({ where: { assemblyId: assembly.id } }),
    prisma.booth.count({ where: { assemblyId: assembly.id } }),
    prisma.household.count({ where: { assemblyId: assembly.id } }),
    prisma.voter.count({ where: { assemblyId: assembly.id, isHead: true } })
  ]);

  const religionStats = await prisma.voter.groupBy({
    by: ['religion'],
    where: { assemblyId: assembly.id },
    _count: true,
    orderBy: { _count: { religion: 'desc' } }
  });

  const categoryStats = await prisma.voter.groupBy({
    by: ['casteCategory'],
    where: { assemblyId: assembly.id },
    _count: true,
    orderBy: { _count: { casteCategory: 'desc' } }
  });

  const topCastes = await prisma.voter.groupBy({
    by: ['caste'],
    where: { assemblyId: assembly.id },
    _count: true,
    orderBy: { _count: { caste: 'desc' } },
    take: 10
  });

  // Sync assembly totals
  if (assembly.totalVoters !== votersCount || assembly.totalBooths !== boothsCount) {
    await prisma.assembly.update({
      where: { id: assembly.id },
      data: {
        totalVoters: votersCount,
        totalBooths: Math.max(boothsCount, 425)
      }
    });
  }

  console.log(`\n================ MOHAN (164) IMPORT STATUS ================`);
  console.log(`Assembly Table   : Voters: ${votersCount.toLocaleString()} | Booths: ${boothsCount}/425`);
  console.log(`Jobs: Completed: ${completedJobs}/${totalJobs} | Pending: ${pendingJobs} | Processing: ${processingJobs} | Failed: ${failedJobs}`);
  console.log(`Progress: ${((completedJobs / (totalJobs || 1)) * 100).toFixed(1)}%`);
  console.log(`Voters Processed : ${votersCount.toLocaleString()}`);
  console.log(`Booths Active     : ${boothsCount} / 425`);
  console.log(`Households Synced : ${householdsCount.toLocaleString()}`);
  console.log(`Family Heads      : ${headCount.toLocaleString()}`);
  
  if (failedJobs > 0) {
    const failedList = await prisma.importJob.findMany({
      where: { assemblyId: assembly.id, status: 'FAILED' },
      take: 5
    });
    console.log('\n--- FAILED JOBS ---');
    failedList.forEach(f => console.log(`Booth ${f.boothNumber} (${f.fileName}): ${f.errorMessage}`));
  }

  console.log('\n--- RELIGION DISTRIBUTION ---');
  religionStats.forEach(r => console.log(`  ${(r.religion || 'Unknown').padEnd(15)}: ${r._count}`));

  console.log('\n--- CATEGORY DISTRIBUTION ---');
  categoryStats.forEach(c => console.log(`  ${(c.casteCategory || 'Unknown').padEnd(15)}: ${c._count}`));

  console.log('\n--- TOP 10 CASTES ---');
  topCastes.forEach(c => console.log(`  ${(c.caste || 'Unknown').padEnd(20)}: ${c._count}`));
  console.log(`============================================================\n`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
