const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    const user = await prisma.user.findFirst({
      where: { mobile: '0000000005' },
      include: { worker: true }
    });
    console.log('User:', user.id, user.mobile);
    const worker = user.worker;
    const assemblyId = 32;
    
    let targetBooth = await prisma.booth.findFirst({
      where: { assemblyId },
      orderBy: { number: 'asc' }
    });
    console.log('Target booth:', targetBooth?.id, targetBooth?.name);

    // Let's test the queries inside getStatsForBooth
    const boothVoters = await prisma.voter.findMany({
      where: { boothNumber: targetBooth.number, assemblyId },
      select: { supportStatus: true, age: true, caste: true, casteCategory: true, surname: true }
    });
    console.log('Booth voters count:', boothVoters.length);

    const allBoothWorkers = await prisma.worker.findMany({
      where: {
        OR: [
          { boothId: targetBooth.id },
          { boothIds: { contains: String(targetBooth.id) } },
          { boothIds: { contains: String(targetBooth.number) } }
        ]
      }
    });
    console.log('Booth workers count:', allBoothWorkers.length);

    console.log('All DB queries in getStatsForBooth passed without error!');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
