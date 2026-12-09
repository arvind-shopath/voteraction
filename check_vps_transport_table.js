const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- CHECKING BOOTH TRANSPORT TABLE ---');
    const cols = await prisma.$queryRawUnsafe(`
        SELECT column_name, data_type 
        FROM information_schema.columns 
        WHERE table_name = 'BoothTransport';
    `);
    console.log('Existing columns:', cols);

    // Add any missing columns
    const colNames = cols.map(c => c.column_name);

    if (!colNames.includes('pollingStationName')) {
        console.log('Adding column pollingStationName...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "pollingStationName" TEXT;`);
    }
    if (!colNames.includes('boothNumbers')) {
        console.log('Adding column boothNumbers...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "boothNumbers" TEXT;`);
    }
    if (colNames.includes('driverPhone')) {
        console.log('Dropping NOT NULL on legacy driverPhone...');
        try {
            await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ALTER COLUMN "driverPhone" DROP NOT NULL;`);
        } catch (e) {
            console.error('Error altering driverPhone:', e.message);
        }
    }
    if (!colNames.includes('driverName')) {
        console.log('Adding column driverName...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "driverName" TEXT;`);
    }
    if (!colNames.includes('vehicleType')) {
        console.log('Adding column vehicleType...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "vehicleType" TEXT;`);
    }
    if (!colNames.includes('vehicleNumber')) {
        console.log('Adding column vehicleNumber...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "vehicleNumber" TEXT;`);
    }
    if (!colNames.includes('capacity')) {
        console.log('Adding column capacity...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "capacity" INTEGER DEFAULT 4;`);
    }
    if (!colNames.includes('status')) {
        console.log('Adding column status...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "status" TEXT DEFAULT 'ACTIVE';`);
    }
    if (!colNames.includes('notes')) {
        console.log('Adding column notes...');
        await prisma.$executeRawUnsafe(`ALTER TABLE "BoothTransport" ADD COLUMN "notes" TEXT;`);
    }

    console.log('Columns verified and updated.');

    // Now copy local demo records if none exist
    const count = await prisma.boothTransport.count();
    console.log('Current count on VPS:', count);
}

main().catch(console.error).finally(() => process.exit(0));
