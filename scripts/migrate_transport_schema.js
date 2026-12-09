const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe('ALTER TABLE "BoothTransport" ADD COLUMN IF NOT EXISTS "pollingStationName" TEXT;');
  await prisma.$executeRawUnsafe('ALTER TABLE "BoothTransport" ADD COLUMN IF NOT EXISTS "boothNumbers" TEXT;');
  await prisma.$executeRawUnsafe('ALTER TABLE "BoothTransport" ALTER COLUMN "boothNumber" DROP NOT NULL;');
  await prisma.$executeRawUnsafe('CREATE INDEX IF NOT EXISTS "BoothTransport_pollingStationName_idx" ON "BoothTransport"("pollingStationName");');
  console.log('DB migration complete!');
}

main().catch(console.error).finally(() => prisma.$disconnect());
