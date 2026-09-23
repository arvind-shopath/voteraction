'use client';

import React, { useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
    { label: 'होम', path: '/dashboard' },
    { label: 'मतदाता', path: '/voters' },
    { label: 'बूथ', path: '/booths' },
    { label: 'जनसंपर्क', path: '/jansampark' },
    { label: 'कार्य', path: '/tasks' },
    { label: 'वॉर रूम', path: '/poll-day' },
    { label: 'कार्यक्रम', path: '/events' },
    { label: 'समस्याएं', path: '/issues' },
    { label: 'रिपोर्ट', path: '/reports' },
    { label: 'कैंपेन प्रोग्रेस', path: '/campaign-progress' },
    { label: 'टीम', path: '/workers' },
    { label: 'सर्वे', path: '/surveys' },
];

export default function MobileBottomNav() {
    const pathname = usePathname();
    const activeItemRef = useRef<HTMLAnchorElement>(null);
    const navContainerRef = useRef<HTMLElement>(null);

    // Auto-scroll active item into the exact center of mobile screen
    useEffect(() => {
        if (activeItemRef.current) {
            activeItemRef.current.scrollIntoView({
                behavior: 'smooth',
                inline: 'center',
                block: 'nearest'
            });
        }
    }, [pathname]);

    return (
        <nav 
            ref={navContainerRef}
            className="mobile-bottom-nav"
            aria-label="Mobile Bottom Navigation"
            style={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                height: '56px',
                background: 'rgba(247, 245, 240, 0.95)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderTop: '1.5px solid rgba(207, 214, 196, 0.85)',
                boxShadow: '0 -8px 24px rgba(45, 60, 48, 0.12), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.9)',
                zIndex: 9990,
                display: 'none', // Controlled by CSS media query below
                alignItems: 'center',
                padding: '0 16px',
                overflowX: 'auto',
                WebkitOverflowScrolling: 'touch',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
            }}
        >
            <style jsx>{`
                @media (max-width: 768px) {
                    .mobile-bottom-nav {
                        display: flex !important;
                    }
                }
                .mobile-bottom-nav::-webkit-scrollbar {
                    display: none;
                }
            `}</style>

            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                minWidth: 'max-content',
                padding: '0 40vw 0 40vw' // Generous padding so any item can smoothly sit in dead center
            }}>
                {NAV_ITEMS.map((item) => {
                    const isActive = pathname === item.path || (item.path !== '/dashboard' && pathname?.startsWith(item.path));

                    return (
                        <Link
                            key={item.path}
                            ref={isActive ? activeItemRef : null}
                            href={item.path}
                            prefetch={false}
                            style={{
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: isActive ? '8px 18px' : '7px 14px',
                                borderRadius: '999px',
                                background: isActive 
                                    ? 'linear-gradient(150deg, #FDE8D3 0%, #F3C3B2 100%)' 
                                    : 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                                border: isActive 
                                    ? '1.5px solid rgba(255, 255, 255, 0.95)' 
                                    : '1px solid rgba(207, 214, 196, 0.55)',
                                boxShadow: isActive 
                                    ? '0 6px 16px -2px rgba(194, 65, 12, 0.28), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(120, 53, 15, 0.18)' 
                                    : '0 3px 8px rgba(70, 55, 40, 0.06), inset 0 1px 1px #FFFFFF',
                                color: isActive ? '#5D2919' : '#657166',
                                fontWeight: isActive ? '950' : '800',
                                fontSize: isActive ? '13px' : '12px',
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                                cursor: 'pointer',
                                userSelect: 'none',
                                transform: isActive ? 'scale(1.05)' : 'scale(1)',
                                transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
                            }}
                        >
                            {/* 3D Dot indicator next to active tab text */}
                            {isActive && (
                                <span style={{
                                    width: '6px',
                                    height: '6px',
                                    borderRadius: '50%',
                                    marginRight: '6px',
                                    background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #C2410C 60%, #5D2919 100%)',
                                    boxShadow: '0 1px 2px rgba(0,0,0,0.25)'
                                }} />
                            )}
                            <span>{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
