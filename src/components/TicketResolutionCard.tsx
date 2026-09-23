'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle, X, HelpCircle, AlertCircle, ArrowRight, RotateCw } from 'lucide-react';
import { getUserActiveTicket, dismissResolutionCard, reopenTicket } from '@/app/actions/tickets';

export default function TicketResolutionCard() {
    const [resolvedTicket, setResolvedTicket] = useState<any>(null);
    const [dismissing, setDismissing] = useState(false);
    const [isReopening, setIsReopening] = useState(false);
    const [reopenReason, setReopenReason] = useState('');
    const [showReopenInput, setShowReopenInput] = useState(false);

    const checkTicketStatus = async () => {
        try {
            const res = await getUserActiveTicket();
            if (res.success && res.ticket && res.ticket.isResolvedNotice) {
                setResolvedTicket(res.ticket);
            } else {
                setResolvedTicket(null);
            }
        } catch (e) {
            console.error('Error checking resolved ticket status:', e);
        }
    };

    useEffect(() => {
        checkTicketStatus();
        // Check every 30 seconds for live notification
        const interval = setInterval(checkTicketStatus, 30000);
        return () => clearInterval(interval);
    }, []);

    const handleDismiss = async () => {
        if (!resolvedTicket || dismissing) return;
        setDismissing(true);
        try {
            await dismissResolutionCard(resolvedTicket.id);
            setResolvedTicket(null);
        } catch (e) {
            console.error('Dismiss error:', e);
        } finally {
            setDismissing(false);
        }
    };

    const handleReopen = async () => {
        if (!resolvedTicket || isReopening) return;
        setIsReopening(true);
        try {
            await reopenTicket(resolvedTicket.id, reopenReason);
            setResolvedTicket(null);
            setShowReopenInput(false);
        } catch (e) {
            console.error('Reopen error:', e);
        } finally {
            setIsReopening(false);
        }
    };

    if (!resolvedTicket) return null;

    return (
        <div
            style={{
                position: 'fixed',
                bottom: '24px',
                right: '24px',
                zIndex: 99999,
                width: 'calc(100% - 48px)',
                maxWidth: '420px',
                background: '#FFFFFF',
                borderRadius: '18px',
                boxShadow: '0 20px 40px -8px rgba(16, 185, 129, 0.25), 0 0 0 1.5px #10B981',
                overflow: 'hidden',
                animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                fontFamily: 'inherit'
            }}
        >
            <style jsx>{`
                @keyframes slideUp {
                    from { transform: translateY(100%) scale(0.95); opacity: 0; }
                    to { transform: translateY(0) scale(1); opacity: 1; }
                }
            `}</style>

            {/* Header Banner */}
            <div
                style={{
                    background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                    padding: '14px 18px',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                        style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '50%',
                            background: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}
                    >
                        <CheckCircle size={18} color="white" />
                    </div>
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: '900', letterSpacing: '-0.2px' }}>
                            आपकी समस्या का समाधान हो गया है!
                        </div>
                        <div style={{ fontSize: '11px', opacity: 0.9, fontWeight: '600' }}>
                            टिकट #{resolvedTicket.ticketNumber}
                        </div>
                    </div>
                </div>

                <button
                    onClick={handleDismiss}
                    disabled={dismissing}
                    title="बंद करें"
                    style={{
                        background: 'rgba(255, 255, 255, 0.15)',
                        border: 'none',
                        color: 'white',
                        width: '28px',
                        height: '28px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'background 0.2s'
                    }}
                >
                    <X size={16} />
                </button>
            </div>

            {/* Body */}
            <div style={{ padding: '16px 18px', background: '#FFFFFF' }}>
                <div style={{ marginBottom: '12px' }}>
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '700', marginBottom: '2px' }}>
                        समस्या का विषय:
                    </div>
                    <div style={{ fontSize: '13px', color: '#1E293B', fontWeight: '800' }}>
                        {resolvedTicket.subject}
                    </div>
                </div>

                {resolvedTicket.resolutionNotes && (
                    <div
                        style={{
                            background: '#F0FDF4',
                            border: '1px solid #BBF7D0',
                            borderRadius: '12px',
                            padding: '12px 14px',
                            marginBottom: '14px'
                        }}
                    >
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#15803D', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <CheckCircle size={13} /> समाधान विवरण:
                        </div>
                        <div style={{ fontSize: '13px', color: '#166534', fontWeight: '600', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
                            {resolvedTicket.resolutionNotes}
                        </div>
                    </div>
                )}

                {/* Re-open Toggle */}
                {showReopenInput ? (
                    <div style={{ marginBottom: '14px' }}>
                        <input
                            type="text"
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                            placeholder="समस्या हल क्यों नहीं हुई? यहाँ लिखें..."
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                borderRadius: '8px',
                                border: '1px solid #CBD5E1',
                                fontSize: '12px',
                                marginBottom: '8px',
                                outline: 'none'
                            }}
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                onClick={handleReopen}
                                disabled={isReopening}
                                style={{
                                    flex: 1,
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    background: '#DC2626',
                                    color: 'white',
                                    border: 'none',
                                    fontSize: '12px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                {isReopening ? 'री-ओपेन हो रहा है...' : 'टिकट पुनः खोलें'}
                            </button>
                            <button
                                onClick={() => setShowReopenInput(false)}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    background: '#F1F5F9',
                                    color: '#475569',
                                    border: 'none',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    cursor: 'pointer'
                                }}
                            >
                                रद्द करें
                            </button>
                        </div>
                    </div>
                ) : null}

                {/* Main Action Buttons */}
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                        onClick={handleDismiss}
                        disabled={dismissing}
                        style={{
                            flex: 1,
                            padding: '10px 16px',
                            borderRadius: '10px',
                            background: '#10B981',
                            color: 'white',
                            border: 'none',
                            fontSize: '13px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)'
                        }}
                    >
                        <span>ठीक है, समझ गया</span>
                        <ArrowRight size={14} />
                    </button>

                    {!showReopenInput && (
                        <button
                            onClick={() => setShowReopenInput(true)}
                            title="अगर समस्या अभी भी है"
                            style={{
                                padding: '10px 12px',
                                borderRadius: '10px',
                                background: '#F8FAFC',
                                color: '#64748B',
                                border: '1px solid #E2E8F0',
                                fontSize: '12px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            समस्या बाकी है?
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
