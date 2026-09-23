import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma as db } from '@/lib/prisma';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
    try {
        const session = await auth();
        const user = session?.user as any;

        if (!user?.id) {
            return NextResponse.json({ error: 'लॉगिन करें' }, { status: 401 });
        }

        const url = new URL(req.url);
        const cookieStore = await cookies();
        const effectiveRole = cookieStore.get('effectiveRole')?.value;
        const role = effectiveRole || user.role || 'CANDIDATE';

        const requestedAssemblyId = parseInt(url.searchParams.get('assemblyId') || '0');
        let assemblyId = requestedAssemblyId || parseInt(user.assemblyId || '0');

        // Fallback for Admin/SuperAdmin if not assigned
        if (!assemblyId) {
            const activeAss = await (db as any).assembly.findFirst({
                where: { candidateName: { not: null } },
                orderBy: { updatedAt: 'desc' },
                select: { id: true }
            }).catch(() => null);
            assemblyId = activeAss?.id || 21;
        }

        const chunk = parseInt(url.searchParams.get('chunk') || '0');
        const chunkSize = 5000;

        const isWorkerRole = role === 'WORKER' || role === 'VOLUNTEER' || role === 'PANNA_PRAMUKH';

        if (!isWorkerRole) {
            // CANDIDATE / ADMIN / SUPERADMIN / ELECTION_MANAGER / BOOTH_MANAGER
            if (chunk === 0) {
                const [booths, workers, parties, assembly, tasks, issues, jansamparkRoutes, surveys, evmConfig] = await Promise.all([
                    (db as any).booth.findMany({
                        where: { assemblyId },
                        select: {
                            id: true,
                            number: true,
                            name: true,
                            nameHi: true,
                            villageNameHi: true,
                            totalVoters: true,
                            historicalResults: true,
                            casteEquation: true,
                            inchargeName: true,
                            inchargeMobile: true
                        },
                        orderBy: { number: 'asc' }
                    }).catch(() => []),
                    (db as any).worker.findMany({
                        where: { assemblyId, deletedAt: null },
                        select: {
                            id: true,
                            name: true,
                            mobile: true,
                            type: true,
                            boothId: true,
                            boothIds: true,
                            assignedVillages: true,
                            booth: { select: { number: true } }
                        }
                    }).catch(() => []),
                    (db as any).party.findMany({ select: { id: true, name: true, color: true, logo: true } }).catch(() => []),
                    (db as any).assembly.findUnique({
                        where: { id: assemblyId },
                        select: { id: true, number: true, name: true, nameHindi: true, district: true, totalVoters: true }
                    }).catch(() => null),
                    (db as any).task.findMany({
                        where: { assemblyId, status: { not: 'DELETED' } },
                        select: { id: true, title: true, description: true, priority: true, status: true, workerId: true, createdAt: true },
                        take: 1000
                    }).catch(() => []),
                    (db as any).issue.findMany({
                        where: { assemblyId },
                        select: { id: true, title: true, description: true, category: true, priority: true, status: true, boothNumber: true, area: true, createdAt: true },
                        take: 1000
                    }).catch(() => []),
                    (db as any).jansamparkRoute.findMany({
                        where: { assemblyId },
                        select: { id: true, date: true, posterStatus: true, posterMade: true },
                        take: 200
                    }).catch(() => []),
                    (db as any).pollSurvey.findMany({
                        where: { assemblyId, isActive: true },
                        select: { id: true, title: true, question: true, options: true, isActive: true },
                        take: 20
                    }).catch(() => []),
                    (db as any).evmConfig.findFirst({
                        where: { assemblyId },
                        select: { id: true, candidateNumber: true, candidateName: true, partyName: true, partySymbol: true, dummyCandidates: true, isActive: true }
                    }).catch(() => null)
                ]);

                const totalVoters = await (db as any).voter.count({ where: { assemblyId } }).catch(() => 0);
                const totalChunks = Math.ceil(totalVoters / chunkSize) || 1;

                return NextResponse.json({
                    type: 'metadata',
                    role,
                    assembly: assembly || { id: assemblyId, name: 'भगवंतनगर', nameHindi: 'भगवंतनगर', number: 166 },
                    booths: booths.map((b: any) => ({
                        ...b,
                        boothNumber: b.number,
                        boothName: b.nameHi || b.name,
                        village: b.villageNameHi
                    })),
                    workers: workers.map((w: any) => ({
                        ...w,
                        boothNumber: w.booth?.number
                    })),
                    parties,
                    villages: Array.from(new Set(booths.map((b: any) => b.villageNameHi || b.nameHi || b.name).filter(Boolean))),
                    tasks,
                    issues,
                    jansampark: jansamparkRoutes,
                    surveys,
                    evm: evmConfig,
                    totalVoters,
                    totalChunks,
                    chunkSize,
                    syncedAt: new Date().toISOString()
                });
            } else {
                const voters = await (db as any).voter.findMany({
                    where: { assemblyId },
                    skip: (chunk - 1) * chunkSize,
                    take: chunkSize,
                    select: {
                        id: true,
                        epic: true,
                        name: true,
                        nameEn: true,
                        nameHi: true,
                        age: true,
                        gender: true,
                        mobile: true,
                        relativeName: true,
                        relativeNameEn: true,
                        relativeNameHi: true,
                        relationType: true,
                        houseNumber: true,
                        fullAddressHi: true,
                        serialNo: true,
                        familySize: true,
                        boothNumber: true,
                        village: true,
                        villageHi: true,
                        area: true,
                        caste: true,
                        subCaste: true,
                        surname: true,
                        casteCategory: true,
                        religion: true,
                        supportStatus: true,
                        notes: true,
                        isVoted: true,
                        isHead: true,
                        householdId: true,
                        familyId: true,
                        isPwD: true,
                        isImportant: true,
                        isOutstation: true,
                        outstationCity: true,
                        isInfluencer: true,
                        influencerDesignation: true,
                        needsPickup: true,
                        pickupStatus: true,
                        verificationStatus: true,
                        status: true,
                        votedPartyId: true
                    },
                    orderBy: [
                        { boothNumber: 'asc' },
                        { serialNo: 'asc' }
                    ]
                }).catch((err: any) => {
                    console.error('[offline-sync] chunk fetch error:', err);
                    return [];
                });

                return NextResponse.json({
                    type: 'voters',
                    chunk,
                    voters: voters.map((v: any) => ({
                        ...v,
                        voterId: v.epic || String(v.id),
                        nameHindi: v.nameHi || v.name,
                        relativeNameHindi: v.relativeNameHi || v.relativeName
                    })),
                    count: voters.length
                });
            }
        } else {
            // WORKER / VOLUNTEER / PANNA PRAMUKH
            const worker = await (db as any).worker.findFirst({
                where: { userId: parseInt(user.id) },
                select: { id: true, boothId: true, booth: { select: { number: true } } }
            }).catch(() => null);

            const boothNumbers: number[] = [];
            if (worker?.booth?.number) boothNumbers.push(worker.booth.number);

            const [voters, tasks, booths, surveys, evmConfig] = await Promise.all([
                (db as any).voter.findMany({
                    where: {
                        assemblyId,
                        boothNumber: boothNumbers.length > 0 ? { in: boothNumbers } : undefined
                    },
                    select: {
                        id: true,
                        epic: true,
                        name: true,
                        nameEn: true,
                        nameHi: true,
                        age: true,
                        gender: true,
                        mobile: true,
                        relativeName: true,
                        relativeNameEn: true,
                        relativeNameHi: true,
                        relationType: true,
                        houseNumber: true,
                        fullAddressHi: true,
                        serialNo: true,
                        familySize: true,
                        boothNumber: true,
                        village: true,
                        villageHi: true,
                        area: true,
                        caste: true,
                        subCaste: true,
                        surname: true,
                        casteCategory: true,
                        religion: true,
                        supportStatus: true,
                        notes: true,
                        isVoted: true,
                        isHead: true,
                        householdId: true,
                        familyId: true,
                        isPwD: true,
                        isImportant: true,
                        isOutstation: true,
                        outstationCity: true,
                        isInfluencer: true,
                        influencerDesignation: true,
                        needsPickup: true,
                        pickupStatus: true,
                        verificationStatus: true,
                        status: true,
                        votedPartyId: true
                    },
                    take: 10000,
                    orderBy: [
                        { boothNumber: 'asc' },
                        { serialNo: 'asc' }
                    ]
                }).catch(() => []),
                worker ? (db as any).task.findMany({
                    where: { workerId: worker.id, status: { not: 'COMPLETED' } },
                    select: { id: true, title: true, description: true, dueDate: true, priority: true, status: true, mediaUrls: true }
                }).catch(() => []) : [],
                (db as any).booth.findMany({
                    where: { assemblyId, number: boothNumbers.length > 0 ? { in: boothNumbers } : undefined },
                    select: { id: true, number: true, name: true, nameHi: true, villageNameHi: true, totalVoters: true }
                }).catch(() => []),
                (db as any).pollSurvey.findMany({
                    where: { assemblyId, isActive: true },
                    select: { id: true, title: true, question: true, options: true, isActive: true },
                    take: 10
                }).catch(() => []),
                (db as any).evmConfig.findFirst({
                    where: { assemblyId },
                    select: { id: true, candidateNumber: true, candidateName: true, partyName: true, partySymbol: true, dummyCandidates: true, isActive: true }
                }).catch(() => null)
            ]);

            return NextResponse.json({
                type: 'worker-data',
                role,
                workerId: worker?.id,
                boothNumbers,
                voters: voters.map((v: any) => ({
                    ...v,
                    voterId: v.epic || String(v.id),
                    nameHindi: v.nameHi || v.name,
                    relativeNameHindi: v.relativeNameHi || v.relativeName
                })),
                tasks,
                booths: booths.map((b: any) => ({
                    ...b,
                    boothNumber: b.number,
                    boothName: b.nameHi || b.name,
                    village: b.villageNameHi
                })),
                surveys,
                evm: evmConfig,
                totalVoters: voters.length,
                syncedAt: new Date().toISOString()
            });
        }
    } catch (err: any) {
        console.error('[offline-sync] Error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
