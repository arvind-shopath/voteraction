'use client';

import React, { useState } from 'react';
import { Wrench, WifiOff, X } from 'lucide-react';

export default function MaintenanceNoticeBanner({ isMaintenanceMode }: { isMaintenanceMode: boolean }) {
    const [dismissed, setDismissed] = useState(false);

    if (!isMaintenanceMode || dismissed) return null;

    return (
        <div style={{
            background: 'linear-gradient(90deg, #D97706 0%, #B45309 100%)',
            color: 'white',
            padding: '10px 16px',
            fontSize: '13px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            boxShadow: '0 4px 12px rgba(180, 83, 9, 0.25)',
            position: 'sticky',
            top: 0,
            zIndex: 9999,
            borderBottom: '1px solid rgba(255, 255, 255, 0.2)'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                <div style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '8px',
                    background: 'rgba(255, 255, 255, 0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                }}>
                    <Wrench size={16} color="white" />
                </div>
                <div style={{ lineHeight: '1.4' }}>
                    <span style={{ fontWeight: '900', letterSpacing: '0.3px', marginRight: '6px' }}>
                        🛠️ सर्वर मेंटेनेंस जारी है:
                    </span>
                    <span style={{ opacity: 0.95 }}>
                        आप ऑफलाइन मोड में बिना किसी रुकावट काम जारी रख सकते हैं। डेटा मेंटेनेंस पूरा होने के बाद अपने आप सिंक हो जाएगा।
                    </span>
                </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <span style={{
                    fontSize: '11px',
                    background: 'rgba(0, 0, 0, 0.25)',
                    padding: '3px 8px',
                    borderRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                }}>
                    <WifiOff size={12} /> ऑफलाइन सक्रिय
                </span>
                <button
                    onClick={() => setDismissed(true)}
                    style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'white',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: 0.8
                    }}
                    title="बंद करें"
                >
                    <X size={18} />
                </button>
            </div>
        </div>
    );
}
