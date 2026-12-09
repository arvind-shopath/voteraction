const { Client } = require('pg');
require('dotenv').config();

const STATE_PREFIX_MAP = {
  'Uttar Pradesh': 'up',
  'उत्तर प्रदेश': 'up',
  'Bihar': 'bh',
  'बिहार': 'bh',
  'Madhya Pradesh': 'mp',
  'मध्य प्रदेश': 'mp',
  'Rajasthan': 'rj',
  'राजस्थान': 'rj',
  'Delhi': 'dl',
  'दिल्ली': 'dl',
  'Maharashtra': 'mh',
  'महाराष्ट्र': 'mh'
};

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  console.log('🔄 1. Ensuring code column exists in Assembly table...');
  await client.query('ALTER TABLE "Assembly" ADD COLUMN IF NOT EXISTS "code" TEXT;');
  await client.query('ALTER TABLE "Assembly" DROP CONSTRAINT IF EXISTS "Assembly_number_key";');

  console.log('🔄 2. Assigning smart codes...');
  const res = await client.query('SELECT id, number, name, state FROM "Assembly" ORDER BY id ASC;');

  for (const a of res.rows) {
    const stateName = a.state || 'Uttar Pradesh';
    const stateCode = STATE_PREFIX_MAP[stateName] || 'up';
    const smartCode = `${stateCode}-ac-${a.number}`.toLowerCase();

    await client.query('UPDATE "Assembly" SET code = $1 WHERE id = $2;', [smartCode, a.id]);
    console.log(`  ✓ [ID ${a.id}] ${a.name} (#${a.number}) ➡️ ${smartCode}`);
  }

  console.log('🔄 3. Adding unique indexes...');
  await client.query('CREATE UNIQUE INDEX IF NOT EXISTS "Assembly_code_key" ON "Assembly" ("code");');
  await client.query('CREATE UNIQUE INDEX IF NOT EXISTS "Assembly_state_number_key" ON "Assembly" ("state", "number");');

  const check = await client.query('SELECT id, code, number, name, state FROM "Assembly" ORDER BY id ASC;');
  console.log('\n🎉 SMART ASSEMBLY CODES UPDATED:\n');
  console.table(check.rows);

  await client.end();
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
