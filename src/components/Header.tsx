'use client';

import React from 'react';
import { LogOut, User, Search, Bell, Menu, Smartphone, Shield, Settings, RotateCw, CloudDownload } from 'lucide-react';
import { useSession } from '@/hooks/useSafeSession';
import { signOut } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import { getNotifications, markAllAsRead } from '@/app/actions/notifications';
import { useLayout } from '@/context/LayoutContext';
import { getAppEnvironment, isInstalledOrNativeApp } from '@/lib/app-utils';
import Link from 'next/link';
import OtaUpdateButton from './OtaUpdateButton';

interface HeaderProps {
    candidateName?: string;
    candidateImageUrl?: string | null;
    realUserName?: string;
    realUserImage?: string | null;
    isWorker?: boolean;
}

const Header = ({ candidateName, candidateImageUrl, realUserName, realUserImage, isWorker }: HeaderProps) => {
    const { data: session }: any = useSession();
    const { effectiveRole, effectiveWorkerType, setEffectiveRole, isSimulating, simulationPersona } = useView();
    const { toggleSidebar } = useLayout();
    const [unreadCount, setUnreadCount] = React.useState(0);

    const loadUnread = async () => {
        if (!session?.user) return;
        const user = session.user as any;
        const items = await getNotifications(user.id, user.assemblyId);
        setUnreadCount(items.filter((i: any) => !i.isRead).length);
    };

    React.useEffect(() => {
        loadUnread();
        const pollUnread = () => {
            if (document.visibilityState === 'visible') {
                loadUnread();
            }
        };
        const interval = setInterval(pollUnread, 60000); // 60s polling, only when tab is visible
        return () => clearInterval(interval);
    }, [session]);

    const userRole = session?.user?.role || 'CANDIDATE';
    const realRole = (session?.user as any)?.role || 'CANDIDATE';
    const isActuallyGlobal = realRole === 'ADMIN' || realRole === 'SUPERADMIN';
    const isSimulatingActive = isSimulating || !!simulationPersona;
    const isGlobal = isActuallyGlobal;
    const effectiveRoleToUse = effectiveRole || userRole;

    const displayName = isActuallyGlobal
        ? (realUserName || session?.user?.name || (realRole === 'SUPERADMIN' ? 'सर्वेसर्वा' : 'एडमिन'))
        : (simulationPersona?.name || (isWorker ? realUserName : (candidateName || realUserName)) || session?.user?.name || 'यूजर');

    const userName = displayName;
    const userImage = isActuallyGlobal
        ? (realUserImage || session?.user?.image)
        : (simulationPersona?.image || (isWorker ? realUserImage : (candidateImageUrl || realUserImage)) || session?.user?.image);

    const userAssemblyName = (session?.user as any)?.assemblyName;
    const userAssemblyNumber = (session?.user as any)?.assemblyNumber;
    const assemblyLabel = userAssemblyName
        ? (userAssemblyNumber ? `${userAssemblyName} (${userAssemblyNumber})` : `${userAssemblyName} विधानसभा`)
        : 'विधानसभा डैशबोर्ड';

    const displaySub = isSimulatingActive
        ? (effectiveRoleToUse === 'CANDIDATE' ? 'कैंडिडेट दृश्य' : 'वालंटियर दृश्य')
        : (isGlobal ? 'सेंट्रल कंट्रोलर' : assemblyLabel);

    const [isMobile, setIsMobile] = React.useState(false);
    const [isNativeApp, setIsNativeApp] = React.useState(true);
    React.useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        setIsNativeApp(isInstalledOrNativeApp());
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    return (
        <header className="header" style={{
            padding: isMobile ? '10px 12px' : '12px 32px',
            background: 'white',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            maxWidth: '100vw',
            boxSizing: 'border-box',
            overflow: 'hidden'
        }}>
            <div className="header-left" style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '8px' : '20px', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                {isMobile && (
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label="Toggle Menu"
                        style={{
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '36px',
                            height: '36px',
                            color: '#1E293B',
                            cursor: 'pointer',
                            flexShrink: 0
                        }}
                    >
                        <Menu size={20} />
                    </button>
                )}

                {isMobile && (
                    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2, minWidth: 0, overflow: 'hidden' }}>
                        <span style={{ fontSize: '13.5px', fontWeight: '800', color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>
                            {displayName}
                        </span>
                        <span style={{ fontSize: '10.5px', fontWeight: '600', color: '#64748B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '140px' }}>
                            {displaySub}
                        </span>
                    </div>
                )}

                {!isMobile && isSimulatingActive && (
                    <span className="phase-indicator" style={{ background: '#FFF7ED', padding: '6px 16px', borderRadius: '100px', fontSize: '12px', border: '1px solid #FFEDD5', color: '#C2410C', fontWeight: '800' }}>
                        सिमुलेशन: <span style={{ textTransform: 'uppercase' }}>{effectiveRoleToUse === 'CANDIDATE' ? 'कैंडिडेट' : 'वालंटियर'} दृश्य</span>
                    </span>
                )}
                {!isMobile && !isGlobal && !isSimulatingActive && (
                    <span className="phase-indicator" style={{ background: '#F8FAFC', padding: '6px 16px', borderRadius: '100px', fontSize: '13px', border: '1px solid #E2E8F0' }}>
                        वर्तमान चरण: <strong style={{ color: '#2563EB' }}>चुनाव प्रचार (Campaign)</strong>
                    </span>
                )}
            </div>

            <div className="header-right" style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '6px' : '18px', flexShrink: 0 }}>
                <button
                    onClick={() => {
                        window.location.reload();
                    }}
                    style={{
                        background: '#F1F5F9',
                        border: 'none',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: isMobile ? '34px' : '38px',
                        height: isMobile ? '34px' : '38px',
                        color: '#64748B',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        flexShrink: 0
                    }}
                    title="डेटा रिफ्रेश करें"
                >
                    <RotateCw size={isMobile ? 17 : 19} />
                </button>

                <div
                    onClick={async () => {
                        if (unreadCount > 0) {
                            const user = session?.user as any;
                            await markAllAsRead(user.id, user.assemblyId);
                            setUnreadCount(0);
                        }
                    }}
                    style={{ position: 'relative', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                    title="सूचनाएं (Notifications)"
                >
                    <Bell size={20} color="#64748B" />
                    {unreadCount > 0 && (
                        <span style={{
                            position: 'absolute', top: '-6px', right: '-6px',
                            background: '#EF4444', color: 'white', border: '2px solid white',
                            borderRadius: '50%', fontSize: '9px', fontWeight: '900',
                            width: '16px', height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center'
                        }}>
                            {unreadCount}
                        </span>
                    )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: isMobile ? '32px' : '40px',
                        height: isMobile ? '32px' : '40px',
                        borderRadius: '10px',
                        backgroundColor: '#F3F4F6',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '2px solid #E2E8F0'
                    }}>
                        {userImage ? (
                            <img
                                src={userImage}
                                alt={userName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        ) : (
                            isActuallyGlobal ? <Shield size={isMobile ? 16 : 20} color="#64748B" /> : <User size={isMobile ? 16 : 20} color="#64748B" />
                        )}
                    </div>
                    {!isMobile && (
                        <div style={{ lineHeight: '1.2' }}>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#1E293B' }}>
                                {displayName}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>{displaySub}</div>
                        </div>
                    )}
                </div>

                {!isMobile && <div style={{ width: '1px', height: '28px', background: '#E2E8F0' }}></div>}

                {!isNativeApp && (
                    <Link
                        href="/apps"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: '#EFF6FF',
                            color: '#2563EB',
                            padding: isMobile ? '8px' : '8px 16px',
                            borderRadius: '10px',
                            fontSize: '13px',
                            fontWeight: '800',
                            textDecoration: 'none',
                            transition: 'all 0.2s',
                            border: '1px solid #DBEAFE'
                        }}
                    >
                        <Smartphone size={isMobile ? 20 : 16} /> {!isMobile && 'डाउनलोड एप्प'}
                    </Link>
                )}



                <OtaUpdateButton isMobile={isMobile} />

                <button
                    suppressHydrationWarning
                    onClick={async () => {
                        try {
                            const keysToRemove = [
                                'va_cached_session',
                                'va_active_assembly_id',
                                'va_active_assembly_name',
                                'va_active_assembly_number',
                                'va_synced_assembly_id',
                                'va_last_completed_chunk',
                                'va_offline_total_expected',
                                'va_offline_voter_count',
                                'va_workers_cache',
                                'va_booths_cache',
                                'va_villages_cache',
                                'va_surveys_cache',
                                'va_evm_config',
                                'va_warroom_cache',
                                'va_events_cache',
                                'va_expenses_cache',
                                'va_tasks_cache',
                                'va_households_cache',
                                'va_worker_tasks_cache',
                                'va_cached_session',
                                'va_cached_assemblies',
                                'va_offline_voter_count',
                                'va_last_offline_sync',
                                'effectiveRole',
                                'effectiveWorkerType'
                            ];
                            keysToRemove.forEach(k => localStorage.removeItem(k));
                            Object.keys(localStorage).forEach(k => {
                                if (k.startsWith('dash_cache_')) localStorage.removeItem(k);
                            });
                            if (typeof window !== 'undefined' && 'caches' in window) {
                                const keys = await caches.keys();
                                for (const k of keys) {
                                    if (k.includes('dynamic') || k.includes('voteraction')) await caches.delete(k);
                                }
                            }
                        } catch (e) {}
                        await Promise.race([
                            signOut({ redirect: false }).catch(() => {}),
                            new Promise(resolve => setTimeout(resolve, 1200))
                        ]);
                        window.location.href = '/login';
                    }}
                    style={{
                        background: '#F1F5F9',
                        border: 'none',
                        borderRadius: '10px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: isMobile ? '34px' : '40px',
                        height: isMobile ? '34px' : '40px',
                        flexShrink: 0,
                        color: '#64748B',
                        transition: 'all 0.2s'
                    }}
                    title="लॉग आउट करें"
                >
                    <LogOut size={isMobile ? 18 : 20} />
                </button>
            </div>
        </header>
    );
};

export default Header;
