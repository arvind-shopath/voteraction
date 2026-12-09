import { prisma } from '../src/lib/prisma';

const STATE_PREFIX_MAP: Record<string, string> = {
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
  const db = prisma as any;
  console.log('🔄 1. Ensuring code column exists in Assembly table...');
  await db.$executeRawUnsafe(`ALTER TABLE "Assembly" ADD COLUMN IF NOT EXISTS "code" TEXT;`);
  await db.$executeRawUnsafe(`ALTER TABLE "Assembly" DROP CONSTRAINT IF EXISTS "Assembly_number_key";`);

  console.log('🔄 2. Assigning smart codes...');
  const assemblies: any[] = await db.$queryRawUnsafe(`SELECT id, number, name, state FROM "Assembly" ORDER BY id ASC;`);

  for (const a of assemblies) {
    const stateName = a.state || 'Uttar Pradesh';
    const stateCode = STATE_PREFIX_MAP[stateName] || 'up';
    const smartCode = `${stateCode}-ac-${a.number}`.toLowerCase();

    await db.$executeRawUnsafe(`UPDATE "Assembly" SET code = '${smartCode}' WHERE id = ${a.id};`);
    console.log(`  ✓ [ID ${a.id}] ${a.name} (#${a.number}) ➡️ ${smartCode}`);
  }

  console.log('🔄 3. Adding unique indexes...');
  await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Assembly_code_key" ON "Assembly" ("code");`);
  await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Assembly_state_number_key" ON "Assembly" ("state", "number");`);

  const check: any[] = await db.$queryRawUnsafe(`SELECT id, code, number, name, state FROM "Assembly" ORDER BY id ASC;`);
  console.log('\n🎉 SMART ASSEMBLY CODES UPDATED:\n');
  console.table(check);

  await db.$disconnect();
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
