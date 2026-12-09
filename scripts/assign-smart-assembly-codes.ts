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
  console.log('🔄 1. Adding code column to Assembly table via raw SQL if not exists...');
  const db = prisma as any;
  
  await db.$executeRawUnsafe(`ALTER TABLE "Assembly" ADD COLUMN IF NOT EXISTS "code" TEXT;`);
  await db.$executeRawUnsafe(`ALTER TABLE "Assembly" DROP CONSTRAINT IF EXISTS "Assembly_number_key";`);

  console.log('🔄 2. Generating smart codes for all assemblies...');
  const assemblies = await db.assembly.findMany({ orderBy: { id: 'asc' } });

  for (const a of assemblies) {
    const stateName = a.state || 'Uttar Pradesh';
    const stateCode = STATE_PREFIX_MAP[stateName] || 'up';
    const smartCode = `${stateCode}-ac-${a.number}`.toLowerCase();

    await db.assembly.update({
      where: { id: a.id },
      data: { code: smartCode }
    });

    console.log(`  ✓ [ID ${a.id}] ${a.name} (AC #${a.number}, ${stateName}) ➡️ CODE: ${smartCode}`);
  }

  console.log('🔄 3. Adding unique constraints on code and state+number...');
  await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Assembly_code_key" ON "Assembly" ("code");`);
  await db.$executeRawUnsafe(`CREATE UNIQUE INDEX IF NOT EXISTS "Assembly_state_number_key" ON "Assembly" ("state", "number");`);

  console.log('\n🎉 SMART ASSEMBLY CODES ASSIGNED SUCCESSFULLY!\n');
  const updated = await db.assembly.findMany({ select: { id: true, code: true, number: true, name: true, state: true } });
  console.table(updated);

  await db.$disconnect();
}

main().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
