'use client';

import React, { useState, useEffect } from 'react';
import {
    Calendar, CreditCard, DollarSign, Clock, AlertTriangle,
    CheckCircle, Plus, Trash2, Shield, RefreshCw, Phone, Edit,
    ArrowRight, Check, X, ShieldAlert, Sparkles, Layers, Gift
} from 'lucide-react';
import {
    getCandidateCommercial, updateCandidateCommercial,
    recordCandidatePayment, deleteCandidatePayment,
    addPaymentInstallment, deletePaymentInstallment,
    approvePaymentVerification, rejectPaymentVerification
} from '@/app/actions/commercial';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';

interface CommercialManagerCardProps {
    userId: number;
    userName?: string;
    assemblyName?: string;
    onUpdate?: () => void;
}

export default function CommercialManagerCard({
    userId,
    userName,
    assemblyName,
    onUpdate
}: CommercialManagerCardProps) {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Account Mode: Commercial vs Free Trial
    const [isTrial, setIsTrial] = useState<boolean>(false);
    const [trialExpiryDate, setTrialExpiryDate] = useState<string>('');

    // Guard: a candidate has a commercial plan if dealPrice > 0 OR expiryDate is set
    // Trial mode is ONLY for candidates who have NO commercial plan
    const hasCommercialPlan = !!(data && (Number(data.dealPrice) > 0 || data.expiryDate));

    // Commercial Form inputs
    const [expiryDate, setExpiryDate] = useState<string>('');
    const [dealPrice, setDealPrice] = useState<number>(0);
    const [paymentDueDate, setPaymentDueDate] = useState<string>('');

    // Manual Payment Modal State
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [payAmount, setPayAmount] = useState<string>('');
    const [payDate, setPayDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [payMode, setPayMode] = useState<string>('UPI');
    const [payRef, setPayRef] = useState<string>('');
    const [payNotes, setPayNotes] = useState<string>('');
    const [recordingPay, setRecordingPay] = useState(false);

    // Installment Modal State
    const [showInstModal, setShowInstModal] = useState(false);
    const [instTitle, setInstTitle] = useState<string>('किस्त');
    const [instAmount, setInstAmount] = useState<string>('');
    const [instDueDate, setInstDueDate] = useState<string>('');
    const [instNotes, setInstNotes] = useState<string>('');
    const [addingInst, setAddingInst] = useState(false);

    // Approval Modal State
    const [selectedReq, setSelectedReq] = useState<any>(null);
    const [approvalExtendUntil, setApprovalExtendUntil] = useState<string>('');
    const [approvalNote, setApprovalNote] = useState<string>('सत्यापित एवं स्वीकृत');
    const [processingApproval, setProcessingApproval] = useState(false);

    useEffect(() => {
        loadData();
    }, [userId]);

    const loadData = async () => {
        setLoading(true);
        try {
            const uid = parseInt(String(userId), 10);
            if (isNaN(uid) || uid <= 0) {
                setData(null);
                return;
            }
            const res = await getCandidateCommercial(uid);
            if (res) {
                setData(res);
                // Self-correct: if candidate has a commercial plan, isTrial must be false
                const commercialExists = !!(Number(res.dealPrice) > 0 || res.expiryDate);
                setIsTrial(commercialExists ? false : !!res.isTrial);
                
                const toDateStr = (val: any) => {
                    if (!val) return '';
                    if (typeof val === 'string') return val.split('T')[0];
                    if (val instanceof Date) return val.toISOString().split('T')[0];
                    return '';
                };

                setTrialExpiryDate(toDateStr(res.trialExpiryDate));
                const defaultDate = toDateStr(res.expiryDate) || toDateStr(res.assembly?.nextElectionDate);
                setExpiryDate(defaultDate);
                setDealPrice(res.dealPrice || 0);
                setPaymentDueDate(toDateStr(res.paymentDueDate));
            } else {
                setData(null);
            }
        } catch (e) {
            console.error('loadData error in CommercialManagerCard:', e);
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveCommercial = async () => {
        // Guard: cannot switch to Trial mode if candidate already has a commercial plan
        if (isTrial && hasCommercialPlan) {
            alert('⚠️ यह प्रत्याशी पहले से कमर्शियल प्लान पर है। ट्रायल मोड में नहीं बदला जा सकता।');
            setIsTrial(false); // Reset the erroneous state
            return;
        }
        setSaving(true);
        const res = await updateCandidateCommercial(userId, {
            isTrial,
            trialExpiryDate: isTrial && trialExpiryDate ? `${trialExpiryDate}T23:59:59.000Z` : null,
            expiryDate: !isTrial && expiryDate ? `${expiryDate}T23:59:59.000Z` : null,
            dealPrice: !isTrial ? (Number(dealPrice) || 0) : 0,
            paymentDueDate: !isTrial && paymentDueDate ? `${paymentDueDate}T23:59:59.000Z` : null
        });
        if (res.success) {
            alert(isTrial ? 'फ्री ट्रायल सेटिंग्स सुरक्षित हो गईं!' : 'कमर्शियल व एक्सेस सेटिंग्स सुरक्षित हो गईं!');
            await loadData();
            if (onUpdate) onUpdate();
        } else {
            alert('एरर: ' + res.error);
        }
        setSaving(false);
    };

    const handleQuickExtend = (monthsToAdd: number, specificDate?: string) => {
        if (specificDate) {
            setExpiryDate(specificDate);
            return;
        }
        const base = expiryDate ? new Date(expiryDate) : new Date();
        base.setMonth(base.getMonth() + monthsToAdd);
        setExpiryDate(base.toISOString().split('T')[0]);
    };

    const handleQuickTrialDays = (daysToAdd: number) => {
        const base = new Date();
        base.setDate(base.getDate() + daysToAdd);
        setTrialExpiryDate(base.toISOString().split('T')[0]);
    };

    // Installment Handler
    const handleAddInstallment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!instAmount || Number(instAmount) <= 0 || !instDueDate) {
            alert('कृपया वैध राशि और देय तिथि दर्ज करें।');
            return;
        }
        setAddingInst(true);
        const res = await addPaymentInstallment({
            userId,
            title: instTitle,
            amount: Number(instAmount),
            dueDate: `${instDueDate}T23:59:59.000Z`,
            notes: instNotes
        });
        if (res.success) {
            setShowInstModal(false);
            setInstTitle('किस्त');
            setInstAmount('');
            setInstDueDate('');
            setInstNotes('');
            await loadData();
            if (onUpdate) onUpdate();
        } else {
            alert('एरर: ' + res.error);
        }
        setAddingInst(false);
    };

    const handleDeleteInstallment = async (instId: number) => {
        if (!confirm('क्या आप इस किस्त शेड्यूल को हटाना चाहते हैं?')) return;
        const res = await deletePaymentInstallment(instId);
        if (res.success) {
            await loadData();
            if (onUpdate) onUpdate();
        }
    };

    // Verification Approval Handler
    const handleApproveRequest = async () => {
        if (!selectedReq) return;
        setProcessingApproval(true);
        const res = await approvePaymentVerification({
            requestId: selectedReq.id,
            extendUntilDate: approvalExtendUntil ? `${approvalExtendUntil}T23:59:59.000Z` : undefined,
            adminNotes: approvalNote
        });
        if (res.success) {
            alert('भुगतान सफलतापूर्वक सत्यापित और स्वीकृत कर दिया गया!');
            setSelectedReq(null);
            await loadData();
            if (onUpdate) onUpdate();
        } else {
            alert('एरर: ' + res.error);
        }
        setProcessingApproval(false);
    };

    const handleRejectRequest = async (reqId: number) => {
        const reason = prompt('अस्वीकार करने का कारण लिखें:', 'अमान्य UTR / बैंक में राशि प्राप्त नहीं हुई');
        if (reason === null) return;
        const res = await rejectPaymentVerification({
            requestId: reqId,
            adminNotes: reason
        });
        if (res.success) {
            await loadData();
            if (onUpdate) onUpdate();
        }
    };

    // Manual Payment Handler
    const handleRecordPayment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!payAmount || Number(payAmount) <= 0) {
            alert('कृपया वैध भुगतान राशि दर्ज करें।');
            return;
        }

        setRecordingPay(true);
        const res = await recordCandidatePayment({
            userId,
            amount: Number(payAmount),
            paymentDate: payDate ? `${payDate}T12:00:00.000Z` : undefined,
            paymentMode: payMode,
            referenceNo: payRef,
            notes: payNotes
        });

        if (res.success) {
            setShowPaymentModal(false);
            setPayAmount('');
            setPayRef('');
            setPayNotes('');
            await loadData();
            if (onUpdate) onUpdate();
        } else {
            alert('एरर: ' + res.error);
        }
        setRecordingPay(false);
    };

    const handleDeletePayment = async (paymentId: number) => {
        if (!confirm('क्या आप इस भुगतान रिकॉर्ड को हटाना चाहते हैं?')) return;
        const res = await deleteCandidatePayment(paymentId);
        if (res.success) {
            await loadData();
            if (onUpdate) onUpdate();
        }
    };

    if (loading) {
        return (
            <div style={{ padding: '40px 30px', textAlign: 'center', background: 'white', borderRadius: '20px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <RefreshCw className="animate-spin" size={28} color="#2563EB" />
                    <div style={{ fontWeight: '800', color: '#1E293B', fontSize: '15px' }}>कमर्शियल डेटा लोड हो रहा है...</div>
                </div>
            </div>
        );
    }

    if (!data) {
        return (
            <div style={{ padding: '40px 30px', textAlign: 'center', background: 'white', borderRadius: '20px', border: '1px solid #E2E8F0' }}>
                <div style={{ fontWeight: '800', color: '#0F172A', fontSize: '16px', marginBottom: '8px' }}>प्रत्याशी कमर्शियल डेटा लोड नहीं हुआ</div>
                <p style={{ color: '#64748B', fontSize: '13px', margin: 0 }}>इस प्रत्याशी का रिकॉर्ड नहीं मिल सका या कनेक्टिविटी में समस्या है।</p>
                <button
                    type="button"
                    onClick={loadData}
                    style={{ marginTop: '16px', padding: '10px 20px', borderRadius: '10px', background: '#2563EB', color: 'white', border: 'none', fontWeight: '800', cursor: 'pointer', fontSize: '13px' }}
                >
                    पुनः लोड करें
                </button>
            </div>
        );
    }

    const validity = data?.validity;
    const balanceDue = data?.balanceDue || 0;
    const totalPaid = data?.totalPaid || 0;
    const pendingVerifications = (data?.verificationRequests || []).filter((r: any) => r.status === 'PENDING');

    return (
        <div style={{
            background: 'white',
            borderRadius: '24px',
            border: '1px solid #E2E8F0',
            boxShadow: '0 4px 20px -4px rgba(0, 0, 0, 0.05)',
            overflow: 'hidden',
            marginBottom: '32px'
        }}>
            {/* Header */}
            <div style={{
                background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                color: 'white',
                padding: '20px 24px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '12px',
                        background: 'rgba(59, 130, 246, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#60A5FA'
                    }}>
                        {isTrial ? <Gift size={22} color="#34D399" /> : <CreditCard size={22} />}
                    </div>
                    <div>
                        <h2 style={{ fontSize: '18px', fontWeight: '900', color: 'white', marginBottom: '2px' }}>
                            💼 कमर्शियल डील व स्मार्ट एक्सेस मैनेजमेंट
                        </h2>
                        <p style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>
                            प्रत्याशी: <strong>{data?.name || userName}</strong> · 📍 {data?.assembly?.name || assemblyName}
                        </p>
                    </div>
                </div>

                {/* Validity Badge */}
                <div>
                    {validity?.status === 'trial_active' && (
                        <div style={{
                            background: '#064E3B',
                            color: '#A7F3D0',
                            border: '1.5px solid #10B981',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <Gift size={14} /> 🎁 फ्री ट्रायल एक्टिव {validity.daysRemaining !== null ? `(${validity.daysRemaining} दिन शेष)` : ''}
                        </div>
                    )}
                    {validity?.status === 'trial_expired' && (
                        <div style={{
                            background: '#7F1D1D',
                            color: '#FECACA',
                            border: '1.5px solid #EF4444',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <Shield size={14} /> 🎁 फ्री ट्रायल समाप्त (Expired)
                        </div>
                    )}
                    {validity?.status === 'active' && !isTrial && (
                        <div style={{
                            background: '#065F46',
                            color: '#A7F3D0',
                            border: '1px solid #10B981',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <CheckCircle size={14} /> 🟢 सक्रिय (Active) {validity.daysRemaining !== null ? `(${validity.daysRemaining} दिन शेष)` : ''}
                        </div>
                    )}
                    {validity?.status === 'grace_period' && !isTrial && (
                        <div style={{
                            background: '#78350F',
                            color: '#FDE68A',
                            border: '1px solid #F59E0B',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <AlertTriangle size={14} /> 🟡 ग्रेस पीरियड (Grace Period: {validity.graceDaysRemaining} दिन शेष)
                        </div>
                    )}
                    {validity?.status === 'expired' && !isTrial && (
                        <div style={{
                            background: '#7F1D1D',
                            color: '#FECACA',
                            border: '1px solid #EF4444',
                            padding: '6px 14px',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <Shield size={14} /> 🔴 लॉक / समाप्त (Hard Locked)
                        </div>
                    )}
                </div>
            </div>

            {/* DEMO USER WARNING BANNER */}
            {data?.isDemoUser && (
                <div style={{
                    background: '#FFF7ED',
                    borderBottom: '2px solid #FED7AA',
                    padding: '12px 24px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13px',
                    fontWeight: '800',
                    color: '#C2410C'
                }}>
                    <span style={{ fontSize: '18px' }}>🎯</span>
                    <span>यह <strong>डेमो / 7-दिवसीय ट्रायल यूजर</strong> (Demo Trial Account) है। यह कमर्शियल क्लाइंट्स व बिलिंग से अलग रखा गया है।</span>
                </div>
            )}

            <div style={{ padding: '24px' }}>
                {/* ACCOUNT TYPE TOGGLE */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: '#F1F5F9', padding: '5px', borderRadius: '16px' }}>
                    <button
                        type="button"
                        onClick={() => setIsTrial(false)}
                        style={{
                            flex: 1,
                            padding: '12px 16px',
                            borderRadius: '12px',
                            border: 'none',
                            fontSize: '13px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            background: !isTrial ? '#0F172A' : 'transparent',
                            color: !isTrial ? 'white' : '#64748B',
                            boxShadow: !isTrial ? '0 4px 12px rgba(0,0,0,0.15)' : 'none',
                            transition: 'all 0.2s'
                        }}
                    >
                        <CreditCard size={16} /> 💼 कमर्शियल अकाउंट (Commercial Deal)
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (hasCommercialPlan) return; // Cannot switch commercial to trial
                            setIsTrial(true);
                            if (!trialExpiryDate) {
                                const d = new Date();
                                d.setDate(d.getDate() + 7);
                                setTrialExpiryDate(d.toISOString().split('T')[0]);
                            }
                        }}
                        disabled={hasCommercialPlan}
                        title={hasCommercialPlan ? 'यह प्रत्याशी कमर्शियल प्लान पर है — ट्रायल उपलब्ध नहीं' : ''}
                        style={{
                            flex: 1,
                            padding: '12px 16px',
                            borderRadius: '12px',
                            border: hasCommercialPlan ? '2px dashed #CBD5E1' : 'none',
                            fontSize: '13px',
                            fontWeight: '800',
                            cursor: hasCommercialPlan ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            background: hasCommercialPlan ? '#F1F5F9' : (isTrial ? '#059669' : 'transparent'),
                            color: hasCommercialPlan ? '#94A3B8' : (isTrial ? 'white' : '#64748B'),
                            boxShadow: isTrial && !hasCommercialPlan ? '0 4px 12px rgba(5,150,105,0.25)' : 'none',
                            transition: 'all 0.2s',
                            opacity: hasCommercialPlan ? 0.6 : 1,
                        }}
                    >
                        <Gift size={16} /> 🎁 फ्री ट्रायल मोड {hasCommercialPlan ? '🚫' : '(Zero Payment Reminder)'}
                    </button>
                </div>

                {/* Info: Trial not available when commercial plan exists */}
                {hasCommercialPlan && (
                    <div style={{
                        background: '#FFF7ED',
                        border: '1px solid #FED7AA',
                        borderRadius: '10px',
                        padding: '10px 14px',
                        marginBottom: '20px',
                        fontSize: '12px',
                        color: '#92400E',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                    }}>
                        ⚠️ ट्रायल मोड केवल उन प्रत्याशियों के लिए है जिनका कोई कमर्शियल प्लान नहीं है। इस प्रत्याशी को कमर्शियल प्लान दिया जा चुका है।
                    </div>
                )}

                {/* FREE TRIAL MODE SECTION */}
                {isTrial ? (
                    <div style={{
                        background: '#ECFDF5',
                        border: '2px solid #6EE7B7',
                        borderRadius: '20px',
                        padding: '24px',
                        marginBottom: '28px'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#D1FAE5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Gift size={22} color="#059669" />
                            </div>
                            <div>
                                <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#065F46', margin: 0 }}>
                                    🎁 फ्री ट्रायल मोड (No Payment Reminders)
                                </h3>
                                <p style={{ fontSize: '12px', color: '#047857', marginTop: '2px', fontWeight: '600' }}>
                                    प्रत्याशी को इस अवधि के दौरान <strong>कोई भी पेमेंट रिमाइंडर नहीं दिखेगा</strong>।
                                </p>
                            </div>
                        </div>

                        <div style={{ maxWidth: '320px', marginBottom: '20px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#065F46', marginBottom: '6px' }}>
                                📅 ट्रायल समाप्ति तिथि (Trial Expiry Date) *
                            </label>
                            <input
                                type="date"
                                value={trialExpiryDate}
                                onChange={(e) => setTrialExpiryDate(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '12px 14px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #34D399',
                                    fontSize: '14px',
                                    fontWeight: '800',
                                    background: 'white',
                                    color: '#065F46'
                                }}
                            />
                        </div>

                        {/* Quick Trial Days */}
                        <div style={{ marginBottom: '24px' }}>
                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#047857', marginBottom: '8px', textTransform: 'uppercase' }}>
                                ⚡ तुरंत ट्रायल दिन चुनें:
                            </div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                <button type="button" onClick={() => handleQuickTrialDays(3)} style={{ padding: '8px 14px', borderRadius: '10px', border: '1px solid #6EE7B7', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#065F46' }}>+3 दिन</button>
                                <button type="button" onClick={() => handleQuickTrialDays(7)} style={{ padding: '8px 14px', borderRadius: '10px', border: '1.5px solid #059669', background: '#D1FAE5', fontWeight: '900', fontSize: '12px', cursor: 'pointer', color: '#065F46' }}>+7 दिन (1 हफ्ता)</button>
                                <button type="button" onClick={() => handleQuickTrialDays(14)} style={{ padding: '8px 14px', borderRadius: '10px', border: '1px solid #6EE7B7', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#065F46' }}>+14 दिन (2 हफ्ते)</button>
                                <button type="button" onClick={() => handleQuickTrialDays(30)} style={{ padding: '8px 14px', borderRadius: '10px', border: '1px solid #6EE7B7', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#065F46' }}>+30 दिन (1 माह)</button>
                            </div>
                        </div>

                        {/* Save Button for Trial */}
                        <button
                            onClick={handleSaveCommercial}
                            disabled={saving}
                            style={{
                                background: '#059669',
                                color: 'white',
                                border: 'none',
                                padding: '12px 24px',
                                borderRadius: '12px',
                                fontWeight: '800',
                                fontSize: '14px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 12px rgba(5,150,105,0.25)'
                            }}
                        >
                            <RefreshCw size={16} className={saving ? 'animate-spin' : ''} />
                            {saving ? 'सुरक्षित हो रहा है...' : '💾 फ्री ट्रायल सुरक्षित करें (Save Trial)'}
                        </button>
                    </div>
                ) : (
                    /* COMMERCIAL MODE */
                    <>
                        {/* PENDING APPROVALS ALERT (If any) */}
                        {pendingVerifications.length > 0 && (
                            <div style={{
                                background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
                                border: '2px solid #F59E0B',
                                borderRadius: '20px',
                                padding: '20px',
                                marginBottom: '24px',
                                boxShadow: '0 10px 25px -5px rgba(245, 158, 11, 0.2)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                                    <AlertTriangle size={22} color="#B45309" />
                                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#92400E', margin: 0 }}>
                                        🔔 लंबित UPI सत्यापन अनुरोध (Pending Verifications - {pendingVerifications.length})
                                    </h3>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {pendingVerifications.map((req: any) => (
                                        <div key={req.id} style={{
                                            background: 'white',
                                            borderRadius: '16px',
                                            padding: '16px',
                                            border: '1px solid #FCD34D',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            flexWrap: 'wrap',
                                            gap: '12px'
                                        }}>
                                            <div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '18px', fontWeight: '900', color: '#15803D' }}>
                                                        ₹{req.amount.toLocaleString('en-IN')}
                                                    </span>
                                                    <span style={{ background: '#EFF6FF', color: '#2563EB', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                                                        {req.paymentMode}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#0F172A', marginTop: '4px' }}>
                                                    UTR / Ref: <code style={{ background: '#F1F5F9', padding: '2px 6px', borderRadius: '4px' }}>{req.utrNumber}</code>
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                                                    सबमिट समय: {req.submittedAt ? new Date(req.submittedAt).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : ''}
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                <button
                                                    onClick={() => {
                                                        setSelectedReq(req);
                                                        setApprovalExtendUntil(expiryDate);
                                                    }}
                                                    style={{
                                                        background: '#10B981',
                                                        color: 'white',
                                                        border: 'none',
                                                        padding: '8px 16px',
                                                        borderRadius: '10px',
                                                        fontWeight: '800',
                                                        fontSize: '13px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '6px'
                                                    }}
                                                >
                                                    <Check size={16} /> 1-Click Approve & Extend
                                                </button>
                                                <button
                                                    onClick={() => handleRejectRequest(req.id)}
                                                    style={{
                                                        background: '#FEE2E2',
                                                        color: '#DC2626',
                                                        border: '1px solid #FECACA',
                                                        padding: '8px 12px',
                                                        borderRadius: '10px',
                                                        fontWeight: '800',
                                                        fontSize: '13px',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                >
                                                    <X size={16} /> Reject
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Top Financial KPI Row */}
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '16px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>
                                    कुल तय मूल्य (Total Deal)
                                </div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A' }}>
                                    ₹{dealPrice.toLocaleString('en-IN')}
                                </div>
                            </div>

                            <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '16px', padding: '16px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#16A34A', textTransform: 'uppercase', marginBottom: '4px' }}>
                                    प्राप्त भुगतान (Total Paid)
                                </div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: '#15803D' }}>
                                    ₹{totalPaid.toLocaleString('en-IN')}
                                </div>
                            </div>

                            <div style={{ background: balanceDue > 0 ? '#FEF2F2' : '#F8FAFC', border: `1px solid ${balanceDue > 0 ? '#FECACA' : '#E2E8F0'}`, borderRadius: '16px', padding: '16px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '800', color: balanceDue > 0 ? '#DC2626' : '#64748B', textTransform: 'uppercase', marginBottom: '4px' }}>
                                    शेष बकाया (Balance Due)
                                </div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: balanceDue > 0 ? '#B91C1C' : '#0F172A' }}>
                                    ₹{balanceDue.toLocaleString('en-IN')}
                                </div>
                            </div>
                        </div>

                        {/* Form Controls */}
                        <div style={{
                            background: '#F8FAFC',
                            border: '1px solid #E2E8F0',
                            borderRadius: '20px',
                            padding: '20px',
                            marginBottom: '28px'
                        }}>
                            <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#1E293B', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Calendar size={18} color="#2563EB" /> एक्सेस वैलिडिटी व कमर्शियल शर्तें सेट करें
                            </h3>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                                {/* Expiry Date */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                        📅 प्लान समाप्ति तिथि (Access Expiry Date)
                                    </label>
                                    <input
                                        type="date"
                                        value={expiryDate}
                                        onChange={(e) => setExpiryDate(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '10px 14px',
                                            borderRadius: '12px',
                                            border: '1px solid #CBD5E1',
                                            fontSize: '14px',
                                            fontWeight: '700',
                                            background: 'white',
                                            color: '#0F172A'
                                        }}
                                    />
                                </div>

                                {/* Deal Price */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                        💰 कुल डील मूल्य (Total Deal Price in ₹)
                                    </label>
                                    <input
                                        type="number"
                                        value={dealPrice}
                                        onChange={(e) => setDealPrice(Number(e.target.value))}
                                        style={{
                                            width: '100%',
                                            padding: '10px 14px',
                                            borderRadius: '12px',
                                            border: '1px solid #CBD5E1',
                                            fontSize: '14px',
                                            fontWeight: '700',
                                            background: 'white',
                                            color: '#0F172A'
                                        }}
                                        placeholder="250000"
                                    />
                                </div>

                                {/* Payment Deadline */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                        ⏰ अगली किस्त डेडलाइन (Overall Due Date)
                                    </label>
                                    <input
                                        type="date"
                                        value={paymentDueDate}
                                        onChange={(e) => setPaymentDueDate(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '10px 14px',
                                            borderRadius: '12px',
                                            border: '1px solid #CBD5E1',
                                            fontSize: '14px',
                                            fontWeight: '700',
                                            background: 'white',
                                            color: '#0F172A'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Quick Extend Buttons */}
                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '8px', textTransform: 'uppercase' }}>
                                    ⚡ तुरंत तारीख बढ़ाएं (Quick Extend Expiry):
                                </div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    <button type="button" onClick={() => handleQuickExtend(1)} style={{ padding: '6px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#1E293B' }}>+1 माह</button>
                                    <button type="button" onClick={() => handleQuickExtend(3)} style={{ padding: '6px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#1E293B' }}>+3 माह</button>
                                    <button type="button" onClick={() => handleQuickExtend(6)} style={{ padding: '6px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#1E293B' }}>+6 माह</button>
                                    <button type="button" onClick={() => handleQuickExtend(12)} style={{ padding: '6px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', background: 'white', fontWeight: '800', fontSize: '12px', cursor: 'pointer', color: '#1E293B' }}>+1 वर्ष</button>
                                    {data?.assembly?.nextElectionDate ? (
                                        <button
                                            type="button"
                                            onClick={() => handleQuickExtend(0, data.assembly.nextElectionDate.split('T')[0])}
                                            style={{
                                                padding: '6px 14px',
                                                borderRadius: '10px',
                                                border: '2px solid #2563EB',
                                                background: '#EFF6FF',
                                                fontWeight: '900',
                                                fontSize: '12px',
                                                cursor: 'pointer',
                                                color: '#1E40AF',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                boxShadow: '0 2px 6px rgba(37,99,235,0.15)'
                                            }}
                                        >
                                            🗳️ {data.assembly.name} मतदान दिवस ({new Date(data.assembly.nextElectionDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })})
                                        </button>
                                    ) : (
                                        <button type="button" onClick={() => handleQuickExtend(0, '2027-03-31')} style={{ padding: '6px 12px', borderRadius: '10px', border: '1px solid #2563EB', background: '#EFF6FF', fontWeight: '900', fontSize: '12px', cursor: 'pointer', color: '#2563EB' }}>🏆 यूपी चुनाव 2027 (31 मार्च 2027)</button>
                                    )}
                                </div>
                            </div>

                            {/* Save Button */}
                            <button
                                onClick={handleSaveCommercial}
                                disabled={saving}
                                style={{
                                    background: '#2563EB',
                                    color: 'white',
                                    border: 'none',
                                    padding: '12px 24px',
                                    borderRadius: '12px',
                                    fontWeight: '800',
                                    fontSize: '14px',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                            >
                                <RefreshCw size={16} className={saving ? 'animate-spin' : ''} />
                                {saving ? 'सुरक्षित किया जा रहा है...' : '💾 सेटिंग्स सुरक्षित करें (Save Changes)'}
                            </button>
                        </div>

                        {/* SECTION 2: INSTALLMENT BREAKDOWN */}
                        <div style={{ marginBottom: '32px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                                <div>
                                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                                        <Layers size={18} color="#8B5CF6" /> किस्तों का शेड्यूल (Installments Breakdown)
                                    </h3>
                                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                        बची हुई रकम को तारीखों के हिसाब से किस्तों में बाँटें
                                    </div>
                                </div>
                                <button
                                    onClick={() => setShowInstModal(true)}
                                    style={{
                                        background: '#8B5CF6',
                                        color: 'white',
                                        border: 'none',
                                        padding: '8px 16px',
                                        borderRadius: '10px',
                                        fontWeight: '800',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <Plus size={16} /> + नई किस्त जोड़ें
                                </button>
                            </div>

                            {data?.installments?.length > 0 ? (
                                <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '16px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                        <thead>
                                            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: '800' }}>
                                                <th style={{ padding: '12px 16px' }}>शीर्षक (Title)</th>
                                                <th style={{ padding: '12px 16px' }}>निर्धारित राशि (Amount)</th>
                                                <th style={{ padding: '12px 16px' }}>अंतिम तिथि (Due Date)</th>
                                                <th style={{ padding: '12px 16px' }}>स्थिति (Status)</th>
                                                <th style={{ padding: '12px 16px' }}>UTR / रसीद</th>
                                                <th style={{ padding: '12px 16px', textAlign: 'right' }}>एक्शन</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.installments.map((inst: any) => (
                                                <tr key={inst.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                                    <td style={{ padding: '12px 16px', fontWeight: '800', color: '#0F172A' }}>
                                                        {inst.title}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', fontWeight: '900', color: '#0F172A' }}>
                                                        ₹{inst.amount.toLocaleString('en-IN')}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', color: '#475569', fontWeight: '700' }}>
                                                        {inst.dueDate ? new Date(inst.dueDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                                    </td>
                                                    <td style={{ padding: '12px 16px' }}>
                                                        {inst.status === 'PAID' ? (
                                                            <span style={{ background: '#DCFCE7', color: '#16A34A', padding: '4px 10px', borderRadius: '8px', fontWeight: '800', fontSize: '11px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                                <CheckCircle size={12} /> पेड (PAID)
                                                            </span>
                                                        ) : (
                                                            <span style={{ background: '#FEF3C7', color: '#D97706', padding: '4px 10px', borderRadius: '8px', fontWeight: '800', fontSize: '11px' }}>
                                                                लंबित (PENDING)
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', color: '#64748B' }}>
                                                        {inst.utrNumber || '—'}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                                        <button
                                                            onClick={() => handleDeleteInstallment(inst.id)}
                                                            style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px' }}
                                                            title="हटाएं"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div style={{ padding: '20px', textAlign: 'center', background: '#F8FAFC', borderRadius: '16px', border: '1px dashed #CBD5E1', color: '#64748B', fontSize: '13px' }}>
                                    अभी कोई किस्त शेड्यूल नहीं बनाई गई है। <strong>"+ नई किस्त जोड़ें"</strong> पर क्लिक करके किस्त 1 (₹50,000) और किस्त 2 (₹1,00,000) सेट करें।
                                </div>
                            )}
                        </div>

                        {/* SECTION 3: PAYMENTS RECORD LOG */}
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                                <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    📜 प्राप्त भुगतानों का इतिहास (Payment History Log)
                                </h3>
                                <button
                                    onClick={() => setShowPaymentModal(true)}
                                    style={{
                                        background: '#10B981',
                                        color: 'white',
                                        border: 'none',
                                        padding: '8px 16px',
                                        borderRadius: '10px',
                                        fontWeight: '800',
                                        fontSize: '13px',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <Plus size={16} /> + मैन्युअल भुगतान जोड़ें
                                </button>
                            </div>

                            {/* Payments Table */}
                            {data?.payments?.length > 0 ? (
                                <div style={{ overflowX: 'auto', border: '1px solid #E2E8F0', borderRadius: '16px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                                        <thead>
                                            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', color: '#475569', fontWeight: '800' }}>
                                                <th style={{ padding: '12px 16px' }}>दिनांक (Date)</th>
                                                <th style={{ padding: '12px 16px' }}>राशि (Amount)</th>
                                                <th style={{ padding: '12px 16px' }}>माध्यम (Mode)</th>
                                                <th style={{ padding: '12px 16px' }}>रेफरेंस / UTR</th>
                                                <th style={{ padding: '12px 16px' }}>विवरण (Notes)</th>
                                                <th style={{ padding: '12px 16px', textAlign: 'right' }}>एक्शन</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.payments.map((p: any) => (
                                                <tr key={p.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                                    <td style={{ padding: '12px 16px', fontWeight: '700', color: '#0F172A' }}>
                                                        {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', fontWeight: '900', color: '#16A34A' }}>
                                                        ₹{p.amount.toLocaleString('en-IN')}
                                                    </td>
                                                    <td style={{ padding: '12px 16px' }}>
                                                        <span style={{ background: '#E2E8F0', padding: '2px 8px', borderRadius: '6px', fontWeight: '700', fontSize: '11px' }}>
                                                            {p.paymentMode}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '12px 16px', fontFamily: 'monospace', color: '#475569' }}>
                                                        {p.referenceNo || '—'}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', color: '#64748B' }}>
                                                        {p.notes || '—'}
                                                    </td>
                                                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                                        <button
                                                            onClick={() => handleDeletePayment(p.id)}
                                                            style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px' }}
                                                            title="डिलीट करें"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div style={{ padding: '20px', textAlign: 'center', background: '#F8FAFC', borderRadius: '16px', border: '1px dashed #CBD5E1', color: '#64748B', fontSize: '13px' }}>
                                    अभी तक कोई भुगतान दर्ज नहीं हुआ है।
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>

            {/* ADD INSTALLMENT MODAL */}
            {showInstModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99999,
                    background: 'rgba(15, 23, 42, 0.6)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        padding: '28px',
                        maxWidth: '440px',
                        width: '100%',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
                    }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginBottom: '16px' }}>
                            ➕ नई किस्त शेड्यूल जोड़ें
                        </h3>

                        <form onSubmit={handleAddInstallment}>
                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    किस्त का नाम / शीर्षक *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={instTitle}
                                    onChange={(e) => setInstTitle(e.target.value)}
                                    placeholder="उदा. किस्त 1 (प्रथम चरण)"
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '14px', fontWeight: '700' }}
                                />
                            </div>

                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    किस्त राशि (Amount in ₹) *
                                </label>
                                <input
                                    type="number"
                                    required
                                    value={instAmount}
                                    onChange={(e) => setInstAmount(e.target.value)}
                                    placeholder="50000"
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '15px', fontWeight: '800' }}
                                />
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    अंतिम देय तिथि (Due Date) *
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={instDueDate}
                                    onChange={(e) => setInstDueDate(e.target.value)}
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '14px', fontWeight: '700' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowInstModal(false)}
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC', fontWeight: '800', cursor: 'pointer', color: '#64748B' }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="submit"
                                    disabled={addingInst}
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: '#8B5CF6', color: 'white', fontWeight: '800', cursor: 'pointer' }}
                                >
                                    {addingInst ? 'सेव हो रहा है...' : 'किस्त जोड़ें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* 1-CLICK APPROVAL MODAL */}
            {selectedReq && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99999,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        padding: '28px',
                        maxWidth: '460px',
                        width: '100%',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                            <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CheckCircle size={24} color="#16A34A" />
                            </div>
                            <div>
                                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                    भुगतान सत्यापन व एक्सेस एक्सटेंशन
                                </h3>
                                <div style={{ fontSize: '12px', color: '#64748B' }}>
                                    राशि: <strong>₹{selectedReq.amount?.toLocaleString('en-IN')}</strong> · UTR: <strong>{selectedReq.utrNumber}</strong>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                📅 नया एक्सेस एक्सटेंशन तिथि (Extend Validity Till):
                            </label>
                            <input
                                type="date"
                                value={approvalExtendUntil}
                                onChange={(e) => setApprovalExtendUntil(e.target.value)}
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '14px', fontWeight: '800' }}
                            />
                        </div>

                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                एडमिन नोट (Admin Note):
                            </label>
                            <input
                                type="text"
                                value={approvalNote}
                                onChange={(e) => setApprovalNote(e.target.value)}
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                            />
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                type="button"
                                onClick={() => setSelectedReq(null)}
                                style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC', fontWeight: '800', cursor: 'pointer', color: '#64748B' }}
                            >
                                कैंसिल
                            </button>
                            <button
                                type="button"
                                disabled={processingApproval}
                                onClick={handleApproveRequest}
                                style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: '#10B981', color: 'white', fontWeight: '800', cursor: 'pointer' }}
                            >
                                {processingApproval ? 'स्वीकृत हो रहा है...' : '✅ Approve & Unlock'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MANUAL PAYMENT MODAL */}
            {showPaymentModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99999,
                    background: 'rgba(15, 23, 42, 0.6)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        padding: '28px',
                        maxWidth: '460px',
                        width: '100%',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)'
                    }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginBottom: '16px' }}>
                            💳 मैन्युअल भुगतान दर्ज करें
                        </h3>

                        <form onSubmit={handleRecordPayment}>
                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    भुगतान राशि (Amount in ₹) *
                                </label>
                                <input
                                    type="number"
                                    required
                                    value={payAmount}
                                    onChange={(e) => setPayAmount(e.target.value)}
                                    placeholder="50000"
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '15px', fontWeight: '800' }}
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                        भुगतान तारीख *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={payDate}
                                        onChange={(e) => setPayDate(e.target.value)}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                        माध्यम (Mode)
                                    </label>
                                    <select
                                        value={payMode}
                                        onChange={(e) => setPayMode(e.target.value)}
                                        style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700', background: 'white' }}
                                    >
                                        <option value="UPI">UPI (GPay / PhonePe)</option>
                                        <option value="Bank_Transfer">Bank Transfer (NEFT/RTGS)</option>
                                        <option value="Cash">Cash (नकद)</option>
                                        <option value="Cheque">Cheque (चेक)</option>
                                    </select>
                                </div>
                            </div>

                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    ट्रांजैक्शन / UTR नंबर
                                </label>
                                <input
                                    type="text"
                                    value={payRef}
                                    onChange={(e) => setPayRef(e.target.value)}
                                    placeholder="उदा. UPI-428491823901"
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                                />
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    नोट्स / विवरण
                                </label>
                                <input
                                    type="text"
                                    value={payNotes}
                                    onChange={(e) => setPayNotes(e.target.value)}
                                    placeholder="उदा. प्रथम किस्त प्राप्त"
                                    style={{ width: '100%', padding: '10px 14px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowPaymentModal(false)}
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#F8FAFC', fontWeight: '800', cursor: 'pointer', color: '#64748B' }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="submit"
                                    disabled={recordingPay}
                                    style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: '#10B981', color: 'white', fontWeight: '800', cursor: 'pointer' }}
                                >
                                    {recordingPay ? 'सेव हो रहा है...' : 'भुगतान सेव करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
