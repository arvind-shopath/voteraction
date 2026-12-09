const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('Adding volunteerLimit columns to Assembly and Campaign if not exists...');
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "Assembly" ADD COLUMN IF NOT EXISTS "volunteerLimit" INTEGER DEFAULT 100;`);
    console.log('✅ Assembly.volunteerLimit added/verified');
  } catch (e) {
    console.log('Assembly note:', e.message);
  }

  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE "Campaign" ADD COLUMN IF NOT EXISTS "volunteerLimit" INTEGER DEFAULT 100;`);
    console.log('✅ Campaign.volunteerLimit added/verified');
  } catch (e) {
    console.log('Campaign note:', e.message);
  }

  const sample = await prisma.assembly.findFirst({ select: { id: true, number: true, name: true } });
  console.log('Sample assembly:', sample);
  await prisma.$disconnect();
}

run();
