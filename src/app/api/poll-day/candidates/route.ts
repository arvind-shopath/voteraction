import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const assemblies = await (prisma as any).assembly.findMany({
            select: {
                id: true,
                number: true,
                name: true,
                nameHindi: true,
                candidateName: true,
                party: true,
                candidateImageUrl: true,
                logoUrl: true,
                symbolImageUrl: true,
                themeColor: true,
                state: true,
                users: {
                    where: { role: 'CANDIDATE' },
                    select: { id: true, name: true, image: true, mobile: true }
                },
                _count: {
                    select: { voters: true, booths: true }
                }
            },
            orderBy: { number: 'asc' }
        });

        const items = assemblies.map((asm: any) => {
            const candidateUser = asm.users && asm.users.length > 0 ? asm.users[0] : null;
            const candidateName = candidateUser?.name || asm.candidateName || `${asm.nameHindi || asm.name} विधानसभा`;
            const candidateImage = candidateUser?.image || asm.candidateImageUrl || null;
            const hasCandidate = !!(candidateUser?.name || asm.candidateName);
            const votersCount = asm._count?.voters || 0;
            const boothsCount = asm._count?.booths || 0;

            return {
                id: asm.id,
                assemblyId: asm.id,
                candidateName,
                candidateImage,
                mobile: candidateUser?.mobile || null,
                party: asm.party || 'निर्दलीय / अन्य',
                themeColor: asm.themeColor || '#2563EB',
                assemblyNumber: asm.number,
                assemblyName: asm.nameHindi || asm.name,
                state: asm.state || 'Uttar Pradesh',
                totalVoters: votersCount,
                totalBooths: boothsCount,
                hasCandidate
            };
        });

        // Sort: Assemblies with active candidates and voters first
        items.sort((a: any, b: any) => {
            if (a.hasCandidate && !b.hasCandidate) return -1;
            if (!a.hasCandidate && b.hasCandidate) return 1;
            return b.totalVoters - a.totalVoters;
        });

        return NextResponse.json({ success: true, candidates: items });
    } catch (error: any) {
        console.error('Failed to fetch poll day candidates:', error);
        return NextResponse.json({ error: error.message || 'Failed' }, { status: 500 });
    }
}
