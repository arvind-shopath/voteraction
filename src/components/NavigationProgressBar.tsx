'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export default function NavigationProgressBar() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [progress, setProgress] = useState(0);
    const [visible, setVisible] = useState(false);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // When route changes, complete the bar and fade out
    useEffect(() => {
        if (visible) {
            setProgress(100);
            const t = setTimeout(() => {
                setVisible(false);
                setProgress(0);
            }, 300);
            return () => clearTimeout(t);
        }
    }, [pathname, searchParams]);

    // Intercept clicks on links for instant feedback (<10ms)
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            const anchor = (e.target as HTMLElement)?.closest('a');
            if (!anchor) return;

            const href = anchor.getAttribute('href');
            const target = anchor.getAttribute('target');

            // Skip external links, hash anchors, new tabs
            if (!href || href.startsWith('http') || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || target === '_blank') {
                return;
            }

            // Skip if clicking same exact URL
            if (href === window.location.pathname + window.location.search) {
                return;
            }

            // Start progress immediately
            setVisible(true);
            setProgress(25);

            if (timerRef.current) clearInterval(timerRef.current);
            timerRef.current = setTimeout(() => {
                setProgress(65);
                timerRef.current = setTimeout(() => {
                    setProgress(85);
                }, 400);
            }, 150);
        };

        document.addEventListener('click', handleClick, { capture: true });
        return () => {
            document.removeEventListener('click', handleClick, { capture: true });
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    if (!visible && progress === 0) return null;

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: '3.5px',
                zIndex: 9999999,
                pointerEvents: 'none',
                overflow: 'hidden'
            }}
        >
            <div
                style={{
                    height: '100%',
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, #DC2626 0%, #EA580C 50%, #2563EB 100%)',
                    boxShadow: '0 0 10px rgba(220, 38, 38, 0.7), 0 0 5px rgba(37, 99, 235, 0.5)',
                    transition: progress === 100 ? 'width 0.15s ease-out, opacity 0.3s ease' : 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    opacity: visible ? 1 : 0
                }}
            />
            {/* Glowing leading edge */}
            {visible && progress < 100 && (
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: `${Math.max(0, progress - 4)}%`,
                        width: '30px',
                        height: '100%',
                        background: 'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.9), transparent)',
                        boxShadow: '0 0 8px #FFFFFF',
                        transform: 'rotate(5deg)'
                    }}
                />
            )}
        </div>
    );
}
