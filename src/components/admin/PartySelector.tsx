'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Flag, ChevronDown, CheckCircle } from 'lucide-react';

interface PartySelectorProps {
    value: string;
    onChange: (val: string) => void;
    parties: any[];
    candidateState?: string;
    label?: string;
}

export default function PartySelector({
    value,
    onChange,
    parties = [],
    candidateState,
    label = "राजनैतिक दल / पार्टी (पार्टी प्रबंधन)"
}: PartySelectorProps) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const candidateParties = useMemo(() => {
        return (parties || []).filter((p: any) => {
            const pState = (p.state || '').trim();
            if (!candidateState) return true;
            return !pState || pState === 'National' || pState === 'All' || pState.toLowerCase() === candidateState.toLowerCase();
        });
    }, [parties, candidateState]);

    const selectedPartyObj = candidateParties.find((p: any) => p.name === value) || (parties || []).find((p: any) => p.name === value);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
            {label && (
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#64748B', marginBottom: '8px' }}>
                    {label} {candidateState ? `[${candidateState} + नेशनल]` : ''}
                </label>
            )}

            {/* Selector Trigger */}
            <div
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '14px',
                    border: '2px solid #E2E8F0',
                    background: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    minHeight: '52px',
                    boxShadow: isOpen ? '0 0 0 3px rgba(37, 99, 235, 0.15)' : 'none',
                    borderColor: isOpen ? '#2563EB' : '#E2E8F0',
                    transition: 'all 0.2s'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    {selectedPartyObj?.logo ? (
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', overflow: 'hidden', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <img src={selectedPartyObj.logo} alt={selectedPartyObj.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </div>
                    ) : (
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexShrink: 0 }}>
                            <Flag size={18} />
                        </div>
                    )}
                    <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: selectedPartyObj ? '#1E293B' : '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {selectedPartyObj ? selectedPartyObj.name : '-- पार्टी चुनें (निर्दलीय / अन्य) --'}
                        </div>
                        {selectedPartyObj?.state && (
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                                {selectedPartyObj.state === 'National' ? '🌐 राष्ट्रीय दल (National)' : `📍 ${selectedPartyObj.state}`}
                            </div>
                        )}
                    </div>
                </div>
                <ChevronDown size={18} color="#64748B" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s', flexShrink: 0 }} />
            </div>

            {/* Dropdown Options */}
            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    maxHeight: '260px',
                    overflowY: 'auto',
                    background: 'white',
                    borderRadius: '16px',
                    border: '1px solid #CBD5E1',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
                    zIndex: 100001,
                    padding: '6px'
                }}>
                    <div
                        onClick={() => { onChange(''); setIsOpen(false); }}
                        style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            cursor: 'pointer',
                            background: !value ? '#EFF6FF' : 'transparent',
                            marginBottom: '4px'
                        }}
                    >
                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
                            <Flag size={14} />
                        </div>
                        <div style={{ flex: 1, fontSize: '13px', fontWeight: '700', color: '#64748B' }}>
                            -- बिना पार्टी (निर्दलीय / Independent) --
                        </div>
                        {!value && <CheckCircle size={16} color="#2563EB" />}
                    </div>

                    {candidateParties.map((p: any) => {
                        const isSelected = p.name === value;
                        return (
                            <div
                                key={p.id || p.name}
                                onClick={() => { onChange(p.name); setIsOpen(false); }}
                                style={{
                                    padding: '10px 12px',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: '10px',
                                    cursor: 'pointer',
                                    background: isSelected ? '#EFF6FF' : 'transparent',
                                    transition: 'background 0.2s'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                    {p.logo ? (
                                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', overflow: 'hidden', background: '#F8FAFC', border: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            <img src={p.logo} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                        </div>
                                    ) : (
                                        <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexShrink: 0 }}>
                                            <Flag size={14} />
                                        </div>
                                    )}
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: '13px', fontWeight: isSelected ? '800' : '700', color: isSelected ? '#2563EB' : '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {p.name}
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                                            {p.state === 'National' ? '🌐 राष्ट्रीय पार्टी' : `📍 ${p.state || 'प्रदेश स्तर'}`}
                                        </div>
                                    </div>
                                </div>
                                {isSelected && <CheckCircle size={16} color="#2563EB" style={{ flexShrink: 0 }} />}
                            </div>
                        );
                    })}

                    {candidateParties.length === 0 && (
                        <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '12px', fontWeight: '700' }}>
                            पार्टी प्रबंधन में कोई पार्टी नहीं मिली
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
