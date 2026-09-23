'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from '@/hooks/useSafeSession';

export default function ActivityHeartbeat() {
    const pathname = usePathname();
    const { data: session, status } = useSession();
    const lastPingRef = useRef<number>(0);

    useEffect(() => {
        if (status !== 'authenticated' || !session?.user) return;

        const detectDeviceInfo = () => {
            if (typeof window === 'undefined') return { platform: 'WEB', deviceInfo: 'Web Browser', os: 'Web', browser: 'Browser' };

            const ua = navigator.userAgent || '';
            const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
            const isAndroidApp = /VoteractionApp|wv|Android.*Version\/[0-9.]+|Capacitor/i.test(ua) || isStandalone || !!(window as any).Android || !!(window as any).isNativeApp;

            let os = 'Windows';
            if (/Android/i.test(ua)) os = 'Android';
            else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
            else if (/Mac/i.test(ua)) os = 'macOS';
            else if (/Linux/i.test(ua)) os = 'Linux';

            let browser = 'Chrome';
            if (/SamsungBrowser/i.test(ua)) browser = 'Samsung Internet';
            else if (/Firefox/i.test(ua)) browser = 'Firefox';
            else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
            else if (/Edg/i.test(ua)) browser = 'Edge';

            let deviceInfo = `${os} (${browser})`;
            if (isAndroidApp) {
                // Check if specific device model is extractable
                const match = ua.match(/\(([^)]+)\)/);
                deviceInfo = match ? match[1] : 'Android Mobile App';
            }

            return {
                platform: isAndroidApp ? 'APP' : 'WEB',
                appVersion: isAndroidApp ? 'v1.2.0' : null,
                deviceInfo,
                os,
                browser
            };
        };

        const sendHeartbeat = async () => {
            const now = Date.now();
            // Don't send more frequently than every 15s
            if (now - lastPingRef.current < 15000) return;
            lastPingRef.current = now;

            const dev = detectDeviceInfo();
            try {
                await fetch('/api/user/heartbeat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ...dev,
                        currentRoute: window.location.pathname
                    }),
                    keepalive: true
                });
            } catch (e) {
                // Silently ignore network failures
            }
        };

        // Ping on initial mount / route change
        sendHeartbeat();

        // Interval ping every 45s
        const intervalId = setInterval(() => {
            if (document.visibilityState === 'visible') {
                sendHeartbeat();
            }
        }, 45000);

        // Ping when tab/app becomes visible
        const onVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                sendHeartbeat();
            }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            clearInterval(intervalId);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [pathname, session, status]);

    return null;
}
