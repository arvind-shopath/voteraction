import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET() { return NextResponse.json({ error: 'Endpoint disabled' }, { status: 403 }); }
export async function POST() { return NextResponse.json({ error: 'Endpoint disabled' }, { status: 403 }); }
