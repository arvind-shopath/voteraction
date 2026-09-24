'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
    Check, X, Minus, RotateCcw, Phone, MessageCircle, 
    Edit, ChevronRight, User, Home, Shield, Award, Sparkles,
    CheckCircle2, XCircle, AlertCircle
} from 'lucide-react';

interface VoterSwipeCardStackProps {
    voters: any[];
    onSupportChange: (voterId: number, status: 'FAVOR' | 'OPPOSE' | 'NEUTRAL', voter?: any) => Promise<void>;
    onEditVoter: (voter: any) => void;
    onViewSlip?: (voter: any) => void;
    canDirectCall?: boolean;
    canWhatsAppSlip?: boolean;
    isMobile?: boolean;
    onSwitchToTable: () => void;
}

export default function VoterSwipeCardStack({
    voters,
    onSupportChange,
    onEditVoter,
    onViewSlip,
    canDirectCall = true,
    canWhatsAppSlip = true,
    isMobile = true,
    onSwitchToTable
}: VoterSwipeCardStackProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [flyingDirection, setFlyingDirection] = useState<'left' | 'right' | 'up' | null>(null);
    const [lastAction, setLastAction] = useState<{ voterId: number; prevStatus: any; index: number } | null>(null);
    const [showUndo, setShowUndo] = useState(false);
    const undoTimerRef = useRef<any>(null);

    const startPosRef = useRef({ x: 0, y: 0 });
    const currentVoter = voters[currentIndex];
    const nextVoter = voters[currentIndex + 1];

    // Reset index if filter changes and index out of bounds
    useEffect(() => {
        if (currentIndex >= voters.length && voters.length > 0) {
            setCurrentIndex(0);
        }
    }, [voters.length, currentIndex]);

    // Handle touch/mouse start
    const handleStart = (clientX: number, clientY: number) => {
        if (flyingDirection) return;
        setIsDragging(true);
        startPosRef.current = { x: clientX, y: clientY };
        setDragOffset({ x: 0, y: 0 });
    };

    // Handle touch/mouse move
    const handleMove = (clientX: number, clientY: number) => {
        if (!isDragging || flyingDirection) return;
        const dx = clientX - startPosRef.current.x;
        const dy = clientY - startPosRef.current.y;
        setDragOffset({ x: dx, y: dy });
    };

    // Perform action
    const triggerSwipe = useCallback(async (direction: 'left' | 'right' | 'up') => {
        if (!currentVoter || flyingDirection) return;

        setFlyingDirection(direction);

        const statusMap: Record<string, 'FAVOR' | 'OPPOSE' | 'NEUTRAL'> = {
            right: 'FAVOR',
            left: 'OPPOSE',
            up: 'NEUTRAL'
        };
        const newStatus = statusMap[direction];

        // Save last action for undo
        setLastAction({
            voterId: currentVoter.id,
            prevStatus: currentVoter.supportStatus,
            index: currentIndex
        });
        setShowUndo(true);
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
        undoTimerRef.current = setTimeout(() => setShowUndo(false), 5000);

        // Execute support update
        try {
            await onSupportChange(currentVoter.id, newStatus, currentVoter);
        } catch (e) {
            console.error('Error updating swipe support:', e);
        }

        // Advance to next card after animation
        setTimeout(() => {
            setFlyingDirection(null);
            setDragOffset({ x: 0, y: 0 });
            setCurrentIndex(prev => prev + 1);
        }, 280);
    }, [currentVoter, currentIndex, flyingDirection, onSupportChange]);

    // Handle touch/mouse end
    const handleEnd = () => {
        if (!isDragging || flyingDirection) return;
        setIsDragging(false);

        const { x, y } = dragOffset;
        const threshold = 85;

        if (x > threshold) {
            triggerSwipe('right');
        } else if (x < -threshold) {
            triggerSwipe('left');
        } else if (y < -threshold && Math.abs(x) < 70) {
            triggerSwipe('up');
        } else {
            // Spring back
            setDragOffset({ x: 0, y: 0 });
        }
    };

    // Skip to next card
    const handleSkip = () => {
        if (flyingDirection || !currentVoter) return;
        setFlyingDirection('up');
        setTimeout(() => {
            setFlyingDirection(null);
            setDragOffset({ x: 0, y: 0 });
            setCurrentIndex(prev => prev + 1);
        }, 220);
    };

    // Undo last action
    const handleUndo = async () => {
        if (!lastAction) return;
        const { voterId, prevStatus, index } = lastAction;
        try {
            await onSupportChange(voterId, prevStatus || 'NEUTRAL');
        } catch (e) {}
        setCurrentIndex(index);
        setShowUndo(false);
        setLastAction(null);
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };

    if (!voters || voters.length === 0) {
        return (
            <div style={{
                background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                borderRadius: '24px',
                padding: '40px 20px',
                textAlign: 'center',
                boxShadow: '0 10px 30px rgba(0,0,0,0.06)',
                margin: '20px auto',
                maxWidth: '480px'
            }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📋</div>
                <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#1E2B20' }}>कोई मतदाता नहीं मिला</h3>
                <p style={{ fontSize: '13px', color: '#657166', marginTop: '6px' }}>
                    कृपया फिल्टर बदलकर या सर्च खाली करके पुनः प्रयास करें।
                </p>
                <button
                    onClick={onSwitchToTable}
                    style={{
                        marginTop: '18px',
                        padding: '10px 20px',
                        background: '#2563EB',
                        color: 'white',
                        border: 'none',
                        borderRadius: '12px',
                        fontWeight: 800,
                        cursor: 'pointer'
                    }}
                >
                    तालिका व्यू पर जाएं
                </button>
            </div>
        );
    }

    if (currentIndex >= voters.length) {
        return (
            <div style={{
                background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                borderRadius: '26px',
                padding: '44px 24px',
                textAlign: 'center',
                boxShadow: '0 18px 40px -6px rgba(70, 55, 40, 0.22), inset 0 2px 2px #FFFFFF',
                margin: '20px auto',
                maxWidth: '480px',
                border: '1.5px solid rgba(255,255,255,0.9)'
            }}>
                <div style={{ fontSize: '52px', marginBottom: '14px' }}>🎉</div>
                <h2 style={{ fontSize: '22px', fontWeight: 950, color: '#1E2B20' }}>
                    सभी कार्ड्स पूरे हो गए!
                </h2>
                <p style={{ fontSize: '14px', color: '#657166', marginTop: '8px', lineHeight: 1.5 }}>
                    आपने वर्तमान सूची के सभी {voters.length} मतदाताओं का स्वाइप पूरा कर लिया है।
                </p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '22px' }}>
                    <button
                        onClick={() => setCurrentIndex(0)}
                        style={{
                            padding: '12px 22px',
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #F5F1E9 100%)',
                            color: '#1E2B20',
                            border: '1.5px solid #CBD5E1',
                            borderRadius: '14px',
                            fontWeight: 900,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.06)'
                        }}
                    >
                        <RotateCcw size={16} /> दोबारा शुरू करें
                    </button>
                    <button
                        onClick={onSwitchToTable}
                        style={{
                            padding: '12px 22px',
                            background: '#16A34A',
                            color: 'white',
                            border: 'none',
                            borderRadius: '14px',
                            fontWeight: 900,
                            cursor: 'pointer',
                            boxShadow: '0 6px 16px rgba(22, 163, 74, 0.3)'
                        }}
                    >
                        तालिका सूची देखें
                    </button>
                </div>
            </div>
        );
    }

    // Dynamic rotation and transform calculations
    const rotation = dragOffset.x * 0.07;
    let cardTransform = `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) rotate(${rotation}deg)`;
    if (flyingDirection === 'right') {
        cardTransform = 'translate3d(550px, 40px, 0) rotate(24deg)';
    } else if (flyingDirection === 'left') {
        cardTransform = 'translate3d(-550px, 40px, 0) rotate(-24deg)';
    } else if (flyingDirection === 'up') {
        cardTransform = 'translate3d(0, -550px, 0) scale(0.85)';
    }

    // Stamp Opacities
    const rightStampOpacity = Math.min(Math.max((dragOffset.x - 25) / 75, 0), 1);
    const leftStampOpacity = Math.min(Math.max((-dragOffset.x - 25) / 75, 0), 1);
    const upStampOpacity = Math.min(Math.max((-dragOffset.y - 25) / 75, 0), Math.abs(dragOffset.x) < 50 ? 1 : 0);

    return (
        <div style={{ maxWidth: '440px', margin: '0 auto', padding: '10px 4px 40px 4px', userSelect: 'none' }}>
            {/* Top Navigation & Progress Row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', padding: '0 8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 900, color: '#1E2B20', background: 'rgba(255,255,255,0.75)', padding: '4px 10px', borderRadius: '10px', border: '1px solid rgba(207,214,196,0.6)' }}>
                        🃏 कार्ड {currentIndex + 1} / {voters.length}
                    </span>
                    <div style={{ width: isMobile ? '80px' : '110px', height: '6px', background: 'rgba(0,0,0,0.08)', borderRadius: '10px', overflow: 'hidden' }}>
                        <div style={{ width: `${((currentIndex + 1) / voters.length) * 100}%`, height: '100%', background: '#16A34A', borderRadius: '10px', transition: 'width 0.3s' }}></div>
                    </div>
                </div>

                <button
                    onClick={onSwitchToTable}
                    style={{
                        padding: '6px 12px',
                        background: 'rgba(255,255,255,0.85)',
                        border: '1.5px solid rgba(207, 214, 196, 0.75)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 800,
                        color: '#475569',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px'
                    }}
                >
                    <span>📋 तालिका व्यू</span>
                </button>
            </div>

            {/* Gesture Hint Bar */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 14px',
                background: 'rgba(255,255,255,0.5)',
                borderRadius: '12px',
                fontSize: '11px',
                fontWeight: 800,
                color: '#64748B',
                marginBottom: '14px',
                border: '1px solid rgba(255,255,255,0.6)'
            }}>
                <span style={{ color: '#DC2626' }}>👈 बाएँ: विपक्ष</span>
                <span style={{ color: '#D97706' }}>👆 ऊपर: न्यूट्रल</span>
                <span style={{ color: '#16A34A' }}>दाएँ: पक्ष 👉</span>
            </div>

            {/* Interactive Card Deck Stage */}
            <div style={{ position: 'relative', height: isMobile ? '430px' : '450px', width: '100%', perspective: '1000px' }}>
                {/* Peek Behind: Next Card (Card N+1) */}
                {nextVoter && (
                    <div
                        style={{
                            position: 'absolute',
                            top: '12px',
                            left: '4px',
                            right: '4px',
                            bottom: '0',
                            background: 'linear-gradient(160deg, #FAF8F5 0%, #F5F1E9 100%)',
                            borderRadius: '26px',
                            border: '1.5px solid rgba(255, 255, 255, 0.7)',
                            transform: 'scale(0.95)',
                            transformOrigin: 'bottom center',
                            boxShadow: '0 8px 24px rgba(70, 55, 40, 0.12)',
                            opacity: 0.7,
                            zIndex: 1,
                            pointerEvents: 'none',
                            padding: '24px'
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', opacity: 0.5 }}>
                            <span style={{ fontWeight: 800, color: '#94A3B8' }}>#{nextVoter.serialNumber || nextVoter.id}</span>
                            <span style={{ fontWeight: 800, color: '#94A3B8' }}>{nextVoter.epic || 'EPIC'}</span>
                        </div>
                        <h3 style={{ fontSize: '20px', fontWeight: 900, color: '#64748B', marginTop: '16px' }}>{nextVoter.name}</h3>
                    </div>
                )}

                {/* Active Top Card (Card N) */}
                <div
                    onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
                    onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
                    onMouseUp={handleEnd}
                    onMouseLeave={handleEnd}
                    onTouchStart={(e) => handleStart(e.touches[0].clientX, e.touches[0].clientY)}
                    onTouchMove={(e) => handleMove(e.touches[0].clientX, e.touches[0].clientY)}
                    onTouchEnd={handleEnd}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'linear-gradient(165deg, #FFFFFF 0%, #FAF8F5 100%)',
                        borderRadius: '26px',
                        border: '2px solid rgba(255, 255, 255, 0.95)',
                        padding: isMobile ? '20px 18px' : '24px 22px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: isDragging 
                            ? '0 24px 50px -10px rgba(60, 45, 30, 0.3), inset 0 2.5px 2px #FFFFFF' 
                            : '0 18px 40px -6px rgba(70, 55, 40, 0.22), 0 4px 12px rgba(0, 0, 0, 0.06), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.18)',
                        transform: cardTransform,
                        transition: isDragging ? 'none' : 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s',
                        zIndex: 2,
                        cursor: isDragging ? 'grabbing' : 'grab',
                        touchAction: 'none'
                    }}
                >
                    {/* Dynamic Floating Stamp Badges */}
                    {rightStampOpacity > 0 && (
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            left: '20px',
                            border: '3px solid #16A34A',
                            color: '#16A34A',
                            background: 'rgba(220, 252, 231, 0.92)',
                            fontWeight: 950,
                            fontSize: '20px',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            transform: 'rotate(-14deg)',
                            opacity: rightStampOpacity,
                            pointerEvents: 'none',
                            zIndex: 10
                        }}>
                            🟢 पक्ष (FAVOR)
                        </div>
                    )}
                    {leftStampOpacity > 0 && (
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            border: '3px solid #DC2626',
                            color: '#DC2626',
                            background: 'rgba(254, 226, 226, 0.92)',
                            fontWeight: 950,
                            fontSize: '20px',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            transform: 'rotate(14deg)',
                            opacity: leftStampOpacity,
                            pointerEvents: 'none',
                            zIndex: 10
                        }}>
                            🔴 विपक्ष (OPPOSE)
                        </div>
                    )}
                    {upStampOpacity > 0 && (
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            left: '50%',
                            transform: 'translateX(-50%) rotate(0deg)',
                            border: '3px solid #D97706',
                            color: '#D97706',
                            background: 'rgba(254, 243, 199, 0.92)',
                            fontWeight: 950,
                            fontSize: '18px',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            opacity: upStampOpacity,
                            pointerEvents: 'none',
                            zIndex: 10
                        }}>
                            🟡 तटस्थ (NEUTRAL)
                        </div>
                    )}

                    {/* Card Top: Booth, Serial & EPIC */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{
                                    background: 'linear-gradient(135deg, #1E2B20 0%, #334155 100%)',
                                    color: 'white',
                                    fontSize: '11px',
                                    fontWeight: 900,
                                    padding: '3px 8px',
                                    borderRadius: '8px'
                                }}>
                                    क्र. #{currentVoter.serialNumber || currentVoter.id}
                                </span>
                                {currentVoter.boothNumber && (
                                    <span style={{
                                        background: '#F1F5F9',
                                        color: '#475569',
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        padding: '3px 8px',
                                        borderRadius: '8px',
                                        border: '1px solid #E2E8F0'
                                    }}>
                                        बूथ #{currentVoter.boothNumber}
                                    </span>
                                )}
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    color: '#0284C7',
                                    background: '#E0F2FE',
                                    padding: '3px 8px',
                                    borderRadius: '8px',
                                    fontFamily: 'monospace'
                                }}>
                                    {currentVoter.epic || 'बिना EPIC'}
                                </span>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onEditVoter(currentVoter);
                                    }}
                                    style={{
                                        background: '#F8FAFC',
                                        border: '1px solid #CBD5E1',
                                        borderRadius: '8px',
                                        padding: '4px 8px',
                                        fontSize: '11px',
                                        fontWeight: 800,
                                        color: '#334155',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '3px'
                                    }}
                                    title="वोटर विवरण एडिट करें"
                                >
                                    <Edit size={12} /> एडिट
                                </button>
                            </div>
                        </div>

                        {/* Voter Name & Guardian */}
                        <h2 style={{ fontSize: isMobile ? '22px' : '24px', fontWeight: 950, color: '#0F172A', margin: '4px 0 2px 0', letterSpacing: '-0.3px' }}>
                            {currentVoter.name}
                        </h2>
                        <div style={{ fontSize: '13px', color: '#64748B', fontWeight: 700, marginBottom: '14px' }}>
                            {currentVoter.relativeName ? `पिता / पति: ${currentVoter.relativeName}` : 'पिता / पति: -'}
                        </div>

                        {/* Demographics Pill Matrix */}
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                            <span style={{
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                padding: '5px 10px',
                                borderRadius: '10px',
                                fontSize: '12px',
                                fontWeight: 800,
                                color: '#334155'
                            }}>
                                🎂 {currentVoter.age ? `${currentVoter.age} वर्ष` : '-'} • {currentVoter.gender === 'FEMALE' ? 'महिला' : (currentVoter.gender === 'MALE' ? 'पुरुष' : 'अन्य')}
                            </span>

                            {currentVoter.houseNumber && (
                                <span style={{
                                    background: '#F8FAFC',
                                    border: '1px solid #E2E8F0',
                                    padding: '5px 10px',
                                    borderRadius: '10px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    color: '#334155'
                                }}>
                                    🏠 मकान: {currentVoter.houseNumber}
                                </span>
                            )}

                            {currentVoter.caste && (
                                <span style={{
                                    background: '#FEF3C7',
                                    border: '1px solid #FDE68A',
                                    padding: '5px 10px',
                                    borderRadius: '10px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    color: '#92400E'
                                }}>
                                    🏷️ {currentVoter.caste} {currentVoter.casteCategory ? `(${currentVoter.casteCategory})` : ''}
                                </span>
                            )}

                            {currentVoter.village && (
                                <span style={{
                                    background: '#EFF6FF',
                                    border: '1px solid #BFDBFE',
                                    padding: '5px 10px',
                                    borderRadius: '10px',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    color: '#1E40AF'
                                }}>
                                    📍 {currentVoter.village}
                                </span>
                            )}
                        </div>

                        {/* Current Recorded Status */}
                        <div style={{
                            background: 'linear-gradient(150deg, #ECE8DF 0%, #F5F1E9 100%)',
                            padding: '10px 14px',
                            borderRadius: '14px',
                            border: '1px solid rgba(207, 214, 196, 0.45)',
                            boxShadow: 'inset 2px 2.5px 5px rgba(110, 95, 80, 0.12), inset -1.5px -1.5px 3px #FFFFFF',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <span style={{ fontSize: '11px', fontWeight: 800, color: '#657166' }}>वर्तमान स्थिति:</span>
                            <span style={{
                                fontSize: '12.5px',
                                fontWeight: 900,
                                color: currentVoter.supportStatus === 'FAVOR' ? '#16A34A' : (currentVoter.supportStatus === 'OPPOSE' ? '#DC2626' : (currentVoter.supportStatus === 'NEUTRAL' ? '#D97706' : '#64748B'))
                            }}>
                                {currentVoter.supportStatus === 'FAVOR' ? '🟢 पक्ष में' : (currentVoter.supportStatus === 'OPPOSE' ? '🔴 विपक्ष में' : (currentVoter.supportStatus === 'NEUTRAL' ? '🟡 तटस्थ/संशय' : '⚪ संपर्क बाकी'))}
                            </span>
                        </div>
                    </div>

                    {/* Quick Communication Actions */}
                    <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                        {canDirectCall && currentVoter.mobile && (
                            <a
                                href={`tel:${currentVoter.mobile}`}
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    flex: 1,
                                    padding: '8px',
                                    background: '#EFF6FF',
                                    border: '1px solid #BFDBFE',
                                    borderRadius: '12px',
                                    color: '#2563EB',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '5px',
                                    textDecoration: 'none'
                                }}
                            >
                                <Phone size={14} /> कॉल ({currentVoter.mobile.slice(-4)})
                            </a>
                        )}

                        {canWhatsAppSlip && currentVoter.mobile && (
                            <a
                                href={`https://wa.me/91${currentVoter.mobile.replace(/\D/g, '')}?text=${encodeURIComponent(`सादर प्रणाम ${currentVoter.name} जी, आगामी चुनाव में आपके अमूल्य समर्थन और आशीर्वाद की अपेक्षा है।`)}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                    flex: 1,
                                    padding: '8px',
                                    background: '#ECFDF5',
                                    border: '1px solid #A7F3D0',
                                    borderRadius: '12px',
                                    color: '#059669',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '5px',
                                    textDecoration: 'none'
                                }}
                            >
                                <MessageCircle size={14} /> व्हाट्सएप
                            </a>
                        )}

                        {onViewSlip && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onViewSlip(currentVoter);
                                }}
                                style={{
                                    padding: '8px 12px',
                                    background: '#F8FAFC',
                                    border: '1px solid #CBD5E1',
                                    borderRadius: '12px',
                                    color: '#334155',
                                    fontSize: '12px',
                                    fontWeight: 800,
                                    cursor: 'pointer'
                                }}
                            >
                                🖨️ पर्ची
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* 3 Large 56px Tactile Clay Thumb Buttons */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: isMobile ? '10px' : '14px',
                marginTop: '20px',
                padding: '0 4px'
            }}>
                {/* 1. Oppose (विपक्ष) Button */}
                <button
                    onClick={() => triggerSwipe('left')}
                    style={{
                        height: '60px',
                        background: 'linear-gradient(160deg, #FEF2F2 0%, #FEE2E2 100%)',
                        border: '2px solid #FCA5A5',
                        borderRadius: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        color: '#DC2626',
                        fontWeight: 950,
                        fontSize: '12px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 18px -2px rgba(220, 38, 38, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(220, 38, 38, 0.15)',
                        transition: 'transform 0.15s, box-shadow 0.15s'
                    }}
                    title="बाएँ स्वाइप या क्लिक: विपक्ष मार्क करें"
                >
                    <X size={22} strokeWidth={3} />
                    <span>विपक्ष</span>
                </button>

                {/* 2. Neutral (तटस्थ) Button */}
                <button
                    onClick={() => triggerSwipe('up')}
                    style={{
                        height: '60px',
                        background: 'linear-gradient(160deg, #FFFBEB 0%, #FEF3C7 100%)',
                        border: '2px solid #FCD34D',
                        borderRadius: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        color: '#D97706',
                        fontWeight: 950,
                        fontSize: '12px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 18px -2px rgba(217, 119, 6, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(217, 119, 6, 0.15)',
                        transition: 'transform 0.15s, box-shadow 0.15s'
                    }}
                    title="ऊपर स्वाइप या क्लिक: न्यूट्रल/संशय मार्क करें"
                >
                    <Minus size={22} strokeWidth={3} />
                    <span>न्यूट्रल</span>
                </button>

                {/* 3. Favor (पक्ष) Button */}
                <button
                    onClick={() => triggerSwipe('right')}
                    style={{
                        height: '60px',
                        background: 'linear-gradient(160deg, #ECFDF5 0%, #D1FAE5 100%)',
                        border: '2px solid #6EE7B7',
                        borderRadius: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        color: '#059669',
                        fontWeight: 950,
                        fontSize: '12px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 18px -2px rgba(5, 150, 105, 0.28), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(5, 150, 105, 0.15)',
                        transition: 'transform 0.15s, box-shadow 0.15s'
                    }}
                    title="दाएँ स्वाइप या क्लिक: पक्ष मार्क करें"
                >
                    <Check size={22} strokeWidth={3} />
                    <span>पक्ष</span>
                </button>

                {/* 4. Skip (छोड़ें) Button */}
                <button
                    onClick={handleSkip}
                    style={{
                        height: '60px',
                        background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                        border: '1.5px solid rgba(207, 214, 196, 0.75)',
                        borderRadius: '20px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '2px',
                        color: '#64748B',
                        fontWeight: 900,
                        fontSize: '12px',
                        cursor: 'pointer',
                        boxShadow: '0 6px 14px rgba(70, 55, 40, 0.12), inset 0 2px 2px #FFFFFF',
                        transition: 'transform 0.15s'
                    }}
                    title="बिना स्टेटस बदले अगला वोटर देखें"
                >
                    <ChevronRight size={22} strokeWidth={2.5} />
                    <span>छोड़ें</span>
                </button>
            </div>

            {/* Floating Undo Snackbar */}
            {showUndo && lastAction && (
                <div style={{
                    position: 'fixed',
                    bottom: '80px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    background: '#1E293B',
                    color: 'white',
                    padding: '10px 18px',
                    borderRadius: '16px',
                    boxShadow: '0 12px 30px rgba(0,0,0,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    zIndex: 9999,
                    animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
                }}>
                    <span style={{ fontSize: '13px', fontWeight: 800 }}>✓ स्टेटस दर्ज हो गया</span>
                    <button
                        onClick={handleUndo}
                        style={{
                            background: '#3B82F6',
                            color: 'white',
                            border: 'none',
                            padding: '5px 12px',
                            borderRadius: '8px',
                            fontWeight: 900,
                            fontSize: '12px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                        }}
                    >
                        <RotateCcw size={12} /> पूर्ववत करें (Undo)
                    </button>
                </div>
            )}
        </div>
    );
}
