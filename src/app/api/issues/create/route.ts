import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createIssue } from '@/app/actions/issues';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const res = await createIssue(body);
        return NextResponse.json(res);
    } catch (err: any) {
        console.error('[API /api/issues/create Error]:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
