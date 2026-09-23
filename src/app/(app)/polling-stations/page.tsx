'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PollingStationsRedirect() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/booths?view=station');
    }, [router]);
    return null;
}
