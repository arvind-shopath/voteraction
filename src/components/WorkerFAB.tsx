'use client';

import { useView } from '@/context/ViewContext';
import { Zap } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function WorkerFAB() {
    const { effectiveRole } = useView();
    const pathname = usePathname();

    // Don't show if already on war room page
    if (pathname === '/poll-day') return null;

    return (
        <Link
            href="/poll-day"
            title="मतदान वॉर रूम - LIVE (Poll Day War Room)"
            style={{
                position: 'fixed',
                bottom: '96px',
                right: '24px',
                width: '58px',
                height: '58px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 25px -4px rgba(239, 68, 68, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.2) inset',
                zIndex: 9999,
                cursor: 'pointer',
                animation: 'bounce-in 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
            }}
        >
            <Zap size={28} fill="white" />
            {/* Live Green Pulsing Indicator */}
            <span style={{
                position: 'absolute',
                top: '-3px',
                right: '-3px',
                width: '15px',
                height: '15px',
                background: '#10B981',
                borderRadius: '50%',
                border: '2.5px solid white',
                boxShadow: '0 0 8px #10B981'
            }} />

            <style jsx>{`
                @keyframes bounce-in {
                    0% { transform: scale(0); opacity: 0; }
                    60% { transform: scale(1.1); opacity: 1; }
                    100% { transform: scale(1); }
                }
            `}</style>
        </Link>
    );
}
