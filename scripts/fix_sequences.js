const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  console.log('=== FIXING POSTGRESQL SEQUENCES ===');

  const voterSeq = await p.$queryRawUnsafe(`
    SELECT setval('"Voter_id_seq"', (SELECT COALESCE(MAX(id), 1) FROM "Voter") + 10000) AS new_seq;
  `);
  console.log('Voter_id_seq updated to:', voterSeq);

  const boothSeq = await p.$queryRawUnsafe(`
    SELECT setval(pg_get_serial_sequence('"Booth"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "Booth") + 1000) AS new_seq;
  `);
  console.log('Booth_id_seq updated to:', boothSeq);

  const jobSeq = await p.$queryRawUnsafe(`
    SELECT setval(pg_get_serial_sequence('"ImportJob"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "ImportJob") + 1000) AS new_seq;
  `);
  console.log('ImportJob_id_seq updated to:', jobSeq);

  // Reset failed Lucknow West jobs to PENDING so they can be processed successfully!
  console.log('\n=== RESETTING FAILED JOBS TO PENDING ===');
  const resetRes = await p.$executeRawUnsafe(`
    UPDATE "ImportJob"
    SET status = 'PENDING', "errorMessage" = NULL, progress = 0
    WHERE "assemblyId" = 20 AND status IN ('FAILED', 'PROCESSING');
  `);
  console.log('Reset failed/stuck jobs count:', resetRes);
}

run().catch(console.error).finally(() => p.$disconnect());
