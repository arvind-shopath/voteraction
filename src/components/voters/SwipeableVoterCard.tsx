'use client';

import React, { useState, useRef } from 'react';
import { ThumbsUp, ThumbsDown } from 'lucide-react';

interface SwipeableVoterCardProps {
    voter: any;
    children: React.ReactNode;
    onSwipeRight: (voter: any) => void;
    onSwipeLeft: (voter: any) => void;
}

export default function SwipeableVoterCard({
    voter,
    children,
    onSwipeRight,
    onSwipeLeft
}: SwipeableVoterCardProps) {
    const [offsetX, setOffsetX] = useState(0);
    const [isSwiping, setIsSwiping] = useState(false);
    const startXRef = useRef(0);
    const startYRef = useRef(0);
    const isHorizontalSwipeRef = useRef<boolean | null>(null);

    const handleTouchStart = (e: React.TouchEvent) => {
        startXRef.current = e.touches[0].clientX;
        startYRef.current = e.touches[0].clientY;
        isHorizontalSwipeRef.current = null;
        setIsSwiping(true);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (!isSwiping) return;
        const currentX = e.touches[0].clientX;
        const currentY = e.touches[0].clientY;
        const diffX = currentX - startXRef.current;
        const diffY = currentY - startYRef.current;

        if (isHorizontalSwipeRef.current === null) {
            if (Math.abs(diffX) > 8 || Math.abs(diffY) > 8) {
                isHorizontalSwipeRef.current = Math.abs(diffX) > Math.abs(diffY);
            }
        }

        if (isHorizontalSwipeRef.current) {
            // Maximum drag limit with resistance
            setOffsetX(Math.max(-130, Math.min(130, diffX)));
        }
    };

    const handleTouchEnd = () => {
        if (isHorizontalSwipeRef.current) {
            if (offsetX > 65) {
                if (typeof window !== 'undefined' && 'vibrate' in navigator) {
                    try { navigator.vibrate(40); } catch {}
                }
                onSwipeRight(voter);
            } else if (offsetX < -65) {
                if (typeof window !== 'undefined' && 'vibrate' in navigator) {
                    try { navigator.vibrate(40); } catch {}
                }
                onSwipeLeft(voter);
            }
        }
        setOffsetX(0);
        setIsSwiping(false);
        isHorizontalSwipeRef.current = null;
    };

    const isSwipingRight = offsetX > 25;
    const isSwipingLeft = offsetX < -25;

    return (
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '16px' }}>
            {/* Background Action Indicators */}
            <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '0 20px',
                borderRadius: '16px',
                background: isSwipingRight
                    ? 'linear-gradient(90deg, #15803D 0%, #16A34A 100%)'
                    : isSwipingLeft
                    ? 'linear-gradient(270deg, #B91C1C 0%, #DC2626 100%)'
                    : '#1E293B',
                color: 'white',
                fontWeight: '900',
                fontSize: '13px',
                transition: 'background 0.2s ease'
            }}>
                <div style={{
                    opacity: isSwipingRight ? 1 : 0,
                    transform: isSwipingRight ? 'scale(1)' : 'scale(0.8)',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                }}>
                    <ThumbsUp size={18} />
                    <span>समर्थक (FAVOR)</span>
                </div>
                <div style={{
                    opacity: isSwipingLeft ? 1 : 0,
                    transform: isSwipingLeft ? 'scale(1)' : 'scale(0.8)',
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                }}>
                    <span>विरोधी (OPPOSE)</span>
                    <ThumbsDown size={18} />
                </div>
            </div>

            {/* Foreground Draggable Card */}
            <div
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                style={{
                    transform: `translateX(${offsetX}px)`,
                    transition: isSwiping ? 'none' : 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
                    position: 'relative',
                    zIndex: 2,
                    touchAction: 'pan-y'
                }}
            >
                {children}
            </div>
        </div>
    );
}
