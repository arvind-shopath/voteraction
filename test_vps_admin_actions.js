const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const votersCount = await prisma.voter.count();
  const boothsCount = await prisma.booth.count();
  const assembliesCount = await prisma.assembly.count();
  const usersCount = await prisma.user.count();
  
  console.log('--- DATABASE STATUS SUMMARY ---');
  console.log('Total Assemblies:', assembliesCount);
  console.log('Total Booths:    ', boothsCount);
  console.log('Total Voters:    ', votersCount);
  console.log('Total Users:     ', usersCount);
  
  await prisma.$disconnect();
}

run();
