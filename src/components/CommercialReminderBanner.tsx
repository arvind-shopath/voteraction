'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { AlertTriangle, CreditCard, Phone, MessageSquare, X, Zap } from 'lucide-react';
import { getSessionCommercialStatus } from '@/app/actions/commercial';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';
import CandidatePaymentModal from './CandidatePaymentModal';

export default function CommercialReminderBanner() {
    const { data: session } = useSession();
    const currentUser = session?.user as any;
    const [statusData, setStatusData] = useState<any>(null);
    const [dismissed, setDismissed] = useState(false);
    const [showPayModal, setShowPayModal] = useState(false);

    useEffect(() => {
        if (!currentUser) return;
        if (currentUser.role === 'CANDIDATE' || currentUser.role === 'ELECTION_MANAGER' || currentUser.role === 'SUPERADMIN') {
            getSessionCommercialStatus(currentUser).then((res) => {
                setStatusData(res);
            }).catch(console.error);
        }
    }, [currentUser]);

    if (dismissed || !statusData || statusData.isSuperAdmin) return null;

    const { validity, commercial } = statusData;
    const adminPhone = statusData.adminContact || ADMIN_CONTACT_PHONE || '9793338321';

    // 1. Grace Period Alert (High Priority)
    if (validity?.status === 'grace_period') {
        const graceDays = validity.graceDaysRemaining ?? 0;
        return (
            <>
                <div style={{
                    background: 'linear-gradient(90deg, #DC2626 0%, #EA580C 100%)',
                    color: 'white',
                    padding: '10px 16px',
                    fontSize: '13px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    boxShadow: '0 4px 12px rgba(220, 38, 38, 0.25)',
                    zIndex: 9999
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '280px' }}>
                        <AlertTriangle size={18} color="#FDE047" />
                        <span>
                            <strong>प्लान वैधता समाप्त:</strong> 7 दिन का ग्रेस पीरियड चालू है (शेष: <span style={{ textDecoration: 'underline', color: '#FEF08A' }}>{graceDays} दिन</span>)। डाटा लॉक से बचने हेतु तुरंत रिन्यू कराएं।
                        </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        {commercial && commercial.balanceDue > 0 && (
                            <button
                                onClick={() => setShowPayModal(true)}
                                style={{
                                    background: '#FDE047',
                                    color: '#78350F',
                                    padding: '5px 12px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    fontWeight: '900',
                                    fontSize: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    cursor: 'pointer'
                                }}
                            >
                                <Zap size={14} /> अभी पे करें (Pay UPI)
                            </button>
                        )}
                        <a
                            href={`tel:${adminPhone}`}
                            style={{
                                background: 'white',
                                color: '#DC2626',
                                padding: '5px 10px',
                                borderRadius: '8px',
                                textDecoration: 'none',
                                fontWeight: '800',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <Phone size={12} /> कॉल
                        </a>
                        <a
                            href={`https://wa.me/91${adminPhone}?text=${encodeURIComponent('नमस्ते एडमिन, कृपया वोटरएक्शन प्लान रिन्यू कराने में सहायता करें।')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                background: '#22C55E',
                                color: 'white',
                                padding: '5px 10px',
                                borderRadius: '8px',
                                textDecoration: 'none',
                                fontWeight: '800',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <MessageSquare size={12} /> व्हाट्सएप
                        </a>
                    </div>
                </div>

                {showPayModal && commercial && (
                    <CandidatePaymentModal
                        isOpen={showPayModal}
                        onClose={() => setShowPayModal(false)}
                        commercialData={commercial}
                    />
                )}
            </>
        );
    }

    // 2. Payment Due Reminder (Only for Candidate & Election Manager if balance > 0 and due within 7 days or overdue)
    if (commercial && commercial.balanceDue > 0 && commercial.paymentDueDays !== null && commercial.paymentDueDays <= 7) {
        const isOverdue = commercial.paymentDueDays < 0;
        const formattedDate = commercial.paymentDueDate ? new Date(commercial.paymentDueDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
        const instTitle = commercial.nextInstallment ? commercial.nextInstallment.title : 'किस्त';
        const instAmount = commercial.nextInstallment ? commercial.nextInstallment.amount : commercial.balanceDue;

        return (
            <>
                <div style={{
                    background: isOverdue ? 'linear-gradient(90deg, #991B1B 0%, #B91C1C 100%)' : 'linear-gradient(90deg, #1E3A8A 0%, #2563EB 100%)',
                    color: 'white',
                    padding: '10px 16px',
                    fontSize: '13px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)',
                    zIndex: 9999
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '280px' }}>
                        <CreditCard size={18} color="#93C5FD" />
                        <span>
                            <strong>भुगतान रिमाइंडर ({instTitle}):</strong> राशि: <strong style={{ color: '#FEF08A' }}>₹{instAmount.toLocaleString('en-IN')}</strong> {isOverdue ? `(डेडलाइन ${formattedDate} निकल चुकी है)` : `(अंतिम तिथि: ${formattedDate})`}।
                        </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                            onClick={() => setShowPayModal(true)}
                            style={{
                                background: '#22C55E',
                                color: 'white',
                                padding: '5px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                fontWeight: '900',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                cursor: 'pointer',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                            }}
                        >
                            <Zap size={14} /> अभी पे करें (Pay UPI)
                        </button>
                        <a
                            href={`tel:${adminPhone}`}
                            style={{
                                background: 'white',
                                color: '#1E3A8A',
                                padding: '5px 10px',
                                borderRadius: '8px',
                                textDecoration: 'none',
                                fontWeight: '800',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <Phone size={12} /> कॉल
                        </a>
                        <a
                            href={`https://wa.me/91${adminPhone}?text=${encodeURIComponent(`नमस्ते एडमिन, मैं ₹${instAmount} की किस्त का भुगतान करना चाहता हूँ।`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                background: 'rgba(255,255,255,0.2)',
                                color: 'white',
                                padding: '5px 10px',
                                borderRadius: '8px',
                                textDecoration: 'none',
                                fontWeight: '800',
                                fontSize: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <MessageSquare size={12} /> व्हाट्सएप
                        </a>
                        <button
                            onClick={() => setDismissed(true)}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'rgba(255,255,255,0.7)',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                                alignItems: 'center'
                            }}
                            title="बंद करें"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>

                {showPayModal && (
                    <CandidatePaymentModal
                        isOpen={showPayModal}
                        onClose={() => setShowPayModal(false)}
                        commercialData={commercial}
                    />
                )}
            </>
        );
    }

    return null;
}
