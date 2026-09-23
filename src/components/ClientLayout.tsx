'use client';

import { usePathname } from 'next/navigation';
import { useView } from '@/context/ViewContext';
import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import FloatingViewSwitcher from './FloatingViewSwitcher';
import NotificationListener from './NotificationListener';
import { useLayout } from '@/context/LayoutContext';
import AppRouteTransitionLoader from './AppRouteTransitionLoader';
import CommercialReminderBanner from './CommercialReminderBanner';
import SubscriptionExpiredScreen from './SubscriptionExpiredScreen';
import { getSessionCommercialStatus } from '@/app/actions/commercial';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const { isSidebarCollapsed } = useLayout();
    const { data: session } = useSession();
    const currentUser = session?.user as any;
    const [isLocked, setIsLocked] = useState(false);
    const [isTrialExpired, setIsTrialExpired] = useState(false);

    useEffect(() => {
        if (session && session.user) {
            try {
                localStorage.setItem('va_cached_session', JSON.stringify(session));
            } catch {}
        }
    }, [session]);

    useEffect(() => {
        if (!currentUser || currentUser.role === 'SUPERADMIN') return;
        getSessionCommercialStatus(currentUser).then((res) => {
            if (res && res.isLocked) {
                setIsLocked(true);
                if ((res.validity as any)?.isTrial) {
                    setIsTrialExpired(true);
                }
            }
        }).catch(console.error);
    }, [currentUser]);

    if (isLocked) {
        return <SubscriptionExpiredScreen isTrial={isTrialExpired} />;
    }

    return (
        <div className={`app-layout ${isSidebarCollapsed ? 'main-container-collapsed' : ''}`}>
            <CommercialReminderBanner />
            {children}
            <FloatingViewSwitcher />
            <NotificationListener />
        </div>
    );
}
