'use client';

import React, { useState, useEffect } from 'react';

interface AppLoadingScreenProps {
    text?: string;
    timeout?: number;
}

export default function AppLoadingScreen({ text = 'LOADING', timeout = 2500 }: AppLoadingScreenProps) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
        }, timeout);
        return () => clearTimeout(timer);
    }, [timeout]);

    if (!visible) return null;

    return (
        <div 
            onClick={() => setVisible(false)}
            style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            background: 'rgba(218, 235, 227, 0.45)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            userSelect: 'none',
            overflow: 'hidden',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            cursor: 'pointer'
        }}>
            {/* Subtle soft blue ambient glow in background */}
            <div style={{
                position: 'absolute',
                width: '360px',
                height: '360px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(37, 99, 235, 0.08) 0%, rgba(59, 130, 246, 0.03) 50%, transparent 70%)',
                filter: 'blur(40px)',
                pointerEvents: 'none'
            }} />

            {/* App Logo */}
            <div style={{
                marginBottom: '28px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                position: 'relative'
            }}>
                <img
                    src="/brand-icon.png?v=20260901"
                    alt="VoterAction"
                    style={{
                        height: '56px',
                        width: 'auto',
                        objectFit: 'contain',
                        animation: 'logoPulse 2.2s ease-in-out infinite'
                    }}
                />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1 }}>
                    <span style={{ fontSize: '24px', fontWeight: '950', letterSpacing: '-0.02em', color: '#0F172A' }}>
                        Voter<span style={{ color: '#C2410C' }}>Action</span>
                    </span>
                    <span style={{ fontSize: '8.5px', fontWeight: '800', letterSpacing: '2px', color: '#64748B', textTransform: 'uppercase', marginTop: '3px' }}>
                        इलेक्शन कैंपेन ऐप
                    </span>
                </div>
            </div>

            {/* Animated Equalizer Wave Bars (App Theme Gradient) */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                height: '52px',
                marginBottom: '28px'
            }}>
                {[
                    { height: '22px', delay: '0.1s' },
                    { height: '42px', delay: '0.35s' },
                    { height: '30px', delay: '0.55s' },
                    { height: '50px', delay: '0.2s' },
                    { height: '36px', delay: '0.45s' },
                    { height: '26px', delay: '0.65s' }
                ].map((bar, i) => (
                    <div
                        key={i}
                        style={{
                            width: '6px',
                            height: bar.height,
                            borderRadius: '10px',
                            background: 'linear-gradient(180deg, #3B82F6 0%, #2563EB 60%, #1D4ED8 100%)',
                            boxShadow: '0 2px 10px rgba(37, 99, 235, 0.35)',
                            animation: `equalize 1.1s ease-in-out infinite alternate ${bar.delay}`
                        }}
                    />
                ))}
            </div>

            {/* Shimmering Text */}
            <div style={{
                color: '#475569',
                fontSize: '13px',
                fontWeight: '800',
                letterSpacing: '7px',
                textTransform: 'uppercase',
                opacity: 0.85,
                animation: 'textShimmer 2s ease-in-out infinite'
            }}>
                {text}
            </div>

            <style jsx>{`
                @keyframes equalize {
                    0% {
                        transform: scaleY(0.35);
                        opacity: 0.5;
                    }
                    50% {
                        transform: scaleY(1.15);
                        opacity: 1;
                    }
                    100% {
                        transform: scaleY(0.3);
                        opacity: 0.45;
                    }
                }

                @keyframes logoPulse {
                    0%, 100% {
                        transform: translateY(0) scale(1);
                    }
                    50% {
                        transform: translateY(-4px) scale(1.03);
                    }
                }

                @keyframes textShimmer {
                    0%, 100% {
                        opacity: 0.65;
                        letter-spacing: 7px;
                    }
                    50% {
                        opacity: 1;
                        letter-spacing: 8px;
                    }
                }
            `}</style>
        </div>
    );
}
