'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
    Megaphone, 
    ShieldCheck, 
    Share2, 
    Zap, 
    BarChart3, 
    Handshake, 
    AlertTriangle, 
    Vote, 
    IdCard, 
    Calendar, 
    ExternalLink, 
    ArrowRight,
    TrendingUp,
    Clock,
    CheckCircle2,
    Layers,
    UserCheck,
    Send
} from 'lucide-react';
import DigitalIdCard from '@/components/DigitalIdCard';
import AppLoadingScreen from '@/components/AppLoadingScreen';
import { getSocialInchargeDashboardStats } from '@/app/actions/social-media';

interface SocialDashboardViewProps {
    currentUser: any;
    assemblyId: number | null;
    assemblyName?: string;
    isMobile: boolean;
    lang: string;
}

export default function SocialDashboardView({
    currentUser,
    assemblyId,
    assemblyName,
    isMobile,
    lang
}: SocialDashboardViewProps) {
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [showIdCard, setShowIdCard] = useState(false);

    useEffect(() => {
        let isMounted = true;

        async function load() {
            setLoading(true);
            try {
                // 1. Check local cache first for instant 15ms offline load
                if (typeof window !== 'undefined') {
                    const cached = localStorage.getItem('va_social_dashboard_cache');
                    if (cached) {
                        try {
                            const parsed = JSON.parse(cached);
                            setStats(parsed);
                            setLoading(false);
                        } catch (e) {}
                    }
                }

                if (typeof navigator !== 'undefined' && !navigator.onLine) {
                    setLoading(false);
                    return;
                }

                // 2. Fetch fresh data from server
                const data = await getSocialInchargeDashboardStats(assemblyId || undefined);
                if (isMounted && data) {
                    setStats(data);
                    try {
                        localStorage.setItem('va_social_dashboard_cache', JSON.stringify(data));
                    } catch (e) {}
                }
            } catch (err) {
                console.warn('[SocialDashboard] Fetch warning:', err);
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        load();
        return () => { isMounted = false; };
    }, [assemblyId]);

    const workerObj = {
        name: currentUser?.name || 'सोशल मीडिया प्रभारी',
        role: 'सोशल मीडिया प्रभारी',
        type: 'SOCIAL_MEDIA_INCHARGE',
        mobile: currentUser?.mobile || '',
        image: currentUser?.image,
        assemblyName: assemblyName || 'विधानसभा'
    };

    const assemblyObj = {
        name: assemblyName || 'विधानसभा',
        candidateName: currentUser?.candidateName || 'अरविंद त्रिपाठी \'गुड्डू\'',
        candidateImageUrl: currentUser?.candidateImageUrl,
        themeColor: '#1E3A8A'
    };

    const approvals = stats?.approvalStats || { approved: 0, pending: 0, rejected: 0, total: 0 };
    const tasksCount = stats?.activeTasks?.length || 0;
    const pendingIssues = stats?.issues?.pending || 0;

    return (
        <div style={{ paddingBottom: '80px', maxWidth: '1200px', margin: '0 auto' }}>
            {/* Top Welcome Banner & ID Card Toggle */}
            <div style={{
                background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                color: 'white',
                borderRadius: isMobile ? '20px' : '28px',
                padding: isMobile ? '20px' : '28px 32px',
                marginBottom: '24px',
                boxShadow: '0 12px 30px -8px rgba(37,99,235,0.35)',
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                justifyContent: 'space-between',
                alignItems: isMobile ? 'flex-start' : 'center',
                gap: '18px'
            }}>
                <div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.18)', padding: '4px 12px', borderRadius: '100px', fontSize: '12px', fontWeight: '800', marginBottom: '8px', backdropFilter: 'blur(4px)' }}>
                        <ShieldCheck size={14} /> सोशल मीडिया वॉर रूम कमांड
                    </div>
                    <h1 style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: '900', margin: '0 0 6px 0', letterSpacing: '-0.5px' }}>
                        नमस्ते, {currentUser?.name || 'सोशल मीडिया प्रभारी'} 🙏
                    </h1>
                    <p style={{ margin: 0, fontSize: isMobile ? '13px' : '15px', color: '#DBEAFE', fontWeight: '600' }}>
                        विधानसभा क्षेत्र: <strong>{assemblyName || 'भगवंतनगर (166)'}</strong> | डिजिटल प्रचार व सोशल कमान
                    </p>
                </div>

                <button
                    onClick={() => setShowIdCard(!showIdCard)}
                    style={{
                        background: showIdCard ? 'white' : 'rgba(255,255,255,0.2)',
                        color: showIdCard ? '#1E3A8A' : 'white',
                        border: 'none',
                        padding: '12px 20px',
                        borderRadius: '14px',
                        fontWeight: '800',
                        fontSize: '14px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'all 0.2s',
                        boxShadow: showIdCard ? '0 6px 20px rgba(0,0,0,0.15)' : 'none'
                    }}
                >
                    <IdCard size={18} />
                    {showIdCard ? 'आईडी कार्ड छिपाएं' : 'डिजिटल आईडी कार्ड देखें'}
                </button>
            </div>

            {/* Expandable Digital ID Card View */}
            {showIdCard && (
                <div style={{
                    marginBottom: '28px',
                    display: 'flex',
                    justifyContent: 'center',
                    background: 'white',
                    padding: isMobile ? '20px 12px' : '32px',
                    borderRadius: '24px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.06)',
                    animation: 'fadeIn 0.3s ease-out'
                }}>
                    <DigitalIdCard
                        worker={workerObj}
                        assemblyName={assemblyName}
                        assembly={assemblyObj}
                    />
                </div>
            )}

            {/* Key Metric Tiles */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
                gap: isMobile ? '12px' : '18px',
                marginBottom: '28px'
            }}>
                {/* Metric 1: Pending Approvals */}
                <Link href="/social/approvals" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '20px',
                        padding: '18px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#DC2626', background: '#FEE2E2', padding: '4px 8px', borderRadius: '8px' }}>
                                समीक्षा कतार
                            </span>
                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FEE2E2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Clock size={18} />
                            </div>
                        </div>
                        <div style={{ fontSize: '26px', fontWeight: '950', color: '#0F172A', marginBottom: '2px' }}>
                            {approvals.pending}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '700' }}>
                            पेंडिंग अप्रूवल
                        </div>
                    </div>
                </Link>

                {/* Metric 2: Approved Content */}
                <Link href="/social/posters-reels" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '20px',
                        padding: '18px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#059669', background: '#D1FAE5', padding: '4px 8px', borderRadius: '8px' }}>
                                रेडी टू शेयर
                            </span>
                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#D1FAE5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CheckCircle2 size={18} />
                            </div>
                        </div>
                        <div style={{ fontSize: '26px', fontWeight: '950', color: '#0F172A', marginBottom: '2px' }}>
                            {approvals.approved}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '700' }}>
                            स्वीकृत पोस्टर्स व रील्स
                        </div>
                    </div>
                </Link>

                {/* Metric 3: Active Social Tasks */}
                <Link href="/social/tasks" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '20px',
                        padding: '18px',
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', background: '#DBEAFE', padding: '4px 8px', borderRadius: '8px' }}>
                                अभियान टास्क
                            </span>
                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#DBEAFE', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Share2 size={18} />
                            </div>
                        </div>
                        <div style={{ fontSize: '26px', fontWeight: '950', color: '#0F172A', marginBottom: '2px' }}>
                            {tasksCount}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '700' }}>
                            सक्रिय सोशल टास्क
                        </div>
                    </div>
                </Link>

                {/* Metric 4: War Room Live */}
                <Link href="/poll-day" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                        color: 'white',
                        borderRadius: '20px',
                        padding: '18px',
                        boxShadow: '0 10px 20px -5px rgba(239,68,68,0.4)',
                        transition: 'transform 0.2s',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '900', color: '#EF4444', background: 'white', padding: '4px 8px', borderRadius: '8px' }}>
                                LIVE
                            </span>
                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(255,255,255,0.2)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Zap size={18} fill="white" />
                            </div>
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '950', marginBottom: '2px' }}>
                            वॉर रूम
                        </div>
                        <div style={{ fontSize: '12px', color: '#FEE2E2', fontWeight: '700' }}>
                            लाइव पोलिंग व अलर्ट
                        </div>
                    </div>
                </Link>
            </div>

            {/* Fast Action Tools Grid */}
            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={20} color="#2563EB" />
                सोशल मीडिया मुख्य टूल्स
            </h3>

            <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
                gap: '16px',
                marginBottom: '32px'
            }}>
                {/* Tool 1: Posters & Reels */}
                <Link href="/social/posters-reels" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        border: '1px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#F0FDF4', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Megaphone size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                                पोस्टर और रील सामग्री
                            </h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                अभियान के आधिकारिक पोस्टर, रील्स व बैनर डाउनलोड और शेयर करें।
                            </p>
                        </div>
                        <ArrowRight size={18} color="#94A3B8" />
                    </div>
                </Link>

                {/* Tool 2: Social Media Approvals */}
                <Link href="/social/approvals" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        border: '1px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <ShieldCheck size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                                सामग्री अप्रूवल कतार
                            </h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                टीम द्वारा बनाए पोस्टर्स को रिव्यू करें और अप्रूव करें।
                            </p>
                        </div>
                        <ArrowRight size={18} color="#94A3B8" />
                    </div>
                </Link>

                {/* Tool 3: Social Tasks */}
                <Link href="/social/tasks" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        border: '1px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Share2 size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                                सोशल मीडिया टास्क
                            </h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                व्हाट्सएप व सोशल मीडिया ग्रुप्स में वायरल करने के टास्क दें।
                            </p>
                        </div>
                        <ArrowRight size={18} color="#94A3B8" />
                    </div>
                </Link>

                {/* Tool 4: Live War Room */}
                <Link href="/poll-day" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        border: '1px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#FEE2E2', color: '#EF4444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Zap size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                                मतदान वार रूम (LIVE)
                            </h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                517 बूथों की लाइव वोटिंग, टर्नआउट व अलर्ट्स पर नजर रखें।
                            </p>
                        </div>
                        <ArrowRight size={18} color="#94A3B8" />
                    </div>
                </Link>

                {/* Tool 5: Janmat Surveys */}
                <Link href="/surveys" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        border: '1px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#F3E8FF', color: '#9333EA', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <BarChart3 size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                                जनमत सर्वे पोलिंग
                            </h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                क्षेत्र के जनमत सर्वे शेयर करें और वोटों का रुझान देखें।
                            </p>
                        </div>
                        <ArrowRight size={18} color="#94A3B8" />
                    </div>
                </Link>

                {/* Tool 6: Regional Issues / Feedback */}
                <Link href="/issues" style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div style={{
                        background: 'white',
                        border: '1px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '16px',
                        transition: 'all 0.2s',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: '#FFF1F2', color: '#E11D48', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <AlertTriangle size={24} />
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>
                                क्षेत्रीय समस्याएं व एस्केलेशन
                            </h4>
                            <p style={{ margin: 0, fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                जनता द्वारा सोशल मीडिया पर उठाई गई समस्याओं का समाधान ट्रैक करें।
                            </p>
                        </div>
                        <ArrowRight size={18} color="#94A3B8" />
                    </div>
                </Link>
            </div>
        </div>
    );
}
