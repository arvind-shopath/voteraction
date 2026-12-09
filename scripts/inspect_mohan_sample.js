const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const assembly = await prisma.assembly.findUnique({
    where: { number: 164 }
  });

  if (!assembly) return;

  console.log('--- SAMPLE BOOTH DETAILS ---');
  const sampleBooths = await prisma.booth.findMany({
    where: { assemblyId: assembly.id },
    take: 3,
    orderBy: { number: 'asc' }
  });
  console.log(JSON.stringify(sampleBooths, null, 2));

  console.log('\n--- SAMPLE HOUSEHOLDS & MAP COORDINATES ---');
  const sampleHouseholds = await prisma.household.findMany({
    where: { assemblyId: assembly.id },
    take: 3,
    orderBy: { id: 'asc' }
  });
  console.log(JSON.stringify(sampleHouseholds, null, 2));

  console.log('\n--- SAMPLE VOTERS (DEMOGRAPHICS & ATTRIBUTES) ---');
  const sampleVoters = await prisma.voter.findMany({
    where: { assemblyId: assembly.id },
    take: 8,
    select: {
      id: true,
      name: true,
      nameHi: true,
      relativeName: true,
      relationType: true,
      age: true,
      gender: true,
      houseNumber: true,
      boothNumber: true,
      village: true,
      villageHi: true,
      religion: true,
      casteCategory: true,
      caste: true,
      subCaste: true,
      familyId: true,
      householdId: true,
      isHead: true
    },
    orderBy: { id: 'asc' }
  });
  console.log(JSON.stringify(sampleVoters, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
