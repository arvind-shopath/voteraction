import { NextRequest, NextResponse } from 'next/server';
import { prisma as db } from '@/lib/prisma';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { voterId, id, ...data } = body;
        const targetId = Number(voterId || id);

        if (!targetId) {
            return NextResponse.json({ error: 'Invalid voter ID' }, { status: 400 });
        }

        const allowedFields = [
            'mobile', 'caste', 'subCaste', 'casteCategory', 'religion',
            'supportStatus', 'contactStatus', 'isHead', 'village', 'houseNumber',
            'isPwD', 'isOutstation', 'outstationCity', 'isInfluencer', 'influencerDesignation',
            'needsPickup', 'isImportant', 'votedPartyId', 'votedSentiment', 'isVoted', 'notes'
        ];

        const updateData: any = {};
        for (const f of allowedFields) {
            if (data[f] !== undefined) {
                updateData[f] = data[f];
            }
        }

        await (db as any).voter.update({
            where: { id: targetId },
            data: updateData
        });

        return NextResponse.json({ success: true, voterId: targetId });
    } catch (err: any) {
        console.error('[API VOTER UPDATE ERROR]:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
