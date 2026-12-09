const { Client } = require("pg");
require("dotenv").config();

async function check() {
  const local = new Client({ connectionString: process.env.DATABASE_URL });
  await local.connect();

  const voters = await local.query('SELECT count(*) FROM "Voter" WHERE "assemblyId" = 26;');
  const fam = await local.query('SELECT count(DISTINCT "familyId") FROM "Voter" WHERE "assemblyId" = 26 AND "familyId" IS NOT NULL;');
  const heads = await local.query('SELECT count(*) FROM "Voter" WHERE "assemblyId" = 26 AND "isHead" = true;');
  const hh = await local.query('SELECT count(*) FROM "Household" WHERE "assemblyId" = 26;');
  const boothsInVoter = await local.query('SELECT count(DISTINCT "boothNumber") FROM "Voter" WHERE "assemblyId" = 26;');
  const boothTable = await local.query('SELECT count(*) FROM "Booth" WHERE "assemblyId" = 26;');

  console.log("=== MOHANLALGANJ (ID 26) STATUS ===");
  console.log("Total Voters:        ", voters.rows[0].count);
  console.log("Booth Table Count:   ", boothTable.rows[0].count);
  console.log("Booths in Voter:     ", boothsInVoter.rows[0].count);
  console.log("Distinct Families:   ", fam.rows[0].count);
  console.log("Family Heads:        ", heads.rows[0].count);
  console.log("Total Households:    ", hh.rows[0].count);

  await local.end();
}

check().catch(console.error);
