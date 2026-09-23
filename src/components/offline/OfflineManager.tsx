'use client';

import { useEffect, useRef, useCallback } from 'react';
import { isInstalledOrNativeApp } from '@/lib/app-utils';

const DB_NAME = 'voteraction-offline';
const DB_VERSION = 3;
const SYNC_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes periodic check
const SYNC_KEY = 'va_last_sync_ts';
const SYNC_VOTER_COUNT_KEY = 'va_offline_voter_count';
const SYNC_TOTAL_EXPECTED_KEY = 'va_offline_total_expected';
const SYNC_COMPLETED_CHUNK_KEY = 'va_last_completed_chunk';

export function openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        if (typeof window === 'undefined' || !window.indexedDB) {
            return reject('IndexedDB is not available');
        }

        // Request persistent storage so browser/OS never clears offline database
        if (navigator.storage && navigator.storage.persist) {
            navigator.storage.persist().catch(() => {});
        }

        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e: any) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('voters')) {
                const store = db.createObjectStore('voters', { keyPath: 'id' });
                store.createIndex('boothNumber', 'boothNumber', { unique: false });
                store.createIndex('voterId', 'voterId', { unique: false });
                store.createIndex('epic', 'epic', { unique: false });
                store.createIndex('caste', 'caste', { unique: false });
                store.createIndex('village', 'village', { unique: false });
                store.createIndex('supportStatus', 'supportStatus', { unique: false });
                store.createIndex('contactStatus', 'contactStatus', { unique: false });
            }
            if (!db.objectStoreNames.contains('booths')) {
                db.createObjectStore('booths', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('workers')) {
                db.createObjectStore('workers', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('tasks')) {
                db.createObjectStore('tasks', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('issues')) {
                db.createObjectStore('issues', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('jansampark')) {
                db.createObjectStore('jansampark', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('metadata')) {
                db.createObjectStore('metadata', { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains('write_queue')) {
                const q = db.createObjectStore('write_queue', { keyPath: 'id', autoIncrement: true });
                q.createIndex('createdAt', 'createdAt', { unique: false });
            }
        };
        req.onsuccess = (e: any) => resolve(e.target.result);
        req.onerror = () => reject(req.error);
    });
}

export async function countVotersInDB(db?: IDBDatabase): Promise<number> {
    const targetDb = db || (await openDB());
    return new Promise((resolve) => {
        try {
            const tx = targetDb.transaction('voters', 'readonly');
            const req = tx.objectStore('voters').count();
            req.onsuccess = () => resolve(req.result || 0);
            req.onerror = () => resolve(0);
        } catch {
            resolve(0);
        }
    });
}

async function bulkPut(db: IDBDatabase, storeName: string, items: any[]): Promise<void> {
    if (!items?.length) return;
    return new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        items.forEach((item) => store.put(item));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
}

export async function flushWriteQueue(db?: IDBDatabase): Promise<number> {
    const targetDb = db || (await openDB());
    return new Promise((resolve) => {
        try {
            const tx = targetDb.transaction('write_queue', 'readonly');
            const req = tx.objectStore('write_queue').getAll();
            req.onsuccess = async () => {
                const items = req.result;
                if (!items?.length) return resolve(0);

                let flushedCount = 0;
                dispatchSyncProgress({
                    isSyncing: true,
                    percent: 50,
                    currentCount: 0,
                    totalCount: items.length,
                    status: 'SYNCING_MUTATIONS',
                    message: `${items.length} ऑफलाइन बदलाव सर्वर से सिंक हो रहे हैं...`
                });

                for (let i = 0; i < items.length; i++) {
                    const item = items[i];
                    try {
                        const res = await fetch(item.url, {
                            method: item.method || 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify(item.body)
                        });
                        if (res.ok) {
                            const delTx = targetDb.transaction('write_queue', 'readwrite');
                            delTx.objectStore('write_queue').delete(item.id);
                            flushedCount++;
                        }
                    } catch (e) {
                        console.warn('[OfflineManager] Write sync item failed:', item.id, e);
                    }
                }
                resolve(flushedCount);
            };
            req.onerror = () => resolve(0);
        } catch {
            resolve(0);
        }
    });
}

function dispatchSyncProgress(detail: {
    isSyncing: boolean;
    percent: number;
    currentCount: number;
    totalCount: number;
    currentChunk?: number;
    totalChunks?: number;
    status: 'IDLE' | 'DOWNLOADING' | 'SYNCING_MUTATIONS' | 'COMPLETED' | 'ERROR';
    message?: string;
}) {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('offline-sync-progress', { detail }));
    }
}

// Fetch with retry
async function fetchWithRetry(url: string, retries = 3, delayMs = 800): Promise<any> {
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            const res = await fetch(url);
            if (res.ok) {
                return await res.json();
            }
            if (res.status === 401 || res.status === 403) {
                return null;
            }
        } catch (err) {
            if (attempt === retries) throw err;
            await new Promise((r) => setTimeout(r, delayMs * attempt));
        }
    }
    return null;
}

export async function runSync(db: IDBDatabase, force = false): Promise<number> {
    // 1. Flush any pending offline writes first
    await flushWriteQueue(db);

    // 2. Fetch metadata chunk (chunk=0)
    dispatchSyncProgress({
        isSyncing: true,
        percent: 2,
        currentCount: 0,
        totalCount: 0,
        status: 'DOWNLOADING',
        message: 'सर्वर से 517 बूथ, गाँव, टीम, ईवीएम व सर्वे सुरक्षित किए जा रहे हैं...'
    });

    const meta = await fetchWithRetry('/api/offline-sync?chunk=0', 3, 800);
    if (!meta || meta.error) {
        dispatchSyncProgress({
            isSyncing: false,
            percent: 0,
            currentCount: 0,
            totalCount: 0,
            status: 'IDLE'
        });
        return 0;
    }

    // 3. Save Assembly info, Booths, Workers, Parties, Tasks, Issues, Jansampark, Surveys, EVM
    // 3. Save Assembly info, Booths, Workers, Parties, Tasks, Issues, Jansampark, Surveys, EVM, Villages
    if (meta.booths?.length) {
        await bulkPut(db, 'booths', meta.booths);
        try {
            localStorage.setItem('va_booths_cache', JSON.stringify(meta.booths));
            const villages = Array.from(new Set(meta.booths.map((b: any) => b.village || b.villageNameHi).filter(Boolean)));
            localStorage.setItem('va_villages_cache', JSON.stringify(villages));
        } catch {}
    }
    if (meta.workers?.length) {
        await bulkPut(db, 'workers', meta.workers);
        try {
            localStorage.setItem('va_workers_cache', JSON.stringify(meta.workers));
        } catch {}
    }
    if (meta.tasks?.length) await bulkPut(db, 'tasks', meta.tasks);
    if (meta.issues?.length) await bulkPut(db, 'issues', meta.issues);
    if (meta.jansampark?.length) await bulkPut(db, 'jansampark', meta.jansampark);
    if (meta.surveys?.length) {
        await bulkPut(db, 'metadata', [{ key: 'surveys', value: meta.surveys }]);
        try {
            localStorage.setItem('va_surveys_cache', JSON.stringify({ surveys: meta.surveys, previewSurvey: meta.surveys[0] || null }));
        } catch {}
    }
    if (meta.evm) {
        await bulkPut(db, 'metadata', [{ key: 'evm', value: meta.evm }]);
        try {
            localStorage.setItem('va_evm_config', JSON.stringify(meta.evm));
        } catch {}
    }
    if (meta.assembly) {
        await bulkPut(db, 'metadata', [{ key: 'assembly', value: meta.assembly }]);
        try {
            localStorage.setItem('va_active_assembly_id', String(meta.assembly.id));
            localStorage.setItem('va_active_assembly_name', meta.assembly.nameHindi || meta.assembly.name);
            localStorage.setItem('va_active_assembly_number', String(meta.assembly.number));
        } catch (e) {}
    }
    if (meta.parties?.length) {
        await bulkPut(db, 'metadata', [{ key: 'parties', value: meta.parties }]);
    }

    const totalVotersOnServer = meta.totalVoters || 0;
    localStorage.setItem(SYNC_TOTAL_EXPECTED_KEY, String(totalVotersOnServer));

    // Stale voter cleanup check:
    const currentLocalCount = await countVotersInDB(db);
    const lastSyncedAsm = localStorage.getItem('va_synced_assembly_id');
    const currentAsmId = String(meta.assembly?.id || '');

    if (currentLocalCount > totalVotersOnServer || (lastSyncedAsm && lastSyncedAsm !== currentAsmId)) {
        console.log(`[OfflineManager] Stale voters detected (Local: ${currentLocalCount}, Server: ${totalVotersOnServer}). Purging local store...`);
        await new Promise<void>((resolve) => {
            const tx = db.transaction('voters', 'readwrite');
            const req = tx.objectStore('voters').clear();
            req.onsuccess = () => resolve();
            req.onerror = () => resolve();
        });
        localStorage.removeItem(SYNC_COMPLETED_CHUNK_KEY);
    }
    localStorage.setItem('va_synced_assembly_id', currentAsmId);

    let totalSaved = 0;

    // 4. Worker single payload sync
    if (meta.type === 'worker-data') {
        if (meta.voters?.length) {
            await bulkPut(db, 'voters', meta.voters);
            totalSaved = meta.voters.length;
        }

        const actualCount = await countVotersInDB(db);
        localStorage.setItem(SYNC_KEY, Date.now().toString());
        localStorage.setItem(SYNC_VOTER_COUNT_KEY, String(actualCount));

        dispatchSyncProgress({
            isSyncing: false,
            percent: 100,
            currentCount: actualCount,
            totalCount: actualCount,
            status: 'COMPLETED',
            message: `✓ आपके बूथ के सभी ${actualCount.toLocaleString('hi-IN')} मतदाता ऑफलाइन उपलब्ध हैं!`
        });
        return totalSaved;
    }

    // 5. Candidate / Admin Assembly Sync
    // Chunk 0 already saved: Booths, Villages, Workers, Teams, Parties, Tasks, Issues, Jansampark, Surveys, and EVM config!
    // Full assembly voters (350k+) are queried dynamically from the server with search & pagination.
    // Sync is 100% complete here without locking the browser or saturating the DB pool.
    const boothCount = meta.booths?.length || 0;
    localStorage.setItem(SYNC_KEY, Date.now().toString());
    localStorage.setItem(SYNC_VOTER_COUNT_KEY, String(totalVotersOnServer));

    console.log(`[OfflineManager] ✅ Offline Metadata Sync complete (${boothCount} booths, EVM, team & surveys).`);

    dispatchSyncProgress({
        isSyncing: false,
        percent: 100,
        currentCount: boothCount,
        totalCount: boothCount,
        status: 'COMPLETED',
        message: `✓ सभी ${boothCount} बूथ, गाँव, टीम, ईवीएम व सर्वे सुरक्षित!`
    });

    precacheAppShellAndChunks();

    return boothCount;
}

export async function precacheAppShellAndChunks() {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    try {
        const cache = await caches.open('va-v16-dynamic');
        const coreRoutes = [
            '/',
            '/dashboard',
            '/voters',
            '/booths',
            '/workers',
            '/tasks',
            '/worker/tasks',
            '/events',
            '/poll-day',
            '/jansampark',
            '/issues',
            '/surveys',
            '/evm',
            '/reports',
            '/campaign-progress',
            '/settings'
        ];
        for (const route of coreRoutes) {
            fetch(route, { cache: 'no-cache' }).then(async (res) => {
                if (res.ok) {
                    await cache.put(route, res.clone());
                }
            }).catch(() => {});
        }
    } catch (e) {}
}

export default function OfflineManager() {
    const isSyncing = useRef(false);
    const syncTimer = useRef<any>(null);

    const triggerSync = useCallback(async (force = false) => {
        if (isSyncing.current || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
        isSyncing.current = true;
        try {
            const db = await openDB();
            await runSync(db, force);
        } catch (err) {
            console.warn('[OfflineManager] Sync note:', err);
            dispatchSyncProgress({
                isSyncing: false,
                percent: 0,
                currentCount: 0,
                totalCount: 0,
                status: 'IDLE'
            });
        } finally {
            isSyncing.current = false;
        }
    }, []);

    useEffect(() => {
        // 🛑 Guard: Offline voter sync must NEVER run on /admin routes!
        if (typeof window !== 'undefined') {
            const isAdmin = window.location.pathname.startsWith('/admin');
            if (isAdmin) {
                return;
            }
        }

        // Register service worker (only in production / deployed domains, unregister on localhost)
        if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                navigator.serviceWorker.getRegistrations().then(registrations => {
                    for (const reg of registrations) {
                        reg.unregister();
                    }
                }).catch(() => {});
            } else {
                navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
            }
        }

        // Online handler: trigger smart background delta sync (NEVER forced full re-download)
        const onOnline = () => {
            console.log('[OfflineManager] 🌐 Reconnected to internet! Checking delta updates and flushing queue...');
            setTimeout(() => triggerSync(false), 500);
        };
        window.addEventListener('online', onOnline);

        // Initial sync on app load (delta check)
        if (typeof navigator !== 'undefined' && navigator.onLine) {
            setTimeout(() => triggerSync(false), 800);
        }

        // Periodic background sync (delta check)
        syncTimer.current = setInterval(() => {
            if (typeof navigator !== 'undefined' && navigator.onLine) {
                triggerSync(false);
            }
        }, SYNC_INTERVAL_MS);

        return () => {
            window.removeEventListener('online', onOnline);
            if (syncTimer.current) clearInterval(syncTimer.current);
        };
    }, [triggerSync]);

    // Global developer & runtime triggers
    useEffect(() => {
        if (typeof window !== 'undefined') {
            (window as any).vaForceSync = () => triggerSync(true);
            (window as any).vaGetOfflineCount = async () => {
                const db = await openDB();
                return await countVotersInDB(db);
            };
        }
    }, [triggerSync]);

    return null;
}
