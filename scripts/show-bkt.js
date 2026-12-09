const { Client } = require("pg");
require("dotenv").config();

async function check() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const res = await client.query('SELECT id, name, "casteEquation", "importantCastes" FROM "Assembly" WHERE id = 23;');
  console.log(res.rows[0]);
  await client.end();
}
check().catch(console.error);
