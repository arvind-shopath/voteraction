const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const cols = await prisma.$queryRawUnsafe(
        "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'BoothTransport';"
    );
    console.log('Columns:', cols);
    const indexes = await prisma.$queryRawUnsafe(
        "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'BoothTransport';"
    );
    console.log('Indexes:', indexes);
}

main().catch(console.error).finally(() => prisma.$disconnect());
