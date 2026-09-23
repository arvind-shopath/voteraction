'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
    CreditCard, Smartphone, CheckCircle, Clock, AlertTriangle,
    X, Phone, MessageSquare, ShieldCheck, ArrowRight, RefreshCw, Sparkles
} from 'lucide-react';
import {
    submitPaymentVerificationRequest,
    checkVerificationRequestStatus
} from '@/app/actions/commercial';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';

interface CandidatePaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    commercialData: {
        candidateUserId: number;
        candidateName?: string;
        dealPrice: number;
        totalPaid: number;
        balanceDue: number;
        adminUpiId: string;
        assemblyName?: string;
        nextInstallment?: {
            id: number;
            title: string;
            amount: number;
            dueDate: string | null;
        } | null;
    };
    onSuccess?: () => void;
}

export default function CandidatePaymentModal({
    isOpen,
    onClose,
    commercialData,
    onSuccess
}: CandidatePaymentModalProps) {
    const [isMobile, setIsMobile] = useState(false);
    const [selectedAmount, setSelectedAmount] = useState<number>(0);
    const [installmentId, setInstallmentId] = useState<number | undefined>(undefined);
    
    // Step: 'PAY' -> 'VERIFYING' -> 'SUCCESS'
    const [step, setStep] = useState<'PAY' | 'VERIFYING' | 'SUCCESS'>('PAY');
    const [utrNumber, setUtrNumber] = useState('');
    const [requestId, setRequestId] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [extendedDateStr, setExtendedDateStr] = useState<string>('');

    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth < 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    useEffect(() => {
        if (commercialData) {
            // Default to next installment if available, otherwise total balance
            if (commercialData.nextInstallment && commercialData.nextInstallment.amount > 0) {
                setSelectedAmount(commercialData.nextInstallment.amount);
                setInstallmentId(commercialData.nextInstallment.id);
            } else {
                setSelectedAmount(commercialData.balanceDue);
                setInstallmentId(undefined);
            }
        }
    }, [commercialData]);

    // Check for auto-returned UTR from UPI app redirect URL (if any)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const approvalRef = params.get('ApprovalRefNo') || params.get('approvalRefNo') || params.get('txnId') || params.get('tr');
            if (approvalRef && approvalRef.length >= 8) {
                setUtrNumber(approvalRef);
            }
        }
    }, []);

    // Live Polling when step is 'VERIFYING'
    useEffect(() => {
        if (step !== 'VERIFYING' || !requestId) return;

        const interval = setInterval(async () => {
            try {
                const res = await checkVerificationRequestStatus(requestId);
                if (res.status === 'APPROVED') {
                    setExtendedDateStr(res.extendedDate ? new Date(res.extendedDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
                    setStep('SUCCESS');
                    clearInterval(interval);
                    setTimeout(() => {
                        if (onSuccess) onSuccess();
                        window.location.reload();
                    }, 3000);
                } else if (res.status === 'REJECTED') {
                    alert('एडमिन द्वारा भुगतान अस्वीकार कर दिया गया: ' + (res.adminNotes || 'अमान्य UTR'));
                    setStep('PAY');
                    clearInterval(interval);
                }
            } catch (e) {
                console.error('Polling error:', e);
            }
        }, 2500);

        return () => clearInterval(interval);
    }, [step, requestId, onSuccess]);

    if (!isOpen || !commercialData) return null;

    const adminUpi = commercialData.adminUpiId || '9723338321@upi';
    const adminPhone = ADMIN_CONTACT_PHONE || '9723338321';
    
    // NPCI Standard UPI Link
    const upiUri = `upi://pay?pa=${encodeURIComponent(adminUpi)}&pn=${encodeURIComponent('VoterAction')}&am=${selectedAmount}&cu=INR&tn=${encodeURIComponent(`VA-${commercialData.candidateUserId}`)}`;

    const handleSubmitUtr = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!utrNumber || utrNumber.trim().length < 6) {
            alert('कृपया 12-अंकों का मान्य UTR / Transaction Reference Number दर्ज करें।');
            return;
        }

        setSubmitting(true);
        const res = await submitPaymentVerificationRequest({
            userId: commercialData.candidateUserId,
            installmentId: installmentId,
            amount: selectedAmount,
            utrNumber: utrNumber.trim(),
            paymentMode: 'UPI'
        });

        if (res.success && res.requestId) {
            setRequestId(res.requestId);
            setStep('VERIFYING');
        } else {
            alert('एरर: ' + (res.error || 'सत्यापन अनुरोध सबमिट नहीं हो सका'));
        }
        setSubmitting(false);
    };

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        }}>
            <div style={{
                background: 'white',
                borderRadius: '28px',
                width: '100%',
                maxWidth: '480px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                overflow: 'hidden',
                position: 'relative',
                animation: 'scaleUp 0.2s ease-out'
            }}>
                {/* Header */}
                <div style={{
                    background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                    color: 'white',
                    padding: '20px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: 'rgba(255, 255, 255, 0.2)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <CreditCard size={20} color="white" />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '17px', fontWeight: '900', margin: 0 }}>
                                स्मार्ट UPI भुगतान (Smart Payment)
                            </h3>
                            <div style={{ fontSize: '12px', opacity: 0.85, fontWeight: '600' }}>
                                100% सुरक्षित डायरेक्ट बैंक ट्रांसफर
                            </div>
                        </div>
                    </div>
                    {step === 'PAY' && (
                        <button
                            onClick={onClose}
                            style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', padding: '4px' }}
                        >
                            <X size={20} />
                        </button>
                    )}
                </div>

                <div style={{ padding: '24px' }}>
                    {/* STEP 1: PAYMENT & QR / MOBILE INTENT */}
                    {step === 'PAY' && (
                        <>
                            {/* Amount Selector Card */}
                            <div style={{
                                background: '#F8FAFC',
                                border: '1.5px solid #E2E8F0',
                                borderRadius: '18px',
                                padding: '16px',
                                marginBottom: '20px'
                            }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', marginBottom: '8px' }}>
                                    भुगतान राशि चुनें (Select Payment):
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: commercialData.nextInstallment ? '1fr 1fr' : '1fr', gap: '10px' }}>
                                    {commercialData.nextInstallment && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedAmount(commercialData.nextInstallment!.amount);
                                                setInstallmentId(commercialData.nextInstallment!.id);
                                            }}
                                            style={{
                                                padding: '12px',
                                                borderRadius: '14px',
                                                border: selectedAmount === commercialData.nextInstallment.amount ? '2px solid #2563EB' : '1px solid #CBD5E1',
                                                background: selectedAmount === commercialData.nextInstallment.amount ? '#EFF6FF' : 'white',
                                                cursor: 'pointer',
                                                textAlign: 'left'
                                            }}
                                        >
                                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563EB' }}>
                                                {commercialData.nextInstallment.title} (Due)
                                            </div>
                                            <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>
                                                ₹{commercialData.nextInstallment.amount.toLocaleString('en-IN')}
                                            </div>
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedAmount(commercialData.balanceDue);
                                            setInstallmentId(undefined);
                                        }}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '14px',
                                            border: selectedAmount === commercialData.balanceDue ? '2px solid #2563EB' : '1px solid #CBD5E1',
                                            background: selectedAmount === commercialData.balanceDue ? '#EFF6FF' : 'white',
                                            cursor: 'pointer',
                                            textAlign: 'left'
                                        }}
                                    >
                                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#16A34A' }}>
                                            कुल शेष बकाया (Full Balance)
                                        </div>
                                        <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>
                                            ₹{commercialData.balanceDue.toLocaleString('en-IN')}
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* MOBILE EXPERIENCE: Direct UPI App Button */}
                            {isMobile ? (
                                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                                    <a
                                        href={upiUri}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '10px',
                                            background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                                            color: 'white',
                                            padding: '16px 20px',
                                            borderRadius: '16px',
                                            textDecoration: 'none',
                                            fontWeight: '900',
                                            fontSize: '16px',
                                            boxShadow: '0 10px 20px -5px rgba(16, 185, 129, 0.4)'
                                        }}
                                    >
                                        <Smartphone size={22} />
                                        Pay ₹{selectedAmount.toLocaleString('en-IN')} via UPI App
                                    </a>
                                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '8px', fontWeight: '600' }}>
                                        GPay · PhonePe · Paytm · BHIM सीधे खुलेगा
                                    </div>
                                </div>
                            ) : (
                                /* DESKTOP EXPERIENCE: Dynamic QR Code */
                                <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                                    <div style={{
                                        display: 'inline-block',
                                        padding: '16px',
                                        background: 'white',
                                        borderRadius: '20px',
                                        border: '2px solid #E2E8F0',
                                        boxShadow: '0 10px 25px -5px rgba(0,0,0,0.05)'
                                    }}>
                                        <QRCodeSVG
                                            value={upiUri}
                                            size={180}
                                            level="M"
                                            includeMargin={false}
                                        />
                                    </div>
                                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B', marginTop: '10px' }}>
                                        📱 अपने फोन के किसी भी UPI ऐप से स्कैन करें
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                        UPI ID: <strong>{adminUpi}</strong>
                                    </div>
                                </div>
                            )}

                            {/* UTR Form */}
                            <form onSubmit={handleSubmitUtr} style={{ borderTop: '1px solid #F1F5F9', paddingTop: '18px' }}>
                                <div style={{ marginBottom: '14px' }}>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                        12-अंकों का UTR / Transaction Ref नंबर दर्ज करें:
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={utrNumber}
                                        onChange={(e) => setUtrNumber(e.target.value)}
                                        placeholder="उदा. 428491823901"
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            borderRadius: '14px',
                                            border: '1.5px solid #CBD5E1',
                                            fontSize: '15px',
                                            fontWeight: '800',
                                            fontFamily: 'monospace',
                                            letterSpacing: '1px',
                                            color: '#0F172A',
                                            background: '#F8FAFC'
                                        }}
                                    />
                                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', fontWeight: '600' }}>
                                        (पेमेंट पूरा होने पर ऐप में 'Transaction ID' या 'UTR' के सामने 12 अंक देखें)
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{
                                        width: '100%',
                                        padding: '14px',
                                        borderRadius: '14px',
                                        border: 'none',
                                        background: '#2563EB',
                                        color: 'white',
                                        fontWeight: '900',
                                        fontSize: '15px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                    }}
                                >
                                    {submitting ? 'सबमिट हो रहा है...' : 'सत्यापन शुरू करें (Confirm & Verify)'} <ArrowRight size={18} />
                                </button>
                            </form>
                        </>
                    )}

                    {/* STEP 2: LIVE VERIFICATION HOLDING SCREEN */}
                    {step === 'VERIFYING' && (
                        <div style={{ textAlign: 'center', padding: '20px 0' }}>
                            <div style={{
                                width: '70px',
                                height: '70px',
                                borderRadius: '50%',
                                background: '#EFF6FF',
                                border: '3px solid #3B82F6',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 20px',
                                animation: 'spin 3s linear infinite'
                            }}>
                                <RefreshCw size={32} color="#2563EB" />
                            </div>

                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginBottom: '8px' }}>
                                भुगतान का सत्यापन हो रहा है...
                            </h3>
                            <p style={{ fontSize: '13px', color: '#64748B', lineHeight: '1.6', maxWidth: '360px', margin: '0 auto 16px' }}>
                                आपके द्वारा सबमिट किए गए UTR (<strong>{utrNumber}</strong>) की बैंक से पुष्टि की जा रही है।
                            </p>

                            <div style={{
                                background: '#FEF3C7',
                                border: '1px solid #FDE68A',
                                borderRadius: '14px',
                                padding: '12px',
                                fontSize: '12px',
                                fontWeight: '700',
                                color: '#92400E',
                                marginBottom: '20px'
                            }}>
                                ⚠️ कृपया इस विंडो को बंद न करें। एडमिन द्वारा पुष्टि होते ही स्क्रीन अपने आप अनलॉक हो जाएगी।
                            </div>

                            <div style={{ fontSize: '12px', color: '#64748B' }}>
                                सहायता के लिए संपर्क करें: <strong>{adminPhone}</strong>
                            </div>
                        </div>
                    )}

                    {/* STEP 3: INSTANT SUCCESS UNLOCKED */}
                    {step === 'SUCCESS' && (
                        <div style={{ textAlign: 'center', padding: '24px 0' }}>
                            <div style={{
                                width: '72px',
                                height: '72px',
                                borderRadius: '50%',
                                background: '#DCFCE7',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                margin: '0 auto 16px'
                            }}>
                                <CheckCircle size={44} color="#16A34A" />
                            </div>

                            <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#15803D', marginBottom: '8px' }}>
                                🎉 भुगतान सत्यापित और स्वीकृत!
                            </h2>
                            <p style={{ fontSize: '14px', color: '#334155', fontWeight: '700', marginBottom: '16px' }}>
                                आपका एक्सेस {extendedDateStr ? `सफलतापूर्वक ${extendedDateStr} तक बढ़ा दिया गया है।` : 'सफलतापूर्वक अनलॉक कर दिया गया है।'}
                            </p>

                            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                डैशबोर्ड रीफ्रेश हो रहा है...
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
