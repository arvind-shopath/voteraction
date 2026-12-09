const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  await prisma.$executeRawUnsafe(`SELECT pg_terminate_backend(33332);`);
  const res = await prisma.$queryRawUnsafe(`
    SELECT pid, (now() - query_start)::text as duration, wait_event_type, wait_event, state, SUBSTRING(query, 1, 80) as q 
    FROM pg_stat_activity 
    WHERE state != 'idle' AND pid != pg_backend_pid();
  `);
  console.log(res);
}

run().catch(console.error).finally(() => prisma.$disconnect());
