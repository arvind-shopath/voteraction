'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { playVvpatDropSound } from './EvmSound';
import { Clock, Share2, Home, RotateCcw } from 'lucide-react';

interface VvpatSimulatorProps {
    candidateNumber: number;
    candidateName: string;
    partyName: string;
    partySymbol: string;
    photoUrl?: string;
    remainingVotes: number;
    isTeamMember?: boolean;
    onComplete?: () => void;
    onReset?: () => void;
    shareUrl?: string;
}

export const VvpatSimulator: React.FC<VvpatSimulatorProps> = ({
    candidateNumber,
    candidateName,
    partyName,
    partySymbol,
    photoUrl,
    remainingVotes,
    isTeamMember = false,
    onComplete,
    onReset,
    shareUrl
}) => {
    const [secondsLeft, setSecondsLeft] = useState(5);
    const [isDropped, setIsDropped] = useState(false);

    useEffect(() => {
        const timer = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(timer);
                    setIsDropped(true);
                    playVvpatDropSound();
                    if (onComplete) {
                        setTimeout(onComplete, 500);
                    }
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [onComplete]);

    const handleShareWhatsApp = () => {
        const text = `🗳️ *EVM डेमो मतदान अभ्यास*\n\nमैंने आगामी चुनाव में *${candidateName}* (${partyName}) को क्रमांक *#${candidateNumber}* पर वोट दिया है!\n\n👉 आप भी इस लिंक पर क्लिक करके अभी EVM पर वोट देने का अभ्यास करें:\n${shareUrl || (typeof window !== 'undefined' ? window.location.href : '')}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    };

    const isImage = partySymbol && (partySymbol.startsWith('http') || partySymbol.startsWith('/') || partySymbol.startsWith('data:'));

    return (
        <div style={{ maxWidth: '420px', margin: '0 auto', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            {/* TIMER BADGE */}
            {!isDropped && (
                <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(234, 179, 8, 0.2)', border: '1px solid #EAB308', color: '#FDE047', padding: '5px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '900' }}>
                        <Clock size={16} />
                        <span>{secondsLeft}s पर्ची डिस्प्ले (कृपया अपनी पर्ची देखें)</span>
                    </div>
                </div>
            )}

            {/* EXACT ECI VVPAT MACHINE 3D MODEL (MATCHING USER VECTOR IMAGE) */}
            <div style={{
                filter: 'drop-shadow(0 25px 40px rgba(0,0,0,0.75))',
                userSelect: 'none',
                maxWidth: '360px',
                margin: '0 auto'
            }}>
                {/* 1. TOP CURVED DOME HOOD WITH TWO NOTCHES */}
                <div style={{
                    width: '240px',
                    height: '28px',
                    margin: '0 auto',
                    background: 'linear-gradient(180deg, #3A6088 0%, #2A4868 100%)',
                    borderRadius: '24px 24px 0 0',
                    border: '3px solid #1E334A',
                    borderBottom: 'none',
                    position: 'relative',
                    boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.4)',
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '40px'
                }}>
                    {/* LEFT & RIGHT RIDGE NOTCHES */}
                    <div style={{ width: '8px', height: '14px', background: '#16283B', borderRadius: '0 0 4px 4px' }} />
                    <div style={{ width: '8px', height: '14px', background: '#16283B', borderRadius: '0 0 4px 4px' }} />
                </div>

                {/* 2. MAIN BLUE HOUSING BODY */}
                <div style={{
                    background: 'linear-gradient(180deg, #3A628B 0%, #274565 50%, #1D354E 100%)',
                    borderRadius: '32px 32px 14px 14px',
                    padding: '20px 18px 22px',
                    border: '4px solid #182B3E',
                    boxShadow: 'inset 0 4px 8px rgba(255,255,255,0.3), inset 0 -6px 12px rgba(0,0,0,0.5)',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                    {/* INNER RECESSED PRINTER FRAME */}
                    <div style={{
                        background: 'linear-gradient(180deg, #203A56 0%, #182D43 100%)',
                        borderRadius: '20px',
                        padding: '12px 12px 16px',
                        border: '2px solid #132437',
                        boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.6)'
                    }}>
                        {/* VVPAT EMBOSSED TITLE */}
                        <div style={{ textAlign: 'center', marginBottom: '8px', fontSize: '14px', fontWeight: '950', letterSpacing: '2.5px', color: '#DCE7F2', textShadow: '0 1px 2px rgba(0,0,0,0.6)' }}>
                            VVPAT
                        </div>

                        {/* 3. LARGE EXPANDED GLASS VIEWING SCREEN */}
                        <div style={{
                            background: 'linear-gradient(180deg, #020617 0%, #0F172A 100%)',
                            borderRadius: '16px',
                            padding: '16px 14px',
                            border: '4px solid #0B1622',
                            boxShadow: 'inset 0 8px 20px rgba(0,0,0,0.95), 0 0 15px rgba(34, 197, 94, 0.25)',
                            minHeight: '240px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            position: 'relative',
                            overflow: 'hidden'
                        }}>
                            {/* AMBIENT GREEN ILLUMINATION */}
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                background: 'radial-gradient(circle at 50% 35%, rgba(34, 197, 94, 0.28) 0%, transparent 75%)',
                                pointerEvents: 'none'
                            }} />

                            {/* PRINTED WHITE VVPAT BALLOT SLIP */}
                            <div style={{
                                width: '100%',
                                maxWidth: '285px',
                                background: '#FFFFFF',
                                color: '#000000',
                                borderRadius: '4px',
                                padding: '14px 16px',
                                boxShadow: '0 12px 28px rgba(0,0,0,0.9), inset 0 0 4px rgba(0,0,0,0.1)',
                                border: '1px dashed #475569',
                                transform: isDropped ? 'translateY(290px) scale(0.6)' : 'translateY(0)',
                                opacity: isDropped ? 0 : 1,
                                transition: 'all 0.75s cubic-bezier(0.55, 0.055, 0.675, 0.19)',
                                position: 'relative',
                                zIndex: 2
                            }}>
                                {/* SLIP HEADER */}
                                <div style={{ borderBottom: '2px solid #000', paddingBottom: '4px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '9px', fontWeight: '950', letterSpacing: '0.5px' }}>ELECTION COMMISSION OF INDIA</span>
                                    <span style={{ fontSize: '9px', fontWeight: '900' }}>VVPAT-2026</span>
                                </div>

                                {/* CANDIDATE ROW */}
                                <div style={{ display: 'grid', gridTemplateColumns: '22px 1fr 34px 40px', alignItems: 'center', gap: '6px', textAlign: 'left' }}>
                                    <div style={{ fontSize: '20px', fontWeight: '950', color: '#0F172A', fontFamily: 'monospace' }}>
                                        {candidateNumber}
                                    </div>
                                    <div style={{ minWidth: 0, paddingRight: '2px' }}>
                                        <div style={{
                                            fontSize: '12px',
                                            fontWeight: '950',
                                            lineHeight: 1.4,
                                            color: '#0F172A',
                                            wordBreak: 'break-word',
                                            paddingTop: '2px',
                                            paddingBottom: '1px',
                                            fontFamily: '"Noto Sans Devanagari", "Tiro Devanagari Hindi", "Segoe UI", system-ui, -apple-system, sans-serif'
                                        }}>
                                            {candidateName}
                                        </div>
                                        <div style={{
                                            fontSize: '10px',
                                            fontWeight: '800',
                                            color: '#475569',
                                            marginTop: '1px',
                                            lineHeight: 1.3,
                                            whiteSpace: 'nowrap',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            fontFamily: '"Noto Sans Devanagari", "Tiro Devanagari Hindi", "Segoe UI", system-ui, -apple-system, sans-serif'
                                        }}>
                                            {partyName}
                                        </div>
                                    </div>
                                    {/* CANDIDATE PHOTO */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {photoUrl && (photoUrl.startsWith('http') || photoUrl.startsWith('/') || photoUrl.startsWith('data:')) ? (
                                            <img src={photoUrl} alt="Photo" style={{ width: '34px', height: '34px', objectFit: 'cover', borderRadius: '3px', border: '1px solid #94A3B8' }} />
                                        ) : (
                                            <div style={{ width: '34px', height: '34px', borderRadius: '3px', background: '#F1F5F9', border: '1px solid #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                                                <svg viewBox="0 0 24 24" fill="#94A3B8" style={{ width: '22px', height: '22px' }}>
                                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                                </svg>
                                            </div>
                                        )}
                                    </div>
                                    {/* SYMBOL */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        {isImage ? (
                                            <img src={partySymbol} alt="Symbol" style={{ width: '40px', height: '40px', objectFit: 'contain' }} />
                                        ) : (
                                            <span style={{ fontSize: '30px', lineHeight: 1 }}>{partySymbol || '🚲'}</span>
                                        )}
                                    </div>
                                </div>

                                {/* SLIP FOOTER */}
                                <div style={{ marginTop: '10px', borderTop: '1px dashed #94A3B8', paddingTop: '4px', fontSize: '8px', color: '#64748B', display: 'flex', justifyContent: 'space-between', fontWeight: '700' }}>
                                    <span>SEALED BALLOT SLIP</span>
                                    <span>{new Date().toLocaleTimeString('hi-IN')}</span>
                                </div>
                            </div>

                            {isDropped && (
                                <div style={{ color: '#4ADE80', fontSize: '15px', fontWeight: '900', zIndex: 2, textAlign: 'center', animation: 'fadeIn 0.3s' }}>
                                    ✓ पर्ची ड्रॉप बॉक्स में जमा हो गई
                                </div>
                            )}
                        </div>

                        {/* 4. BARCODE LABEL & GREEN STATUS LED */}
                        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                            {/* WHITE SEAL PLATE */}
                            <div style={{ width: '90px', height: '18px', background: '#E2E8F0', borderRadius: '5px', border: '1.5px solid #0F172A', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <div style={{ width: '70px', height: '8px', background: 'repeating-linear-gradient(90deg, #1E293B, #1E293B 2px, #E2E8F0 2px, #E2E8F0 4px)' }} />
                            </div>

                            {/* BRIGHT GREEN STATUS LED */}
                            <div style={{
                                width: '13px',
                                height: '13px',
                                borderRadius: '50%',
                                background: '#22C55E',
                                boxShadow: '0 0 14px #22C55E, 0 0 6px #FFFFFF',
                                border: '1.5px solid #14532D',
                                marginTop: '2px'
                            }} />
                        </div>
                    </div>
                </div>

                {/* 5. TAPERED LIGHT GRAY LOWER COLLECTION BIN */}
                <div style={{
                    width: '300px',
                    margin: '-4px auto 0',
                    background: 'linear-gradient(180deg, #CBD5E1 0%, #BCC6D2 60%, #94A3B8 100%)',
                    borderRadius: '0 0 20px 20px',
                    padding: '24px 16px 18px',
                    border: '3px solid #64748B',
                    borderTop: 'none',
                    boxShadow: 'inset 0 3px 6px rgba(255,255,255,0.7), inset 0 -4px 8px rgba(0,0,0,0.3)',
                    textAlign: 'center',
                    clipPath: 'polygon(0% 0%, 100% 0%, 92% 100%, 8% 100%)'
                }}>
                    <div style={{ fontSize: '11px', fontWeight: '950', color: '#1E293B', letterSpacing: '1px', textTransform: 'uppercase' }}>
                        Election Commission of India
                    </div>
                </div>
            </div>

            {/* CONFIRMATION SECTION (APPEARS ONLY AFTER SLIP DROPS) */}
            {isDropped && (
                <div style={{ marginTop: '20px', animation: 'fadeIn 0.4s ease' }}>
                    <div style={{
                        background: 'linear-gradient(160deg, #F0FDF4 0%, #DCFCE7 100%)',
                        border: '2px solid #86EFAC',
                        color: '#15803D',
                        padding: '16px',
                        borderRadius: '18px',
                        fontWeight: '900',
                        fontSize: '16px',
                        textAlign: 'center',
                        lineHeight: 1.4,
                        boxShadow: '0 10px 25px rgba(34, 197, 94, 0.15), inset 0 1px 2px rgba(255,255,255,0.9)'
                    }}>
                        🎉 डेमो मतदान के लिए धन्यवाद!
                        <div style={{ fontSize: '15px', fontWeight: '800', color: '#166534', marginTop: '6px' }}>
                            आपका वोट प्रत्याशी <strong>{candidateName}</strong> को पड़ गया है।
                        </div>
                    </div>

                    {/* ACTION BUTTONS (SHARE & HOME) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
                        <button
                            onClick={handleShareWhatsApp}
                            style={{
                                width: '100%',
                                padding: '14px',
                                background: '#25D366',
                                color: 'white',
                                border: 'none',
                                borderRadius: '14px',
                                fontWeight: '900',
                                fontSize: '15px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                boxShadow: '0 8px 20px rgba(37, 211, 102, 0.3), inset 0 1px 1px rgba(255,255,255,0.3)'
                            }}
                        >
                            <Share2 size={20} />
                            व्हाट्सएप पर शेयर करें
                        </button>

                        {onReset && (
                            <button
                                onClick={onReset}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    background: 'linear-gradient(160deg, #F0F4FF 0%, #E6EDFB 100%)',
                                    color: '#2563EB',
                                    border: '1px solid rgba(37,99,235,0.3)',
                                    borderRadius: '14px',
                                    fontWeight: '800',
                                    fontSize: '14px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 12px rgba(37,99,235,0.12), inset 0 1px 1px rgba(255,255,255,0.9)'
                                }}
                            >
                                <RotateCcw size={16} />
                                दोबारा वोट देकर टेस्ट करें
                            </button>
                        )}

                        <Link
                            href="/dashboard"
                            style={{
                                width: '100%',
                                padding: '12px',
                                background: 'linear-gradient(160deg, #F8F5F0 0%, #EDE8DF 100%)',
                                color: '#475569',
                                border: '1px solid rgba(255,255,255,0.95)',
                                borderRadius: '14px',
                                fontWeight: '800',
                                fontSize: '14px',
                                textDecoration: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 12px rgba(80,65,50,0.1), inset 0 1px 1px rgba(255,255,255,0.9)'
                            }}
                        >
                            <Home size={18} />
                            होम पर जाएँ
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
};
