'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, WifiOff, CloudSync } from 'lucide-react';
import { getPendingActions, removeAction } from '@/lib/offline-sync';
import { createVoter, updateVoterFeedback, updateFamilySupport } from '@/app/actions/voters';
import { createJansamparkRoute, updateJansamparkRoute, createWorkerJanSampark } from '@/app/actions/jansampark';
import OfflineManager from '@/components/offline/OfflineManager';
import TopSyncProgressBar from './TopSyncProgressBar';
import { isInstalledOrNativeApp } from '@/lib/app-utils';

export default function OfflineSyncManager() {
    const [pendingCount, setPendingCount] = useState(0);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isApp, setIsApp] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [isOnline, setIsOnline] = useState(true);

    useEffect(() => {
        setMounted(true);
        if (typeof window !== 'undefined') {
            const isAdmin = window.location.pathname.startsWith('/admin');
            setIsApp(!isAdmin);
            setIsOnline(navigator.onLine);
        }
    }, []);

    const updateStatus = useCallback(() => {
        if (typeof window === 'undefined') return;
        setPendingCount(getPendingActions().length);
        setIsOnline(navigator.onLine);
    }, []);

    const syncNow = useCallback(async () => {
        if (typeof window === 'undefined') return;
        const actions = getPendingActions();
        if (actions.length === 0 || isSyncing || !navigator.onLine) return;

        setIsSyncing(true);
        console.log(`[OfflineSyncManager] Starting sync for ${actions.length} pending actions...`);

        // Notify top bar of mutation sync
        window.dispatchEvent(
            new CustomEvent('offline-sync-progress', {
                detail: {
                    isSyncing: true,
                    percent: 50,
                    currentCount: 0,
                    totalCount: actions.length,
                    status: 'SYNCING_MUTATIONS',
                    message: `${actions.length} ऑफलाइन बदलाव सर्वर से सिंक हो रहे हैं...`
                }
            })
        );

        let successCount = 0;
        for (const action of actions) {
            try {
                let success = false;
                switch (action.type) {
                    case 'CREATE_VOTER':
                        await createVoter(action.payload);
                        success = true;
                        break;
                    case 'UPDATE_VOTER_FEEDBACK':
                        await updateVoterFeedback(action.payload.id, action.payload.data);
                        success = true;
                        break;
                    case 'UPDATE_FAMILY_SUPPORT':
                        await updateFamilySupport(action.payload);
                        success = true;
                        break;
                    case 'CREATE_JANSAMPARK_ROUTE':
                        await createJansamparkRoute(action.payload);
                        success = true;
                        break;
                    case 'CREATE_JANSAMPARK':
                        await createWorkerJanSampark(action.payload);
                        success = true;
                        break;
                    case 'UPDATE_JANSAMPARK_ROUTE':
                        await updateJansamparkRoute(action.payload.id, action.payload);
                        success = true;
                        break;
                }
                if (success) {
                    removeAction(action.id);
                    successCount++;
                }
            } catch (error) {
                console.error('[OfflineSyncManager] Sync failed for action:', action.id, error);
            }
        }

        setIsSyncing(false);
        updateStatus();

        if (successCount > 0) {
            window.dispatchEvent(
                new CustomEvent('offline-sync-progress', {
                    detail: {
                        isSyncing: false,
                        percent: 100,
                        currentCount: successCount,
                        totalCount: successCount,
                        status: 'COMPLETED',
                        message: `✓ सभी ${successCount} ऑफलाइन बदलाव सर्वर पर सुरक्षित हो गए!`
                    }
                })
            );
        }
    }, [isSyncing, updateStatus]);

    useEffect(() => {
        updateStatus();

        const onOnline = () => {
            updateStatus();
            // Automatically trigger sync when coming online
            setTimeout(() => {
                syncNow();
            }, 800);
        };

        const onOffline = () => {
            updateStatus();
        };

        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
        window.addEventListener('offline-sync-updated', updateStatus);

        // Periodic sync attempt every 20 seconds if online and has pending items
        const interval = setInterval(() => {
            if (typeof navigator !== 'undefined' && navigator.onLine) {
                const count = getPendingActions().length;
                if (count > 0) syncNow();
            }
        }, 20000);

        return () => {
            window.removeEventListener('online', onOnline);
            window.removeEventListener('offline', onOffline);
            window.removeEventListener('offline-sync-updated', updateStatus);
        };
    }, [syncNow, updateStatus]);

    if (!mounted || !isApp) {
        return null;
    }

    return (
        <>
            <TopSyncProgressBar />
            <OfflineManager />
            {!isOnline && (
                <div
                    style={{
                        position: 'fixed',
                        bottom: '20px',
                        right: '20px',
                        background: '#FEF2F2',
                        border: '1px solid #F87171',
                        padding: '12px 20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        zIndex: 9999
                    }}
                >
                    <WifiOff size={20} color="#B91C1C" />
                    <div style={{ color: '#991B1B', fontSize: '14px', fontWeight: '700' }}>
                        आप ऑफलाइन हैं। {pendingCount > 0 ? `${pendingCount} डेटा सेव किया गया है।` : 'डेटा सुरक्षित है।'}
                    </div>
                </div>
            )}
            {isOnline && pendingCount > 0 && (
                <div
                    onClick={syncNow}
                    style={{
                        position: 'fixed',
                        bottom: '20px',
                        right: '20px',
                        background: '#F0F9FF',
                        border: '1px solid #0EA5E9',
                        padding: '12px 20px',
                        borderRadius: '12px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        zIndex: 9999,
                        cursor: 'pointer'
                    }}
                >
                    {isSyncing ? (
                        <RefreshCw className="animate-spin" size={20} color="#0284C7" />
                    ) : (
                        <CloudSync size={20} color="#0284C7" />
                    )}
                    <div style={{ color: '#0369A1', fontSize: '14px', fontWeight: '700' }}>
                        {isSyncing ? 'डेटा सिंक हो रहा है...' : `${pendingCount} डेटा अपडेट स्वतः सिंक हो रहा है...`}
                    </div>
                </div>
            )}
        </>
    );
}
