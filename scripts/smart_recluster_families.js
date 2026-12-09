const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function cleanStr(str) {
    if (!str) return '';
    return str
        .toLowerCase()
        .replace(/[\s\.\-_,\/\\()0-9०-९]/g, '')
        .trim();
}

async function run() {
    console.log('[SMART FAMILY RECLUSTERING] Starting intelligent family clustering...');

    // 0. Ensure index on familyId
    try {
        await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_voter_fam_recluster" ON "Voter"("assemblyId", "boothNumber", "houseNumber", "religion", "casteCategory")`);
    } catch (e) {}

    // 1. Fetch voters in chunks by assembly
    const assemblies = await prisma.assembly.findMany({ select: { id: true, number: true, name: true } });

    for (const asm of assemblies) {
        console.log(`\nProcessing Assembly #${asm.number} ${asm.name} (ID: ${asm.id})...`);

        // Use SQL for ultra-fast, robust, fine-grained grouping:
        // Grouping key: assemblyId + boothNumber + clean(village) + clean(houseNumber) + religion + casteCategory + clean(relativeName)
        // This ensures:
        // 1. Hindu and Muslim can NEVER be in the same family.
        // 2. Different caste categories / surnames in generic house numbers (e.g. House 1) are separated.
        // 3. Father/Husband name matching keeps real families together (e.g. wife, son, daughter of Ram Lal are grouped).
        
        console.log('Step 1: Generating intelligent family IDs...');
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "familyId" = 'FAM_' || "assemblyId" || '_B' || COALESCE("boothNumber", 0) || '_' || 
                LOWER(REPLACE(REPLACE(COALESCE("village", 'v'), ' ', ''), '.', '')) || '_H' || 
                LOWER(REPLACE(REPLACE(REPLACE(COALESCE("houseNumber", '0'), ' ', ''), '-', ''), '/', '')) || '_' ||
                COALESCE("religion", 'Unk') || '_' ||
                COALESCE("casteCategory", 'Gen') || '_' ||
                LOWER(REPLACE(REPLACE(REPLACE(COALESCE("relativeName", "relativeNameHi", "relativeNameEn", 'x'), ' ', ''), '.', ''), '-', ''))
            WHERE "assemblyId" = ${asm.id}
        `);

        console.log('Step 2: Recalculating familySize for all voters...');
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "familySize" = (
                SELECT COUNT(*) 
                FROM "Voter" v2 
                WHERE v2."familyId" = "Voter"."familyId"
            )
            WHERE "assemblyId" = ${asm.id}
        `);

        console.log('Step 3: Assigning family head (isHead = 1 for oldest member in each family)...');
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter" 
            SET "isHead" = 0 
            WHERE "assemblyId" = ${asm.id}
        `);

        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "isHead" = 1
            WHERE "assemblyId" = ${asm.id} AND id IN (
                SELECT MIN(v.id)
                FROM "Voter" v
                INNER JOIN (
                    SELECT "familyId", MAX(COALESCE(age, 0)) as max_age
                    FROM "Voter"
                    WHERE "assemblyId" = ${asm.id} AND "familyId" IS NOT NULL AND "familyId" != ''
                    GROUP BY "familyId"
                ) fmax ON v."familyId" = fmax."familyId" AND COALESCE(v.age, 0) = fmax.max_age
                WHERE v."assemblyId" = ${asm.id}
                GROUP BY v."familyId"
            )
        `);

        // Check stats
        const stats = await prisma.$queryRawUnsafe(`
            SELECT 
                COUNT(DISTINCT "familyId") as total_families,
                AVG("familySize") as avg_family_size,
                MAX("familySize") as max_family_size,
                COUNT(*) as total_voters
            FROM "Voter"
            WHERE "assemblyId" = ${asm.id}
        `);
        console.log(`Assembly #${asm.number} Stats:`, stats);

        const sample = await prisma.$queryRawUnsafe(`
            SELECT "familyId", "houseNumber", "village", "boothNumber", "religion", "casteCategory", "familySize"
            FROM "Voter"
            WHERE "assemblyId" = ${asm.id}
            ORDER BY "familySize" DESC
            LIMIT 5
        `);
        console.log(`Top 5 largest family sizes in Assembly #${asm.number}:`, sample);
    }

    console.log('\n[SUCCESS] Smart family reclustering completed successfully!');
}

run()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
