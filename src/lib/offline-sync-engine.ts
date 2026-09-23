export interface PendingMutation {
    id: string;
    type: 'VOTER_UPDATE' | 'TASK_CREATE' | 'ISSUE_CREATE' | 'PR_NOTE';
    data: any;
    timestamp: number;
    synced: boolean;
}

// In-memory / localStorage queue for pending offline edits
class OfflineSyncEngine {
    private isSyncing = false;
    private vpsUrl = 'https://voteraction.thefreelance.in';

    /**
     * Enqueue a local mutation to be pushed when online
     */
    async enqueueMutation(type: PendingMutation['type'], data: any) {
        const item: PendingMutation = {
            id: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            type,
            data,
            timestamp: Date.now(),
            synced: false
        };

        if (typeof window !== 'undefined') {
            const queue = this.getQueue();
            queue.push(item);
            localStorage.setItem('voteraction_pending_sync', JSON.stringify(queue));
            window.dispatchEvent(new CustomEvent('sync-queue-updated', { detail: { count: queue.length } }));
        }

        // Try syncing immediately in background if online
        this.triggerSync();
        return item;
    }

    getQueue(): PendingMutation[] {
        if (typeof window === 'undefined') return [];
        try {
            const raw = localStorage.getItem('voteraction_pending_sync');
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    }

    getPendingCount(): number {
        return this.getQueue().length;
    }

    /**
     * Trigger background synchronization with VPS
     */
    async triggerSync() {
        if (this.isSyncing) return;
        if (typeof navigator !== 'undefined' && !navigator.onLine) return;

        const queue = this.getQueue();
        if (queue.length === 0) return;

        this.isSyncing = true;
        try {
            const res = await fetch(`${this.vpsUrl}/api/sync/push`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mutations: queue })
            });

            if (res.ok) {
                const result = await res.json();
                if (result.success) {
                    localStorage.removeItem('voteraction_pending_sync');
                    if (typeof window !== 'undefined') {
                        window.dispatchEvent(new CustomEvent('sync-queue-updated', { detail: { count: 0 } }));
                    }
                    console.log(`[SYNC ENGINE] Successfully synced ${queue.length} offline mutations to VPS.`);
                }
            }
        } catch (err) {
            // Still offline or VPS temporarily unreachable - mutations remain safe in local queue
            console.log('[SYNC ENGINE] VPS unreachable. Mutations safely queued locally.');
        } finally {
            this.isSyncing = false;
        }
    }
}

export const syncEngine = new OfflineSyncEngine();
