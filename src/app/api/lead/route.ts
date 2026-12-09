import { NextResponse } from 'next/server';
import { submitLead } from '@/app/actions/lead';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const res = await submitLead(body);
        return NextResponse.json(res);
    } catch (err: any) {
        console.error('API /api/lead error:', err);
        return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
    }
}
