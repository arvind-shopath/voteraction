'use client';
import React, { useState, useEffect } from 'react';
import { useView } from '@/context/ViewContext';
import { Zap } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function WorkerFAB() {
    const { effectiveRole } = useView();
    const pathname = usePathname();
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const check = () => {
            setIsModalOpen(document.body.classList.contains('has-modal-open'));
        };
        check();
        const observer = new MutationObserver(check);
        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    // Don't show if already on war room page or modal is open
    if (pathname === '/poll-day' || isModalOpen) return null;

    return (
        <div className="worker-fab" data-floating-action="true" style={{ position: 'fixed', bottom: '96px', right: '24px', zIndex: 9999 }}>
            <Link
                href="/poll-day"
                title="मतदान वाररूम - LIVE (Poll Day War Room)"
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    textDecoration: 'none',
                    cursor: 'pointer',
                    animation: 'bounce-in 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                }}
            >
                {/* Label Pill: "वाररूम" */}
                <span
                    style={{
                        background: 'linear-gradient(155deg, #FFFFFF 0%, #FEF2F2 100%)',
                        color: '#DC2626',
                        padding: '6px 12px',
                        borderRadius: '14px',
                        fontSize: '12px',
                        fontWeight: '950',
                        letterSpacing: '0.3px',
                        border: '1.5px solid #FECACA',
                        boxShadow: '0 6px 16px rgba(220, 38, 38, 0.18), inset 0 1px 1px #FFFFFF',
                        whiteSpace: 'nowrap',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}
                >
                    <span
                        style={{
                            width: '7px',
                            height: '7px',
                            borderRadius: '50%',
                            background: '#EF4444',
                            display: 'inline-block',
                            boxShadow: '0 0 6px #EF4444'
                        }}
                    />
                    वाररूम
                </span>

                {/* Circular FAB Button with Live Indicator */}
                <div
                    style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 8px 25px -4px rgba(239, 68, 68, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.2) inset',
                        position: 'relative',
                        flexShrink: 0
                    }}
                >
                    <Zap size={26} fill="white" />
                    {/* Live Green Pulsing Indicator */}
                    <span
                        style={{
                            position: 'absolute',
                            top: '-2px',
                            right: '-2px',
                            width: '14px',
                            height: '14px',
                            background: '#10B981',
                            borderRadius: '50%',
                            border: '2.5px solid white',
                            boxShadow: '0 0 8px #10B981'
                        }}
                    />
                </div>
            </Link>

            <style jsx>{`
                @keyframes bounce-in {
                    0% { transform: scale(0); opacity: 0; }
                    60% { transform: scale(1.08); opacity: 1; }
                    100% { transform: scale(1); }
                }
            `}</style>
        </div>
    );
}
