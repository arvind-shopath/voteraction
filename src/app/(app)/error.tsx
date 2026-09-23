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

        // Comprehensive detection of HMR invalidation, chunk mismatches, and stale server action hashes
        const errorMsg = (error?.message || '').toLowerCase();
        const errorStack = (error?.stack || '').toLowerCase();
        const isDeployOrHmrMismatch =
            error?.name === 'ChunkLoadError' ||
            errorMsg.includes('failed to load chunk') ||
            errorMsg.includes('loading chunk') ||
            errorMsg.includes('cannot find module') ||
            errorMsg.includes('server action') ||
            errorMsg.includes('module factory is not available') ||
            errorMsg.includes('deleted in an hmr update') ||
            errorMsg.includes('was instantiated because it was required') ||
            errorMsg.includes('could not find factory') ||
            errorStack.includes('hmr') ||
            error?.digest?.includes('HMR');

        if (isDeployOrHmrMismatch && typeof window !== 'undefined') {
            const lastReload = Number(sessionStorage.getItem('va_app_chunk_reload_ts') || 0);
            const now = Date.now();
            if (now - lastReload > 4000) {
                sessionStorage.setItem('va_app_chunk_reload_ts', String(now));
                // Force cache-busted reload to grab latest compilation chunks from server
                const url = new URL(window.location.href);
                url.searchParams.set('_r', String(now));
                window.location.replace(url.toString());
            }
        }
    }, [error, reset]);

    const handleRetry = () => {
        setRetrying(true);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('_r', String(Date.now()));
            window.location.replace(url.toString());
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

                <p style={{ fontSize: '13px', color: '#64748B', lineHeight: '1.5', margin: '0 0 14px' }}>
                    नया अपडेट डिप्लॉय होने या नेटवर्क कनेक्शन के कारण पेज को नवीनतम डेटा के साथ दोबारा लोड करने की आवश्यकता है।
                </p>

                {error && (
                    <div style={{
                        background: '#FEF2F2',
                        border: '1px solid #FECACA',
                        borderRadius: '10px',
                        padding: '10px 14px',
                        marginBottom: '18px',
                        fontSize: '12px',
                        color: '#991B1B',
                        fontFamily: 'monospace',
                        textAlign: 'left',
                        wordBreak: 'break-word',
                        maxHeight: '140px',
                        overflowY: 'auto'
                    }}>
                        <strong>Error:</strong> {error?.message || String(error)}
                        {error?.digest && <div style={{ fontSize: '10px', opacity: 0.7, marginTop: '4px' }}>Digest: {error.digest}</div>}
                    </div>
                )}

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
