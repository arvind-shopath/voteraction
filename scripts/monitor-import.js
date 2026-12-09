const { Client } = require("pg");
require("dotenv").config();

async function checkJobs() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const jobs = await client.query(`
    SELECT id, "assemblyId", status, progress, "totalBooths", "processedBooths", "fileName", "createdAt", "updatedAt"
    FROM "ImportJob"
    ORDER BY id DESC
    LIMIT 5;
  `);
  console.log("--- LOCAL IMPORT JOBS ---");
  console.table(jobs.rows);

  const voters = await client.query('SELECT count(*) FROM "Voter" WHERE "assemblyId" = 23;');
  const households = await client.query('SELECT count(*) FROM "Household" WHERE "assemblyId" = 23;');
  const booths = await client.query('SELECT count(*) FROM "Booth" WHERE "assemblyId" = 23;');
  console.log(`Bakshi Ka Talab (ID 23) in Local: Voters = ${voters.rows[0].count}, Households = ${households.rows[0].count}, Booths = ${booths.rows[0].count}`);
  await client.end();
}

checkJobs().catch(console.error);
