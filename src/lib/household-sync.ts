import { prisma } from '@/lib/prisma';

const db = prisma as any;

// Known Assembly Centroids
const ASSEMBLY_CENTROIDS: Record<number, { lat: number; lng: number; radiusKm: number }> = {
    14: { lat: 25.582, lng: 83.578, radiusKm: 12 }, // 375 गाजीपुर सदर
    16: { lat: 26.815, lng: 80.950, radiusKm: 9 },  // 175 लखनऊ कैंट
    17: { lat: 26.850, lng: 80.940, radiusKm: 7 },  // 174 लखनऊ मध्य (लखनऊ सेंट्रल)
    18: { lat: 26.980, lng: 84.580, radiusKm: 18 }, // 9 सिकटा (पश्चिमी चंपारण, बिहार)
    19: { lat: 26.7500, lng: 80.8700, radiusKm: 12 }, // 170 सरोजनी नगर (लखनऊ)
    20: { lat: 26.8700, lng: 80.8900, radiusKm: 10 }, // 171 लखनऊ पश्चिम (लखनऊ)
    22: { lat: 26.9200, lng: 80.7500, radiusKm: 15 }, // 168 मलिहाबाद
    23: { lat: 26.974, lng: 80.932, radiusKm: 15 },  // 169 बक्शी का तालाब (लखनऊ)
    24: { lat: 26.890, lng: 80.940, radiusKm: 10 },  // 172 लखनऊ उत्तर
    25: { lat: 26.885, lng: 80.990, radiusKm: 10 },  // 173 लखनऊ पूर्व
    26: { lat: 26.680, lng: 80.980, radiusKm: 15 },  // 176 मोहनलालगंज
    28: { lat: 27.7126, lng: 80.9004, radiusKm: 15 }, // 148 लहरपुर (सीतापुर)
    29: { lat: 26.9038, lng: 80.2078, radiusKm: 15 }, // 162 बांगरमऊ (उन्नाव)
    31: { lat: 26.7800, lng: 80.6800, radiusKm: 15 }, // 164 मोहान (उन्नाव)
    164: { lat: 26.7800, lng: 80.6800, radiusKm: 15 }, // 164 मोहान (उन्नाव)
};

/**
 * 📍 Determines assembly geographic anchor
 */
export function getAssemblyCentroid(assemblyId: number) {
    if (ASSEMBLY_CENTROIDS[assemblyId]) {
        return ASSEMBLY_CENTROIDS[assemblyId];
    }
    return { lat: 26.8467, lng: 80.9462, radiusKm: 10 }; // Default
}

/**
 * ⚡ Lightweight Booth-Level Household Auto-Clustering, Map Pin Generation & Head Assignment
 * Processes only a single booth (~700 - 1,200 voters, ~200 families) in <50ms with minimal memory!
 */
export async function syncBoothHouseholds(
    assemblyId: number,
    boothNumber: number,
    centroid?: { lat: number; lng: number; radiusKm: number }
) {
    const geoCentroid = centroid || getAssemblyCentroid(assemblyId);

    // 1. Clear any old households for this specific booth
    await db.$executeRawUnsafe(`
        DELETE FROM "HouseholdVisit" 
        WHERE "householdId" IN (SELECT id FROM "Household" WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${boothNumber})
    `);
    await db.$executeRawUnsafe(`
        UPDATE "Voter" 
        SET "householdId" = NULL 
        WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${boothNumber}
    `);
    await db.$executeRawUnsafe(`
        DELETE FROM "Household" 
        WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${boothNumber}
    `);

    // 2. Extract distinct family clusters for this booth
    const familyRows: any[] = await db.$queryRaw`
        SELECT 
            "familyId",
            COALESCE(MAX(NULLIF("village", '')), MAX(NULLIF("villageHi", '')), MAX(NULLIF("villageEn", '')), 'वार्ड') as village,
            COALESCE(MAX(NULLIF("houseNumber", '0')), '0') as "houseNumber",
            COUNT(*)::int as member_count
        FROM "Voter"
        WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${boothNumber} AND "familyId" IS NOT NULL
        GROUP BY "familyId"
    `;

    if (familyRows.length === 0) {
        return { success: true, count: 0 };
    }

    // Booth geo center
    const angle = (boothNumber * 137.5 * Math.PI) / 180;
    const radiusDeg = 0.005 + ((boothNumber % 50) / 50) * (geoCentroid.radiusKm * 0.006);
    const bLat = parseFloat((geoCentroid.lat + radiusDeg * Math.sin(angle) * 0.75).toFixed(6));
    const bLng = parseFloat((geoCentroid.lng + radiusDeg * Math.cos(angle)).toFixed(6));

    const now = new Date().toISOString();
    let clusterIdx = 0;

    const seenHouseMap = new Map<string, number>();
    const values = familyRows.map(f => {
        clusterIdx++;
        const vName = String(f.village || 'वार्ड').replace(/'/g, "''");
        const hHash = (clusterIdx * 997) % 10000;
        const hAngle = (hHash / 10000) * 2 * Math.PI;
        const hDist = 0.0001 + ((hHash % 60) / 60) * 0.0008;
        const hLat = parseFloat((bLat + hDist * Math.sin(hAngle)).toFixed(6));
        const hLng = parseFloat((bLng + hDist * Math.cos(hAngle)).toFixed(6));

        const hCode = `H_${String(f.familyId).replace(/'/g, "''")}`;
        const rawH = String(f.houseNumber || '0').trim();
        const baseHouse = (rawH === '0' || rawH === '' || rawH === '-') ? '0' : rawH.replace(/'/g, "''");

        const key = `${vName}:::${baseHouse}`;
        const count = (seenHouseMap.get(key) || 0) + 1;
        seenHouseMap.set(key, count);

        const assignedHouse = count > 1 || baseHouse === '0' ? `${baseHouse}/${count}` : baseHouse;

        return `(${assemblyId}, '${hCode}', ${boothNumber}, '${vName}', '${assignedHouse}', ${hLat}, ${hLng}, 'Approximate', '${now}', '${now}')`;
    }).join(',');

    await db.$executeRawUnsafe(`
        INSERT INTO "Household" ("assemblyId", "householdCode", "boothNumber", "village", "houseNumber", "latitude", "longitude", "locationStatus", "createdAt", "updatedAt")
        VALUES ${values}
        ON CONFLICT DO NOTHING;
    `);

    // Ensure index on householdCode
    await db.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "idx_hh_code" ON "Household"("assemblyId", "householdCode")`);

    // Fast Single-Pass SQL Join to link Voter.householdId for this booth
    await db.$executeRawUnsafe(`
        UPDATE "Voter" v
        SET "householdId" = h.id
        FROM "Household" h
        WHERE h."assemblyId" = ${assemblyId}
          AND h."boothNumber" = ${boothNumber}
          AND v."assemblyId" = ${assemblyId}
          AND v."boothNumber" = ${boothNumber}
          AND h."householdCode" = 'H_' || v."familyId";
    `);

    // Reset and assign Head of Family (eldest voter per household in this booth)
    await db.$executeRawUnsafe(`
        UPDATE "Voter" 
        SET "isHead" = FALSE 
        WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${boothNumber}
    `);

    await db.$executeRawUnsafe(`
        UPDATE "Voter"
        SET "isHead" = TRUE
        WHERE id IN (
            SELECT DISTINCT ON ("householdId") id
            FROM "Voter"
            WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${boothNumber} AND "householdId" IS NOT NULL
            ORDER BY "householdId", age DESC, id ASC
        );
    `);

    return { success: true, count: familyRows.length };
}

/**
 * ⚡ Full Assembly Household Sync - Iterates Booth-by-Booth to keep memory minimal
 */
export async function syncAssemblyHouseholds(assemblyId: number) {
    console.log(`[HOUSEHOLD SYNC] Starting booth-by-booth household sync for Assembly ID: ${assemblyId}...`);

    const centroid = getAssemblyCentroid(assemblyId);

    const booths = await db.booth.findMany({
        where: { assemblyId },
        select: { number: true },
        orderBy: { number: 'asc' }
    });

    if (booths.length === 0) {
        console.log(`[HOUSEHOLD SYNC] No booths found for Assembly ${assemblyId}.`);
        return { success: true, count: 0 };
    }

    let totalHH = 0;
    for (let i = 0; i < booths.length; i++) {
        const b = booths[i];
        const res = await syncBoothHouseholds(assemblyId, b.number, centroid);
        totalHH += res.count;
    }

    console.log(`[HOUSEHOLD SYNC] Assembly ${assemblyId} completed with ${totalHH} households.`);
    return { success: true, count: totalHH };
}

/**
 * ⚡ Automatically links a newly added single voter to a Household
 */
export async function autoLinkSingleVoterHousehold(voterId: number) {
    try {
        const voter = await db.voter.findUnique({
            where: { id: voterId },
            select: { id: true, assemblyId: true, boothNumber: true, village: true, houseNumber: true, age: true }
        });
        if (!voter || !voter.assemblyId) return;

        const assemblyId = voter.assemblyId;
        const bNum = voter.boothNumber || 1;
        const cleanVillage = voter.village || 'वार्ड';
        const cleanHouse = voter.houseNumber || '1';

        // 1. Find existing household
        let household = await db.household.findFirst({
            where: {
                assemblyId,
                boothNumber: bNum,
                village: cleanVillage,
                houseNumber: cleanHouse
            }
        });

        // 2. If not found, create new household with geo coordinates
        if (!household) {
            const centroid = getAssemblyCentroid(assemblyId);
            const angle = (bNum * 137.5 * Math.PI) / 180;
            const radiusDeg = 0.01 + ((bNum % 100) / 100) * (centroid.radiusKm * 0.008);
            const lat = parseFloat((centroid.lat + radiusDeg * Math.sin(angle) * 0.75).toFixed(6));
            const lng = parseFloat((centroid.lng + radiusDeg * Math.cos(angle)).toFixed(6));

            const hCode = `H-${bNum}-${Date.now().toString().slice(-4)}`;
            household = await db.household.create({
                data: {
                    assemblyId,
                    householdCode: hCode,
                    boothNumber: bNum,
                    village: cleanVillage,
                    houseNumber: cleanHouse,
                    latitude: lat,
                    longitude: lng,
                    locationStatus: 'Approximate'
                }
            });
        }

        // 3. Link voter to household
        await db.voter.update({
            where: { id: voter.id },
            data: { householdId: household.id }
        });

        // 4. Update family size for all members in this household
        const allMembers = await db.voter.findMany({
            where: { householdId: household.id },
            select: { id: true, age: true, isHead: true },
            orderBy: { age: 'desc' }
        });

        const familyCount = allMembers.length;
        await db.voter.updateMany({
            where: { householdId: household.id },
            data: { familySize: familyCount }
        });

        // 5. Ensure head is assigned
        const hasHead = allMembers.some((m: any) => m.isHead);
        if (!hasHead && allMembers.length > 0) {
            await db.voter.update({
                where: { id: allMembers[0].id },
                data: { isHead: true }
            });
        }
    } catch (e) {
        console.error('[AUTO LINK HH ERROR]:', e);
    }
}
