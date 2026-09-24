'use client';

import React, { useState, useEffect } from 'react';
import { X, Check, Users, User, Flag, Loader2 } from 'lucide-react';

export const DEFAULT_OPPOSITION_PARTIES = [
    { id: 1, name: 'भाजपा (BJP)', color: '#FF9933' },
    { id: 2, name: 'सपा (SP)', color: '#DC2626' },
    { id: 3, name: 'बसपा (BSP)', color: '#2563EB' },
    { id: 4, name: 'कांग्रेस (INC)', color: '#059669' },
    { id: 5, name: 'आप (AAP)', color: '#0284C7' },
    { id: 6, name: 'अन्य (Other)', color: '#64748B' },
];

export function getSupportBadgeInfo(voter: any, parties: any[] = DEFAULT_OPPOSITION_PARTIES) {
    const s = voter?.supportStatus || 'Neutral';
    const partyId = voter?.votedPartyId;
    const partyObj = parties.find((p: any) => p.id === Number(partyId)) || voter?.votedParty;
    const partyName = partyObj?.name ? `(${partyObj.name.split(' ')[0]})` : '';

    if (s === 'Support_Party') return { text: '🟢 केवल पार्टी', bg: '#DCFCE7', color: '#166534' };
    if (s === 'Support_Candidate') return { text: '🔵 केवल प्रत्याशी', bg: '#DBEAFE', color: '#1E40AF' };
    if (s === 'Support') return { text: '✅ पक्ष (दोनों)', bg: '#DCFCE7', color: '#166534' };
    if (s === 'Oppose_Party') return { text: `🔴 पार्टी विरोधी ${partyName}`.trim(), bg: '#FEE2E2', color: '#991B1B' };
    if (s === 'Oppose_Candidate') return { text: `🟠 प्रत्याशी विरोधी ${partyName}`.trim(), bg: '#FFEDD5', color: '#9A3412' };
    if (s === 'Oppose' || s === 'Against') return { text: `❌ विपक्ष ${partyName}`.trim(), bg: '#FEE2E2', color: '#991B1B' };
    return { text: '⚪ न्यूट्रल', bg: '#F1F5F9', color: '#64748B' };
}

interface SupportStatusModalProps {
    isOpen: boolean;
    voter: any;
    parties?: Array<{ id: number; name: string; color?: string }>;
    onClose: () => void;
    onSave: (voterId: number, data: { supportStatus: string; votedPartyId?: number | null }) => Promise<void>;
}

export function SupportStatusModal({
    isOpen,
    voter,
    parties = [],
    onClose,
    onSave
}: SupportStatusModalProps) {
    // Determine initial mood (Level 1)
    const initialStatus = voter?.supportStatus || 'Neutral';
    const isInitialSupport = initialStatus.startsWith('Support');
    const isInitialOppose = initialStatus.startsWith('Oppose') || initialStatus === 'Against';

    const [mood, setMood] = useState<'Neutral' | 'Support' | 'Oppose'>(
        isInitialSupport ? 'Support' : isInitialOppose ? 'Oppose' : 'Neutral'
    );

    // Determine initial subLayer (Level 2: BOTH, PARTY, CANDIDATE)
    const [subLayer, setSubLayer] = useState<'BOTH' | 'PARTY' | 'CANDIDATE'>(() => {
        if (initialStatus === 'Support_Party' || initialStatus === 'Oppose_Party') return 'PARTY';
        if (initialStatus === 'Support_Candidate' || initialStatus === 'Oppose_Candidate') return 'CANDIDATE';
        return 'BOTH';
    });

    // Determine initial opposing party (Level 3)
    const [selectedPartyId, setSelectedPartyId] = useState<number | null>(
        voter?.votedPartyId ? Number(voter.votedPartyId) : null
    );

    const [saving, setSaving] = useState(false);
    const [savedSuccess, setSavedSuccess] = useState(false);

    useEffect(() => {
        if (voter) {
            setSavedSuccess(false);
            const st = voter.supportStatus || 'Neutral';
            if (st.startsWith('Support')) {
                setMood('Support');
                if (st === 'Support_Party') setSubLayer('PARTY');
                else if (st === 'Support_Candidate') setSubLayer('CANDIDATE');
                else setSubLayer('BOTH');
            } else if (st.startsWith('Oppose') || st === 'Against') {
                setMood('Oppose');
                if (st === 'Oppose_Party') setSubLayer('PARTY');
                else if (st === 'Oppose_Candidate') setSubLayer('CANDIDATE');
                else setSubLayer('BOTH');
            } else {
                setMood('Neutral');
                setSubLayer('BOTH');
            }
            setSelectedPartyId(voter.votedPartyId ? Number(voter.votedPartyId) : null);
        }
    }, [voter]);

    if (!isOpen || !voter) return null;

    // Available party options list
    const partyList = parties && parties.length > 0 ? parties : DEFAULT_OPPOSITION_PARTIES;

    const handleConfirm = async () => {
        setSaving(true);
        try {
            let finalStatus = 'Neutral';
            let finalPartyId: number | null = null;

            if (mood === 'Support') {
                if (subLayer === 'PARTY') finalStatus = 'Support_Party';
                else if (subLayer === 'CANDIDATE') finalStatus = 'Support_Candidate';
                else finalStatus = 'Support';
            } else if (mood === 'Oppose') {
                if (subLayer === 'PARTY') finalStatus = 'Oppose_Party';
                else if (subLayer === 'CANDIDATE') finalStatus = 'Oppose_Candidate';
                else finalStatus = 'Oppose';
                finalPartyId = selectedPartyId;
            } else {
                finalStatus = 'Neutral';
                finalPartyId = null;
            }

            await onSave(voter.id, {
                supportStatus: finalStatus,
                votedPartyId: finalPartyId
            });
            setSavedSuccess(true);
            setTimeout(() => {
                onClose();
            }, 600);
        } catch (e) {
            console.error('Error saving support status:', e);
            alert('सेव करने में त्रुटि हुई, कृपया पुनः प्रयास करें।');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose();
                }
            }}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(6px)',
                zIndex: 200000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: 'white',
                    width: '100%',
                    maxWidth: '480px',
                    maxHeight: '90vh',
                    borderRadius: '24px',
                    overflow: 'hidden',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '18px 22px',
                    borderBottom: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexShrink: 0
                }}>
                    <div>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#0D9488', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            समर्थन स्थिति दर्ज करें
                        </span>
                        <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#0F172A', margin: '2px 0 0 0' }}>
                            {voter.name} {voter.age ? `(${voter.age} वर्ष)` : ''}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onClose();
                        }}
                        style={{ background: '#E2E8F0', border: 'none', borderRadius: '50%', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        aria-label="Close"
                    >
                        <X size={18} color="#475569" />
                    </button>
                </div>

                {/* Body */}
                <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto', flex: 1, WebkitOverflowScrolling: 'touch' }}>
                    {/* LEVEL 1: Primary Mood */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px' }}>
                            1. मतदाता का मूड (Primary Mood)
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => setMood('Support')}
                                style={{
                                    padding: '12px 6px',
                                    borderRadius: '14px',
                                    border: mood === 'Support' ? '2px solid #16A34A' : '1px solid #E2E8F0',
                                    background: mood === 'Support' ? '#DCFCE7' : '#F8FAFC',
                                    color: mood === 'Support' ? '#166534' : '#475569',
                                    fontWeight: 800,
                                    fontSize: '13px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>✅</span>
                                <span>पक्ष (Favor)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setMood('Neutral')}
                                style={{
                                    padding: '12px 6px',
                                    borderRadius: '14px',
                                    border: mood === 'Neutral' ? '2px solid #64748B' : '1px solid #E2E8F0',
                                    background: mood === 'Neutral' ? '#F1F5F9' : '#F8FAFC',
                                    color: mood === 'Neutral' ? '#1E293B' : '#64748B',
                                    fontWeight: 800,
                                    fontSize: '13px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>⚪</span>
                                <span>न्यूट्रल (Neutral)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setMood('Oppose')}
                                style={{
                                    padding: '12px 6px',
                                    borderRadius: '14px',
                                    border: mood === 'Oppose' ? '2px solid #DC2626' : '1px solid #E2E8F0',
                                    background: mood === 'Oppose' ? '#FEE2E2' : '#F8FAFC',
                                    color: mood === 'Oppose' ? '#991B1B' : '#475569',
                                    fontWeight: 800,
                                    fontSize: '13px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>❌</span>
                                <span>विपक्ष (Anti)</span>
                            </button>
                        </div>
                    </div>

                    {/* LEVEL 2: Target Sub-Layer (Party / Candidate / Both) */}
                    {mood !== 'Neutral' && (
                        <div style={{ animation: 'fadeIn 0.2s ease-in-out' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px' }}>
                                2. {mood === 'Support' ? 'किसके पक्ष में हैं?' : 'किसके विपक्ष में हैं?'}
                            </label>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                                <button
                                    type="button"
                                    onClick={() => setSubLayer('BOTH')}
                                    style={{
                                        padding: '10px 4px',
                                        borderRadius: '12px',
                                        border: subLayer === 'BOTH'
                                            ? `2px solid ${mood === 'Support' ? '#16A34A' : '#DC2626'}`
                                            : '1px solid #E2E8F0',
                                        background: subLayer === 'BOTH'
                                            ? (mood === 'Support' ? '#F0FDF4' : '#FEF2F2')
                                            : 'white',
                                        color: subLayer === 'BOTH'
                                            ? (mood === 'Support' ? '#166534' : '#991B1B')
                                            : '#475569',
                                        fontWeight: 800,
                                        fontSize: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <Users size={14} /> दोनों
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setSubLayer('PARTY')}
                                    style={{
                                        padding: '10px 4px',
                                        borderRadius: '12px',
                                        border: subLayer === 'PARTY'
                                            ? `2px solid ${mood === 'Support' ? '#16A34A' : '#DC2626'}`
                                            : '1px solid #E2E8F0',
                                        background: subLayer === 'PARTY'
                                            ? (mood === 'Support' ? '#F0FDF4' : '#FEF2F2')
                                            : 'white',
                                        color: subLayer === 'PARTY'
                                            ? (mood === 'Support' ? '#166534' : '#991B1B')
                                            : '#475569',
                                        fontWeight: 800,
                                        fontSize: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <Flag size={14} /> केवल पार्टी
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setSubLayer('CANDIDATE')}
                                    style={{
                                        padding: '10px 4px',
                                        borderRadius: '12px',
                                        border: subLayer === 'CANDIDATE'
                                            ? `2px solid ${mood === 'Support' ? '#16A34A' : '#DC2626'}`
                                            : '1px solid #E2E8F0',
                                        background: subLayer === 'CANDIDATE'
                                            ? (mood === 'Support' ? '#F0FDF4' : '#FEF2F2')
                                            : 'white',
                                        color: subLayer === 'CANDIDATE'
                                            ? (mood === 'Support' ? '#166534' : '#991B1B')
                                            : '#475569',
                                        fontWeight: 800,
                                        fontSize: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <User size={14} /> केवल प्रत्याशी
                                </button>
                            </div>
                        </div>
                    )}

                    {/* LEVEL 3: If Oppose, select which opposition party they support */}
                    {mood === 'Oppose' && (
                        <div style={{ animation: 'fadeIn 0.2s ease-in-out' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#DC2626', marginBottom: '8px' }}>
                                3. मतदाता किस विपक्षी पार्टी का समर्थक है? (पार्टी चुनें)
                            </label>
                            <select
                                value={selectedPartyId || ''}
                                onChange={(e) => setSelectedPartyId(e.target.value ? Number(e.target.value) : null)}
                                style={{
                                    width: '100%',
                                    padding: '12px 14px',
                                    borderRadius: '14px',
                                    border: '1.5px solid #FCA5A5',
                                    background: '#FEF2F2',
                                    fontSize: '14px',
                                    fontWeight: 800,
                                    color: '#7F1D1D',
                                    outline: 'none'
                                }}
                            >
                                <option value="">-- पार्टी सेलेक्ट करें (जैसे: भाजपा, सपा, बसपा...) --</option>
                                {partyList.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div style={{
                    padding: '16px 22px',
                    borderTop: '1px solid #E2E8F0',
                    background: '#F8FAFC',
                    display: 'flex',
                    gap: '10px'
                }}>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            onClose();
                        }}
                        style={{
                            flex: 1,
                            padding: '12px',
                            borderRadius: '12px',
                            border: '1px solid #CBD5E1',
                            background: 'white',
                            color: '#475569',
                            fontWeight: 800,
                            cursor: 'pointer'
                        }}
                    >
                        रद्द करें
                    </button>
                    <button
                        type="button"
                        disabled={saving || savedSuccess}
                        onClick={handleConfirm}
                        style={{
                            flex: 2,
                            padding: '12px',
                            borderRadius: '12px',
                            border: 'none',
                            background: savedSuccess ? '#059669' : (mood === 'Support' ? '#16A34A' : mood === 'Oppose' ? '#DC2626' : '#0D9488'),
                            color: 'white',
                            fontWeight: 900,
                            fontSize: '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        {savedSuccess ? (
                            <>
                                <Check size={20} strokeWidth={3} />
                                <span>✓ सुरक्षित हो गया!</span>
                            </>
                        ) : saving ? (
                            <>
                                <Loader2 className="animate-spin" size={18} />
                                <span>सुरक्षित किया जा रहा है...</span>
                            </>
                        ) : (
                            <>
                                <Check size={18} />
                                <span>सेव करें</span>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
