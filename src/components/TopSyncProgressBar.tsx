'use client';

import React, { useEffect, useState } from 'react';
import { RefreshCw, CheckCircle2, AlertCircle, X, ChevronDown, ChevronUp } from 'lucide-react';
import { isInstalledOrNativeApp } from '@/lib/app-utils';

export interface SyncProgressDetail {
    isSyncing: boolean;
    percent: number;
    currentCount: number;
    totalCount: number;
    currentChunk?: number;
    totalChunks?: number;
    status: 'IDLE' | 'DOWNLOADING' | 'SYNCING_MUTATIONS' | 'COMPLETED' | 'ERROR';
    message?: string;
}

export default function TopSyncProgressBar() {
    const [progress, setProgress] = useState<SyncProgressDetail>({
        isSyncing: false,
        percent: 0,
        currentCount: 0,
        totalCount: 0,
        status: 'IDLE'
    });
    const [visible, setVisible] = useState(false);
    const [isMinimized, setIsMinimized] = useState(false);
    const [hideTimer, setHideTimer] = useState<any>(null);

    useEffect(() => {
        const handleProgress = (e: any) => {
            const data: SyncProgressDetail = e.detail;
            if (!data) return;

            setProgress(data);

            if (data.status === 'DOWNLOADING' || data.status === 'SYNCING_MUTATIONS') {
                if (hideTimer) clearTimeout(hideTimer);
                setVisible(true);
            } else if (data.status === 'COMPLETED') {
                setVisible(true);
                if (hideTimer) clearTimeout(hideTimer);
                const timer = setTimeout(() => {
                    setVisible(false);
                    setProgress(prev => ({ ...prev, status: 'IDLE', isSyncing: false }));
                }, 3000);
                setHideTimer(timer);
            } else if (data.status === 'ERROR') {
                setVisible(true);
                if (hideTimer) clearTimeout(hideTimer);
                const timer = setTimeout(() => {
                    setVisible(false);
                }, 3500);
                setHideTimer(timer);
            } else if (data.status === 'IDLE' && !data.isSyncing) {
                setVisible(false);
            }
        };

        window.addEventListener('offline-sync-progress', handleProgress);

        return () => {
            window.removeEventListener('offline-sync-progress', handleProgress);
            if (hideTimer) clearTimeout(hideTimer);
        };
    }, [hideTimer]);

    const [isApp, setIsApp] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const inApp = isInstalledOrNativeApp();
            const isAdmin = window.location.pathname.startsWith('/admin');
            setIsApp(inApp && !isAdmin);
        }
    }, []);

    if (!isApp || !visible || progress.status === 'IDLE') {
        return null;
    }

    const { status, percent, currentCount, totalCount, message } = progress;
    const isDone = status === 'COMPLETED';
    const isError = status === 'ERROR';

    // Minimized Floating Bubble Mode
    if (isMinimized) {
        return (
            <div
                onClick={() => setIsMinimized(false)}
                style={{
                    position: 'fixed',
                    bottom: '24px',
                    right: '24px',
                    zIndex: 99999,
                    background: isDone ? '#059669' : isError ? '#DC2626' : '#2563EB',
                    color: 'white',
                    padding: '8px 14px',
                    borderRadius: '99px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: '12px',
                    fontWeight: '800',
                    animation: 'fadeIn 0.2s ease-out'
                }}
                title="सिंक प्रगति देखने के लिए क्लिक करें"
            >
                {isDone ? <CheckCircle2 size={16} /> : isError ? <AlertCircle size={16} /> : <RefreshCw size={14} className="animate-spin" />}
                <span>{isDone ? 'सिंक पूर्ण' : `${percent}% सिंक`}</span>
                <ChevronUp size={14} />
            </div>
        );
    }

    // Expanded Non-Intrusive Floating Banner (Does NOT block Header or Sidebar)
    return (
        <div
            style={{
                position: 'fixed',
                bottom: '20px',
                right: '20px',
                maxWidth: '400px',
                width: 'calc(100% - 40px)',
                zIndex: 99999,
                background: isDone
                    ? 'linear-gradient(135deg, #065F46 0%, #047857 100%)'
                    : isError
                    ? 'linear-gradient(135deg, #991B1B 0%, #B91C1C 100%)'
                    : 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                color: 'white',
                borderRadius: '16px',
                boxShadow: '0 12px 36px rgba(0, 0, 0, 0.4)',
                border: '1.5px solid rgba(255, 255, 255, 0.2)',
                overflow: 'hidden',
                transition: 'all 0.3s ease'
            }}
        >
            {/* Slim Animated Progress Bar */}
            <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.15)' }}>
                <div
                    style={{
                        height: '100%',
                        width: isDone ? '100%' : `${Math.max(5, Math.min(100, percent))}%`,
                        background: isDone ? '#34D399' : '#38BDF8',
                        transition: 'width 0.3s ease-out',
                        boxShadow: '0 0 8px rgba(56, 189, 248, 0.8)'
                    }}
                />
            </div>

            <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    {isDone ? (
                        <CheckCircle2 size={18} color="#34D399" />
                    ) : isError ? (
                        <AlertCircle size={18} color="#FCA5A5" />
                    ) : (
                        <RefreshCw size={18} className="animate-spin" color="#38BDF8" />
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>
                                {isDone
                                    ? '✓ ऑफलाइन डेटा तैयार है'
                                    : isError
                                    ? 'सिंक में रुकावट'
                                    : status === 'SYNCING_MUTATIONS'
                                    ? 'बदलाव सिंक हो रहे हैं...'
                                    : `डेटा सिंक: ${percent}%`}
                            </span>
                            {!isDone && !isError && totalCount > 0 && (
                                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '1px 6px', borderRadius: '8px', fontSize: '10px' }}>
                                    {currentCount.toLocaleString('hi-IN')}/{totalCount.toLocaleString('hi-IN')}
                                </span>
                            )}
                        </div>
                        {message && (
                            <span style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {message}
                            </span>
                        )}
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                            <span style={{ fontSize: '9px', background: 'rgba(34, 197, 94, 0.25)', color: '#4ADE80', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>✓ 517 बूथ व गाँव</span>
                            <span style={{ fontSize: '9px', background: 'rgba(34, 197, 94, 0.25)', color: '#4ADE80', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>✓ टीम</span>
                            <span style={{ fontSize: '9px', background: 'rgba(34, 197, 94, 0.25)', color: '#4ADE80', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>✓ ईवीएम</span>
                            <span style={{ fontSize: '9px', background: 'rgba(34, 197, 94, 0.25)', color: '#4ADE80', padding: '1px 5px', borderRadius: '4px', fontWeight: 700 }}>✓ सर्वे</span>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                        onClick={() => setIsMinimized(true)}
                        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#E2E8F0', padding: '4px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="छोटा करें (Minimize)"
                    >
                        <ChevronDown size={15} />
                    </button>
                    <button
                        onClick={() => setVisible(false)}
                        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#E2E8F0', padding: '4px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="बंद करें (Close)"
                    >
                        <X size={15} />
                    </button>
                </div>
            </div>
        </div>
    );
}
