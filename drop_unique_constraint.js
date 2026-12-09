const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const indexes = await prisma.$queryRawUnsafe(`
        SELECT indexname, indexdef 
        FROM pg_indexes 
        WHERE tablename = 'BoothTransport';
    `);
    console.log('Indexes on BoothTransport:', indexes);

    for (const idx of indexes) {
        if (idx.indexdef.includes('UNIQUE') && !idx.indexname.endsWith('_pkey')) {
            console.log('Dropping unique index:', idx.indexname);
            await prisma.$executeRawUnsafe(`DROP INDEX IF EXISTS "${idx.indexname}" CASCADE;`);
        }
    }
}

main().finally(() => process.exit(0));
