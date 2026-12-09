import { prisma } from '../src/lib/prisma';
import { syncAssemblyHouseholds } from '../src/lib/household-sync';

const db = prisma as any;

export async function reclusterAssembly(assemblyId: number) {
    const assembly = await db.assembly.findUnique({
        where: { id: assemblyId },
        select: { id: true, number: true, nameEnglish: true, nameHindi: true }
    });

    if (!assembly) {
        console.log(`[RECLUSTER] Assembly ID ${assemblyId} not found.`);
        return;
    }

    const name = `${assembly.nameHindi || ''} (${assembly.nameEnglish || ''})`.trim();
    console.log(`\n================================================================================`);
    console.log(`[RECLUSTER] 🚀 Re-clustering Assembly ID ${assemblyId} - #${assembly.number} ${name}`);
    console.log(`================================================================================`);

    const voterCount = await db.voter.count({ where: { assemblyId } });
    if (voterCount === 0) {
        console.log(`[RECLUSTER] No voters found in Assembly ID ${assemblyId}. Skipping.`);
        return;
    }
    console.log(`[RECLUSTER] Total Voters: ${voterCount.toLocaleString()}`);

    // STEP 1: Normalize House Numbers (Strip OCR noise & leading zeros)
    console.log(`[RECLUSTER] 1/4 Normalizing house numbers...`);
    await db.$executeRawUnsafe(`
        UPDATE "Voter"
        SET "houseNumber" = CASE 
          WHEN "houseNumber" IN ('0', '0॥', '००', '-', '--', 'NA', 'null', '', ' ') OR "houseNumber" IS NULL THEN '0'
          WHEN TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_-]', '', 'g')) ~ '^[0-9]+$' THEN
            COALESCE(NULLIF(TRIM(LEADING '0' FROM TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_-]', '', 'g'))), ''), '0')
          ELSE TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_-]', '', 'g'))
        END
        WHERE "assemblyId" = ${assemblyId};
    `);

    // STEP 2: Smart Family Clustering
    console.log(`[RECLUSTER] 2/4 Assigning smart family clusters...`);
    await db.$executeRawUnsafe(`
        UPDATE "Voter"
        SET "familyId" = CASE
          -- Valid House Number (> 1 and not generic):
          WHEN "houseNumber" NOT IN ('0', '1', '', '-', '00', 'NA', 'null') AND "houseNumber" IS NOT NULL THEN
            'FAM_' || "assemblyId" || '_B' || "boothNumber" || '_H' || "houseNumber"

          -- Rural Generic House Number ('0', '1'): Group by booth + Relative Name Root
          ELSE
            'FAM_' || "assemblyId" || '_B' || "boothNumber" || '_R_' || 
            COALESCE(NULLIF(TRIM(SPLIT_PART(COALESCE("relativeName", ''), ' ', 1)), ''), 'ROOT')
        END
        WHERE "assemblyId" = ${assemblyId};
    `);

    // STEP 3: Update familySize & isHead
    console.log(`[RECLUSTER] 3/4 Calculating family sizes...`);
    await db.$executeRawUnsafe(`
        WITH fam_stats AS (
            SELECT "familyId", COUNT(*) as cnt
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId}
            GROUP BY "familyId"
        )
        UPDATE "Voter" v
        SET "familySize" = fs.cnt
        FROM fam_stats fs
        WHERE v."assemblyId" = ${assemblyId} AND v."familyId" = fs."familyId";
    `);

    // STEP 4: Household Sync & Head of Family Assignment
    console.log(`[RECLUSTER] 4/4 Synchronizing Households & Head of Family...`);
    const syncRes = await syncAssemblyHouseholds(assemblyId);

    // STEP 5: Update Assembly totals
    const finalBooths = await db.booth.count({ where: { assemblyId } });
    await db.assembly.update({
        where: { id: assemblyId },
        data: {
            totalVoters: voterCount,
            totalBooths: finalBooths
        }
    });

    // Final audit
    const famCountRes = await db.$queryRawUnsafe(`
        SELECT COUNT(DISTINCT "familyId") as count
        FROM "Voter"
        WHERE "assemblyId" = ${assemblyId} AND "familyId" IS NOT NULL AND "familyId" != '';
    `);
    const finalFamCount = Number(famCountRes[0]?.count || 0);
    const finalHHCount = await db.household.count({ where: { assemblyId } });
    const avgVotersPerFam = finalFamCount > 0 ? (voterCount / finalFamCount).toFixed(2) : '0';

    console.log(`[RECLUSTER] ✅ Finished Assembly ${assemblyId}:`);
    console.log(`            - Voters:     ${voterCount.toLocaleString()}`);
    console.log(`            - Families:   ${finalFamCount.toLocaleString()}`);
    console.log(`            - Households: ${finalHHCount.toLocaleString()}`);
    console.log(`            - Avg/Family: ${avgVotersPerFam} voters/family\n`);
}

async function main() {
    const target = process.argv[2];
    if (!target) {
        console.log('Usage: npx tsx scripts/run-smart-clustering.ts <assemblyId | all>');
        process.exit(1);
    }

    if (target === 'all') {
        const assemblies = await db.assembly.findMany({
            where: {
                voters: { some: {} }
            },
            select: { id: true },
            orderBy: { id: 'asc' }
        });

        console.log(`Found ${assemblies.length} active assemblies to recluster:`, assemblies.map((a: any) => a.id));
        for (const a of assemblies) {
            await reclusterAssembly(a.id);
        }
    } else {
        const assemblyId = parseInt(target, 10);
        if (isNaN(assemblyId)) {
            console.error('Invalid assemblyId:', target);
            process.exit(1);
        }
        await reclusterAssembly(assemblyId);
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
