import { prisma } from '../src/lib/prisma';

const db = prisma as any;

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// Known Assembly Centroids
const ASSEMBLY_CENTROIDS: Record<number, { lat: number; lng: number; radiusKm: number }> = {
    14: { lat: 25.582, lng: 83.578, radiusKm: 12 }, // 375 गाजीपुर सदर
    16: { lat: 26.815, lng: 80.950, radiusKm: 9 },  // 175 लखनऊ कैंट
    17: { lat: 26.850, lng: 80.940, radiusKm: 7 },  // 174 लखनऊ मध्य
    18: { lat: 26.980, lng: 84.580, radiusKm: 18 }, // 9 सिकटा
    19: { lat: 26.7500, lng: 80.8700, radiusKm: 12 }, // 170 सरोजनी नगर
    20: { lat: 26.8700, lng: 80.8900, radiusKm: 10 }, // 171 लखनऊ पश्चिम
    21: { lat: 26.3500, lng: 80.6000, radiusKm: 16 }, // 166 भगवंतनगर
    22: { lat: 26.9200, lng: 80.7100, radiusKm: 14 }, // 168 मलिहाबाद
    26: { lat: 26.6800, lng: 80.9800, radiusKm: 15 }, // 176 मोहनलालगंज
    28: { lat: 27.7126, lng: 80.9004, radiusKm: 15 }, // 148 लहरपुर
    29: { lat: 26.9038, lng: 80.2078, radiusKm: 15 }, // 162 बांगरमऊ
};

function getCentroid(assemblyId: number) {
    return ASSEMBLY_CENTROIDS[assemblyId] || { lat: 26.8467, lng: 80.9462, radiusKm: 10 };
}

export async function processAssemblyGently(assemblyId: number) {
    const assembly = await db.assembly.findUnique({
        where: { id: assemblyId },
        select: { id: true, number: true, nameEnglish: true, nameHindi: true }
    });

    if (!assembly) {
        console.log(`[GENTLE] Assembly ID ${assemblyId} not found.`);
        return;
    }

    const name = `${assembly.nameHindi || ''} (${assembly.nameEnglish || ''})`.trim();
    console.log(`\n================================================================================`);
    console.log(`[GENTLE] 🌿 Safe Low-RAM Processing: Assembly ID ${assemblyId} - #${assembly.number} ${name}`);
    console.log(`================================================================================`);

    // 1. Fetch all distinct booth numbers for this assembly
    const boothsRaw: { boothNumber: number }[] = await db.$queryRawUnsafe(`
        SELECT DISTINCT "boothNumber" 
        FROM "Voter" 
        WHERE "assemblyId" = ${assemblyId} AND "boothNumber" IS NOT NULL
        ORDER BY "boothNumber" ASC;
    `);

    const boothNumbers = boothsRaw.map(b => Number(b.boothNumber));
    const totalBooths = boothNumbers.length;
    const totalVoters = await db.voter.count({ where: { assemblyId } });

    console.log(`[GENTLE] Total Voters: ${totalVoters.toLocaleString()} across ${totalBooths} booths.`);
    console.log(`[GENTLE] Processing booth-by-booth (low memory, zero laptop freeze)...`);

    const centroid = getCentroid(assemblyId);

    const reset = process.argv.includes('--reset');
    if (reset) {
        console.log(`[GENTLE] Resetting old households for Assembly ${assemblyId}...`);
        await db.$executeRawUnsafe(`DELETE FROM "HouseholdVisit" WHERE "householdId" IN (SELECT id FROM "Household" WHERE "assemblyId" = ${assemblyId})`);
        await db.$executeRawUnsafe(`UPDATE "Voter" SET "householdId" = NULL WHERE "assemblyId" = ${assemblyId}`);
        await db.$executeRawUnsafe(`DELETE FROM "Household" WHERE "assemblyId" = ${assemblyId}`);
    } else {
        console.log(`[GENTLE] Resuming / appending households for Assembly ${assemblyId} (use --reset to start fresh)...`);
    }

    let totalFamiliesCreated = 0;
    let totalHouseholdsCreated = 0;
    const startTime = Date.now();

    for (let i = 0; i < totalBooths; i++) {
        const bNum = boothNumbers[i];

        // Check if booth already processed
        if (!reset) {
            const existingHh: any[] = await db.$queryRawUnsafe(`SELECT count(*) as count FROM "Household" WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum}`);
            if (Number(existingHh[0]?.count) > 0) {
                totalFamiliesCreated += Number(existingHh[0].count);
                continue;
            }
        }

        let attempts = 0;
        let success = false;
        while (!success && attempts < 4) {
            attempts++;
            try {
                // Step A: Normalize houseNumber & Assign familyId for this booth only (fast micro-batch)
                await db.$executeRawUnsafe(`
            UPDATE "Voter"
            SET 
              "houseNumber" = CASE 
                WHEN "houseNumber" IN ('0', '0॥', '००', '-', '--', 'NA', 'null', '', ' ') OR "houseNumber" IS NULL THEN '0'
                WHEN TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_\\u0900-\\u097F-]', '', 'g')) ~ '^[0-9]+$' THEN
                  COALESCE(NULLIF(TRIM(LEADING '0' FROM TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_\\u0900-\\u097F-]', '', 'g'))), ''), '0')
                ELSE TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_\\u0900-\\u097F-]', '', 'g'))
              END,
              "familyId" = CASE
                WHEN "houseNumber" NOT IN ('0', '1', '', '-', '00', 'NA', 'null') AND "houseNumber" IS NOT NULL THEN
                  'FAM_' || "assemblyId" || '_B' || "boothNumber" || '_H' || 
                  COALESCE(NULLIF(TRIM(LEADING '0' FROM TRIM(REGEXP_REPLACE("houseNumber", '[^0-9a-zA-Z/_\\u0900-\\u097F-]', '', 'g'))), ''), '0')
                ELSE
                  'FAM_' || "assemblyId" || '_B' || "boothNumber" || '_R_' || 
                  COALESCE(NULLIF(TRIM(SPLIT_PART(COALESCE("relativeName", ''), ' ', 1)), ''), 'ROOT')
              END
            WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum};
        `);

        // Step B: Calculate familySize for this booth
        await db.$executeRawUnsafe(`
            WITH fam_stats AS (
                SELECT "familyId", COUNT(*) as cnt
                FROM "Voter"
                WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum}
                GROUP BY "familyId"
            )
            UPDATE "Voter" v
            SET "familySize" = fs.cnt
            FROM fam_stats fs
            WHERE v."assemblyId" = ${assemblyId} AND v."boothNumber" = ${bNum} AND v."familyId" = fs."familyId";
        `);

        // Step C: Extract distinct family clusters for this booth
        const families: any[] = await db.$queryRawUnsafe(`
            SELECT 
                "familyId",
                COALESCE(MAX(NULLIF("village", '')), MAX(NULLIF("villageHi", '')), 'ग्राम') as village,
                COALESCE(MAX(NULLIF("houseNumber", '0')), '0') as "houseNumber"
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum} AND "familyId" IS NOT NULL
            GROUP BY "familyId";
        `);

        totalFamiliesCreated += families.length;

        if (families.length > 0) {
            // Booth coordinates
            const angle = (bNum * 137.5 * Math.PI) / 180;
            const radiusFraction = Math.sqrt(bNum / (totalBooths || 100));
            const radiusDeg = (0.01 + radiusFraction * (centroid.radiusKm * 0.009));
            const baseLat = centroid.lat + (radiusDeg * Math.sin(angle) * 0.75);
            const baseLng = centroid.lng + (radiusDeg * Math.cos(angle));

            const usedHouseKeys = new Set<string>();
            const now = new Date().toISOString();
            const values = families.map((f, fIdx) => {
                const hCode = `H_${f.familyId}`;
                const rawH = String(f.houseNumber || '0').trim();
                const safeVillage = String(f.village || 'ग्राम').replace(/'/g, "''");

                let candidateHouse = (rawH === '0' || rawH === '' || rawH === '-') ? `0/${fIdx + 1}` : rawH;
                let finalHouse = candidateHouse;
                let sub = 1;
                while (usedHouseKeys.has(`${safeVillage}__${finalHouse}`)) {
                    sub++;
                    finalHouse = `${candidateHouse}/${sub}`;
                }
                usedHouseKeys.add(`${safeVillage}__${finalHouse}`);

                const safeHouse = finalHouse.replace(/'/g, "''");
                const safeCode = hCode.replace(/'/g, "''");

                // Micro jitter
                const jAngle = (fIdx * 37) % 360 * (Math.PI / 180);
                const jDist = 0.0003 + ((fIdx % 20) / 20) * 0.0015;
                const hLat = parseFloat((baseLat + jDist * Math.sin(jAngle)).toFixed(6));
                const hLng = parseFloat((baseLng + jDist * Math.cos(jAngle)).toFixed(6));

                return `(${assemblyId}, '${safeCode}', ${bNum}, '${safeVillage}', '${safeHouse}', ${hLat}, ${hLng}, 'Approximate', '${now}', '${now}')`;
            }).join(',');

            // Clean booth households before insert to prevent stale collisions
            await db.$executeRawUnsafe(`DELETE FROM "Household" WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum};`);

            // Insert Households for this booth
            await db.$executeRawUnsafe(`
                INSERT INTO "Household" ("assemblyId", "householdCode", "boothNumber", "village", "houseNumber", "latitude", "longitude", "locationStatus", "createdAt", "updatedAt")
                VALUES ${values};
            `);

            // Link voters to Household
            await db.$executeRawUnsafe(`
                UPDATE "Voter" v
                SET "householdId" = h.id
                FROM "Household" h
                WHERE h."assemblyId" = ${assemblyId}
                  AND h."boothNumber" = ${bNum}
                  AND v."assemblyId" = ${assemblyId}
                  AND v."boothNumber" = ${bNum}
                  AND h."householdCode" = 'H_' || v."familyId";
            `);

            // Mark eldest as head of family for this booth
            await db.$executeRawUnsafe(`
                UPDATE "Voter" SET "isHead" = FALSE WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum};
            `);
            await db.$executeRawUnsafe(`
                UPDATE "Voter"
                SET "isHead" = TRUE
                WHERE id IN (
                    SELECT DISTINCT ON ("householdId") id
                    FROM "Voter"
                    WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${bNum} AND "householdId" IS NOT NULL
                    ORDER BY "householdId", age DESC, id ASC
                );
            `);
        }

        success = true;
    } catch (err: any) {
                if (attempts >= 4) throw err;
                console.log(`[RETRY] Booth ${bNum} lock/error (attempt ${attempts}), retrying in 2s...`);
                await sleep(2000);
            }
        }

        // Periodic progress log & micro-sleep for laptop health
        if ((i + 1) % 25 === 0 || i === totalBooths - 1) {
            const pct = Math.round(((i + 1) / totalBooths) * 100);
            const elapsedSec = Math.round((Date.now() - startTime) / 1000);
            console.log(`[GENTLE] [${pct}%] Processed ${i + 1}/${totalBooths} booths (${elapsedSec}s elapsed) | Families: ${totalFamiliesCreated.toLocaleString()}`);
        }

        // 15ms micro-pause to release event loop, keep CPU cool and RAM free
        await sleep(15);
    }

    // Step D: Update Assembly total stats
    await db.assembly.update({
        where: { id: assemblyId },
        data: {
            totalVoters,
            totalBooths
        }
    });

    const finalHHCount = await db.household.count({ where: { assemblyId } });
    const finalMukhiyaCount = await db.voter.count({ where: { assemblyId, isHead: true } });
    const avg = totalFamiliesCreated > 0 ? (totalVoters / totalFamiliesCreated).toFixed(2) : '0';
    console.log(`\n[GENTLE] 🎉 Assembly ${assemblyId} Complete:`);
    console.log(`         - Voters:     ${totalVoters.toLocaleString()}`);
    console.log(`         - Families:   ${totalFamiliesCreated.toLocaleString()}`);
    console.log(`         - Households: ${finalHHCount.toLocaleString()}`);
    console.log(`         - Mukhiya:    ${finalMukhiyaCount.toLocaleString()}`);
    console.log(`         - Avg/Family: ${avg} voters per family\n`);
}

async function main() {
    const target = process.argv[2];
    if (!target) {
        console.log('Usage: npx tsx scripts/gentle-recluster.ts <assemblyId | all>');
        process.exit(1);
    }

    if (target === 'all' || target === 'remaining') {
        const assemblies = await db.assembly.findMany({
            where: {
                voters: { some: {} }
            },
            select: { id: true, number: true, nameHindi: true },
            orderBy: { id: 'asc' }
        });

        // Filter out already completed assemblies (18 and 14) if targeting remaining
        const toProcess = target === 'remaining' ? assemblies.filter((a: any) => a.id !== 18 && a.id !== 14) : assemblies;

        console.log(`Found ${toProcess.length} assemblies to process gently:`, toProcess.map((a: any) => `#${a.number} ${a.nameHindi} (ID ${a.id})`).join(', '));
        for (const a of toProcess) {
            await processAssemblyGently(a.id);
            // 3 second pause between assemblies for cooling
            await sleep(3000);
        }
    } else {
        const assemblyId = parseInt(target, 10);
        await processAssemblyGently(assemblyId);
    }
}

if (process.argv[1]?.includes('gentle-recluster')) {
    main().catch(console.error).finally(() => prisma.$disconnect());
}
