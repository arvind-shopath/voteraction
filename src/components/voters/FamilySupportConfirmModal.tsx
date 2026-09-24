'use client';

import React, { useState } from 'react';
import { Crown, Users, User, X, Loader2, CheckCircle2, AlertTriangle } from 'lucide-react';

interface FamilySupportConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    voter: any;
    targetStatus: 'Support' | 'Oppose' | string;
    onConfirmFamily: (voter: any, status: string) => Promise<void>;
    onConfirmHeadOnly: (voter: any, status: string) => Promise<void>;
}

export default function FamilySupportConfirmModal({
    isOpen,
    onClose,
    voter,
    targetStatus,
    onConfirmFamily,
    onConfirmHeadOnly
}: FamilySupportConfirmModalProps) {
    const [loadingAction, setLoadingAction] = useState<'family' | 'head' | null>(null);

    if (!isOpen || !voter) return null;

    const isSupport = targetStatus === 'Support';
    const statusLabel = isSupport ? 'पक्ष (Support)' : 'विपक्ष (Oppose)';
    const statusColor = isSupport ? '#10B981' : '#EF4444';
    const statusBg = isSupport ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)';
    const statusBorder = isSupport ? 'rgba(16, 185, 129, 0.35)' : 'rgba(239, 68, 68, 0.35)';

    const handleFamilyClick = async () => {
        setLoadingAction('family');
        try {
            await onConfirmFamily(voter, targetStatus);
            onClose();
        } catch (e) {
            console.error('Error applying to family:', e);
        } finally {
            setLoadingAction(null);
        }
    };

    const handleHeadClick = async () => {
        setLoadingAction('head');
        try {
            await onConfirmHeadOnly(voter, targetStatus);
            onClose();
        } catch (e) {
            console.error('Error applying to head only:', e);
        } finally {
            setLoadingAction(null);
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.75)',
                backdropFilter: 'blur(8px)',
                zIndex: 200000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                animation: 'fadeIn 0.2s ease'
            }}
            onClick={(e) => {
                if (e.target === e.currentTarget && !loadingAction) onClose();
            }}
        >
            <div
                style={{
                    background: '#1E293B',
                    width: '100%',
                    maxWidth: '440px',
                    borderRadius: '24px',
                    border: '1.5px solid #334155',
                    padding: '24px',
                    color: 'white',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px'
                }}
            >
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '24px' }}>👑</span>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: '#FBBF24' }}>
                                परिवार मुखिया स्वाइप
                            </h3>
                            <span style={{ fontSize: '11px', color: '#94A3B8' }}>पारिवारिक मत निर्णय</span>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={!!loadingAction}
                        style={{
                            background: '#0F172A',
                            border: '1px solid #334155',
                            color: '#94A3B8',
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: loadingAction ? 'not-allowed' : 'pointer'
                        }}
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Voter Info Card */}
                <div style={{ background: '#0F172A', padding: '14px', borderRadius: '14px', border: '1px solid #334155' }}>
                    <div style={{ fontWeight: '900', fontSize: '15px', color: '#F8FAFC' }}>
                        {voter.name}
                    </div>
                    <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '3px' }}>
                        {voter.age ? `${voter.age} वर्ष` : ''} {voter.gender ? `(${voter.gender === 'M' ? 'पुरुष' : 'महिला'})` : ''}
                        {voter.houseNumber ? ` | मकान #${voter.houseNumber}` : ''}
                        {voter.village ? ` | ${voter.village}` : ''}
                    </div>
                    {voter.familySize && voter.familySize > 1 ? (
                        <div style={{ marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', background: 'rgba(245, 158, 11, 0.15)', color: '#FBBF24', padding: '2px 8px', borderRadius: '8px', border: '1px solid rgba(245, 158, 11, 0.3)', fontWeight: '800' }}>
                            <Users size={13} /> कुल परिवार: {voter.familySize} सदस्य
                        </div>
                    ) : null}
                </div>

                {/* Target Status Banner */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: statusBg, border: `1px solid ${statusBorder}`, padding: '10px 14px', borderRadius: '12px' }}>
                    <span style={{ fontSize: '12.5px', color: '#CBD5E1', fontWeight: '700' }}>नया दर्ज मत:</span>
                    <span style={{ fontSize: '13.5px', fontWeight: '950', color: statusColor }}>
                        {isSupport ? '✅' : '❌'} {statusLabel}
                    </span>
                </div>

                {/* Question */}
                <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '14.5px', fontWeight: '900', color: '#F1F5F9', marginBottom: '4px' }}>
                        क्या पूरे परिवार का मत भी यही दर्ज करना है?
                    </div>
                    <div style={{ fontSize: '12px', color: '#94A3B8', lineHeight: 1.5 }}>
                        'पूरे परिवार' चुनने पर इस मकान के सभी सदस्यों का समर्थन अपडेट हो जाएगा।
                    </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {/* Option 1: Apply to whole family */}
                    <button
                        type="button"
                        onClick={handleFamilyClick}
                        disabled={!!loadingAction}
                        style={{
                            width: '100%',
                            padding: '12px',
                            borderRadius: '12px',
                            border: 'none',
                            background: isSupport
                                ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                                : 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                            color: 'white',
                            fontSize: '13.5px',
                            fontWeight: '900',
                            cursor: loadingAction ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: isSupport ? '0 4px 14px rgba(16, 185, 129, 0.35)' : '0 4px 14px rgba(239, 68, 68, 0.35)'
                        }}
                    >
                        {loadingAction === 'family' ? <Loader2 className="animate-spin" size={16} /> : <Users size={16} />}
                        👥 हाँ, पूरे परिवार का दर्ज करें
                    </button>

                    {/* Option 2: Apply to head only */}
                    <button
                        type="button"
                        onClick={handleHeadClick}
                        disabled={!!loadingAction}
                        style={{
                            width: '100%',
                            padding: '11px',
                            borderRadius: '12px',
                            border: '1px solid #334155',
                            background: '#0F172A',
                            color: '#CBD5E1',
                            fontSize: '13px',
                            fontWeight: '800',
                            cursor: loadingAction ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                        }}
                    >
                        {loadingAction === 'head' ? <Loader2 className="animate-spin" size={16} /> : <User size={16} />}
                        👤 नहीं, केवल मुखिया का
                    </button>

                    {/* Cancel */}
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={!!loadingAction}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#64748B',
                            fontSize: '12px',
                            fontWeight: '700',
                            padding: '6px',
                            cursor: loadingAction ? 'not-allowed' : 'pointer',
                            textAlign: 'center'
                        }}
                    >
                        रद्द करें (कुछ न बदलें)
                    </button>
                </div>
            </div>
        </div>
    );
}
