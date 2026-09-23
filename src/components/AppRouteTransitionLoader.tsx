'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import AppLoadingScreen from './AppLoadingScreen';

export default function AppRouteTransitionLoader() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [loading, setLoading] = useState(false);

    // Turn off loader when path or search params change
    useEffect(() => {
        setLoading(false);
    }, [pathname, searchParams]);

    // Safety timeout: Never stay stuck on loading screen longer than 3.5 seconds
    useEffect(() => {
        if (loading) {
            const timer = setTimeout(() => {
                setLoading(false);
            }, 3500);
            return () => clearTimeout(timer);
        }
    }, [loading]);

    useEffect(() => {
        // Intercept internal link clicks to trigger loading screen smoothly
        const handleAnchorClick = (e: MouseEvent) => {
            const target = (e.target as HTMLElement)?.closest('a');
            if (!target) return;

            const href = target.getAttribute('href');
            if (!href) return;

            // Ignore external links, hash anchors, new tabs, downloads, javascript
            if (
                href.startsWith('http') ||
                href.startsWith('//') ||
                href.startsWith('#') ||
                href.startsWith('mailto:') ||
                href.startsWith('tel:') ||
                href.startsWith('javascript:') ||
                target.getAttribute('target') === '_blank' ||
                target.hasAttribute('download') ||
                e.ctrlKey ||
                e.metaKey ||
                e.shiftKey ||
                e.altKey
            ) {
                return;
            }

            // If navigating to a different path
            const currentFull = window.location.pathname + window.location.search;
            if (href !== currentFull && href !== window.location.pathname) {
                setLoading(true);
            }
        };

        document.addEventListener('click', handleAnchorClick, { capture: true });

        return () => {
            document.removeEventListener('click', handleAnchorClick, { capture: true });
        };
    }, []);

    if (!loading) return null;

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: '3.5px',
                zIndex: 999999,
                pointerEvents: 'none',
                background: 'linear-gradient(90deg, #10B981 0%, #3B82F6 50%, #C2410C 100%)',
                boxShadow: '0 1px 8px rgba(37, 99, 235, 0.4)',
                animation: 'routeProgressBar 1.8s ease-in-out infinite'
            }}
        >
            <style jsx>{`
                @keyframes routeProgressBar {
                    0% { transform: scaleX(0.05); transform-origin: left; opacity: 0.8; }
                    50% { transform: scaleX(0.75); transform-origin: left; opacity: 1; }
                    100% { transform: scaleX(0.95); transform-origin: left; opacity: 0.9; }
                }
            `}</style>
        </div>
    );
}
