const { Client } = require("pg");
require("dotenv").config();

async function check() {
  const local = new Client({ connectionString: process.env.DATABASE_URL });
  await local.connect();
  const summary = await local.query(`
    SELECT status, count(*) 
    FROM "ImportJob" 
    WHERE "assemblyId" = 23 
    GROUP BY status;
  `);
  console.log("=== BAKSHI KA TALAB (ID 23) JOB STATUS SUMMARY ===");
  console.table(summary.rows);

  const running = await local.query(`
    SELECT id, "boothNumber", status, progress, "totalVoters", "fileName", "updatedAt"
    FROM "ImportJob"
    WHERE "assemblyId" = 23 AND status IN ('PROCESSING', 'RUNNING')
    ORDER BY id ASC;
  `);
  console.log("=== CURRENTLY PROCESSING JOBS ===");
  console.table(running.rows);

  const voters = await local.query('SELECT count(*) FROM "Voter" WHERE "assemblyId" = 23;');
  console.log(`Current voters in DB for Assembly 23: ${voters.rows[0].count}`);

  await local.end();
}
check().catch(console.error);
