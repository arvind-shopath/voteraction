'use client';

import React, { useState, useEffect } from 'react';
import { X, Check, CheckCircle2, Users, Shield, Sparkles } from 'lucide-react';

export interface VoterStatusSaveData {
    voterId: number;
    supportStatus: string; // 'Support' | 'Oppose' | 'Neutral'
    votedSentiment?: string;
    notes?: string;
    applyToFamily: boolean;
}

interface Props {
    voter: any | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: VoterStatusSaveData) => Promise<void>;
}

export const SENTIMENT_OPTIONS = {
    Support: [
        { id: 'FAVOR_PARTY', label: '🔵 पार्टी समर्थक (Party)', color: '#2563EB', desc: 'हमारी पार्टी की नीतियों का समर्थक है' },
        { id: 'FAVOR_CANDIDATE', label: '🟢 प्रत्याशी समर्थक (Candidate)', color: '#16A34A', desc: 'व्यक्तिगत रूप से प्रत्याशी का समर्थक है' },
        { id: 'FAVOR_BOTH', label: '⭐ पक्का / कोर समर्थक (Core)', color: '#D97706', desc: 'पार्टी व प्रत्याशी दोनों का कट्टर समर्थक है' }
    ],
    Oppose: [
        { id: 'OPP_BJP', label: '🔶 भाजपा समर्थक (BJP)', color: '#EA580C', desc: 'भारतीय जनता पार्टी की तरफ झुकाव' },
        { id: 'OPP_SP', label: '🔴 सपा समर्थक (SP)', color: '#DC2626', desc: 'समाजवादी पार्टी की तरफ झुकाव' },
        { id: 'OPP_BSP', label: '🔷 बसपा समर्थक (BSP)', color: '#2563EB', desc: 'बहुजन समाज पार्टी की तरफ झुकाव' },
        { id: 'OPP_INC', label: '🖐️ कांग्रेस समर्थक (INC)', color: '#0284C7', desc: 'भारतीय राष्ट्रीय कांग्रेस की तरफ झुकाव' },
        { id: 'OPP_AAP', label: '🧹 आप समर्थक (AAP)', color: '#16A34A', desc: 'आम आदमी पार्टी की तरफ झुकाव' },
        { id: 'OPP_OTHER', label: '⚪ अन्य विपक्षी दल (Other)', color: '#64748B', desc: 'अन्य क्षेत्रीय या निर्दलीय दल' }
    ],
    Neutral: [
        { id: 'NEUTRAL_UNDECIDED', label: '⏳ अनिर्णीत / स्विंग वोटर (Undecided)', color: '#64748B', desc: 'अभी तय नहीं किया, माहौल देख रहे हैं' },
        { id: 'NEUTRAL_RECONTACT', label: '🔄 दोबारा संपर्क जरूरी (Follow-up)', color: '#475569', desc: 'बातचीत से हमारे पक्ष में लाया जा सकता है' }
    ]
};

export const getSentimentLabel = (status?: string, sentiment?: string) => {
    if (!status || status === 'Neutral') {
        if (sentiment === 'NEUTRAL_RECONTACT') return '⚪ संपर्क जरूरी';
        return '⚪ न्यूट्रल';
    }
    if (status === 'Support') {
        if (sentiment === 'FAVOR_PARTY') return '✅ पक्ष (पार्टी)';
        if (sentiment === 'FAVOR_CANDIDATE') return '✅ पक्ष (प्रत्याशी)';
        if (sentiment === 'FAVOR_BOTH') return '✅ पक्ष (पक्का)';
        return '✅ पक्ष (Favor)';
    }
    if (status === 'Oppose') {
        if (sentiment === 'OPP_BJP') return '❌ विपक्ष (भाजपा)';
        if (sentiment === 'OPP_SP') return '❌ विपक्ष (सपा)';
        if (sentiment === 'OPP_BSP') return '❌ विपक्ष (बसपा)';
        if (sentiment === 'OPP_INC') return '❌ विपक्ष (कांग्रेस)';
        if (sentiment === 'OPP_AAP') return '❌ विपक्ष (आप)';
        if (sentiment === 'OPP_OTHER') return '❌ विपक्ष (अन्य)';
        return '❌ विपक्ष (Anti)';
    }
    return '⚪ न्यूट्रल';
};

export default function VoterStatusModal({ voter, isOpen, onClose, onSave }: Props) {
    const [status, setStatus] = useState<string>('Neutral');
    const [sentiment, setSentiment] = useState<string>('');
    const [notes, setNotes] = useState<string>('');
    const [applyToFamily, setApplyToFamily] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);

    useEffect(() => {
        if (voter) {
            setStatus(voter.supportStatus || 'Neutral');
            setSentiment(voter.votedSentiment || '');
            setNotes(voter.notes || '');
            setApplyToFamily(true);
        }
    }, [voter, isOpen]);

    if (!isOpen || !voter) return null;

    const voterDisplayName = voter.nameHi || voter.name || 'मतदाता';
    const subOptions = SENTIMENT_OPTIONS[status as keyof typeof SENTIMENT_OPTIONS] || [];

    const handleMainStatusChange = (newStatus: string) => {
        setStatus(newStatus);
        const defaults = SENTIMENT_OPTIONS[newStatus as keyof typeof SENTIMENT_OPTIONS];
        if (defaults && defaults.length > 0) {
            setSentiment(defaults[0].id);
        } else {
            setSentiment('');
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await onSave({
                voterId: voter.id,
                supportStatus: status,
                votedSentiment: sentiment,
                notes,
                applyToFamily
            });
            onClose();
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.75)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200000, padding: '16px' }}>
            <div style={{ background: 'white', width: '100%', maxWidth: '520px', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)', display: 'flex', flexDirection: 'column' }}>
                {/* Header */}
                <div style={{ padding: '18px 22px', borderBottom: '1px solid #E2E8F0', background: '#F8FAFC', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            🗳️ मतदाता का रुझान (समर्थन स्थिति)
                        </h3>
                        <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B', fontWeight: 700 }}>
                            {voterDisplayName} {voter.houseNumber ? `• मकान नं. ${voter.houseNumber}` : ''} {voter.village ? `(${voter.village})` : ''}
                        </p>
                    </div>
                    <button onClick={onClose} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <X size={18} color="#64748B" />
                    </button>
                </div>

                <form onSubmit={handleFormSubmit} style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px', maxHeight: '80vh', overflowY: 'auto' }}>
                    {/* Layer 1: Main Category Tabs */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' }}>
                            1. मुख्य रुझान चुनें:
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => handleMainStatusChange('Support')}
                                style={{
                                    padding: '12px 8px',
                                    borderRadius: '12px',
                                    border: status === 'Support' ? '2px solid #16A34A' : '1px solid #E2E8F0',
                                    background: status === 'Support' ? '#DCFCE7' : '#F8FAFC',
                                    color: status === 'Support' ? '#166534' : '#475569',
                                    fontWeight: 900,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>✅</span>
                                <span>पक्ष (Favor)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleMainStatusChange('Neutral')}
                                style={{
                                    padding: '12px 8px',
                                    borderRadius: '12px',
                                    border: status === 'Neutral' ? '2px solid #64748B' : '1px solid #E2E8F0',
                                    background: status === 'Neutral' ? '#F1F5F9' : '#F8FAFC',
                                    color: status === 'Neutral' ? '#0F172A' : '#475569',
                                    fontWeight: 900,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>⚪</span>
                                <span>न्यूट्रल (Neutral)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleMainStatusChange('Oppose')}
                                style={{
                                    padding: '12px 8px',
                                    borderRadius: '12px',
                                    border: status === 'Oppose' ? '2px solid #DC2626' : '1px solid #E2E8F0',
                                    background: status === 'Oppose' ? '#FEE2E2' : '#F8FAFC',
                                    color: status === 'Oppose' ? '#991B1B' : '#475569',
                                    fontWeight: 900,
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>❌</span>
                                <span>विपक्ष (Anti)</span>
                            </button>
                        </div>
                    </div>

                    {/* Layer 2: Deep Sub-options */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' }}>
                            2. विस्तृत विवरण (Sub-Layer):
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {subOptions.map(opt => {
                                const isSelected = sentiment === opt.id;
                                return (
                                    <div
                                        key={opt.id}
                                        onClick={() => setSentiment(opt.id)}
                                        style={{
                                            padding: '10px 14px',
                                            borderRadius: '12px',
                                            border: isSelected ? `2px solid ${opt.color}` : '1px solid #E2E8F0',
                                            background: isSelected ? '#F8FAFC' : 'white',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            transition: 'all 0.15s ease'
                                        }}
                                    >
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: 800, color: isSelected ? opt.color : '#1E293B' }}>
                                                {opt.label}
                                            </div>
                                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', fontWeight: 600 }}>
                                                {opt.desc}
                                            </div>
                                        </div>
                                        {isSelected && (
                                            <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: opt.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>
                                                <Check size={14} />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Notes Field */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>
                            बातचीत का सारांश / टिप्पणी (Notes):
                        </label>
                        <textarea
                            rows={2}
                            placeholder="मतदाता का विशेष मुद्दा, प्रभाव या जरूरी टिप्पणी यहाँ लिखें..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600, outline: 'none', resize: 'vertical' }}
                        />
                    </div>

                    {/* Family Cascade Option */}
                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '12px 14px', borderRadius: '12px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                            <input
                                type="checkbox"
                                checked={applyToFamily}
                                onChange={(e) => setApplyToFamily(e.target.checked)}
                                style={{ width: '18px', height: '18px', accentColor: '#2563EB', cursor: 'pointer' }}
                            />
                            <div>
                                <div style={{ fontSize: '13px', fontWeight: 800, color: '#1E40AF', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Users size={15} /> पूरे परिवार पर लागू करें
                                </div>
                                <div style={{ fontSize: '11px', color: '#3B82F6', fontWeight: 600, marginTop: '2px' }}>
                                    इस मकान ({voter.familySize || 1} सदस्य) के सभी वोटरों का रुझान स्वतः एक साथ अपडेट हो जाएगा।
                                </div>
                            </div>
                        </label>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #CBD5E1', background: '#F8FAFC', color: '#475569', fontWeight: 800, fontSize: '13px', cursor: 'pointer' }}
                        >
                            रद्द करें
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            style={{ padding: '10px 22px', borderRadius: '10px', border: 'none', background: '#2563EB', color: 'white', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                            {saving ? 'सुरक्षित हो रहा है...' : '💾 रुझान सुरक्षित करें'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
