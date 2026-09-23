'use client';

import { useEffect } from 'react';

export default function GlobalError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const errorMsg = (error?.message || '').toLowerCase();
            const errorStack = (error?.stack || '').toLowerCase();
            const isChunkOrActionError =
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

            if (isChunkOrActionError) {
                const lastReload = Number(sessionStorage.getItem('va_global_reload_ts') || 0);
                const now = Date.now();
                if (now - lastReload > 4000) {
                    sessionStorage.setItem('va_global_reload_ts', String(now));
                    const url = new URL(window.location.href);
                    url.searchParams.set('_r', String(now));
                    window.location.replace(url.toString());
                }
            }
        }
    }, [error]);

    const handleReload = () => {
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('_r', String(Date.now()));
            window.location.replace(url.toString());
        } else {
            reset();
        }
    };

    return (
        <html lang="hi">
            <body style={{ margin: 0, padding: 0, fontFamily: 'system-ui, -apple-system, sans-serif', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
                <div style={{ textAlign: 'center', background: 'white', padding: '36px 28px', borderRadius: '24px', boxShadow: '0 20px 40px -15px rgba(0,0,0,0.06)', maxWidth: '460px', border: '1px solid #E2E8F0', width: '90%' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '18px', background: '#EFF6FF', border: '1px solid #BFDBFE', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', margin: '0 auto 16px' }}>
                        📱
                    </div>

                    <h2 style={{ fontSize: '20px', color: '#0F172A', marginBottom: '8px', fontWeight: '900' }}>
                        ऑफलाइन मोड (Offline First)
                    </h2>
                    <p style={{ fontSize: '13.5px', color: '#64748B', marginBottom: '22px', lineHeight: '1.6', fontWeight: '600' }}>
                        डेटा डिवाइस में सुरक्षित है। पेज को पुनः लोड करने के लिए नीचे टैप करें।
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <a
                            href="/voters"
                            style={{
                                background: '#2563EB',
                                color: 'white',
                                padding: '13px 20px',
                                borderRadius: '14px',
                                fontWeight: '800',
                                fontSize: '14px',
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 4px 12px rgba(37,99,235,0.3)'
                            }}
                        >
                            📋 मेरे मतदाता खोलें
                        </a>

                        <button
                            onClick={handleReload}
                            style={{
                                background: '#F8FAFC',
                                color: '#1E293B',
                                border: '1px solid #CBD5E1',
                                padding: '12px 20px',
                                borderRadius: '14px',
                                fontWeight: '700',
                                fontSize: '13.5px',
                                cursor: 'pointer'
                            }}
                        >
                            🔄 पेज पुनः लोड करें
                        </button>
                    </div>
                </div>
            </body>
        </html>
    );
}
