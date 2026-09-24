'use client';

import React, { useState } from 'react';
import { PhoneCall, Check, X, ThumbsUp, ThumbsDown, HelpCircle, PhoneForwarded, MessageSquare } from 'lucide-react';
import { recordCallFeedback } from '@/app/actions/voters';

interface CallFeedbackModalProps {
    voter: any;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (updatedVoter: any) => void;
}

export default function CallFeedbackModal({ voter, isOpen, onClose, onSuccess }: CallFeedbackModalProps) {
    if (!isOpen || !voter) return null;

    const [supportStatus, setSupportStatus] = useState(voter.supportStatus || 'Neutral');
    const [willVoteStatus, setWillVoteStatus] = useState(voter.willVoteStatus || 'unconfirmed');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await recordCallFeedback(voter.id, {
                supportStatus,
                willVoteStatus,
                notes: notes.trim() ? notes : undefined
            });
            if (res.success && res.voter) {
                onSuccess(res.voter);
            }
            onClose();
        } catch (err: any) {
            alert('कॉल फीडबैक सहेजने में त्रुटि: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(6px)' }}>
            <div style={{ background: '#1E293B', width: '100%', maxWidth: '480px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', borderRadius: '24px', border: '1px solid #334155', padding: '24px', color: 'white', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', animation: 'fadeIn 0.2s ease', overflow: 'hidden' }}>
                
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexShrink: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ padding: '10px', borderRadius: '12px', background: '#10B98120', color: '#10B981' }}>
                            <PhoneCall size={20} />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#F8FAFC' }}>कॉल फीडबैक दर्ज करें</h3>
                            <div style={{ fontSize: '12px', color: '#94A3B8' }}>{voter.nameHi || voter.name} ({voter.mobile || 'फोन कॉल'})</div>
                        </div>
                    </div>
                    <button onClick={onClose} style={{ background: '#334155', border: 'none', borderRadius: '50%', padding: '6px', color: '#94A3B8', cursor: 'pointer' }}>
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
                    
                    {/* 1. Support Status Quick Selection */}
                    <div>
                        <label style={{ fontSize: '12px', fontWeight: 800, color: '#CBD5E1', display: 'block', marginBottom: '8px' }}>
                            1. क्या बात हुई? (मतदाता का रुख / समर्थन स्थिति)
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => setSupportStatus('Support')}
                                style={{
                                    padding: '10px',
                                    borderRadius: '12px',
                                    border: supportStatus === 'Support' ? '2px solid #10B981' : '1px solid #334155',
                                    background: supportStatus === 'Support' ? '#065F46' : '#0F172A',
                                    color: 'white',
                                    fontWeight: 800,
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px',
                                    cursor: 'pointer'
                                }}
                            >
                                <ThumbsUp size={15} color="#10B981" /> 🟢 पक्ष (समर्थक)
                            </button>

                            <button
                                type="button"
                                onClick={() => setSupportStatus('Oppose')}
                                style={{
                                    padding: '10px',
                                    borderRadius: '12px',
                                    border: supportStatus === 'Oppose' ? '2px solid #EF4444' : '1px solid #334155',
                                    background: supportStatus === 'Oppose' ? '#7F1D1D' : '#0F172A',
                                    color: 'white',
                                    fontWeight: 800,
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px',
                                    cursor: 'pointer'
                                }}
                            >
                                <ThumbsDown size={15} color="#EF4444" /> 🔴 विपक्ष (विरोधी)
                            </button>

                            <button
                                type="button"
                                onClick={() => setSupportStatus('Neutral')}
                                style={{
                                    padding: '10px',
                                    borderRadius: '12px',
                                    border: supportStatus === 'Neutral' ? '2px solid #F59E0B' : '1px solid #334155',
                                    background: supportStatus === 'Neutral' ? '#78350F' : '#0F172A',
                                    color: 'white',
                                    fontWeight: 800,
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px',
                                    cursor: 'pointer'
                                }}
                            >
                                <HelpCircle size={15} color="#F59E0B" /> 🟡 तटस्थ (तय नहीं)
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setNotes(prev => (prev ? prev + ', बाद में बात करेंगे' : 'बाद में बात करेंगे'));
                                }}
                                style={{
                                    padding: '10px',
                                    borderRadius: '12px',
                                    border: '1px solid #334155',
                                    background: '#0F172A',
                                    color: '#94A3B8',
                                    fontWeight: 700,
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px',
                                    cursor: 'pointer'
                                }}
                            >
                                <PhoneForwarded size={15} color="#60A5FA" /> 📞 बाद में बात करें
                            </button>
                        </div>
                    </div>

                    {/* 2. Will Vote Status */}
                    <div>
                        <label style={{ fontSize: '12px', fontWeight: 800, color: '#CBD5E1', display: 'block', marginBottom: '8px' }}>
                            2. क्या वोट डालने आएगा? (Will Vote?)
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                            {[
                                { id: 'yes', label: '✓ हाँ (पक्का)', color: '#10B981', bg: '#065F46' },
                                { id: 'doubtful', label: '? संदेहास्पद', color: '#F59E0B', bg: '#78350F' },
                                { id: 'no', label: '✗ नहीं आएगा', color: '#EF4444', bg: '#7F1D1D' }
                            ].map(st => (
                                <button
                                    key={st.id}
                                    type="button"
                                    onClick={() => setWillVoteStatus(st.id)}
                                    style={{
                                        padding: '8px',
                                        borderRadius: '10px',
                                        border: willVoteStatus === st.id ? `2px solid ${st.color}` : '1px solid #334155',
                                        background: willVoteStatus === st.id ? st.bg : '#0F172A',
                                        color: 'white',
                                        fontWeight: 800,
                                        fontSize: '12px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {st.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 3. Call Notes */}
                    <div>
                        <label style={{ fontSize: '12px', fontWeight: 800, color: '#CBD5E1', display: 'block', marginBottom: '6px' }}>
                            3. कॉल नोट्स / बातचीत का ब्योरा
                        </label>
                        <textarea
                            rows={2}
                            placeholder="उदा. बात हुई, उन्होंने प्रत्याशी के काम की तारीफ की..."
                            value={notes}
                            onChange={e => setNotes(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 12px',
                                borderRadius: '12px',
                                border: '1px solid #334155',
                                background: '#0F172A',
                                color: 'white',
                                fontSize: '13px',
                                outline: 'none',
                                resize: 'none'
                            }}
                        />
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: '10px', marginTop: '6px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{ flex: 1, padding: '12px', background: '#334155', color: '#CBD5E1', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer' }}
                        >
                            रद्द करें
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            style={{ flex: 2, padding: '12px', background: '#10B981', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        >
                            {saving ? 'सहेज रहे हैं...' : '✓ फीडबैक सहेजें'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
