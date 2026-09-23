'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { transliterateToEnglish } from '@/lib/transliteration';

const prisma = prismaClient as any;

/**
 * 🏢 Fetch all Booths and distinct Villages for an Assembly
 * Returns complete cascading relationships (1-to-many & many-to-1)
 */
export async function getAssemblyBoothsAndVillages(assemblyId: number) {
    try {
        // 1. Fetch Assembly and Booths in parallel for maximum speed
        const [assembly, booths] = await Promise.all([
            prisma.assembly.findUnique({
                where: { id: assemblyId },
                select: {
                    id: true,
                    number: true,
                    name: true,
                    nameHindi: true,
                    nameEnglish: true,
                    district: true,
                    state: true,
                    totalBooths: true,
                    totalVoters: true
                }
            }),
            prisma.booth.findMany({
                where: { assemblyId },
                orderBy: { number: 'asc' },
                select: {
                    id: true,
                    number: true,
                    name: true,
                    nameHi: true,
                    villageNameHi: true,
                    localityMohallaHi: true,
                    needsExcelUpload: true,
                    totalVoters: true
                }
            })
        ]);

        if (!assembly) {
            return { success: false, error: 'विधानसभा नहीं मिली' };
        }

        // 2. High-speed in-memory aggregation of Villages and Booth-Village relationships
        const villageMap = new Map<string, { village: string; voterCount: number; boothNumbers: number[] }>();

        const detailedBooths = booths.map((b: any) => {
            let parsedVillageList: { village: string; voterCount: number }[] = [];
            if (b.localityMohallaHi) {
                try {
                    const parsed = JSON.parse(b.localityMohallaHi);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        parsedVillageList = parsed
                            .map((p: any) => ({
                                village: String(p.village || '').trim(),
                                voterCount: Number(p.count) || 0
                            }))
                            .filter(p => p.village.length > 0);
                    }
                } catch {
                    // fallback if not json
                }
            }

            if (parsedVillageList.length === 0) {
                const rawVillages = (b.villageNameHi || '')
                    .split(/[,/]/)
                    .map((s: string) => s.trim())
                    .filter(Boolean);

                if (rawVillages.length === 0) {
                    rawVillages.push('वार्ड/मोहल्ला');
                }

                const boothVoterCount = b.totalVoters || 0;
                const perVillageVoters = Math.round(boothVoterCount / rawVillages.length);
                parsedVillageList = rawVillages.map((v: string) => ({
                    village: v,
                    voterCount: perVillageVoters
                }));
            }

            const villageList = parsedVillageList.map(({ village: v, voterCount }) => {
                if (!villageMap.has(v)) {
                    villageMap.set(v, { village: v, voterCount: 0, boothNumbers: [] });
                }
                const entry = villageMap.get(v)!;
                if (!entry.boothNumbers.includes(b.number)) {
                    entry.boothNumbers.push(b.number);
                }
                entry.voterCount += voterCount;

                return { village: v, voterCount };
            });

            return {
                ...b,
                needsExcelUpload: Boolean(b.needsExcelUpload),
                villages: villageList
            };
        });

        const allVillages = Array.from(villageMap.values()).sort((a, b) => b.voterCount - a.voterCount);

        return {
            success: true,
            assembly,
            booths: detailedBooths,
            allVillages
        };
    } catch (e: any) {
        console.error('getAssemblyBoothsAndVillages error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * ✏️ Update Booth Number and/or Booth Name
 * Cascades boothNumber update to all voters and households in this assembly
 */
export async function updateBoothDetails(
    assemblyId: number,
    boothId: number,
    data: { number: number; nameHi: string }
) {
    try {
        const existing = await prisma.booth.findUnique({
            where: { id: boothId },
            select: { id: true, number: true, assemblyId: true }
        });

        if (!existing || existing.assemblyId !== assemblyId) {
            return { success: false, error: 'बूथ नहीं मिला या विधानसभा भिन्न है' };
        }

        const newNumber = parseInt(String(data.number), 10);
        const newName = String(data.nameHi || '').trim();

        if (isNaN(newNumber) || newNumber <= 0) {
            return { success: false, error: 'मान्य बूथ संख्या दर्ज करें' };
        }
        if (!newName) {
            return { success: false, error: 'बूथ का नाम खाली नहीं हो सकता' };
        }

        // Check if booth number changed
        if (newNumber !== existing.number) {
            const conflict = await prisma.booth.findUnique({
                where: {
                    number_assemblyId: {
                        number: newNumber,
                        assemblyId
                    }
                }
            });
            if (conflict) {
                return { success: false, error: `बूथ संख्या ${newNumber} पहले से इस विधानसभा में मौजूद है` };
            }

            // Update Booth table
            await prisma.booth.update({
                where: { id: boothId },
                data: {
                    number: newNumber,
                    name: newName,
                    nameHi: newName,
                    nameEn: transliterateToEnglish(newName)
                }
            });

            // Cascade to Voter table
            await prisma.$executeRawUnsafe(`
                UPDATE "Voter"
                SET "boothNumber" = ${newNumber}, "updatedAt" = NOW()
                WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${existing.number}
            `);

            // Cascade to Household table
            await prisma.$executeRawUnsafe(`
                UPDATE "Household"
                SET "boothNumber" = ${newNumber}, "updatedAt" = NOW()
                WHERE "assemblyId" = ${assemblyId} AND "boothNumber" = ${existing.number}
            `);
        } else {
            // Only name updated
            await prisma.booth.update({
                where: { id: boothId },
                data: {
                    name: newName,
                    nameHi: newName,
                    nameEn: transliterateToEnglish(newName)
                }
            });
        }

        revalidatePath(`/admin/assemblies/${assemblyId}/booths`);
        revalidatePath(`/admin/assemblies`);
        revalidatePath(`/booths`);
        return { success: true };
    } catch (e: any) {
        console.error('updateBoothDetails error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * 🔍 Check if Village Name already exists in Assembly
 */
export async function checkVillageExists(assemblyId: number, villageName: string) {
    try {
        const cleanName = villageName.trim();
        const count = await prisma.voter.count({
            where: {
                assemblyId,
                OR: [
                    { villageHi: { equals: cleanName, mode: 'insensitive' } },
                    { village: { equals: cleanName, mode: 'insensitive' } }
                ]
            }
        });
        return { success: true, exists: count > 0, count };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

/**
 * 🏷️ Rename or Merge Village/Ward Name
 * Safely updates Voter and Booth tables across the assembly or specific booth
 */
export async function renameVillageWard(
    assemblyId: number,
    oldVillageName: string,
    newVillageName: string,
    options?: {
        boothNumber?: number;
        forceMerge?: boolean;
    }
) {
    try {
        const cleanOld = oldVillageName.trim();
        const cleanNew = newVillageName.trim();

        if (!cleanOld || !cleanNew) {
            return { success: false, error: 'पुराना और नया नाम दोनों आवश्यक हैं' };
        }

        if (cleanOld === cleanNew) {
            return { success: true, message: 'नाम में कोई बदलाव नहीं हुआ' };
        }

        // Check if newVillageName already exists in this assembly for Merge Confirmation
        if (!options?.forceMerge) {
            const existsCheck = await prisma.voter.count({
                where: {
                    assemblyId,
                    OR: [
                        { villageHi: { equals: cleanNew, mode: 'insensitive' } },
                        { village: { equals: cleanNew, mode: 'insensitive' } }
                    ]
                }
            });

            if (existsCheck > 0) {
                return {
                    success: false,
                    requiresMergeConfirmation: true,
                    existingCount: existsCheck,
                    message: `चेतावनी: '${cleanNew}' नाम इस विधानसभा में पहले से मौजूद है (${existsCheck} मतदाता)। क्या आप दोनों को मिलाकर एक (Merge) करना चाहते हैं?`
                };
            }
        }

        const cleanNewEn = transliterateToEnglish(cleanNew);

        // Escape single quotes for SQL safety
        const escOld = cleanOld.replace(/'/g, "''");
        const escNew = cleanNew.replace(/'/g, "''");
        const escNewEn = cleanNewEn.replace(/'/g, "''");

        // 1. Update Voter records
        let voterSql = `
            UPDATE "Voter"
            SET village = '${escNew}', "villageHi" = '${escNew}', "villageEn" = '${escNewEn}', "updatedAt" = NOW()
            WHERE "assemblyId" = ${assemblyId} AND ("villageHi" = '${escOld}' OR village = '${escOld}')
        `;
        if (options?.boothNumber) {
            voterSql += ` AND "boothNumber" = ${options.boothNumber}`;
        }
        await prisma.$executeRawUnsafe(voterSql);

        // 2. Update Booth records (replace old village with new in villageNameHi AND localityMohallaHi)
        const targetBooths = options?.boothNumber
            ? await prisma.booth.findMany({ where: { assemblyId, number: options.boothNumber } })
            : await prisma.booth.findMany({ where: { assemblyId, villageNameHi: { contains: cleanOld } } });

        for (const b of targetBooths) {
            let updatedVillageNameHi = b.villageNameHi;
            if (b.villageNameHi) {
                const parts = b.villageNameHi.split(/[,/]/).map((s: string) => s.trim());
                const updatedParts = parts.map((p: string) => p === cleanOld ? cleanNew : p);
                const uniqueParts = [...new Set(updatedParts)];
                updatedVillageNameHi = uniqueParts.join(', ');
            }

            let updatedLocalityHi = b.localityMohallaHi;
            if (b.localityMohallaHi) {
                try {
                    const arr = JSON.parse(b.localityMohallaHi);
                    if (Array.isArray(arr)) {
                        const map = new Map<string, number>();
                        for (const item of arr) {
                            const v = String(item.village || '').trim();
                            const count = Number(item.count) || 0;
                            const target = (v === cleanOld) ? cleanNew : v;
                            map.set(target, (map.get(target) || 0) + count);
                        }
                        updatedLocalityHi = JSON.stringify(Array.from(map.entries()).map(([village, count]) => ({ village, count })));
                    }
                } catch (e) {
                    console.error('locality parse error', e);
                }
            }

            await prisma.booth.update({
                where: { id: b.id },
                data: {
                    villageNameHi: updatedVillageNameHi,
                    villageNameEn: updatedVillageNameHi ? transliterateToEnglish(updatedVillageNameHi) : null,
                    localityMohallaHi: updatedLocalityHi,
                    localityMohallaEn: updatedLocalityHi ? transliterateToEnglish(updatedLocalityHi) : null
                }
            });
        }

        // 3. Update & Merge Household records safely without unique constraint collision
        const oldHouseholds = await prisma.household.findMany({
            where: {
                assemblyId,
                village: cleanOld,
                ...(options?.boothNumber ? { boothNumber: options.boothNumber } : {})
            },
            select: { id: true, boothNumber: true, houseNumber: true }
        });

        for (const oldH of oldHouseholds) {
            if (!oldH.houseNumber) {
                await prisma.$executeRawUnsafe(`
                    UPDATE "Household"
                    SET village = '${escNew}', "villageHi" = '${escNew}', "villageEn" = '${escNewEn}', "updatedAt" = NOW()
                    WHERE id = ${oldH.id}
                `);
                continue;
            }

            const targetH = await prisma.household.findFirst({
                where: {
                    assemblyId,
                    boothNumber: oldH.boothNumber,
                    village: cleanNew,
                    houseNumber: oldH.houseNumber
                },
                select: { id: true }
            });

            if (targetH && targetH.id !== oldH.id) {
                // Conflict: Merge old household into target household and delete duplicate
                await prisma.$executeRawUnsafe(`
                    UPDATE "Voter" SET "householdId" = ${targetH.id} WHERE "householdId" = ${oldH.id}
                `);
                await prisma.$executeRawUnsafe(`
                    UPDATE "HouseholdVisit" SET "householdId" = ${targetH.id} WHERE "householdId" = ${oldH.id}
                `);
                await prisma.$executeRawUnsafe(`
                    DELETE FROM "Household" WHERE id = ${oldH.id}
                `);
            } else {
                // No conflict: safely update village
                await prisma.$executeRawUnsafe(`
                    UPDATE "Household"
                    SET village = '${escNew}', "villageHi" = '${escNew}', "villageEn" = '${escNewEn}', "updatedAt" = NOW()
                    WHERE id = ${oldH.id}
                `);
            }
        }

        revalidatePath(`/admin/assemblies/${assemblyId}/booths`);
        revalidatePath(`/admin/assemblies`);
        revalidatePath(`/booths`);
        revalidatePath(`/voters`);

        return {
            success: true,
            message: `गांव/वार्ड '${cleanOld}' को सफलतापूर्वक '${cleanNew}' में अपडेट कर दिया गया!`
        };
    } catch (e: any) {
        console.error('renameVillageWard error:', e);
        return { success: false, error: e.message };
    }
}

/**
 * 🚩 Toggle or set needsExcelUpload status on a Booth
 */
export async function toggleBoothExcelUploadStatus(
    assemblyId: number,
    boothNumber: number,
    needsUpload: boolean
) {
    try {
        await prisma.$executeRawUnsafe(`
            UPDATE "Booth"
            SET "needsExcelUpload" = ${needsUpload ? 'TRUE' : 'FALSE'}, "updatedAt" = NOW()
            WHERE "assemblyId" = ${assemblyId} AND "number" = ${boothNumber}
        `);

        return { success: true, needsExcelUpload: needsUpload };
    } catch (e: any) {
        console.error('toggleBoothExcelUploadStatus error:', e);
        return { success: false, error: e.message };
    }
}

