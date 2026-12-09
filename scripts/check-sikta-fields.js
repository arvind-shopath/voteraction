const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  const total = await prisma.voter.count({ where: { assemblyId: 18 } });
  const withCaste = await prisma.voter.count({ where: { assemblyId: 18, caste: { not: null } } });
  const withReligion = await prisma.voter.count({ where: { assemblyId: 18, religion: { not: null } } });
  const withFamily = await prisma.voter.count({ where: { assemblyId: 18, familyId: { not: null } } });
  const withHousehold = await prisma.voter.count({ where: { assemblyId: 18, householdId: { not: null } } });
  
  console.log('Total voters in Sikta:', total);
  console.log('Voters with caste:', withCaste);
  console.log('Voters with religion:', withReligion);
  console.log('Voters with familyId:', withFamily);
  console.log('Voters with householdId:', withHousehold);

  const sample = await prisma.voter.findMany({
    where: { assemblyId: 18 },
    take: 8,
    select: { id: true, name: true, nameHi: true, relativeName: true, houseNumber: true, village: true, caste: true, religion: true, familyId: true, boothNumber: true }
  });
  console.log('\nSample voters:');
  console.log(sample);
}

run().catch(console.error).finally(() => prisma.$disconnect());
