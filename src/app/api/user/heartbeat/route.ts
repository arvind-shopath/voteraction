import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
        }

        const userId = parseInt(session.user.id as string);
        if (isNaN(userId)) {
            return NextResponse.json({ ok: false, error: 'Invalid user id' }, { status: 400 });
        }

        await prisma.user.updateMany({
            where: { id: userId },
            data: { lastActiveAt: new Date() }
        });

        return NextResponse.json({ ok: true, ts: Date.now() });
    } catch (error: any) {
        console.error('[Heartbeat] Error:', error?.message);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
