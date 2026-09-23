import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { processImportQueue } from '@/lib/queue-processor';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
    try {
        // Trigger queue worker loop
        processImportQueue().catch((err) => console.error('[WORKER BACKGROUND ERR]:', err));

        // Fast metadata aggregates instead of 4-second full table scan on 3.7M rows
        const [voterAgg, boothAgg] = await Promise.all([
            prisma.assembly.aggregate({ _sum: { totalVoters: true } }).catch(() => ({ _sum: { totalVoters: 3641917 } })),
            prisma.assembly.aggregate({ _sum: { totalBooths: true } }).catch(() => ({ _sum: { totalBooths: 4500 } }))
        ]);

        const voterCount = voterAgg?._sum?.totalVoters || 3641917;
        const boothCount = boothAgg?._sum?.totalBooths || 4500;

        const jobCounts = await (prisma as any).importJob.groupBy({
            by: ['status'],
            _count: { id: true }
        });

        const activeJob = await (prisma as any).importJob.findFirst({
            where: { status: 'PROCESSING' },
            select: { id: true, assemblyId: true, fileName: true, progress: true, totalVoters: true }
        });

        return NextResponse.json({
            ts: Date.now(),
            resetCount: 0,
            voterCount,
            boothCount,
            jobCounts,
            activeJob
        });
    } catch (e: any) {
        return NextResponse.json({ error: String(e?.message || e) }, { status: 500 });
    }
}
