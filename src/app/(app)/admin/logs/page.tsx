import React from 'react';
import { auth } from '@/auth';
import { getDataLogs } from '@/app/actions/admin';
import DataLogsClient from './DataLogsClient';

export default async function DataLogsPage() {
    const session = await auth();
    const user = session?.user as any;
    const initialData = await getDataLogs({ limit: 50, page: 1 });

    return (
        <DataLogsClient 
            initialData={initialData}
            userRole={user?.role || 'USER'}
            assemblyId={user?.assemblyId ? Number(user.assemblyId) : undefined}
        />
    );
}
