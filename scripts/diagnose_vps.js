const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  console.log('=== ACTIVE QUERIES IN POSTGRESQL ===');
  console.log('=== CHECKING VOTER ID SEQUENCE ===');
  const seqCheck = await p.$queryRawUnsafe(`
    SELECT 
      (SELECT MAX(id) FROM "Voter") AS max_id,
      (SELECT last_value FROM "Voter_id_seq") AS seq_val
  `);
  console.log('Sequence check:', seqCheck);

  console.log('\n=== INDEXES ON VOTER TABLE ===');
  const indexes = await p.$queryRawUnsafe(`
    SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'Voter'
  `);
  console.log(indexes.map(i => i.indexname));

  const failedJobs = await p.$queryRawUnsafe(`
    SELECT id, "assemblyId", "fileName", status, "errorMessage", "logs", "addedAt", "updatedAt"
    FROM "ImportJob"
    WHERE status != 'COMPLETED' OR "errorMessage" IS NOT NULL
    ORDER BY "updatedAt" DESC
    LIMIT 20
  `);
  console.log('\nFailed or Pending Jobs:');
  console.dir(failedJobs, { depth: null });

  const latestJobs = await p.$queryRawUnsafe(`
    SELECT id, "assemblyId", "fileName", status, "errorMessage", "addedAt", "updatedAt"
    FROM "ImportJob"
    ORDER BY "addedAt" DESC
    LIMIT 10
  `);
  console.log('\nLatest Submitted Jobs:');
  console.dir(latestJobs, { depth: null });
}

run().catch(console.error).finally(() => p.$disconnect());
