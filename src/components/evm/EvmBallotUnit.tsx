'use client';

import React, { useState, useEffect } from 'react';
import { playEvmBeep, warmUpAudio } from './EvmSound';
import { DummyCandidate } from '@/app/actions/evm';

interface EvmBallotUnitProps {
    candidates: DummyCandidate[];
    targetNumber: number;
    onVoteCast: (candidateNumber: number) => void;
    assemblyName?: string;
    disabled?: boolean;
    disabledMessage?: string;
}

export const EvmBallotUnit: React.FC<EvmBallotUnitProps> = ({
    candidates,
    targetNumber,
    onVoteCast,
    assemblyName,
    disabled = false,
    disabledMessage
}) => {
    const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
    const [isBeeping, setIsBeeping] = useState(false);

    // Pre-warm audio on initial interaction
    useEffect(() => {
        const handleUserInteraction = () => {
            warmUpAudio();
            window.removeEventListener('pointerdown', handleUserInteraction);
            window.removeEventListener('touchstart', handleUserInteraction);
        };
        window.addEventListener('pointerdown', handleUserInteraction);
        window.addEventListener('touchstart', handleUserInteraction);
        return () => {
            window.removeEventListener('pointerdown', handleUserInteraction);
            window.removeEventListener('touchstart', handleUserInteraction);
        };
    }, []);

    const handlePressButton = (candNum: number, hasData: boolean) => {
        if (!hasData || disabled || selectedCandidate !== null || isBeeping) {
            return;
        }

        // 1. INSTANT: Light up Red LED and start authentic EVM Buzzer Beep at 0.00ms
        setSelectedCandidate(candNum);
        setIsBeeping(true);
        playEvmBeep(1.8);

        // 2. TIMED TRANSITION: Keep voter on Ballot Unit while beep plays, then transition to VVPAT
        setTimeout(() => {
            setIsBeeping(false);
            onVoteCast(candNum);
        }, 1800);
    };

    return (
        <div style={{ maxWidth: '440px', margin: '0 auto', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            {/* REALISTIC CREAM / OFF-WHITE PLASTIC EVM CASING */}
            <div style={{
                background: 'linear-gradient(180deg, #F3F4F6 0%, #E5E7EB 50%, #D1D5DB 100%)',
                borderRadius: '24px',
                padding: '12px 12px 18px',
                boxShadow: '0 25px 50px rgba(0, 0, 0, 0.7), inset 0 2px 4px rgba(255, 255, 255, 0.9), inset 0 -4px 8px rgba(0, 0, 0, 0.25)',
                border: '4px solid #CBD5E1',
                userSelect: 'none'
            }}>
                {/* EVM TOP STATUS STRIP */}
                <div style={{
                    background: 'linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 100%)',
                    borderRadius: '14px',
                    padding: '8px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '10px',
                    border: '1.5px solid #94A3B8',
                    boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.8), 0 2px 4px rgba(0,0,0,0.1)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {/* GREEN READY LED */}
                        <div style={{
                            width: '14px',
                            height: '14px',
                            borderRadius: '50%',
                            background: !disabled && selectedCandidate === null ? '#22C55E' : '#64748B',
                            boxShadow: !disabled && selectedCandidate === null ? '0 0 12px #22C55E, inset 0 1px 2px #FFFFFF' : 'none',
                            border: '1px solid #166534',
                            transition: 'all 0.3s'
                        }} />
                        <span style={{ fontSize: '12px', fontWeight: '950', color: '#1E293B', letterSpacing: '1px' }}>
                            READY
                        </span>
                    </div>

                    {/* USER REQUESTED: DEMO EVM WITH HINDI ASSEMBLY NAME */}
                    <div style={{ textAlign: 'center' }}>
                        <div style={{
                            fontSize: '13px',
                            fontWeight: '950',
                            color: '#0F172A',
                            letterSpacing: '1px',
                            textTransform: 'uppercase',
                            background: '#FFFFFF',
                            padding: '2px 10px',
                            borderRadius: '6px',
                            border: '1px solid #CBD5E1',
                            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.08)'
                        }}>
                            DEMO EVM
                        </div>
                        {assemblyName && (
                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#1E293B', marginTop: '2px' }}>
                                {assemblyName}
                            </div>
                        )}
                    </div>

                    <div style={{ fontSize: '10px', fontWeight: '800', color: '#475569', background: '#F1F5F9', padding: '2px 6px', borderRadius: '4px', border: '1px solid #CBD5E1' }}>
                        ECI-M3
                    </div>
                </div>

                {disabled && disabledMessage && (
                    <div style={{
                        background: '#FEF2F2',
                        border: '2px solid #FCA5A5',
                        color: '#991B1B',
                        padding: '10px',
                        borderRadius: '10px',
                        marginBottom: '10px',
                        textAlign: 'center',
                        fontWeight: '800',
                        fontSize: '13px'
                    }}>
                        {disabledMessage}
                    </div>
                )}

                {/* 16 BALLOT ROWS CONTAINER (WHITE PAPER ON LEFT, CREAM BUTTON PANEL ON RIGHT) */}
                <div style={{
                    background: '#FFFFFF',
                    borderRadius: '12px',
                    border: '2px solid #94A3B8',
                    overflow: 'hidden',
                    boxShadow: '0 4px 10px rgba(0,0,0,0.15), inset 0 1px 2px rgba(0,0,0,0.1)'
                }}>
                    {candidates.map((cand) => {
                        const isSelected = selectedCandidate === cand.number;
                        const hasData = Boolean(cand.name && cand.name.trim().length > 0);
                        const isImage = cand.symbol && (cand.symbol.startsWith('http') || cand.symbol.startsWith('/') || cand.symbol.startsWith('data:'));

                        return (
                                <div
                                key={cand.number}
                                style={{
                                    display: 'grid',
                                    gridTemplateColumns: '32px 1fr 42px 44px 28px 52px',
                                    alignItems: 'center',
                                    borderBottom: cand.number === 16 ? 'none' : '1px solid #94A3B8',
                                    background: isSelected ? '#EFF6FF' : '#FFFFFF',
                                    transition: 'background 0.2s',
                                    minHeight: '48px'
                                }}
                            >
                                {/* 1. NUMBER COLUMN (PURE WHITE PAPER WITH BORDER) */}
                                <div style={{
                                    fontSize: '15px',
                                    fontWeight: '900',
                                    color: '#0F172A',
                                    textAlign: 'center',
                                    fontFamily: 'monospace',
                                    borderRight: '1.5px solid #CBD5E1',
                                    height: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: '#FFFFFF'
                                }}>
                                    {cand.number}
                                </div>

                                {/* 2. CANDIDATE NAME & DETAILS COLUMN */}
                                <div style={{
                                    padding: '4px 8px 4px',
                                    borderRight: '1.5px solid #CBD5E1',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    background: '#FFFFFF',
                                    minWidth: 0
                                }}>
                                    {hasData ? (
                                        <>
                                            <div style={{
                                                fontSize: '13px',
                                                fontWeight: '950',
                                                lineHeight: 1.4,
                                                color: '#0F172A',
                                                wordBreak: 'break-word',
                                                paddingTop: '2px',
                                                paddingBottom: '1px',
                                                fontFamily: '"Noto Sans Devanagari", "Tiro Devanagari Hindi", "Segoe UI", system-ui, -apple-system, sans-serif'
                                            }}>
                                                {cand.name}
                                            </div>
                                            {cand.party && (
                                                <div style={{
                                                    fontSize: '10.5px',
                                                    fontWeight: '800',
                                                    color: '#475569',
                                                    lineHeight: 1.3,
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    fontFamily: '"Noto Sans Devanagari", "Tiro Devanagari Hindi", "Segoe UI", system-ui, -apple-system, sans-serif'
                                                }}>
                                                    {cand.party}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div style={{ height: '16px' }} />
                                    )}
                                </div>

                                {/* 3. CANDIDATE PHOTO COLUMN (NEW: PASSPORT STYLE PHOTO) */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRight: '1.5px solid #CBD5E1',
                                    height: '100%',
                                    padding: '2px',
                                    background: '#FFFFFF'
                                }}>
                                    {hasData ? (
                                        cand.photoUrl && (cand.photoUrl.startsWith('http') || cand.photoUrl.startsWith('/') || cand.photoUrl.startsWith('data:')) ? (
                                            <img
                                                src={cand.photoUrl}
                                                alt={cand.name}
                                                style={{
                                                    width: '36px',
                                                    height: '36px',
                                                    objectFit: 'cover',
                                                    borderRadius: '3px',
                                                    border: '1px solid #94A3B8',
                                                    background: '#F8FAFC'
                                                }}
                                            />
                                        ) : (
                                            /* Generic candidate silhouette / passport photo placeholder */
                                            <div style={{
                                                width: '36px',
                                                height: '36px',
                                                borderRadius: '3px',
                                                background: '#F1F5F9',
                                                border: '1px solid #CBD5E1',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                overflow: 'hidden'
                                            }}>
                                                <svg viewBox="0 0 24 24" fill="#94A3B8" style={{ width: '26px', height: '26px' }}>
                                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                                </svg>
                                            </div>
                                        )
                                    ) : (
                                        <div style={{ width: '36px', height: '36px' }} />
                                    )}
                                </div>

                                {/* 4. DEDICATED PARTY LOGO / SYMBOL COLUMN (SEPARATED BY LINE) */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    borderRight: '2px solid #64748B',
                                    height: '100%',
                                    padding: '2px',
                                    background: '#FFFFFF'
                                }}>
                                    {hasData && cand.symbol && (
                                        isImage ? (
                                            <img
                                                src={cand.symbol}
                                                alt="Symbol"
                                                style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                                            />
                                        ) : (
                                            <span style={{ fontSize: '24px', lineHeight: 1 }}>{cand.symbol}</span>
                                        )
                                    )}
                                </div>

                                {/* 5. RED LED INDICATOR COLUMN (CREAM BEVELED HOUSING) */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    height: '100%',
                                    background: 'linear-gradient(180deg, #F1F5F9 0%, #E2E8F0 100%)',
                                    borderRight: '1px solid #CBD5E1'
                                }}>
                                    {/* RAISED BEVELED LED SOCKET */}
                                    <div style={{
                                        width: '16px',
                                        height: '16px',
                                        borderRadius: '50%',
                                        background: isSelected ? '#EF4444' : '#475569',
                                        boxShadow: isSelected
                                            ? '0 0 16px #EF4444, 0 0 4px #FFFFFF, inset 0 2px 3px #FFFFFF'
                                            : 'inset 0 2px 3px rgba(0,0,0,0.6)',
                                        border: '1.5px solid #1E293B',
                                        transition: 'all 0.15s ease-in-out'
                                    }} />
                                </div>

                                {/* 6. 3D RAISED BLUE PUSH BUTTON COLUMN (CREAM HOUSING) */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    height: '100%',
                                    padding: '4px 6px',
                                    background: 'linear-gradient(180deg, #F1F5F9 0%, #E2E8F0 100%)'
                                }}>
                                    <button
                                        type="button"
                                        disabled={disabled || selectedCandidate !== null || !hasData}
                                        onClick={() => handlePressButton(cand.number, hasData)}
                                        aria-label={`Vote for candidate ${cand.number}`}
                                        style={{
                                            width: '46px',
                                            height: '32px',
                                            background: isSelected
                                                ? 'linear-gradient(180deg, #1E40AF 0%, #172554 100%)'
                                                : (hasData
                                                    ? 'linear-gradient(180deg, #3B82F6 0%, #2563EB 40%, #1D4ED8 100%)'
                                                    : 'linear-gradient(180deg, #94A3B8 0%, #64748B 100%)'),
                                            borderRadius: '8px',
                                            border: hasData ? '2px solid #1E3A8A' : '1.5px solid #475569',
                                            cursor: disabled || selectedCandidate !== null || !hasData ? 'not-allowed' : 'pointer',
                                            /* 3D RAISED TACTILE BUTTON SHADOWS */
                                            boxShadow: isSelected
                                                ? 'inset 0 3px 6px rgba(0,0,0,0.8)'
                                                : (hasData
                                                    ? '0 5px 8px rgba(0, 0, 0, 0.4), inset 0 2px 3px rgba(255, 255, 255, 0.7), inset 0 -2px 4px rgba(0, 0, 0, 0.4)'
                                                    : '0 2px 4px rgba(0,0,0,0.2), inset 0 1px 2px rgba(255,255,255,0.4)'),
                                            transform: isSelected ? 'translateY(3px) scale(0.95)' : 'none',
                                            transition: 'all 0.1s ease',
                                            outline: 'none',
                                            opacity: hasData ? 1 : 0.65
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* FOOTER TEXT */}
                <div style={{ textAlign: 'center', marginTop: '12px', fontSize: '11px', fontWeight: '900', color: '#475569', letterSpacing: '0.8px' }}>
                    ELECTION COMMISSION OF INDIA • भारत निर्वाचन आयोग
                </div>
            </div>
        </div>
    );
};
