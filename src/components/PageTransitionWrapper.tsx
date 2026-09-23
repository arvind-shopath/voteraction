'use client';

import React, { useRef, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

interface PageTransitionWrapperProps {
    children: React.ReactNode;
}

// Mobile bottom navigation sequence order to deduce left vs right motion
const ROUTE_ORDER = [
    '/dashboard',
    '/voters',
    '/booths',
    '/jansampark',
    '/tasks',
    '/poll-day',
    '/events',
    '/issues',
    '/reports',
    '/campaign-progress',
    '/workers',
    '/surveys',
    '/settings',
    '/profile'
];

function getRouteIndex(path: string): number {
    const idx = ROUTE_ORDER.findIndex(p => path === p || (p !== '/dashboard' && path.startsWith(p)));
    return idx === -1 ? 99 : idx;
}

export default function PageTransitionWrapper({ children }: PageTransitionWrapperProps) {
    const pathname = usePathname();
    const prevPathRef = useRef(pathname);
    const [animationClass, setAnimationClass] = useState('');
    const [displayChildren, setDisplayChildren] = useState(children);

    useEffect(() => {
        const prevPath = prevPathRef.current;
        const currentPath = pathname;

        if (prevPath !== currentPath) {
            const prevIndex = getRouteIndex(prevPath);
            const currIndex = getRouteIndex(currentPath);

            const isForward = currIndex >= prevIndex;
            const isMobile = window.innerWidth <= 768;

            let anim = '';
            if (isMobile) {
                // Mobile: clean horizontal slide according to menu order (left vs right)
                anim = isForward ? 'page-slide-in-right' : 'page-slide-in-left';
            } else {
                // Desktop: prominent vertical slide (up vs down)
                anim = isForward ? 'page-slide-up-desktop' : 'page-slide-down-desktop';
            }

            // Immediately update the content & trigger slide animation
            setDisplayChildren(children);
            setAnimationClass(anim);
            prevPathRef.current = currentPath;

            // Clear animation class after transition completes
            const timer = setTimeout(() => {
                setAnimationClass('');
            }, 380);

            return () => clearTimeout(timer);
        } else {
            setDisplayChildren(children);
        }
    }, [pathname, children]);

    return (
        <div 
            key={pathname}
            className={`page-transition-wrapper ${animationClass}`}
            style={{ 
                width: '100%', 
                minHeight: '100%', 
                position: 'relative'
            }}
        >
            {displayChildren}
        </div>
    );
}
