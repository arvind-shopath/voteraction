'use client';

import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { getAppEnvironment } from '@/lib/app-utils';

export default function OtaUpdateButton({ isMobile = false }: { isMobile?: boolean }) {
    const [hasUpdate, setHasUpdate] = useState(false);
    const [updateInfo, setUpdateInfo] = useState<any>(null);
    const [isUpdating, setIsUpdating] = useState(false);
    const [isInstalledApp, setIsInstalledApp] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const env = getAppEnvironment(); // 'WEB' | 'ELECTRON' | 'CAPACITOR'

        // OTA restart button is strictly for installed desktop/mobile apps, NOT web browser
        if (env === 'WEB') {
            return;
        }

        setIsInstalledApp(true);

        const check = async () => {
            try {
                const platform = env === 'CAPACITOR' ? 'android' : 'win';
                const currentVer = localStorage.getItem('voteraction_app_version') || '1.0.0';
                const res = await fetch(`/api/apps/check-update?platform=${encodeURIComponent(platform)}&version=${encodeURIComponent(currentVer)}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.hasUpdate && isMounted) {
                        setHasUpdate(true);
                        setUpdateInfo(data);
                    }
                }
            } catch (e) {
                // Offline or quiet check
            }
        };

        check();
        const interval = setInterval(check, 5 * 60 * 1000); // Check every 5 minutes
        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, []);

    const handleRestartToUpdate = async () => {
        setIsUpdating(true);
        try {
            if (updateInfo?.latestVersion) {
                localStorage.setItem('voteraction_app_version', updateInfo.latestVersion);
            }

            // Clear web caches
            if (typeof window !== 'undefined' && 'caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map(k => caches.delete(k)));
            }

            // Force hard reload
            setTimeout(() => {
                window.location.reload();
            }, 600);
        } catch {
            window.location.reload();
        }
    };

    // Never render on web browser, only on installed apps when an update is detected
    if (!isInstalledApp || !hasUpdate) return null;

    return (
        <button
            onClick={handleRestartToUpdate}
            disabled={isUpdating}
            title={updateInfo?.releaseNotes || 'नया अपडेट उपलब्ध है। रिस्टार्ट करें।'}
            style={{
                display: 'flex',
                alignItems: 'center',
                gap: isMobile ? '0px' : '6px',
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: isMobile ? '8px' : '8px 14px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '800',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
                animation: 'pulse 2s infinite',
                transition: 'all 0.2s',
                height: isMobile ? '36px' : '40px'
            }}
        >
            <RefreshCw size={16} className={isUpdating ? 'animate-spin' : ''} />
            {!isMobile && (
                <span>{isUpdating ? 'अपडेट हो रहा है...' : 'रिस्टार्ट करके अपडेट करें'}</span>
            )}
        </button>
    );
}
