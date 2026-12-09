const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkAndSyncBoothVoters() {
  const asmId = 29;

  // Find all booths with 0 voters or check count mismatch
  const booths = await prisma.booth.findMany({
    where: { assemblyId: asmId },
    select: { id: true, number: true, totalVoters: true }
  });

  const voterCounts = await prisma.voter.groupBy({
    by: ['boothNumber'],
    where: { assemblyId: asmId },
    _count: { id: true }
  });

  const countMap = {};
  voterCounts.forEach(vc => {
    countMap[vc.boothNumber] = vc._count.id;
  });

  let mismatches = 0;
  for (const b of booths) {
    const actualVoters = countMap[b.number] || 0;
    if (b.totalVoters !== actualVoters) {
      mismatches++;
      await prisma.booth.update({
        where: { id: b.id },
        data: { totalVoters: actualVoters }
      });
    }
  }

  console.log(`Synced ${mismatches} booths to match actual voter counts.`);

  // Also check total voters on Assembly record:
  const totalActualVoters = await prisma.voter.count({ where: { assemblyId: asmId } });
  const totalBooths = booths.length;

  await prisma.assembly.update({
    where: { id: asmId },
    data: {
      totalVoters: totalActualVoters,
      totalBooths: totalBooths
    }
  });

  console.log(`Updated Assembly 29 totalVoters to ${totalActualVoters} and totalBooths to ${totalBooths}.`);
}

checkAndSyncBoothVoters()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
