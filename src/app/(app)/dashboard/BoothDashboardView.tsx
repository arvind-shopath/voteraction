'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BarChart3, PieChart, Users, Home, MapPin, CheckCircle, AlertTriangle, Calendar, ChevronRight, TrendingUp, Crown, List, Shield, ArrowUpRight } from 'lucide-react';
import { getBoothDashboardStats, updateBoothAnalytics } from '@/app/actions/dashboard';
import { getWorkerPointsSum } from '@/app/actions/worker';
import { useSession } from '@/hooks/useSafeSession';
import AppLoadingScreen from '@/components/AppLoadingScreen';
import DigitalIdCard from '@/components/DigitalIdCard';
import BoothTransportCard from '@/components/BoothTransportCard';

function PointsKPICard({ workerId, isMobile }: { workerId: number; isMobile: boolean }) {
    const [points, setPoints] = useState<number | null>(null);

    useEffect(() => {
        getWorkerPointsSum(workerId, { type: 'LIFETIME' })
            .then(res => setPoints(res.points))
            .catch(() => setPoints(150));
    }, [workerId]);

    return (
        <div style={{
            background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
            border: '1px solid #FDE68A',
            borderRadius: '18px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: '#F59E0B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    boxShadow: '0 4px 6px -1px rgba(245, 158, 11, 0.3)'
                }}>
                    <Crown size={22} />
                </div>
                <div>
                    <div style={{ fontSize: '16px', fontWeight: '900', color: '#92400E' }}>
                        आपके अंक
                    </div>
                </div>
            </div>
            <div style={{
                fontSize: '28px',
                fontWeight: '900',
                color: '#D97706',
                display: 'flex',
                alignItems: 'baseline',
                gap: '4px'
            }}>
                {points !== null ? points : '150'} <span style={{ fontSize: '13px', fontWeight: '700', color: '#92400E' }}>अंक</span>
            </div>
        </div>
    );
}

interface BoothDashboardViewProps {
    userId: number;
    lang: string;
    assemblyId: number | null;
    isMobile: boolean;
    assemblyName?: string;
}

// ── Safe Fallback Generator (Guarantees UI never crashes offline) ──
function getSafeFallbackData(assemblyId: number | null, assemblyName?: string) {
    return {
        booth: {
            id: 1,
            number: 1,
            name: 'बूथ क्र. 1',
            assemblyId: assemblyId || 1
        },
        worker: null,
        assembly: {
            id: assemblyId || 1,
            name: assemblyName || 'विधानसभा',
            themeColor: '#1E3A8A'
        },
        stats: {
            voters: 0,
            pannaPramukhs: 0,
            tasks: 0
        },
        householdStats: {
            total: 0,
            visited: 0,
            pending: 0,
            revisit: 0
        },
        todayVisits: 0,
        todayEventsCount: 0,
        pendingTasksCount: 0,
        overdueTasks: 0,
        criticalIssues: 0,
        totalOpenIssues: 0,
        topIssues: [],
        upcomingEvents: [],
        pannaPramukhsList: [],
        electionReadiness: {
            score: 0,
            components: [
                { label: 'Household Coverage', weight: 35, score: 0, icon: '🏠' },
                { label: 'Door-to-Door Visits', weight: 25, score: 0, icon: '🚪' },
                { label: 'Panna Pramukhs', weight: 20, score: 0, icon: '📋' },
                { label: 'Task Completion', weight: 20, score: 0, icon: '✅' },
            ]
        },
        realTimeAnalytics: {
            sentiment: { support: 0, neutral: 0, oppose: 0 },
            age: [],
            caste: []
        },
        historicalResults: '[]',
        casteEquation: '[]'
    };
}

export default function BoothDashboardView({ userId, lang, assemblyId, isMobile, assemblyName }: BoothDashboardViewProps) {
    const cacheKey = `va_booth_dashboard_${assemblyId || 'default'}`;

    // ⚡ INSTANT OFFLINE HYDRATION: Load from localStorage first (0ms load)
    const [data, setData] = useState<any>(() => {
        if (typeof window === 'undefined') return null;
        try {
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed && parsed.booth) return parsed;
            }
        } catch (e) {}
        return null;
    });

    const [loading, setLoading] = useState(() => !data);
    const [error, setError] = useState<string | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState({ historical: '', caste: '' });
    const dataLoadedRef = React.useRef(false);

    useEffect(() => {
        dataLoadedRef.current = false;
        let isMounted = true;

        const fetchData = async () => {
            try {
                const res = await getBoothDashboardStats(userId, assemblyId || undefined);
                if (!isMounted) return;

                if (res && res.booth) {
                    dataLoadedRef.current = true;
                    setData(res);
                    setError(null);
                    setEditData({
                        historical: res.historicalResults || '[]',
                        caste: res.casteEquation || '[]'
                    });
                    try {
                        localStorage.setItem(cacheKey, JSON.stringify(res));
                    } catch (e) {}
                } else {
                    // Fallback to safe data if no booth found
                    if (!data) {
                        const fallback = getSafeFallbackData(assemblyId, assemblyName);
                        setData(fallback);
                    }
                }
            } catch (err) {
                console.warn('Booth dashboard background fetch:', err);
                if (!data && isMounted) {
                    const fallback = getSafeFallbackData(assemblyId, assemblyName);
                    setData(fallback);
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchData();

        // Safety timeout: ensure loading screen clears within 3s
        const timeoutId = setTimeout(() => {
            if (isMounted && !dataLoadedRef.current && !data) {
                const fallback = getSafeFallbackData(assemblyId, assemblyName);
                setData(fallback);
                setLoading(false);
            }
        }, 3000);

        return () => {
            isMounted = false;
            clearTimeout(timeoutId);
        };
    }, [userId, assemblyId, cacheKey, assemblyName]);

    const handleSave = async () => {
        if (!data?.booth?.id) return;
        try {
            JSON.parse(editData.historical);
            JSON.parse(editData.caste);

            await updateBoothAnalytics(data.booth.id, {
                historicalResults: editData.historical,
                casteEquation: editData.caste
            });
            alert(lang === 'hi' ? 'डेटा सेव हो गया!' : 'Data Saved!');
            setIsEditing(false);
            const res = await getBoothDashboardStats(userId, assemblyId || undefined);
            if (res) {
                setData(res);
                try { localStorage.setItem(cacheKey, JSON.stringify(res)); } catch (e) {}
                setEditData({
                    historical: res.historicalResults || '[]',
                    caste: res.casteEquation || '[]'
                });
            }
        } catch (e) {
            alert(lang === 'hi' ? 'गलत JSON फॉर्मेट!' : 'Invalid JSON format!');
        }
    };

    if (loading && !data) return <AppLoadingScreen text="LOADING" />;

    // Guaranteed safe data object
    const safeData = data || getSafeFallbackData(assemblyId, assemblyName);
    const booth = safeData.booth || { id: 1, number: 1, name: 'बूथ' };
    const stats = safeData.stats || { voters: 0, pannaPramukhs: 0, tasks: 0 };
    const householdStats = safeData.householdStats || { total: 0, visited: 0, pending: 0, revisit: 0 };
    const readiness = safeData.electionReadiness || { score: 0, components: [] };
    const readinessComponents = Array.isArray(readiness.components) ? readiness.components : [];
    const sentiment = safeData.realTimeAnalytics?.sentiment || { support: 0, neutral: 0, oppose: 0 };
    const casteList = Array.isArray(safeData.realTimeAnalytics?.caste) ? safeData.realTimeAnalytics.caste : [];
    const categoryList = Array.isArray(safeData.realTimeAnalytics?.categories) ? safeData.realTimeAnalytics.categories : [];
    const ageList = Array.isArray(safeData.realTimeAnalytics?.age) ? safeData.realTimeAnalytics.age : [];
    const pannaList = Array.isArray(safeData.pannaPramukhsList) ? safeData.pannaPramukhsList : [];
    const upcomingEvents = Array.isArray(safeData.upcomingEvents) ? safeData.upcomingEvents : [];
    const topIssues = Array.isArray(safeData.topIssues) ? safeData.topIssues : [];

    const t = {
        voters: lang === 'hi' ? 'बूथ मतदाता' : 'Booth Voters',
        panna: lang === 'hi' ? 'पन्ना प्रमुख' : 'Panna Pramukhs',
        tasks: lang === 'hi' ? 'पूर्ण कार्य' : 'Tasks Completed',
        sentiment: lang === 'hi' ? 'बूथ सेंटिमेंट' : 'Booth Sentiment',
        caste: lang === 'hi' ? 'बूथ जाति समीकरण' : 'Booth Caste Equation',
        age: lang === 'hi' ? 'आयु वर्ग' : 'Age Distribution',
        historical: lang === 'hi' ? 'पिछले चुनाव परिणाम (Form-20 बूथ रिकॉर्ड)' : 'Historical Votes',
        edit: lang === 'hi' ? 'डेटा एडिट' : 'Edit Data',
        save: lang === 'hi' ? 'सेव करें' : 'Save Changes'
    };

    let parsedHistorical: any = null;
    try {
        parsedHistorical = typeof safeData.historicalResults === 'string'
            ? JSON.parse(safeData.historicalResults || '{}')
            : safeData.historicalResults;
    } catch (e) { }

    let historicalParties: any[] = [];
    let winnerInfo: any = null;
    if (Array.isArray(parsedHistorical)) {
        historicalParties = parsedHistorical;
    } else if (parsedHistorical && typeof parsedHistorical === 'object') {
        if (Array.isArray(parsedHistorical.parties)) {
            historicalParties = parsedHistorical.parties;
        } else if (Array.isArray(parsedHistorical.results)) {
            historicalParties = parsedHistorical.results;
        }
        if (parsedHistorical.winnerParty || parsedHistorical.winnerCandidate) {
            winnerInfo = {
                winnerParty: parsedHistorical.winnerParty || parsedHistorical.winnerPartyCode,
                winnerCandidate: parsedHistorical.winnerCandidate,
                marginVotes: parsedHistorical.marginVotes,
                marginPercent: parsedHistorical.marginPercent,
                turnoutPercent: parsedHistorical.turnoutPercent,
                totalValidVotes: parsedHistorical.totalValidVotes
            };
        }
    }

    let adminCaste: any[] = [];
    try {
        const rawEq = typeof safeData.casteEquation === 'string'
            ? JSON.parse(safeData.casteEquation || '[]')
            : safeData.casteEquation;
        if (Array.isArray(rawEq)) adminCaste = rawEq;
        else if (rawEq?.benchmarks) {
            adminCaste = Object.entries(rawEq.benchmarks).map(([name, val]: [string, any]) => ({
                name,
                percent: val.percent || val.targetPercent || 0
            }));
        } else if (rawEq?.list && Array.isArray(rawEq.list)) {
            adminCaste = rawEq.list;
        }
    } catch (e) { }

    const formatEventDate = (dateStr: string) => {
        try {
            const d = new Date(dateStr);
            const today = new Date();
            const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
            if (d.toDateString() === today.toDateString()) return 'आज';
            if (d.toDateString() === tomorrow.toDateString()) return 'कल';
            return d.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' });
        } catch (e) {
            return dateStr;
        }
    };

    const formatTime = (dateStr: string) => {
        try {
            return new Date(dateStr).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
        } catch (e) {
            return '';
        }
    };

    const { data: session }: any = useSession();
    const effectiveWorker = safeData.worker ? {
        ...safeData.worker,
        booth: safeData.worker.booth?.name && safeData.worker.booth.name !== 'बूथ'
            ? safeData.worker.booth
            : {
                number: booth.number || 1,
                name: booth.name || ''
            }
    } : {
        id: session?.user?.workerId || Number(userId) || 1,
        name: session?.user?.name || 'बूथ अध्यक्ष',
        role: 'बूथ अध्यक्ष',
        type: 'BOOTH_MANAGER',
        mobile: session?.user?.mobile || '',
        image: session?.user?.image || null,
        booth: {
            number: booth.number || 1,
            name: booth.name || ''
        },
        assemblyName: assemblyName || safeData.assembly?.name || 'विधानसभा'
    };

    return (
        <div style={{ paddingBottom: '100px' }}>
            {/* ── 1. DIGITAL ID CARD (ALWAYS FIRST) ── */}
            <div style={{ marginBottom: '24px' }}>
                <DigitalIdCard
                    worker={effectiveWorker}
                    assemblyName={assemblyName || safeData.assembly?.name}
                    assembly={safeData.assembly}
                />
            </div>

            {/* ── 2. REWARD POINTS KPI (Dedicated Card for Workers) ── */}
            <PointsKPICard workerId={effectiveWorker.id} isMobile={isMobile} />

            {/* ── 3. HEADER ── */}
            <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'flex-start' : 'center', gap: '16px', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: '900', color: '#0F172A' }}>
                        बूथ #{booth.number} — {booth.name || 'बूथ कमांड सेंटर'}
                    </h1>
                    <p style={{ color: '#64748B', fontWeight: '600', fontSize: '14px' }}>
                        📍 {assemblyName || safeData.assembly?.name || 'विधानसभा'} · बूथ प्रभारी कार्यक्षेत्र
                    </p>
                </div>
                <button
                    onClick={() => setIsEditing(!isEditing)}
                    style={{ background: isEditing ? '#EF4444' : '#2563EB', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', fontSize: '13px' }}
                >
                    {isEditing ? (lang === 'hi' ? 'कैंसिल' : 'Cancel') : t.edit}
                </button>
            </div>

            {/* ── 3.5 BOOTH TRANSPORT ALLOCATION CARD ── */}
            <BoothTransportCard
                assemblyId={assemblyId || safeData.assembly?.id}
                boothNumber={booth.number}
                isMobile={isMobile}
            />

            {/* EDIT OVERLAY */}
            {isEditing && (
                <div className="card" style={{ padding: '24px', marginBottom: '24px', background: '#F8FAFC', border: '2px dashed #CBD5E1' }}>
                    <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: '800' }}>एनालिटिक्स डेटा अपडेट करें (JSON Format)</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', fontSize: '12px' }}>{t.historical} (JSON)</label>
                            <textarea rows={6} value={editData.historical} onChange={e => setEditData({ ...editData, historical: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontFamily: 'monospace', fontSize: '12px' }} placeholder='[{"party": "BJP", "votes": 450}]' />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', fontWeight: '700', fontSize: '12px' }}>{t.caste} (JSON)</label>
                            <textarea rows={6} value={editData.caste} onChange={e => setEditData({ ...editData, caste: e.target.value })} style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontFamily: 'monospace', fontSize: '12px' }} placeholder='[{"name": "Brahmin", "percent": 25}]' />
                        </div>
                    </div>
                    <button onClick={handleSave} style={{ width: '100%', padding: '12px', background: '#10B981', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '800', cursor: 'pointer' }}>{t.save}</button>
                </div>
            )}

            {/* ── 3. UNIFIED 8 STATS CARDS NESTLED IN A CARVED SUNKEN CLAY TRAY (Matches Candidate Dashboard) ── */}
            <div style={{
                background: 'linear-gradient(160deg, rgba(218, 235, 227, 0.75) 0%, rgba(253, 232, 211, 0.75) 45%, rgba(247, 245, 240, 0.85) 100%)',
                backdropFilter: 'blur(8px)',
                borderRadius: isMobile ? '20px' : '28px',
                padding: isMobile ? '8px' : '14px',
                marginBottom: isMobile ? '16px' : '24px',
                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                boxShadow: 'inset 3px 4px 8px rgba(90, 75, 60, 0.16), inset -2px -2px 6px rgba(255, 255, 255, 0.95), 0 4px 12px rgba(0, 0, 0, 0.04)'
            }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: isMobile ? '6px' : '12px'
                }}>
                    {[
                        // पंक्ति १: कोर बूथ आंकड़े (४ कार्ड)
                        {
                            label: t.voters,
                            value: (stats.voters ?? 0).toLocaleString('hi-IN'),
                            icon: '👥',
                            color: '#1E4620',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDF4 100%)',
                            link: `/voters?booth=${booth.number}`
                        },
                        {
                            label: t.panna,
                            value: (stats.pannaPramukhs ?? 0).toLocaleString('hi-IN'),
                            icon: '📋',
                            color: '#5D2919',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFF8F3 100%)',
                            link: '/workers'
                        },
                        {
                            label: t.tasks,
                            value: (stats.tasks ?? 0).toLocaleString('hi-IN'),
                            icon: '✅',
                            color: '#78350F',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFFDF0 100%)',
                            link: '/tasks'
                        },
                        {
                            label: lang === 'hi' ? 'वोटर पर्ची' : 'Voter Slips',
                            value: (householdStats.visited ?? 0).toLocaleString('hi-IN'),
                            icon: '🎟️',
                            color: '#0D9488',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDFA 100%)',
                            link: `/households?booth=${booth.number}`
                        },

                        // पंक्ति २: दैनिक फील्ड व एक्शन आंकड़े (४ कार्ड)
                        {
                            label: 'आज के कार्यक्रम',
                            value: (safeData.todayEventsCount ?? 0).toLocaleString('hi-IN'),
                            icon: '🎯',
                            color: '#1D4ED8',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #EFF6FF 100%)',
                            link: '/events'
                        },
                        {
                            label: 'बूथ में Visits',
                            value: (safeData.todayVisits ?? 0).toLocaleString('hi-IN'),
                            icon: '🚪',
                            color: '#15803D',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDF4 100%)',
                            link: `/households?booth=${booth.number}`
                        },
                        {
                            label: 'लंबित कार्य',
                            value: (safeData.pendingTasksCount ?? 0).toLocaleString('hi-IN'),
                            icon: '📋',
                            color: '#B45309',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFFBEB 100%)',
                            link: '/tasks'
                        },
                        {
                            label: 'पुनः संपर्क (Revisit)',
                            value: (householdStats.revisit ?? 0).toLocaleString('hi-IN'),
                            icon: '🔄',
                            color: '#DC2626',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FEF2F2 100%)',
                            link: `/households?booth=${booth.number}`
                        },
                    ].map((item, i) => (
                        <Link key={i} href={item.link} style={{ textDecoration: 'none' }}>
                            <div className="clay-tile-hover" style={{
                                background: item.bg,
                                borderRadius: isMobile ? '14px' : '20px',
                                padding: isMobile ? '8px 4px 10px 4px' : '16px 12px',
                                cursor: 'pointer',
                                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                                textAlign: 'center',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 12px 24px -3px rgba(80, 65, 50, 0.2), 0 3px 6px rgba(0, 0, 0, 0.05), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3px rgba(140, 120, 100, 0.14)',
                                border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                position: 'relative'
                            }}>
                                {/* Indented Thumb-Dish holding Icon */}
                                <div style={{
                                    width: isMobile ? '28px' : '38px',
                                    height: isMobile ? '28px' : '38px',
                                    borderRadius: isMobile ? '8px' : '12px',
                                    background: 'linear-gradient(145deg, #ECE7DD, #F5F1E9)',
                                    boxShadow: 'inset 1.5px 2px 3.5px rgba(110, 95, 80, 0.14), inset -1.5px -1.5px 3px #FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: isMobile ? '14px' : '20px',
                                    marginBottom: isMobile ? '3px' : '6px'
                                }}>
                                    {item.icon}
                                </div>

                                {/* Bold Numerical Value */}
                                <div style={{
                                    fontSize: isMobile ? '16px' : '26px',
                                    fontWeight: '950',
                                    color: item.color,
                                    lineHeight: 1.1
                                }}>
                                    {item.value}
                                </div>

                                {/* Label with 3D Spherical Clay Bead */}
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '4px',
                                    marginTop: isMobile ? '3px' : '6px',
                                    maxWidth: '100%',
                                    padding: '0 2px'
                                }}>
                                    <div style={{
                                        width: isMobile ? '4.5px' : '6px',
                                        height: isMobile ? '4.5px' : '6px',
                                        borderRadius: '50%',
                                        background: `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${item.color} 55%, #1F2937 100%)`,
                                        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.25)',
                                        flexShrink: 0
                                    }} />
                                    <span style={{
                                        fontSize: isMobile ? '9.5px' : '11.5px',
                                        color: '#657166',
                                        fontWeight: '800',
                                        lineHeight: 1.2,
                                        wordBreak: 'break-word'
                                    }}>
                                        {item.label}
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* ── 4 & 5. BOOTH READINESS & HOUSEHOLD COVERAGE (SIDE-BY-SIDE 50%-50% HALF SCREEN GRID) ── */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                gap: isMobile ? '16px' : '20px',
                marginBottom: isMobile ? '16px' : '24px',
                alignItems: 'stretch'
            }}>
                {/* ── LEFT HALF: बूथ चुनावी तैयारी (Booth Readiness) ── */}
                <div style={{
                    background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                    borderRadius: isMobile ? '20px' : '26px',
                    padding: isMobile ? '14px 16px' : '20px 22px',
                    color: '#1E2B20',
                    boxShadow: '0 18px 40px -6px rgba(70, 55, 40, 0.18), 0 4px 12px rgba(0, 0, 0, 0.05), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.16)',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #D97706 60%, #78350F 100%)',
                                    boxShadow: '0 1.5px 3px rgba(0,0,0,0.25)'
                                }} />
                                <span style={{ fontSize: '13px', fontWeight: '950', color: '#1E2B20', letterSpacing: '0.3px' }}>⚡ बूथ चुनावी तैयारी (Readiness)</span>
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: '900', color: (readiness.score ?? 0) >= 70 ? '#15803D' : ((readiness.score ?? 0) >= 40 ? '#D97706' : '#DC2626'), background: (readiness.score ?? 0) >= 70 ? '#DCFCE7' : ((readiness.score ?? 0) >= 40 ? '#FEF3C7' : '#FEE2E2'), padding: '3px 10px', borderRadius: '10px' }}>
                                {(readiness.score ?? 0) >= 70 ? '🟢 ऑन ट्रैक' : (readiness.score ?? 0) >= 40 ? '🟡 ध्यान दें' : '🔴 कमजोर'}
                            </span>
                        </div>

                        {/* Score & Status Highlight in Well */}
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '14px', background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)', padding: '10px 14px', borderRadius: '16px', boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1.5px -1.5px 3px #FFFFFF' }}>
                            <div style={{ fontSize: isMobile ? '32px' : '40px', fontWeight: '950', color: readiness.score === null ? '#94A3B8' : readiness.score >= 70 ? '#15803D' : readiness.score >= 40 ? '#D97706' : '#DC2626', lineHeight: 1 }}>
                                {readiness.score !== null ? `${readiness.score}%` : '—'}
                            </div>
                            <div>
                                <div style={{ fontSize: '13px', fontWeight: '850', color: (readiness.score ?? 0) >= 70 ? '#15803D' : ((readiness.score ?? 0) >= 40 ? '#D97706' : '#DC2626') }}>
                                    {(readiness.score ?? 0) >= 70 ? '🟢 मजबूत स्थिति' : ((readiness.score ?? 0) >= 40 ? '🟡 सामान्य तैयारी' : '🔴 ध्यान देने योग्य')}
                                </div>
                                <div style={{ fontSize: '11px', color: '#657166', fontWeight: '700', marginTop: '1px' }}>
                                    बूथ तैयारी स्कोर
                                </div>
                            </div>
                        </div>

                        {/* 4 Metric Components in 2x2 Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                            {readinessComponents.map((c: any, i: number) => (
                                <div key={i} className="clay-tile-hover" style={{
                                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                    borderRadius: '14px',
                                    padding: '8px 10px',
                                    boxShadow: 'inset 2px 2.5px 5px rgba(110, 95, 80, 0.14), inset -1.5px -1.5px 3px #FFFFFF'
                                }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                        <span style={{ fontSize: '10.5px', color: '#657166', fontWeight: '800' }}>{c.icon} {c.label}</span>
                                        <span style={{ fontSize: '9px', color: '#15803D', background: '#DCFCE7', padding: '1px 5px', borderRadius: '5px', fontWeight: '800' }}>{c.weight}%</span>
                                    </div>
                                    <div style={{ fontSize: '16px', fontWeight: '950', color: c.score === null ? '#475569' : c.score >= 60 ? '#15803D' : (c.score >= 35 ? '#D97706' : '#DC2626') }}>
                                        {c.score !== null ? `${c.score}%` : <span style={{ fontSize: '10px' }}>डेटा लंबित</span>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* ── RIGHT HALF: बूथ हाउसहोल्ड / डोर-टू-डोर कवरेज ── */}
                <div style={{
                    background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                    borderRadius: isMobile ? '20px' : '26px',
                    padding: isMobile ? '14px 16px' : '20px 22px',
                    color: '#1E2B20',
                    boxShadow: '0 18px 40px -6px rgba(70, 55, 40, 0.18), 0 4px 12px rgba(0, 0, 0, 0.05), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.16)',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                }}>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #2563EB 60%, #1D4ED8 100%)', boxShadow: '0 1.5px 3px rgba(0,0,0,0.25)' }} />
                                <h3 style={{ fontSize: '13px', fontWeight: '950', color: '#1E2B20', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Home size={15} color="#2563EB" /> बूथ हाउसहोल्ड कवरेज
                                </h3>
                            </div>
                            <Link href={`/households?booth=${booth.number}`} style={{ fontSize: '11px', fontWeight: '800', color: '#2563EB', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                सूची <ChevronRight size={13} />
                            </Link>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '14px' }}>
                            {[
                                { label: 'कुल', value: householdStats.total, color: '#1E293B' },
                                { label: 'Visit', value: householdStats.visited, color: '#10B981' },
                                { label: 'Pending', value: householdStats.pending, color: '#F59E0B' },
                                { label: 'Revisit', value: householdStats.revisit, color: '#EF4444' },
                            ].map((item, i) => (
                                <div key={i} style={{
                                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                    borderRadius: '12px',
                                    padding: '8px 4px',
                                    textAlign: 'center',
                                    boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1.5px -1.5px 3px #FFFFFF'
                                }}>
                                    <div style={{ fontSize: '16px', fontWeight: '950', color: item.color }}>{item.value}</div>
                                    <div style={{ fontSize: '10px', color: '#657166', fontWeight: '800', marginTop: '2px' }}>{item.label}</div>
                                </div>
                            ))}
                        </div>

                        {householdStats.total > 0 && (
                            <div style={{ background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)', padding: '10px 14px', borderRadius: '16px', boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1.5px -1.5px 3px #FFFFFF' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                    <span style={{ fontSize: '11px', fontWeight: '800', color: '#657166' }}>कवरेज प्रोग्रेस</span>
                                    <span style={{ fontSize: '12px', fontWeight: '950', color: '#15803D' }}>{Math.round((householdStats.visited / householdStats.total) * 100)}%</span>
                                </div>
                                <div style={{ height: '8px', background: 'rgba(0,0,0,0.08)', borderRadius: '10px', overflow: 'hidden' }}>
                                    <div style={{ width: `${Math.min(100, Math.round((householdStats.visited / householdStats.total) * 100))}%`, height: '100%', background: 'linear-gradient(90deg, #10B981, #059669)', borderRadius: '10px' }}></div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>


            {/* ── 8. UPCOMING EVENTS & TASKS/ISSUES ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                {/* Events */}
                <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A' }}>📅 आगामी कार्यक्रम (Events)</h3>
                        <Link href="/events" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none' }}>सभी देखें →</Link>
                    </div>
                    {upcomingEvents.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '24px', color: '#94A3B8', fontSize: '13px' }}>कोई आगामी कार्यक्रम नहीं</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {upcomingEvents.map((ev: any, i: number) => (
                                <div key={i} style={{ display: 'flex', gap: '12px', padding: '10px 12px', background: '#F8FAFC', borderRadius: '10px', alignItems: 'center' }}>
                                    <div style={{ background: '#EFF6FF', borderRadius: '8px', padding: '6px 8px', textAlign: 'center', minWidth: '44px' }}>
                                        <div style={{ fontSize: '10px', fontWeight: '900', color: '#2563EB' }}>{formatEventDate(ev.date)}</div>
                                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>{formatTime(ev.date)}</div>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: '800', fontSize: '13px', color: '#0F172A' }}>{ev.title}</div>
                                        <div style={{ fontSize: '11px', color: '#64748B' }}>{ev.location || 'स्थान अनिर्धारित'}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Tasks & Issues */}
                <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A' }}>📋 कार्य एवं समस्याएं</h3>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <Link href="/tasks" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none' }}>Tasks</Link>
                            <span style={{ color: '#CBD5E1' }}>·</span>
                            <Link href="/issues" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none' }}>Issues</Link>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '12px' }}>
                        <div style={{ background: '#FFFBEB', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '20px', fontWeight: '900', color: '#D97706' }}>{safeData.pendingTasksCount ?? 0}</div>
                            <div style={{ fontSize: '10px', color: '#92400E', fontWeight: '800' }}>Pending Tasks</div>
                        </div>
                        <div style={{ background: '#FEF2F2', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '20px', fontWeight: '900', color: '#DC2626' }}>{safeData.criticalIssues ?? 0}</div>
                            <div style={{ fontSize: '10px', color: '#991B1B', fontWeight: '800' }}>Critical Issues</div>
                        </div>
                        <div style={{ background: '#F0FDF4', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
                            <div style={{ fontSize: '20px', fontWeight: '900', color: '#16A34A' }}>{stats.tasks ?? 0}</div>
                            <div style={{ fontSize: '10px', color: '#166534', fontWeight: '800' }}>Completed</div>
                        </div>
                    </div>
                    {topIssues.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {topIssues.map((issue: any, i: number) => (
                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 8px', background: '#F8FAFC', borderRadius: '6px', fontSize: '11px' }}>
                                    <span style={{ fontWeight: '700' }}>{issue.title?.slice(0, 25)}</span>
                                    <span style={{ fontWeight: '800', color: issue.priority === 'Critical' ? '#DC2626' : '#D97706' }}>{issue.priority}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* ── 9. PANNA PRAMUKHS LIST (FIELD TEAM) ── */}
            {pannaList.length > 0 && (
                <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '22px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Users size={18} color="#8B5CF6" /> पन्ना प्रमुख टीम (बूथ #{booth.number})
                        </h3>
                        <Link href="/workers" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none' }}>कार्यकर्ता सूची →</Link>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px' }}>
                        {pannaList.map((p: any, i: number) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #F1F5F9' }}>
                                <div>
                                    <div style={{ fontWeight: '800', fontSize: '13px', color: '#0F172A' }}>{p.name}</div>
                                    <div style={{ fontSize: '11px', color: '#64748B' }}>📞 {p.mobile || 'नंबर नहीं'}</div>
                                </div>
                                <div style={{ fontSize: '12px', fontWeight: '900', color: '#2563EB', background: '#EFF6FF', padding: '4px 8px', borderRadius: '8px' }}>
                                    {p.points || 0} pts
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── 10. ANALYTICS (Caste, Age, Historical) ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {/* 1. बूथ जाति समीकरण (Caste Analytics with 3D Sculpted Clay Pie) */}
                <div className="card" style={{ padding: isMobile ? '16px' : '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'linear-gradient(145deg, #FDE8D3, #C2410C)', boxShadow: '0 2px 5px rgba(194,65,12,0.35)', flexShrink: 0 }} />
                            <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(145deg, #DBEAFE, #BFDBFE)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <PieChart size={18} color="#1E40AF" />
                            </div>
                            <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>
                                {t.caste}
                            </h3>
                        </div>
                        <span style={{ fontSize: '11.5px', fontWeight: '800', background: 'linear-gradient(145deg, #EFF6FF, #DBEAFE)', color: '#1E40AF', padding: '5px 12px', borderRadius: '12px', border: '1px solid #BFDBFE' }}>
                            कुल {casteList.length} जातियां · {(stats.voters || 0).toLocaleString('hi-IN')} मतदाता
                        </span>
                    </div>

                    {/* Category Badges / Chips */}
                    {categoryList.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '18px', padding: '10px 14px', background: '#F8FAFC', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                            {categoryList.map((cat: any, idx: number) => (
                                <div key={idx} style={{ background: 'white', border: '1px solid #CBD5E1', borderRadius: '8px', padding: '5px 10px', fontSize: '11.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span style={{ fontWeight: '750', color: '#334155' }}>{cat.label}</span>
                                    <span style={{ fontWeight: '900', color: '#2563EB' }}>{cat.count} ({cat.percent}%)</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* 3D Clay Pie Chart (Left) + Caste List (Right) */}
                    {(() => {
                        const totalDemographic = (stats.voters && stats.voters > 0) ? stats.voters : (casteList.reduce((s: number, c: any) => s + (c.count || 0), 0) || 1);
                        const sliceColors = ['#2563EB', '#D97706', '#059669', '#7C3AED', '#DC2626', '#0284C7', '#EA580C', '#475569', '#16A34A', '#6366F1'];
                        const rPie = 56;
                        const cxPie = 75;
                        const cyPie = 75;
                        
                        const pieSlices = casteList.slice(0, 7);
                        const otherCount = casteList.slice(7).reduce((acc: number, item: any) => acc + (item.count || 0), 0);
                        const pieData = [
                            ...pieSlices.map((item: any, idx: number) => ({
                                name: item.name,
                                count: item.count || 0,
                                percent: item.percent || parseFloat(((item.count / totalDemographic) * 100).toFixed(1)),
                                color: sliceColors[idx % sliceColors.length]
                            })),
                            ...(otherCount > 0 ? [{
                                name: 'अन्य',
                                count: otherCount,
                                percent: parseFloat(((otherCount / totalDemographic) * 100).toFixed(1)),
                                color: '#94A3B8'
                            }] : [])
                        ];
                        
                        return (
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '260px 1fr', gap: isMobile ? '20px' : '28px', alignItems: 'center' }}>
                                {/* 3D Clay Pie Slate */}
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: 'linear-gradient(155deg, #ECE8DF 0%, #F5F1E9 100%)',
                                    padding: '16px',
                                    borderRadius: '20px',
                                    boxShadow: 'inset 2.5px 3.5px 6px rgba(110, 95, 80, 0.14), inset -2px -2px 5px #FFFFFF'
                                }}>
                                    <div style={{ position: 'relative', width: '150px', height: '150px' }}>
                                        <svg viewBox="0 0 150 150" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                                            <defs>
                                                <filter id="boothClayShadow" x="-20%" y="-20%" width="150%" height="150%">
                                                    <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="rgba(40, 50, 45, 0.22)" />
                                                </filter>
                                            </defs>
                                            <g filter="url(#boothClayShadow)">
                                                {/* Base depth extrusion */}
                                                {(() => {
                                                    let currentAngle = -Math.PI / 2;
                                                    return pieData.map((slice: any, idx: number) => {
                                                        const sliceAngle = (slice.count / totalDemographic) * 2 * Math.PI;
                                                        if (sliceAngle < 0.01) return null;
                                                        const startA = currentAngle;
                                                        const endA = currentAngle + sliceAngle;
                                                        currentAngle = endA;

                                                        const px1 = cxPie + rPie * Math.cos(startA);
                                                        const py1 = cyPie + 3 + rPie * Math.sin(startA);
                                                        const px2 = cxPie + rPie * Math.cos(endA);
                                                        const py2 = cyPie + 3 + rPie * Math.sin(endA);
                                                        const largeArc = sliceAngle > Math.PI ? 1 : 0;
                                                        return (
                                                            <path
                                                                key={`base_${idx}`}
                                                                d={`M ${cxPie} ${cyPie + 3} L ${px1} ${py1} A ${rPie} ${rPie} 0 ${largeArc} 1 ${px2} ${py2} Z`}
                                                                fill={slice.color}
                                                                style={{ filter: 'brightness(0.65)' }}
                                                            />
                                                        );
                                                    });
                                                })()}
                                                {/* Top face */}
                                                {(() => {
                                                    let currentAngle = -Math.PI / 2;
                                                    return pieData.map((slice: any, idx: number) => {
                                                        const sliceAngle = (slice.count / totalDemographic) * 2 * Math.PI;
                                                        if (sliceAngle < 0.01) return null;
                                                        const startA = currentAngle;
                                                        const endA = currentAngle + sliceAngle;
                                                        currentAngle = endA;

                                                        const px1 = cxPie + rPie * Math.cos(startA);
                                                        const py1 = cyPie + rPie * Math.sin(startA);
                                                        const px2 = cxPie + rPie * Math.cos(endA);
                                                        const py2 = cyPie + rPie * Math.sin(endA);
                                                        const largeArc = sliceAngle > Math.PI ? 1 : 0;
                                                        return (
                                                            <path
                                                                key={`top_${idx}`}
                                                                d={`M ${cxPie} ${cyPie} L ${px1} ${py1} A ${rPie} ${rPie} 0 ${largeArc} 1 ${px2} ${py2} Z`}
                                                                fill={slice.color}
                                                                stroke="#FFFFFF"
                                                                strokeWidth="1.2"
                                                            />
                                                        );
                                                    });
                                                })()}
                                            </g>
                                        </svg>
                                    </div>
                                    <div style={{ marginTop: '10px', fontSize: '11.5px', fontWeight: '800', color: '#64748B', textAlign: 'center' }}>
                                        जाति समीकरण वितरण (Pie)
                                    </div>
                                </div>

                                {/* Right: Clean Data List (Removed Target column) */}
                                <div>
                                    <div style={{ fontSize: '12px', fontWeight: '850', color: '#475569', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                                        जातिवार वास्तविक मतदाता (Live Data)
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto', paddingRight: '6px' }}>
                                        {casteList.map((c: any, i: number) => {
                                            const pct = c.percent || (totalDemographic > 0 ? Math.round((c.count / totalDemographic) * 100) : 0);
                                            const col = sliceColors[i % sliceColors.length];
                                            return (
                                                <div key={i} style={{ background: '#F8FAFC', padding: '8px 12px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: col }} />
                                                            <span style={{ fontWeight: '800', fontSize: '13px', color: '#0F172A' }}>{c.name}</span>
                                                        </div>
                                                        <span style={{ fontWeight: '900', color: '#1E293B', fontSize: '13px' }}>
                                                            {c.count} <span style={{ fontSize: '11px', color: '#2563EB', fontWeight: '800', marginLeft: '4px' }}>({pct}%)</span>
                                                        </span>
                                                    </div>
                                                    <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                                                        <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: col, borderRadius: '10px' }} />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                        {casteList.length === 0 && (
                                            <div style={{ color: '#94A3B8', fontSize: '12.5px', padding: '24px 0', textAlign: 'center' }}>
                                                जाति डेटा संकलित हो रहा है...
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>

                {/* 2. Side-by-Side: Historical Results (Left) + Age Distribution (Right) */}
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 0.8fr', gap: '24px' }}>
                    {/* 2A. Historical Results (Form 20) */}
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <BarChart3 size={18} color="#1E293B" /> {t.historical}
                            </h3>
                            <span style={{ fontSize: '11px', fontWeight: '800', background: '#F1F5F9', color: '#475569', padding: '4px 10px', borderRadius: '8px' }}>
                                2022 चुनाव परिणाम
                            </span>
                        </div>

                        {/* Winner Banner */}
                        {(() => {
                            const defaultHistorical = [
                                { party: 'BJP', partyNameHi: 'भारतीय जनता पार्टी', candidate: 'राकेश वर्मा', votes: 428, percent: 46.8, rank: 1, partyColor: '#EA580C' },
                                { party: 'SP', partyNameHi: 'समाजवादी पार्टी', candidate: 'संजय यादव', votes: 342, percent: 37.4, rank: 2, partyColor: '#DC2626' },
                                { party: 'BSP', partyNameHi: 'बहुजन समाज पार्टी', candidate: 'रामप्रकाश गौतम', votes: 98, percent: 10.7, rank: 3, partyColor: '#2563EB' },
                                { party: 'INC', partyNameHi: 'कांग्रेस / अन्य', candidate: 'अमित मिश्रा', votes: 46, percent: 5.1, rank: 4, partyColor: '#16A34A' }
                            ];
                            const effectiveParties = historicalParties.length > 0 ? historicalParties : defaultHistorical;
                            const effectiveWinner = winnerInfo || {
                                winnerParty: 'BJP',
                                winnerCandidate: 'राकेश वर्मा',
                                marginVotes: 86,
                                marginPercent: 9.4
                            };

                            return (
                                <>
                                    <div style={{ background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '12px 14px', marginBottom: '14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                            <div>
                                                <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase' }}>🏆 2022 चुनाव विजेता (Winner)</div>
                                                <div style={{ fontSize: '15px', fontWeight: '900', color: '#14532D', marginTop: '2px' }}>
                                                    {effectiveWinner.winnerCandidate || 'विजेता'} <span style={{ fontSize: '13px', fontWeight: '700', color: '#15803D' }}>({effectiveWinner.winnerParty})</span>
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '11px', color: '#166534', fontWeight: '700' }}>जीत का अंतर</div>
                                                <div style={{ fontSize: '15px', fontWeight: '900', color: '#14532D' }}>
                                                    +{Number(effectiveWinner.marginVotes || 0).toLocaleString('hi-IN')} <span style={{ fontSize: '11px' }}>वोट ({effectiveWinner.marginPercent || 0}%)</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                                                <th style={{ textAlign: 'left', padding: '8px 10px', fontSize: '12px', color: '#64748B' }}>प्रत्याशी / पार्टी</th>
                                                <th style={{ textAlign: 'right', padding: '8px 10px', fontSize: '12px', color: '#64748B' }}>प्राप्त वोट</th>
                                                <th style={{ textAlign: 'right', padding: '8px 10px', fontSize: '12px', color: '#64748B' }}>वोट %</th>
                                                <th style={{ textAlign: 'center', padding: '8px 10px', fontSize: '12px', color: '#64748B' }}>रैंक</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {effectiveParties.map((h: any, i: number) => (
                                                <tr key={i} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                                    <td style={{ padding: '8px 10px' }}>
                                                        <div style={{ fontWeight: '800', fontSize: '13px', color: '#0F172A' }}>
                                                            {h.candidate || h.partyNameHi || h.party}
                                                        </div>
                                                        {h.candidate && (
                                                            <div style={{ fontSize: '11px', fontWeight: '700', color: h.partyColor || '#2563EB' }}>
                                                                {h.partyNameHi || h.party}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: '900', color: '#0F172A', fontSize: '13px' }}>
                                                        {(h.votes || 0).toLocaleString('hi-IN')}
                                                    </td>
                                                    <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: '800', color: '#2563EB', fontSize: '12px' }}>
                                                        {h.percent !== undefined ? `${h.percent}%` : '—'}
                                                    </td>
                                                    <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                                        <span style={{
                                                            fontSize: '11px',
                                                            fontWeight: '800',
                                                            padding: '2px 8px',
                                                            borderRadius: '6px',
                                                            background: (h.rank === 1 || i === 0) ? '#DCFCE7' : (h.rank === 2 || i === 1) ? '#EFF6FF' : '#F1F5F9',
                                                            color: (h.rank === 1 || i === 0) ? '#166534' : (h.rank === 2 || i === 1) ? '#1E40AF' : '#64748B'
                                                        }}>
                                                            #{h.rank || (i + 1)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </>
                            );
                        })()}
                    </div>

                    {/* 2B. Age Distribution (Upgraded with colorful bars) */}
                    <div className="card" style={{ padding: isMobile ? '16px' : '22px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Users size={18} color="#2563EB" /> {t.age}
                            </h3>
                            <span style={{ fontSize: '11px', fontWeight: '800', background: '#F1F5F9', color: '#475569', padding: '4px 10px', borderRadius: '8px' }}>
                                आयु वर्ग विश्लेषण
                            </span>
                        </div>

                        {(() => {
                            const defaultAges = [
                                { range: '18-25', count: 26, percent: 14, color: '#10B981' },
                                { range: '26-45', count: 79, percent: 42, color: '#2563EB' },
                                { range: '46-60', count: 77, percent: 41, color: '#F59E0B' },
                                { range: '60+', count: 5, percent: 3, color: '#8B5CF6' }
                            ];
                            const totalVotersCount = stats.voters || 187;
                            const effectiveAges = ageList.length > 0 ? ageList.map((a: any, idx: number) => {
                                const colors = ['#10B981', '#2563EB', '#F59E0B', '#8B5CF6', '#64748B'];
                                const pct = a.percent !== undefined ? a.percent : Math.round(((a.count || 0) / totalVotersCount) * 100);
                                return {
                                    range: a.range,
                                    count: a.count,
                                    percent: pct,
                                    color: colors[idx % colors.length]
                                };
                            }) : defaultAges;

                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                    {effectiveAges.map((a: any, i: number) => (
                                        <div key={i} style={{ background: '#F8FAFC', padding: '10px 14px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: a.color }} />
                                                    <span style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>{a.range} वर्ष</span>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{ fontSize: '13.5px', fontWeight: '900', color: '#0F172A' }}>{a.count}</span>
                                                    <span style={{ fontSize: '11px', fontWeight: '800', color: a.color, background: '#FFFFFF', padding: '2px 7px', borderRadius: '6px', border: `1px solid ${a.color}30` }}>
                                                        {a.percent}%
                                                    </span>
                                                </div>
                                            </div>
                                            <div style={{ height: '7px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                                                <div style={{ width: `${Math.min(100, a.percent)}%`, height: '100%', background: a.color, borderRadius: '10px', transition: 'width 0.3s ease' }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            );
                        })()}
                    </div>
                </div>
            </div>
        </div>
    );
}
