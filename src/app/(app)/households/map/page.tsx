'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function HouseholdMapPage() {
    const router = useRouter();

    useEffect(() => {
        router.replace('/voters?tab=map');
    }, [router]);

    return (
        <div style={{ height: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
            <Loader2 className="animate-spin" size={36} color="#2563EB" />
            <p style={{ fontWeight: 800, color: '#64748B' }}>लाइव फील्ड नक्शा लोड हो रहा है...</p>
        </div>
    );
}
