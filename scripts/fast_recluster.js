const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
    console.log('[FAST SMART FAMILY RECLUSTERING] Starting...');
    const startTime = Date.now();

    // 0. Set busy timeout and WAL mode
    try {
        await prisma.$queryRawUnsafe(`PRAGMA journal_mode = WAL;`);
        await prisma.$queryRawUnsafe(`PRAGMA busy_timeout = 60000;`);
    } catch (e) {}

    // 1. Create index on familyId and grouping fields
    console.log('1. Ensuring indexes...');
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_voter_family_lookup" ON "Voter"("familyId")`);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_voter_asm_booth" ON "Voter"("assemblyId", "boothNumber")`);

    // 2. Intelligent Family ID Generation
    // Grouping strictly by: Assembly + Booth + Village + Cleaned HouseNo + Religion + CasteCategory + Cleaned RelativeName
    console.log('2. Generating intelligent family IDs by Booth + House + Religion + Caste + Relative...');
    await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET "familyId" = 'FAM_' || "assemblyId" || '_B' || COALESCE("boothNumber", 0) || '_' || 
            LOWER(REPLACE(REPLACE(COALESCE("village", 'v'), ' ', ''), '.', '')) || '_H' || 
            LOWER(REPLACE(REPLACE(REPLACE(COALESCE("houseNumber", '0'), ' ', ''), '-', ''), '/', '')) || '_' ||
            COALESCE("religion", 'Unk') || '_' ||
            COALESCE("casteCategory", 'Gen') || '_' ||
            LOWER(REPLACE(REPLACE(REPLACE(COALESCE("relativeName", "relativeNameHi", "relativeNameEn", 'x'), ' ', ''), '.', ''), '-', ''))
    `);

    // 3. Ultra-Fast Family Size Calculation via Temporary Aggregated Table
    console.log('3. Calculating family sizes via temporary index table...');
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "temp_fam_counts"`);
    await prisma.$executeRawUnsafe(`
        CREATE TEMP TABLE "temp_fam_counts" AS
        SELECT "familyId", COUNT(*) as cnt
        FROM "Voter"
        WHERE "familyId" IS NOT NULL AND "familyId" != ''
        GROUP BY "familyId"
    `);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_temp_fam_counts" ON "temp_fam_counts"("familyId")`);

    await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET "familySize" = COALESCE((
            SELECT cnt FROM "temp_fam_counts" WHERE "temp_fam_counts"."familyId" = "Voter"."familyId"
        ), 1)
    `);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "temp_fam_counts"`);

    // 4. Assign Head of Family (isHead = 1 for oldest voter in each family)
    console.log('4. Assigning family heads (Oldest member)...');
    await prisma.$executeRawUnsafe(`UPDATE "Voter" SET "isHead" = 0`);

    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "temp_fam_heads"`);
    await prisma.$executeRawUnsafe(`
        CREATE TEMP TABLE "temp_fam_heads" AS
        SELECT v.id as head_id
        FROM "Voter" v
        INNER JOIN (
            SELECT "familyId", MAX(COALESCE(age, 0)) as max_age
            FROM "Voter"
            WHERE "familyId" IS NOT NULL AND "familyId" != ''
            GROUP BY "familyId"
        ) fmax ON v."familyId" = fmax."familyId" AND COALESCE(v.age, 0) = fmax.max_age
        GROUP BY v."familyId"
    `);
    await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_temp_fam_heads" ON "temp_fam_heads"("head_id")`);

    await prisma.$executeRawUnsafe(`
        UPDATE "Voter"
        SET "isHead" = 1
        WHERE id IN (SELECT head_id FROM "temp_fam_heads")
    `);
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "temp_fam_heads"`);

    // 5. Inspect Results
    const stats = await prisma.$queryRawUnsafe(`
        SELECT 
            "assemblyId",
            COUNT(DISTINCT "familyId") as total_families,
            ROUND(AVG("familySize"), 2) as avg_size,
            MAX("familySize") as max_size,
            COUNT(*) as total_voters
        FROM "Voter"
        GROUP BY "assemblyId"
    `);
    console.log('Results by Assembly:', stats);

    const sample = await prisma.$queryRawUnsafe(`
        SELECT "assemblyId", "boothNumber", "village", "houseNumber", "religion", "casteCategory", "familySize", COUNT(*) as member_count
        FROM "Voter"
        WHERE "assemblyId" = 166 AND "boothNumber" = 5
        GROUP BY "familyId"
        ORDER BY "familySize" DESC
        LIMIT 5
    `);
    console.log('Booth 5 (AC 166) Sample Families:', sample);

    console.log(`[DONE] Finished in ${((Date.now() - startTime) / 1000).toFixed(2)}s`);
}

run()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
