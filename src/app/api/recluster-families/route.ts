import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        console.log('[INTELLIGENT RECLUSTER] Starting precise family clustering across all assemblies...');

        // Set SQLite pragmas for high speed & lock avoidance
        try {
            await prisma.$queryRawUnsafe(`PRAGMA journal_mode = WAL;`);
            await prisma.$executeRawUnsafe(`PRAGMA busy_timeout = 60000;`);
            await prisma.$executeRawUnsafe(`PRAGMA synchronous = NORMAL;`);
        } catch (pe) {}

        // 0. Ensure Index on familyId and boothNumber
        await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_voter_familyId" ON "Voter"("familyId")`);
        await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_voter_booth_house" ON "Voter"("assemblyId", "boothNumber", "houseNumber")`);

        // 1. Pass 1: Valid Houses (houseNumber NOT in '0', '', '-', ' ', 'null', 'NA')
        // Group by: assemblyId + boothNumber + village + houseNumber + religion + caste
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "familyId" = 'FAM_' || "assemblyId" || '_B' || COALESCE("boothNumber", 0) || '_H' || 
                LOWER(REPLACE(REPLACE(REPLACE(COALESCE("houseNumber", 'H1'), ' ', ''), '/', '_'), '-', '_')) || '_' ||
                LOWER(REPLACE(COALESCE("religion", 'H'), ' ', '')) || '_' ||
                LOWER(REPLACE(COALESCE("caste", 'GEN'), ' ', '')) || '_' ||
                LOWER(REPLACE(COALESCE("surname", 'S'), ' ', ''))
            WHERE "houseNumber" IS NOT NULL 
              AND "houseNumber" != '' 
              AND "houseNumber" != '0' 
              AND "houseNumber" != '-' 
              AND "houseNumber" != 'NA'
              AND "houseNumber" != 'null';
        `);

        // 2. Pass 2: Missing / Zero Houses (houseNumber = '0' / blank)
        // STRICT RULE: If houseNumber is '0', group ONLY if they have the exact same relativeName AND caste AND religion in that booth!
        // If relativeName is empty/null, assign individual family to avoid grouping strangers!
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "familyId" = CASE 
                WHEN "relativeName" IS NOT NULL AND TRIM("relativeName") != '' AND TRIM("relativeName") != 'NA' AND TRIM("relativeName") != '0'
                THEN 'FAM_' || "assemblyId" || '_B' || COALESCE("boothNumber", 0) || '_REL_' || 
                     LOWER(REPLACE(COALESCE("religion", 'H'), ' ', '')) || '_' ||
                     LOWER(REPLACE(COALESCE("caste", 'GEN'), ' ', '')) || '_' ||
                     LOWER(REPLACE(REPLACE(TRIM("relativeName"), ' ', ''), '.', ''))
                ELSE 'FAM_' || "assemblyId" || '_B' || COALESCE("boothNumber", 0) || '_INDIV_' || id
            END
            WHERE "houseNumber" IS NULL 
               OR "houseNumber" = '' 
               OR "houseNumber" = '0' 
               OR "houseNumber" = '-' 
               OR "houseNumber" = 'NA'
               OR "houseNumber" = 'null';
        `);

        // 3. Pass 3: Calculate accurate familySize for all voters
        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "familySize" = (
                SELECT COUNT(*) FROM "Voter" v2 WHERE v2."familyId" = "Voter"."familyId"
            )
            WHERE "familyId" IS NOT NULL AND "familyId" != '';
        `);

        // 4. Pass 4: Designate exactly 1 Head of Family (isHead = 1 for oldest male or oldest member)
        await prisma.$executeRawUnsafe(`UPDATE "Voter" SET "isHead" = 0 WHERE "familyId" IS NOT NULL AND "familyId" != ''`);

        await prisma.$executeRawUnsafe(`
            UPDATE "Voter"
            SET "isHead" = 1
            WHERE id IN (
                SELECT MIN(v.id)
                FROM "Voter" v
                INNER JOIN (
                    SELECT "familyId", MAX(age) as max_age
                    FROM "Voter"
                    WHERE "familyId" IS NOT NULL AND "familyId" != ''
                    GROUP BY "familyId"
                ) fmax ON v."familyId" = fmax."familyId" AND v.age = fmax.max_age
                GROUP BY v."familyId"
            )
        `);

        // Check top family sizes after recluster
        const topFamiliesRaw = await prisma.$queryRaw`
            SELECT "familyId", "village", "houseNumber", "caste", COUNT(*) as member_count
            FROM "Voter"
            WHERE "familyId" IS NOT NULL AND "familyId" != ''
            GROUP BY "familyId"
            ORDER BY member_count DESC
            LIMIT 15
        ` as any[];

        const topFamilies = topFamiliesRaw.map(f => ({
            ...f,
            member_count: Number(f.member_count)
        }));

        console.log('[INTELLIGENT RECLUSTER] ✅ Recluster complete. Top families:', topFamilies);

        return NextResponse.json({
            success: true,
            message: `Intelligent family re-clustering completed successfully! All families categorized by Booth, House No, Religion, Caste, and Relative Name.`,
            topFamilies
        });
    } catch (e: any) {
        console.error('[RECLUSTER ERROR]:', e);
        return NextResponse.json({ error: String(e?.stack || e?.message || e) }, { status: 500 });
    }
}
