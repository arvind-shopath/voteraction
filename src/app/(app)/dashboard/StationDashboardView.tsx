'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    Building2, Tent, Users, Phone, MessageSquare, ArrowRight,
    CheckCircle2, AlertTriangle, ShieldCheck, MapPin, Award, ChevronRight, Zap
} from 'lucide-react';
import { getBooths } from '@/app/actions/booth';
import DigitalIdCard from '@/components/DigitalIdCard';
import AppLoadingScreen from '@/components/AppLoadingScreen';

interface StationDashboardViewProps {
    currentUser: any;
    assemblyId: number | null;
    assemblyName?: string;
    isMobile: boolean;
    lang: string;
}

export default function StationDashboardView({
    currentUser,
    assemblyId,
    assemblyName,
    isMobile,
    lang
}: StationDashboardViewProps) {
    const [booths, setBooths] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const stationName = currentUser?.pollingStationName ||
        (booths[0]?.name ? booths[0].name.replace(/\s*[\(\[].*?[\)\]]/g, '').trim() : 'प्राथमिक विद्यालय सीतापुर');

    useEffect(() => {
        let isMounted = true;
        async function loadStationData() {
            try {
                const res = await getBooths(assemblyId || undefined);
                if (isMounted && Array.isArray(res)) {
                    setBooths(res);
                }
            } catch (e) {
                console.error('Error fetching station booths:', e);
            } finally {
                if (isMounted) setLoading(false);
            }
        }
        loadStationData();
        return () => { isMounted = false; };
    }, [assemblyId]);

    // Aggregate statistics across connected booths
    const totalVoters = booths.reduce((acc, b) => acc + (Number(b.totalVoters) || 0), 0);
    const totalContacted = booths.reduce((acc, b) => acc + (Number(b.contactedCount) || 0), 0);
    const avgCoverage = totalVoters > 0 ? Math.round((totalContacted / totalVoters) * 100) : 0;
    const connectedBoothsText = booths.map(b => `बूथ #${b.number}`).join(', ') || 'संबद्ध बूथ';

    const effectiveWorker = {
        id: currentUser?.workerId || Number(currentUser?.id) || 16,
        name: currentUser?.name || 'पोलिंग स्टेशन इंचार्ज',
        role: 'पोलिंग स्टेशन इंचार्ज',
        type: 'POLLING_STATION_INCHARGE',
        mobile: currentUser?.mobile || '0000000005',
        pollingStationName: stationName,
        connectedBoothsText
    };

    if (loading && booths.length === 0) {
        return <AppLoadingScreen text="पोलिंग स्टेशन डेटा लोड हो रहा है..." />;
    }

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: isMobile ? '12px' : '24px' }}>
            {/* 1. DIGITAL ID CARD */}
            <div style={{ marginBottom: '24px' }}>
                <DigitalIdCard
                    worker={effectiveWorker}
                    assemblyName={assemblyName || 'डेमो विधानसभा'}
                    assembly={{
                        name: assemblyName || 'डेमो विधानसभा',
                        number: 999,
                        candidateName: 'राहुल कुमार वर्मा',
                        party: 'निर्दलीय'
                    }}
                />
            </div>

            {/* 2. POLING STATION HEADER BANNER (3D Clay Style) */}
            <div
                style={{
                    background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
                    borderRadius: '24px',
                    padding: isMobile ? '18px' : '26px',
                    color: 'white',
                    marginBottom: '24px',
                    boxShadow: '0 12px 30px -8px rgba(15, 23, 42, 0.4), inset 0 1px 1px rgba(255, 255, 255, 0.2)'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '14px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div
                            style={{
                                width: isMobile ? '50px' : '62px',
                                height: isMobile ? '50px' : '62px',
                                borderRadius: '18px',
                                background: 'linear-gradient(145deg, #3B82F6 0%, #1D4ED8 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 8px 16px rgba(37, 99, 235, 0.35), inset 0 2px 2px #93C5FD'
                            }}
                        >
                            <Building2 size={isMobile ? 26 : 32} color="#FFFFFF" />
                        </div>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{
                                    background: 'rgba(59, 130, 246, 0.25)',
                                    color: '#93C5FD',
                                    border: '1px solid rgba(147, 197, 253, 0.35)',
                                    padding: '3px 10px',
                                    borderRadius: '999px',
                                    fontSize: '11px',
                                    fontWeight: '900',
                                    letterSpacing: '0.4px'
                                }}>
                                    🏢 पोलिंग स्टेशन केंद्र
                                </span>
                                <span style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '700' }}>
                                    {assemblyName || 'विधानसभा'}
                                </span>
                            </div>
                            <h1 style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '950', margin: '6px 0 2px 0', letterSpacing: '-0.3px' }}>
                                {stationName}
                            </h1>
                            <p style={{ margin: 0, fontSize: '13px', color: '#CBD5E1', fontWeight: '650' }}>
                                🎪 संबद्ध बूथ: <strong style={{ color: '#FDE047' }}>{connectedBoothsText}</strong>
                            </p>
                        </div>
                    </div>

                    <Link
                        href="/booths"
                        style={{
                            background: 'linear-gradient(145deg, #3B82F6 0%, #2563EB 100%)',
                            color: 'white',
                            padding: '10px 18px',
                            borderRadius: '14px',
                            textDecoration: 'none',
                            fontSize: '13.5px',
                            fontWeight: '900',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: '0 6px 14px rgba(37, 99, 235, 0.35)'
                        }}
                    >
                        <span>बूथ दृश्य देखें</span>
                        <ArrowRight size={16} />
                    </Link>
                </div>
            </div>

            {/* 3. AGGREGATE KPI CARDS */}
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                    gap: isMobile ? '12px' : '16px',
                    marginBottom: '26px'
                }}
            >
                {[
                    { label: 'संबद्ध बूथ', val: booths.length, unit: 'बूथ', icon: Tent, bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
                    { label: 'कुल मतदाता', val: totalVoters, unit: 'वोटर', icon: Users, bg: '#F0FDF4', color: '#15803D', border: '#BBF7D0' },
                    { label: 'जनसंपर्क कवरेज', val: `${avgCoverage}%`, unit: 'संपर्क', icon: CheckCircle2, bg: '#FEFCE8', color: '#A16207', border: '#FEF08A' },
                    { label: 'बूथ अध्यक्ष स्थिति', val: `${booths.filter(b => b.boothManagerName).length}/${booths.length}`, unit: 'तैनात', icon: ShieldCheck, bg: '#FAF5FF', color: '#7E22CE', border: '#E9D5FF' }
                ].map((kpi, idx) => (
                    <div
                        key={idx}
                        style={{
                            background: kpi.bg,
                            border: `1.5px solid ${kpi.border}`,
                            borderRadius: '18px',
                            padding: isMobile ? '14px' : '18px',
                            boxShadow: '0 8px 18px -4px rgba(0,0,0,0.05), inset 0 2px 2px #FFFFFF'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>{kpi.label}</span>
                            <kpi.icon size={18} color={kpi.color} />
                        </div>
                        <div style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: '950', color: kpi.color, lineHeight: 1.1 }}>
                            {kpi.val}
                            <span style={{ fontSize: '11px', fontWeight: '700', color: '#94A3B8', marginLeft: '6px' }}>{kpi.unit}</span>
                        </div>
                    </div>
                ))}
            </div>

            {/* 4. CONNECTED BOOTHS LIST */}
            <div style={{ marginBottom: '28px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>🎪 संबद्ध बूथ व बूथ अध्यक्ष संपर्क</span>
                        <span style={{ fontSize: '12px', background: '#E2E8F0', padding: '2px 8px', borderRadius: '12px', color: '#475569' }}>
                            {booths.length}
                        </span>
                    </h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(340px, 1fr))', gap: '14px' }}>
                    {booths.map((b) => (
                        <div
                            key={b.id || b.number}
                            style={{
                                background: '#FFFFFF',
                                border: '1.5px solid #E2E8F0',
                                borderRadius: '18px',
                                padding: '16px',
                                boxShadow: '0 10px 20px -6px rgba(0,0,0,0.06), inset 0 1px 1px #FFFFFF',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '12px'
                            }}
                        >
                            <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <span style={{
                                        background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                                        color: '#1D4ED8',
                                        padding: '4px 10px',
                                        borderRadius: '8px',
                                        fontSize: '13px',
                                        fontWeight: '950',
                                        border: '1px solid #BFDBFE'
                                    }}>
                                        बूथ #{b.number}
                                    </span>
                                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>
                                        👥 {b.totalVoters || 0} मतदाता
                                    </span>
                                </div>
                                <div style={{ fontSize: '15px', fontWeight: '900', color: '#1E293B', marginBottom: '4px' }}>
                                    {b.name || `बूथ संख्या ${b.number}`}
                                </div>
                                {b.villageNameHi && (
                                    <div style={{ fontSize: '12.5px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <MapPin size={13} color="#94A3B8" />
                                        <span>गांव: {b.villageNameHi}</span>
                                    </div>
                                )}
                            </div>

                            {/* Booth Manager Info */}
                            <div style={{
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                borderRadius: '12px',
                                padding: '10px 12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between'
                            }}>
                                <div>
                                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>
                                        बूथ अध्यक्ष / मैनेजर
                                    </div>
                                    <div style={{ fontSize: '13.5px', fontWeight: '950', color: '#0F172A' }}>
                                        {b.boothManagerName || 'नियुक्त नहीं'}
                                    </div>
                                </div>

                                {b.boothManagerMobile ? (
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <a
                                            href={`tel:${b.boothManagerMobile}`}
                                            style={{
                                                width: '34px',
                                                height: '34px',
                                                borderRadius: '10px',
                                                background: '#16A34A',
                                                color: 'white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                textDecoration: 'none'
                                            }}
                                            title="कॉल करें"
                                        >
                                            <Phone size={16} />
                                        </a>
                                        <a
                                            href={`https://wa.me/91${b.boothManagerMobile.replace(/[^0-9]/g, '').slice(-10)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            style={{
                                                width: '34px',
                                                height: '34px',
                                                borderRadius: '10px',
                                                background: '#25D366',
                                                color: 'white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                textDecoration: 'none'
                                            }}
                                            title="व्हाट्सएप संदेश भेजें"
                                        >
                                            <MessageSquare size={16} />
                                        </a>
                                    </div>
                                ) : (
                                    <span style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800' }}>
                                        फोन दर्ज नहीं
                                    </span>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* 5. QUICK SHORTCUTS */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '14px' }}>
                <Link
                    href="/booths"
                    style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #E2E8F0',
                        borderRadius: '16px',
                        padding: '16px',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Building2 size={20} color="#2563EB" />
                        </div>
                        <div>
                            <div style={{ fontSize: '14px', fontWeight: '950', color: '#0F172A' }}>पोलिंग स्टेशन व बूथ</div>
                            <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600' }}>बूथ दृश्य स्विच करें</div>
                        </div>
                    </div>
                    <ChevronRight size={18} color="#94A3B8" />
                </Link>

                <Link
                    href="/voters"
                    style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #E2E8F0',
                        borderRadius: '16px',
                        padding: '16px',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Users size={20} color="#16A34A" />
                        </div>
                        <div>
                            <div style={{ fontSize: '14px', fontWeight: '950', color: '#0F172A' }}>संबद्ध मतदाता</div>
                            <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600' }}>मतदाता सूची व पर्ची</div>
                        </div>
                    </div>
                    <ChevronRight size={18} color="#94A3B8" />
                </Link>

                <Link
                    href="/poll-day"
                    style={{
                        background: '#FFFFFF',
                        border: '1.5px solid #E2E8F0',
                        borderRadius: '16px',
                        padding: '16px',
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Zap size={20} color="#DC2626" />
                        </div>
                        <div>
                            <div style={{ fontSize: '14px', fontWeight: '950', color: '#0F172A' }}>मतदान वॉर रूम (LIVE)</div>
                            <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600' }}>लाइव ट्रैकिंग व अलर्ट</div>
                        </div>
                    </div>
                    <ChevronRight size={18} color="#94A3B8" />
                </Link>
            </div>
        </div>
    );
}
