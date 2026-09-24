'use client';

import React, { useState } from 'react';
import { Tag, Plane, Award, Accessibility, X, Check, Star, Shield, Users } from 'lucide-react';
import { updateVoterTags } from '@/app/actions/voters';

interface VoterTaggingModalProps {
    voter: any;
    isOpen: boolean;
    onClose: () => void;
    onSuccess: (updatedVoter: any) => void;
}

const INFLUENCER_DESIGNATIONS = [
    'ग्राम प्रधान (Pradhan)',
    'पूर्व प्रधान (Ex-Pradhan)',
    'BDC सदस्य',
    'जिला पंचायत सदस्य',
    'कोटेदार (Ration Dealer)',
    'पार्षद / सभासद (Ward Member)',
    'डॉक्टर / वैद्य (Doctor)',
    'शिक्षक / प्रधानाचार्य (Teacher)',
    'व्यापार मंडल अध्यक्ष/नेता',
    'मंदिर/मस्जिद प्रमुख (Religious Lead)',
    'सामाजिक कार्यकर्ता / नेता',
    'अन्य प्रभावशाली व्यक्ति'
];

export default function VoterTaggingModal({ voter, isOpen, onClose, onSuccess }: VoterTaggingModalProps) {
    if (!isOpen || !voter) return null;

    // Outstation State
    const [isOutstation, setIsOutstation] = useState(Boolean(voter.isOutstation));
    const [outstationCity, setOutstationCity] = useState(voter.outstationCity || '');
    const [willVoteStatus, setWillVoteStatus] = useState(voter.willVoteStatus || 'unconfirmed');

    // Influencer State
    const [isInfluencer, setIsInfluencer] = useState(Boolean(voter.isInfluencer));
    const [influencerDesignation, setInfluencerDesignation] = useState(voter.influencerDesignation || 'ग्राम प्रधान (Pradhan)');
    const [influencerVoteImpact, setInfluencerVoteImpact] = useState(voter.influencerVoteImpact || 25);
    const [influencerContacted, setInfluencerContacted] = useState(Boolean(voter.influencerContacted));

    // Pickup State
    const [needsPickup, setNeedsPickup] = useState(Boolean(voter.needsPickup || voter.isPwD));
    const [pickupStatus, setPickupStatus] = useState(voter.pickupStatus || 'pending');

    const [saving, setSaving] = useState(false);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await updateVoterTags(voter.id, {
                isOutstation,
                outstationCity: isOutstation ? outstationCity : null,
                willVoteStatus: isOutstation ? willVoteStatus : 'unconfirmed',
                isInfluencer,
                influencerDesignation: isInfluencer ? influencerDesignation : null,
                influencerVoteImpact: isInfluencer ? (parseInt(String(influencerVoteImpact)) || 0) : 0,
                influencerContacted: isInfluencer ? influencerContacted : false,
                needsPickup,
                pickupStatus: needsPickup ? pickupStatus : 'pending'
            });
            if (res.success && res.voter) {
                onSuccess(res.voter);
            }
            onClose();
        } catch (err: any) {
            alert('टैग अपडेट में त्रुटि: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 200000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', backdropFilter: 'blur(6px)' }}>
            <div style={{ background: '#1E293B', width: '100%', maxWidth: '520px', borderRadius: '24px', border: '1px solid #334155', padding: '24px', color: 'white', boxShadow: '0 20px 40px rgba(0,0,0,0.4)', maxHeight: '90vh', overflowY: 'auto' }}>
                
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ padding: '10px', borderRadius: '12px', background: '#F59E0B20', color: '#FBBF24' }}>
                            <Star size={20} />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#F8FAFC', margin: 0 }}>🏷️ मतदाता टैग व पहचान</h3>
                            <div style={{ fontSize: '11.5px', color: '#94A3B8', marginTop: '2px' }}>{voter.nameHi || voter.name} ({voter.epic}) • प्रवासी / दिव्यांग / इन्फ्लुएंसर</div>
                        </div>
                    </div>
                    <button onClick={onClose} style={{ background: '#334155', border: 'none', borderRadius: '50%', padding: '6px', color: '#94A3B8', cursor: 'pointer' }}>
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    
                    {/* 1. ✈️ प्रवासी (Outstation) Card */}
                    <div style={{ background: '#0F172A', borderRadius: '16px', padding: '16px', border: isOutstation ? '2px solid #38BDF8' : '1px solid #334155' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isOutstation ? '14px' : '0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Plane size={18} color="#38BDF8" />
                                <span style={{ fontWeight: 800, fontSize: '14px', color: '#F8FAFC' }}>✈️ प्रवासी मतदाता (Outstation Voter)</span>
                            </div>
                            <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={isOutstation}
                                    onChange={e => setIsOutstation(e.target.checked)}
                                    style={{ opacity: 0, width: 0, height: 0 }}
                                />
                                <span style={{
                                    position: 'absolute', inset: 0, background: isOutstation ? '#0284C7' : '#334155',
                                    borderRadius: '24px', transition: '0.3s'
                                }}>
                                    <span style={{
                                        position: 'absolute', content: '""', height: '18px', width: '18px', left: isOutstation ? '22px' : '3px', bottom: '3px',
                                        background: 'white', borderRadius: '50%', transition: '0.3s'
                                    }} />
                                </span>
                            </label>
                        </div>

                        {isOutstation && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: '1px solid #1E293B' }}>
                                <div>
                                    <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: '4px' }}>प्रवास का शहर / राज्य (उदा. दिल्ली, मुंबई, सूरत, दुबई)</label>
                                    <input
                                        type="text"
                                        placeholder="उदा. दिल्ली (नोएडा)"
                                        value={outstationCity}
                                        onChange={e => setOutstationCity(e.target.value)}
                                        style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: '1px solid #334155', background: '#1E293B', color: 'white', fontSize: '13px', outline: 'none' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: '4px' }}>क्या मतदान के दिन गाँव/शहर आएगा?</label>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                                        {[
                                            { id: 'yes', label: '✓ हाँ आएगा' },
                                            { id: 'doubtful', label: '? संदेहास्पद' },
                                            { id: 'no', label: '✗ नहीं आएगा' }
                                        ].map(s => (
                                            <button
                                                key={s.id}
                                                type="button"
                                                onClick={() => setWillVoteStatus(s.id)}
                                                style={{
                                                    padding: '6px',
                                                    borderRadius: '8px',
                                                    border: willVoteStatus === s.id ? '2px solid #38BDF8' : '1px solid #334155',
                                                    background: willVoteStatus === s.id ? '#0369A1' : '#1E293B',
                                                    color: 'white',
                                                    fontSize: '11px',
                                                    fontWeight: 700,
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {s.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 2. 🌟 प्रभावशाली व्यक्ति (Influencer) Card */}
                    <div style={{ background: '#0F172A', borderRadius: '16px', padding: '16px', border: isInfluencer ? '2px solid #F59E0B' : '1px solid #334155' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: isInfluencer ? '14px' : '0' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Award size={18} color="#F59E0B" />
                                <span style={{ fontWeight: 800, fontSize: '14px', color: '#F8FAFC' }}>🌟 इन्फ्लुएंसर / प्रभावशाली व्यक्ति (Key Person)</span>
                            </div>
                            <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={isInfluencer}
                                    onChange={e => setIsInfluencer(e.target.checked)}
                                    style={{ opacity: 0, width: 0, height: 0 }}
                                />
                                <span style={{
                                    position: 'absolute', inset: 0, background: isInfluencer ? '#D97706' : '#334155',
                                    borderRadius: '24px', transition: '0.3s'
                                }}>
                                    <span style={{
                                        position: 'absolute', content: '""', height: '18px', width: '18px', left: isInfluencer ? '22px' : '3px', bottom: '3px',
                                        background: 'white', borderRadius: '50%', transition: '0.3s'
                                    }} />
                                </span>
                            </label>
                        </div>

                        {isInfluencer && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '10px', borderTop: '1px solid #1E293B' }}>
                                <div>
                                    <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: '4px' }}>पद / सामाजिक प्रभाव (Designation)</label>
                                    <select
                                        value={influencerDesignation}
                                        onChange={e => setInfluencerDesignation(e.target.value)}
                                        style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: '1px solid #334155', background: '#1E293B', color: 'white', fontSize: '13px', outline: 'none' }}
                                    >
                                        {INFLUENCER_DESIGNATIONS.map(d => (
                                            <option key={d} value={d}>{d}</option>
                                        ))}
                                    </select>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                    <div>
                                        <label style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: '4px' }}>अनुमानित वोट प्रभाव (वोट संख्या)</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={influencerVoteImpact}
                                            onChange={e => setInfluencerVoteImpact(parseInt(e.target.value) || 0)}
                                            style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: '1px solid #334155', background: '#1E293B', color: 'white', fontSize: '13px', outline: 'none' }}
                                        />
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', marginTop: '16px' }}>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700, color: '#CBD5E1', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={influencerContacted}
                                                onChange={e => setInfluencerContacted(e.target.checked)}
                                            />
                                            विशेष संपर्क हो चुका है
                                        </label>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 3. ♿ दिव्यांग (PwD) Card */}
                    <div style={{ background: '#0F172A', borderRadius: '16px', padding: '16px', border: needsPickup ? '2px solid #10B981' : '1px solid #334155' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Accessibility size={18} color="#10B981" />
                                <span style={{ fontWeight: 800, fontSize: '14px', color: '#F8FAFC' }}>♿ दिव्यांग (PwD)</span>
                            </div>
                            <label style={{ position: 'relative', display: 'inline-block', width: '44px', height: '24px', cursor: 'pointer' }}>
                                <input
                                    type="checkbox"
                                    checked={needsPickup}
                                    onChange={e => setNeedsPickup(e.target.checked)}
                                    style={{ opacity: 0, width: 0, height: 0 }}
                                />
                                <span style={{
                                    position: 'absolute', inset: 0, background: needsPickup ? '#059669' : '#334155',
                                    borderRadius: '24px', transition: '0.3s'
                                }}>
                                    <span style={{
                                        position: 'absolute', content: '""', height: '18px', width: '18px', left: needsPickup ? '22px' : '3px', bottom: '3px',
                                        background: 'white', borderRadius: '50%', transition: '0.3s'
                                    }} />
                                </span>
                            </label>
                        </div>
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
                            style={{ flex: 2, padding: '12px', background: '#2563EB', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 900, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                        >
                            {saving ? 'सहेज रहे हैं...' : '✓ टैग्स सहेजें'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
