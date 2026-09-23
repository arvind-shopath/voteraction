'use client';

import { useEffect, useState } from 'react';

export default function AppErrorBoundary({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const [retrying, setRetrying] = useState(false);

    useEffect(() => {
        console.error('App Layout Caught Client Error:', error);

        // If it's a chunk or server action deployment mismatch error, reload to fetch latest assets
        const isDeployMismatch =
            error?.name === 'ChunkLoadError' ||
            error?.message?.includes('Failed to load chunk') ||
            error?.message?.includes('Loading chunk') ||
            error?.message?.includes('Cannot find module') ||
            error?.message?.includes('Server Action');

        if (isDeployMismatch && typeof window !== 'undefined') {
            const lastReload = Number(sessionStorage.getItem('va_app_chunk_reload_ts') || 0);
            const now = Date.now();
            if (now - lastReload > 30000) {
                sessionStorage.setItem('va_app_chunk_reload_ts', String(now));
                window.location.reload();
            }
        }
    }, [error, reset]);

    const handleRetry = () => {
        setRetrying(true);
        if (typeof window !== 'undefined') {
            window.location.reload();
        } else {
            reset();
        }
    };

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '70vh',
            padding: '24px 16px',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            <div style={{
                textAlign: 'center',
                background: 'white',
                padding: '32px 24px',
                borderRadius: '24px',
                boxShadow: '0 20px 40px -15px rgba(0,0,0,0.06)',
                maxWidth: '460px',
                border: '1px solid #E2E8F0',
                width: '100%'
            }}>
                <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '16px',
                    background: '#EFF6FF',
                    border: '1px solid #BFDBFE',
                    color: '#2563EB',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '24px',
                    margin: '0 auto 16px'
                }}>
                    🔄
                </div>

                <h2 style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A', margin: '0 0 8px' }}>
                    डैशबोर्ड लोड करने में समस्या आई
                </h2>

                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: '1.5', margin: '0 0 20px' }}>
                    नया अपडेट डिप्लॉय होने या नेटवर्क कनेक्शन के कारण पेज को नवीनतम डेटा के साथ दोबारा लोड करने की आवश्यकता है।
                </p>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button
                        onClick={handleRetry}
                        disabled={retrying}
                        style={{
                            padding: '12px 24px',
                            background: '#2563EB',
                            color: 'white',
                            border: 'none',
                            borderRadius: '12px',
                            fontWeight: 800,
                            fontSize: '14px',
                            cursor: retrying ? 'not-allowed' : 'pointer',
                            opacity: retrying ? 0.7 : 1,
                            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                        }}
                    >
                        {retrying ? 'लोड हो रहा है...' : '🔄 दोबारा लोड करें (Reload)'}
                    </button>
                </div>
            </div>
        </div>
    );
}
