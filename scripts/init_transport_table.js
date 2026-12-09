const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Creating BoothTransport Table ---');
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "BoothTransport" (
            "id" SERIAL PRIMARY KEY,
            "assemblyId" INTEGER NOT NULL,
            "boothNumber" INTEGER NOT NULL,
            "vehicleType" TEXT NOT NULL,
            "vehicleNumber" TEXT,
            "driverName" TEXT NOT NULL,
            "driverMobile" TEXT NOT NULL,
            "capacity" INTEGER DEFAULT 4,
            "status" TEXT NOT NULL DEFAULT 'ACTIVE',
            "notes" TEXT,
            "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "BoothTransport_assemblyId_idx" ON "BoothTransport"("assemblyId");
    `);

    await prisma.$executeRawUnsafe(`
        CREATE INDEX IF NOT EXISTS "BoothTransport_boothNumber_idx" ON "BoothTransport"("boothNumber");
    `);

    console.log('Table BoothTransport and indexes created successfully!');

    // Seed sample transport allocations for demo assembly 32 / 999
    const assembly = await prisma.assembly.findFirst({
        where: { OR: [{ number: 999 }, { id: 32 }] }
    });

    if (assembly) {
        const count = await prisma.$queryRawUnsafe(`SELECT count(*)::int as cnt FROM "BoothTransport" WHERE "assemblyId" = ${assembly.id}`);
        if (count && count[0] && count[0].cnt === 0) {
            console.log('Seeding initial demo transports for Booths 1, 2, 3...');
            const sampleTransports = [
                { boothNumber: 1, vehicleType: 'ऑटो रिक्शा', vehicleNumber: 'UP35 T 2041', driverName: 'सुरेश कुमार पाल', driverMobile: '9876543210', capacity: 4, notes: 'बूथ 1 के वृद्ध व महिला मतदाताओं हेतु' },
                { boothNumber: 2, vehicleType: 'ई-रिक्शा', vehicleNumber: 'UP35 ER 1024', driverName: 'रमेश चंद्र यादव', driverMobile: '9876543211', capacity: 5, notes: 'गांव से पोलिंग स्टेशन तक फेरे' },
                { boothNumber: 3, vehicleType: 'बोलेरो / जीप', vehicleNumber: 'UP35 J 9901', driverName: 'दिनेश कुमार शर्मा', driverMobile: '9876543212', capacity: 7, notes: 'दूरस्थ मोहल्लों से मतदाताओं को लाने हेतु' },
            ];

            for (const t of sampleTransports) {
                await prisma.$executeRawUnsafe(`
                    INSERT INTO "BoothTransport" ("assemblyId", "boothNumber", "vehicleType", "vehicleNumber", "driverName", "driverMobile", "capacity", "status", "notes")
                    VALUES (${assembly.id}, ${t.boothNumber}, '${t.vehicleType}', '${t.vehicleNumber}', '${t.driverName}', '${t.driverMobile}', ${t.capacity}, 'ACTIVE', '${t.notes}')
                `);
            }
            console.log('Demo transports seeded!');
        }
    }
}

main()
    .catch(e => { console.error('Error:', e); process.exit(1); })
    .finally(() => prisma.$disconnect());
