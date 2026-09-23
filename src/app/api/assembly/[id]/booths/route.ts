import { NextResponse } from 'next/server';
import { prisma as prismaClient } from '@/lib/prisma';

const prisma = prismaClient as any;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
    try {
        const params = await context.params;
        const assemblyId = parseInt(params.id, 10);
        if (!assemblyId || isNaN(assemblyId)) {
            return NextResponse.json({ success: false, error: 'Invalid assembly ID' }, { status: 400 });
        }

        // 1. Fetch Assembly and Booths in parallel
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
            return NextResponse.json({ success: false, error: 'विधानसभा नहीं मिली' }, { status: 404 });
        }

        // 2. High-speed in-memory aggregation of Villages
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
                            .filter((p: any) => p.village.length > 0);
                    }
                } catch {
                    // ignore JSON parse error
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

        return NextResponse.json({
            success: true,
            assembly,
            booths: detailedBooths,
            allVillages
        }, {
            headers: {
                'Cache-Control': 'public, max-age=10, stale-while-revalidate=60'
            }
        });
    } catch (e: any) {
        console.error('API /api/assembly/[id]/booths error:', e);
        return NextResponse.json({ success: false, error: e.message }, { status: 500 });
    }
}
