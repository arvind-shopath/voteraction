const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const jobs = await prisma.importJob.findMany({
    where: { assemblyId: 31, boothNumber: { gte: 15, lte: 22 } },
    select: { id: true, boothNumber: true, fileName: true, status: true, progress: true, totalVoters: true, updatedAt: true },
    orderBy: { boothNumber: 'asc' }
  });
  console.log(JSON.stringify(jobs, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
