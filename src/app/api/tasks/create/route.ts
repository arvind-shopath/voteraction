import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { createBulkTasks, createBulkSocialTasks } from '@/app/actions/worker';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await req.json();
        const { title, description, priority, workerIds, assemblyId, mediaUrls, isSocial, instructions, links } = body;

        if (isSocial) {
            const res = await createBulkSocialTasks({
                title,
                instructions,
                links,
                priority,
                workerIds,
                assemblyId
            });
            return NextResponse.json(res);
        } else {
            const res = await createBulkTasks({
                title,
                description,
                priority,
                workerIds,
                assemblyId,
                mediaUrls
            });
            return NextResponse.json(res);
        }
    } catch (err: any) {
        console.error('[API /api/tasks/create Error]:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
