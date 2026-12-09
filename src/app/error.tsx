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

        const errMsg = error?.message || '';
        const isDeploymentOrChunkMismatch =
            error?.name === 'ChunkLoadError' ||
            errMsg.includes('Failed to load chunk') ||
            errMsg.includes('Loading chunk') ||
            errMsg.includes('Failed to find Server Action') ||
            errMsg.includes('older or newer deployment') ||
            errMsg.includes('digest');

        if (isDeploymentOrChunkMismatch) {
            try {
                const lastReload = Number(sessionStorage.getItem('va_deployment_reload_ts') || 0);
                const now = Date.now();
                if (now - lastReload > 15000) {
                    sessionStorage.setItem('va_deployment_reload_ts', String(now));
                    if (typeof window !== 'undefined') {
                        const win = window as any;
                        if ('caches' in win) {
                            win.caches.keys().then((keys: any[]) => Promise.all(keys.map((k: any) => win.caches.delete(k)))).finally(() => {
                                win.location.replace(win.location.pathname);
                            });
                        } else {
                            win.location.replace(win.location.pathname);
                        }
                    }
                }
            } catch (e) {}
        }
    }, [error]);

    const handleRetry = async () => {
        setRetrying(true);
        if (typeof window !== 'undefined') {
            try {
                if ('caches' in window) {
                    const keys = await caches.keys();
                    await Promise.all(keys.map((k) => caches.delete(k)));
                }
                if ('serviceWorker' in navigator) {
                    const registrations = await navigator.serviceWorker.getRegistrations();
                    for (const registration of registrations) {
                        await registration.unregister();
                    }
                }
                sessionStorage.clear();
            } catch (e) {}
            window.location.replace(window.location.pathname);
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
