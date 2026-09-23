'use client';

import { useEffect } from 'react';
import { isInstalledOrNativeApp } from '@/lib/app-utils';

export default function ServiceWorkerRegister() {
    useEffect(() => {
        if (typeof window === 'undefined') return;

        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then((registrations) => {
                    for (const reg of registrations) {
                        reg.unregister();
                    }
                });
            }
            if ('caches' in window) {
                caches.keys().then((keys) => {
                    keys.forEach((k) => caches.delete(k));
                });
            }
            return;
        }

        const isApp = isInstalledOrNativeApp();
        const isAdmin = window.location.pathname.startsWith('/admin');

        // On desktop web browsers OR /admin routes:
        // Service Worker must NEVER run! Kill all existing registrations & caches.
        if (!isApp || isAdmin) {
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then((registrations) => {
                    for (const reg of registrations) {
                        reg.unregister().then(() => {
                            console.log('[SW] Unregistered active service worker on desktop/admin');
                        });
                    }
                });
            }
            if ('caches' in window) {
                caches.keys().then((keys) => {
                    keys.forEach((k) => caches.delete(k));
                });
            }
            return;
        }

        // Also check if logged in as SUPERADMIN or ADMIN
        fetch('/api/auth/session')
            .then(r => r.json())
            .then(s => {
                const role = s?.user?.role;
                if (role === 'SUPERADMIN' || role === 'ADMIN') {
                    if ('serviceWorker' in navigator) {
                        navigator.serviceWorker.getRegistrations().then(registrations => {
                            registrations.forEach(r => r.unregister());
                        });
                    }
                    if ('caches' in window) {
                        caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
                    }
                    return;
                }

                // Only register for on-field workers/candidates on mobile installed app
                if ('serviceWorker' in navigator) {
                    navigator.serviceWorker
                        .register('/sw.js')
                        .then((reg) => {
                            console.log('[SW] Registered successfully with scope:', reg.scope);
                            reg.update().catch(() => {});
                            if (reg.waiting) {
                                reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                            }
                            reg.onupdatefound = () => {
                                const installingWorker = reg.installing;
                                if (installingWorker) {
                                    installingWorker.onstatechange = () => {
                                        if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
                                            console.log('[SW] New version available, reloading clients...');
                                            installingWorker.postMessage({ type: 'SKIP_WAITING' });
                                        }
                                    };
                                }
                            };
                        })
                        .catch((err) => {
                            console.warn('[SW] Registration failed:', err);
                        });

                    let refreshing = false;
                    navigator.serviceWorker.addEventListener('controllerchange', () => {
                        if (!refreshing) {
                            refreshing = true;
                            console.log('[SW] Controller changed. Fresh code active.');
                        }
                    });
                }
            })
            .catch(() => {});
    }, []);

    return null;
}
