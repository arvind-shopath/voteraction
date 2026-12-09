const { Client } = require("pg");
require("dotenv").config();

async function check() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const asm = await client.query('SELECT id, number, code, name, "totalVoters", "totalBooths" FROM "Assembly" WHERE id = 23;');
  console.log("=== ASSEMBLY 23 DETAILS ===");
  console.table(asm.rows);

  const voters = await client.query('SELECT count(*) FROM "Voter" WHERE "assemblyId" = 23;');
  const vCount = parseInt(voters.rows[0].count, 10);

  const famRes = await client.query('SELECT COUNT(DISTINCT "familyId") as count FROM "Voter" WHERE "assemblyId" = 23 AND "familyId" IS NOT NULL AND "familyId" != \'\';');
  const fCount = parseInt(famRes.rows[0].count, 10);

  const hhRes = await client.query('SELECT COUNT(*) FROM "Household" WHERE "assemblyId" = 23;');
  const hCount = parseInt(hhRes.rows[0].count, 10);

  const headRes = await client.query('SELECT COUNT(*) FROM "Voter" WHERE "assemblyId" = 23 AND "isHead" = true;');
  const mCount = parseInt(headRes.rows[0].count, 10);

  const unkRes = await client.query('SELECT COUNT(*) FROM "Voter" WHERE "assemblyId" = 23 AND (caste IS NULL OR caste IN (\'अज्ञात\', \'UNKNOWN\', \'\', \'Unknown\'));');
  const unkCount = parseInt(unkRes.rows[0].count, 10);

  const booths = await client.query('SELECT COUNT(*) FROM "Booth" WHERE "assemblyId" = 23;');
  const bCount = parseInt(booths.rows[0].count, 10);

  console.log({
    voters: vCount,
    booths: bCount,
    families: fCount,
    households: hCount,
    mukhiyas: mCount,
    unknownCaste: unkCount,
    avgPerFamily: fCount > 0 ? (vCount / fCount).toFixed(2) : 0
  });

  await client.end();
}

check().catch(console.error);
