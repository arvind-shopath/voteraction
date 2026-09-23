'use client';

import { useEffect, useState } from 'react';

export default function ErrorBoundary({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    const [retrying, setRetrying] = useState(false);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        console.error('[App ErrorBoundary caught]:', error);

        const isChunkError =
            error?.name === 'ChunkLoadError' ||
            error?.message?.includes('Failed to load chunk') ||
            error?.message?.includes('Loading chunk');

        if (isChunkError) {
            try {
                const lastReload = Number(sessionStorage.getItem('va_error_reload_ts') || 0);
                const now = Date.now();
                if (now - lastReload > 30000) {
                    sessionStorage.setItem('va_error_reload_ts', String(now));
                    window.location.reload();
                }
            } catch (e) {}
        }
    }, [error]);

    const handleRetry = () => {
        setRetrying(true);
        if (typeof window !== 'undefined') {
            try {
                if ('caches' in window) {
                    caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
                }
                sessionStorage.removeItem('va_error_reload_ts');
            } catch (e) {}
            window.location.href = window.location.pathname + '?_r=' + Date.now();
        } else {
            reset();
        }
    };

    return (
        <div style={{ margin: 0, padding: '24px 16px', fontFamily: 'system-ui, -apple-system, sans-serif', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
            <div style={{ textAlign: 'center', background: 'white', padding: '32px 24px', borderRadius: '24px', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.06)', maxWidth: '440px', border: '1px solid #E2E8F0', width: '100%' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', margin: '0 auto 12px' }}>
                    ⚡
                </div>

                <h2 style={{ fontSize: '18px', color: '#0F172A', marginBottom: '8px', fontWeight: '900' }}>
                    डेटा लोड किया जा रहा है...
                </h2>
                <p style={{ fontSize: '13px', color: '#64748B', marginBottom: '20px', lineHeight: '1.5', fontWeight: '600' }}>
                    यदि पेज स्वतः लोड न हो तो नीचे दिए गए बटन पर क्लिक करें।
                </p>

                <button
                    onClick={handleRetry}
                    disabled={retrying}
                    style={{
                        width: '100%',
                        background: '#2563EB',
                        color: 'white',
                        border: 'none',
                        padding: '12px 18px',
                        borderRadius: '12px',
                        fontWeight: '800',
                        fontSize: '13px',
                        cursor: retrying ? 'not-allowed' : 'pointer',
                        boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
                        marginBottom: '10px'
                    }}
                >
                    {retrying ? 'लोड हो रहा है...' : '🔄 पेज पुनः लोड करें (Reload)'}
                </button>

                <button
                    onClick={() => {
                        if (typeof window !== 'undefined') window.location.href = '/dashboard';
                    }}
                    style={{
                        width: '100%',
                        background: '#F1F5F9',
                        color: '#475569',
                        border: 'none',
                        padding: '10px 18px',
                        borderRadius: '12px',
                        fontWeight: '700',
                        fontSize: '12px',
                        cursor: 'pointer'
                    }}
                >
                    डैशबोर्ड पर जाएं
                </button>
            </div>
        </div>
    );
}
