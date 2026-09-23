'use client';

import React, { useEffect, useState } from 'react';
import { useView } from '@/context/ViewContext';
import { useSession } from '@/hooks/useSafeSession';
import { ADMOB_CONFIG, isEligibleForAds } from '@/config/admob';

export default function WorkerBottomAdBanner() {
    const { effectiveRole } = useView();
    const { data: session } = useSession();
    const [isMounted, setIsMounted] = useState(false);
    const [adLoaded, setAdLoaded] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) return null;

    // Strict role eligibility check: ONLY Workers/Volunteers
    const userRole = (session?.user as any)?.role;
    const isEligible = isEligibleForAds(effectiveRole) || (effectiveRole === 'WORKER' && isEligibleForAds(userRole));

    if (!isEligible || !ADMOB_CONFIG.enabled) {
        return null;
    }

    return (
        <div
            id="worker-admob-bottom-container"
            style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: 9998,
                height: '52px',
                background: '#0F172A',
                borderTop: '1px solid #334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 -4px 16px rgba(0, 0, 0, 0.25)',
                paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                transition: 'all 0.3s ease-in-out',
                overflow: 'hidden'
            }}
        >
            {/* Google AdMob Banner Slot */}
            <div
                id="admob-banner-slot"
                style={{
                    width: '100%',
                    maxWidth: '468px',
                    height: '50px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative'
                }}
            >
                {/* Ad Content Container (AdMob SDK / Script will inject here) */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '0 16px',
                        color: '#94A3B8',
                        fontSize: '11px',
                        fontWeight: '600'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                            style={{
                                background: '#1E293B',
                                border: '1px solid #475569',
                                color: '#CBD5E1',
                                fontSize: '9px',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px'
                            }}
                        >
                            AD
                        </span>
                        <span style={{ color: '#E2E8F0', fontWeight: '700' }}>
                            प्रचार / स्पॉन्सर्ड स्पेस
                        </span>
                    </div>

                    <div style={{ fontSize: '10px', color: '#64748B' }}>
                        AdMob Ready
                    </div>
                </div>
            </div>
            <style jsx global>{`
                .has-worker-ad .content,
                .has-worker-ad main {
                    padding-bottom: 60px !important;
                }
            `}</style>
        </div>
    );
}
