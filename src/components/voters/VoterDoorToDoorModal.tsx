'use client';

import React, { useState, useEffect } from 'react';
import { X, Check, CheckCircle2, Users, Home, MapPin, Sparkles } from 'lucide-react';
import { SENTIMENT_OPTIONS } from './VoterStatusModal';

export interface VoterDoorToDoorSaveData {
    voterId: number;
    visitStatus: string; // 'Visited' | 'Revisit_Required' | 'Unable_to_Contact'
    supportStatus?: string;
    votedSentiment?: string;
    notes?: string;
    applyToFamily: boolean;
}

interface Props {
    voter: any | null;
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: VoterDoorToDoorSaveData) => Promise<void>;
}

export default function VoterDoorToDoorModal({ voter, isOpen, onClose, onSave }: Props) {
    const [visitStatus, setVisitStatus] = useState<string>('Visited');
    const [supportStatus, setSupportStatus] = useState<string>('Support');
    const [votedSentiment, setVotedSentiment] = useState<string>('FAVOR_PARTY');
    const [notes, setNotes] = useState<string>('');
    const [applyToFamily, setApplyToFamily] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);

    useEffect(() => {
        if (voter) {
            setVisitStatus('Visited');
            setSupportStatus(voter.supportStatus || 'Support');
            setVotedSentiment(voter.votedSentiment || (voter.supportStatus === 'Oppose' ? 'OPP_BJP' : voter.supportStatus === 'Neutral' ? 'NEUTRAL_UNDECIDED' : 'FAVOR_PARTY'));
            setNotes(voter.notes || '');
            setApplyToFamily(true);
        }
    }, [voter, isOpen]);

    if (!isOpen || !voter) return null;

    const voterDisplayName = voter.nameHi || voter.name || 'मतदाता';
    const subOptions = SENTIMENT_OPTIONS[supportStatus as keyof typeof SENTIMENT_OPTIONS] || [];

    const handleMainStatusChange = (newStatus: string) => {
        setSupportStatus(newStatus);
        const defaults = SENTIMENT_OPTIONS[newStatus as keyof typeof SENTIMENT_OPTIONS];
        if (defaults && defaults.length > 0) {
            setVotedSentiment(defaults[0].id);
        } else {
            setVotedSentiment('');
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await onSave({
                voterId: voter.id,
                visitStatus,
                supportStatus,
                votedSentiment,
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
                            🚪 डोर-टू-डोर विजिट दर्ज करें
                        </h3>
                        <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748B', fontWeight: 700 }}>
                            {voterDisplayName} {voter.houseNumber ? `• मकान नं. ${voter.houseNumber}` : ''} {voter.village ? `(${voter.village})` : ''} • बूथ #{voter.boothNumber}
                        </p>
                    </div>
                    <button onClick={onClose} style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                        <X size={18} color="#64748B" />
                    </button>
                </div>

                <form onSubmit={handleFormSubmit} style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '80vh', overflowY: 'auto' }}>
                    {/* 1. Visit Status */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' }}>
                            1. विजिट स्थिति (Visit Outcome):
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => setVisitStatus('Visited')}
                                style={{
                                    padding: '10px 6px',
                                    borderRadius: '12px',
                                    border: visitStatus === 'Visited' ? '2px solid #16A34A' : '1px solid #E2E8F0',
                                    background: visitStatus === 'Visited' ? '#DCFCE7' : '#F8FAFC',
                                    color: visitStatus === 'Visited' ? '#166534' : '#475569',
                                    fontWeight: 900,
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <span style={{ fontSize: '16px' }}>✅</span>
                                <span>संपर्क हुआ</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setVisitStatus('Revisit_Required')}
                                style={{
                                    padding: '10px 6px',
                                    borderRadius: '12px',
                                    border: visitStatus === 'Revisit_Required' ? '2px solid #D97706' : '1px solid #E2E8F0',
                                    background: visitStatus === 'Revisit_Required' ? '#FEF3C7' : '#F8FAFC',
                                    color: visitStatus === 'Revisit_Required' ? '#92400E' : '#475569',
                                    fontWeight: 900,
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <span style={{ fontSize: '16px' }}>🔄</span>
                                <span>दोबारा संपर्क</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setVisitStatus('Unable_to_Contact')}
                                style={{
                                    padding: '10px 6px',
                                    borderRadius: '12px',
                                    border: visitStatus === 'Unable_to_Contact' ? '2px solid #DC2626' : '1px solid #E2E8F0',
                                    background: visitStatus === 'Unable_to_Contact' ? '#FEE2E2' : '#F8FAFC',
                                    color: visitStatus === 'Unable_to_Contact' ? '#991B1B' : '#475569',
                                    fontWeight: 900,
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <span style={{ fontSize: '16px' }}>🔒</span>
                                <span>ताला बंद / बाहर</span>
                            </button>
                        </div>
                    </div>

                    {/* 2. Family Support Status ( रुझाान ) */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px', textTransform: 'uppercase' }}>
                            2. परिवार का रुझान (Support Status):
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '10px' }}>
                            <button
                                type="button"
                                onClick={() => handleMainStatusChange('Support')}
                                style={{
                                    padding: '8px',
                                    borderRadius: '10px',
                                    border: supportStatus === 'Support' ? '2px solid #16A34A' : '1px solid #E2E8F0',
                                    background: supportStatus === 'Support' ? '#DCFCE7' : '#F8FAFC',
                                    color: supportStatus === 'Support' ? '#166534' : '#475569',
                                    fontWeight: 800,
                                    fontSize: '12px',
                                    cursor: 'pointer'
                                }}
                            >
                                ✅ पक्ष
                            </button>
                            <button
                                type="button"
                                onClick={() => handleMainStatusChange('Neutral')}
                                style={{
                                    padding: '8px',
                                    borderRadius: '10px',
                                    border: supportStatus === 'Neutral' ? '2px solid #64748B' : '1px solid #E2E8F0',
                                    background: supportStatus === 'Neutral' ? '#F1F5F9' : '#F8FAFC',
                                    color: supportStatus === 'Neutral' ? '#0F172A' : '#475569',
                                    fontWeight: 800,
                                    fontSize: '12px',
                                    cursor: 'pointer'
                                }}
                            >
                                ⚪ न्यूट्रल
                            </button>
                            <button
                                type="button"
                                onClick={() => handleMainStatusChange('Oppose')}
                                style={{
                                    padding: '8px',
                                    borderRadius: '10px',
                                    border: supportStatus === 'Oppose' ? '2px solid #DC2626' : '1px solid #E2E8F0',
                                    background: supportStatus === 'Oppose' ? '#FEE2E2' : '#F8FAFC',
                                    color: supportStatus === 'Oppose' ? '#991B1B' : '#475569',
                                    fontWeight: 800,
                                    fontSize: '12px',
                                    cursor: 'pointer'
                                }}
                            >
                                ❌ विपक्ष
                            </button>
                        </div>

                        {/* Sub-Layer Options */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '6px' }}>
                            {subOptions.map(opt => {
                                const isSelected = votedSentiment === opt.id;
                                return (
                                    <button
                                        type="button"
                                        key={opt.id}
                                        onClick={() => setVotedSentiment(opt.id)}
                                        style={{
                                            padding: '8px 10px',
                                            borderRadius: '8px',
                                            border: isSelected ? `2px solid ${opt.color}` : '1px solid #E2E8F0',
                                            background: isSelected ? '#F8FAFC' : 'white',
                                            color: isSelected ? opt.color : '#334155',
                                            fontWeight: 800,
                                            fontSize: '11px',
                                            textAlign: 'left',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* 3. Feedback Notes */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>
                            3. बातचीत का सारांश / मुख्य मुद्दे (Notes):
                        </label>
                        <textarea
                            rows={2}
                            placeholder="परिवार की मांग, स्थानीय समस्याएं या खास बातचीत यहाँ लिखें..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: 600, outline: 'none' }}
                        />
                    </div>

                    {/* 4. Family Sync Checkbox */}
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
                                    इस मकान ({voter.familySize || 1} सदस्य) के सभी वोटरों पर यह डोर-टू-डोर विजिट व समर्थन स्वतः दर्ज हो जाएगा।
                                </div>
                            </div>
                        </label>
                    </div>

                    {/* Submit Actions */}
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
                            style={{ padding: '10px 22px', borderRadius: '10px', border: 'none', background: '#16A34A', color: 'white', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                            {saving ? 'सुरक्षित हो रहा है...' : '💾 विजिट व रुझान सुरक्षित करें'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
