'use client';

import React, { Suspense, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useRouter } from 'next/navigation';
import SurveyPublicPage from './[id]/page';

export default function GenericSurveyPage() {
    const { status } = useSession();
    const router = useRouter();

    // 🔐 Redirect unauthenticated users to home
    useEffect(() => {
        if (status === 'unauthenticated') {
            router.replace('/');
        }
    }, [status, router]);

    // Show blank screen while session loads or redirecting
    if (status === 'loading' || status === 'unauthenticated') {
        return <div style={{ minHeight: '100vh', background: '#0F172A' }} />;
    }

    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>सर्वे लोड हो रहा है...</div>}>
            <SurveyPublicPage />
        </Suspense>
    );
}
