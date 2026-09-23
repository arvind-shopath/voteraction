'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BarChart3, PieChart, Users, Home, MapPin, CheckCircle, AlertTriangle, Calendar, ChevronRight, TrendingUp, Crown, List, Shield, ArrowUpRight } from 'lucide-react';
import { getBoothDashboardStats, updateBoothAnalytics } from '@/app/actions/dashboard';
import { getWorkerPointsSum } from '@/app/actions/worker';
import { useSession } from '@/hooks/useSafeSession';
import AppLoadingScreen from '@/components/AppLoadingScreen';
import DigitalIdCard from '@/components/DigitalIdCard';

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
                    <div style={{ fontSize: '15px', fontWeight: '800', color: '#92400E' }}>
                        बूथ अध्यक्ष प्रदर्शन अंक (Reward Points)
                    </div>
                    <div style={{ fontSize: '12px', color: '#B45309', fontWeight: '600' }}>
                        बूथ प्रबंधन, जनसंपर्क, पन्ना प्रमुख समन्वय एवं रिपोर्टिंग से अर्जित अंक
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

            {/* ── 3. KPI CARDS ── */}
            <div className="kpi-grid" style={{ gap: '16px', marginBottom: '24px' }}>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.voters}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>{stats.voters ?? 0}</div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>कुल पंजीकृत मतदाता</div>
                </div>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.panna}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>{stats.pannaPramukhs ?? 0}</div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>सक्रिय पन्ना प्रमुख</div>
                </div>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.tasks}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>{stats.tasks ?? 0}</div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>सफलतापूर्वक पूर्ण</div>
                </div>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.sentiment}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>
                        {Math.round(((sentiment.support || 0) / (stats.voters || 1)) * 100)}% +
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>समर्थक वोटर</div>
                </div>
            </div>

            {/* ── 4. BOOTH READINESS BANNER ── */}
            <div style={{ background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)', borderRadius: '20px', padding: '22px', marginBottom: '24px', color: 'white' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>⚡ बूथ चुनावी तैयारी (Booth Readiness)</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                            <div style={{ fontSize: '48px', fontWeight: '900', color: readiness.score === null ? '#94A3B8' : readiness.score >= 70 ? '#10B981' : readiness.score >= 40 ? '#F59E0B' : '#EF4444', lineHeight: 1 }}>
                                {readiness.score !== null ? `${readiness.score}%` : '—'}
                            </div>
                            <div style={{ fontSize: '13px', color: '#94A3B8' }}>
                                {(readiness.score ?? 0) >= 70 ? '🟢 ऑन ट्रैक' : (readiness.score ?? 0) >= 40 ? '🟡 ध्यान दें' : '🔴 कमजोर स्थिति'}
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: '10px', flex: 1, minWidth: '240px' }}>
                        {readinessComponents.map((c: any, i: number) => (
                            <div key={i} style={{ background: 'rgba(255,255,255,0.07)', borderRadius: '12px', padding: '10px 12px' }}>
                                <div style={{ fontSize: '11px', color: '#94A3B8', marginBottom: '4px' }}>{c.icon} {c.label}</div>
                                <div style={{ fontSize: '16px', fontWeight: '900', color: c.score === null ? '#475569' : c.score >= 70 ? '#10B981' : c.score >= 40 ? '#F59E0B' : '#EF4444' }}>
                                    {c.score !== null ? `${c.score}%` : 'लंबित'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* ── 5. TODAY'S SNAPSHOT (SCOPED TO BOOTH) ── */}
            <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>📅 आज की स्थिति (Today's Snapshot)</div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(5, 1fr)', gap: '12px' }}>
                    {[
                        { label: 'आज के कार्यक्रम', value: safeData.todayEventsCount ?? 0, icon: '🎯', color: '#2563EB', link: '/events' },
                        { label: 'बूथ में Visits', value: safeData.todayVisits ?? 0, icon: '🚪', color: '#10B981', link: `/households?booth=${booth.number}` },
                        { label: 'सक्रिय पन्ना प्रमुख', value: stats.pannaPramukhs ?? 0, icon: '👥', color: '#8B5CF6', link: '/workers' },
                        { label: 'पेंडिंग कार्य', value: safeData.pendingTasksCount ?? 0, icon: '📋', color: '#F59E0B', link: '/tasks' },
                        { label: 'Revisit Required', value: householdStats.revisit ?? 0, icon: '🔄', color: '#EF4444', link: `/households?booth=${booth.number}` },
                    ].map((item, i) => (
                        <Link key={i} href={item.link} style={{ textDecoration: 'none' }}>
                            <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '14px', textAlign: 'center', transition: 'all 0.2s', cursor: 'pointer' }}>
                                <div style={{ fontSize: '20px', marginBottom: '4px' }}>{item.icon}</div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: item.color }}>{item.value}</div>
                                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>{item.label}</div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* ── 6. HOUSEHOLD COVERAGE FOR THIS BOOTH ── */}
            <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '22px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Home size={18} color="#2563EB" /> बूथ हाउसहोल्ड / डोर-टू-डोर कवरेज
                    </h3>
                    <Link href={`/households?booth=${booth.number}`} style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        हाउसहोल्ड सूची <ChevronRight size={14} />
                    </Link>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: '10px', marginBottom: '14px' }}>
                    {[
                        { label: 'कुल Households', value: householdStats.total, color: '#1E293B' },
                        { label: 'Visit हुए', value: householdStats.visited, color: '#10B981' },
                        { label: 'Pending', value: householdStats.pending, color: '#F59E0B' },
                        { label: 'Revisit Required', value: householdStats.revisit, color: '#EF4444' },
                    ].map((item, i) => (
                        <div key={i} style={{ background: '#F8FAFC', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
                            <div style={{ fontSize: '22px', fontWeight: '900', color: item.color }}>{item.value}</div>
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>{item.label}</div>
                        </div>
                    ))}
                </div>
                {householdStats.total > 0 && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>कवरेज प्रोग्रेस</span>
                            <span style={{ fontSize: '12px', fontWeight: '900', color: '#10B981' }}>{Math.round((householdStats.visited / householdStats.total) * 100)}%</span>
                        </div>
                        <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, Math.round((householdStats.visited / householdStats.total) * 100))}%`, height: '100%', background: '#10B981', borderRadius: '10px' }}></div>
                        </div>
                    </div>
                )}
            </div>

            {/* ── 7. MAP SNAPSHOT ── */}
            <div style={{ background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '1px solid #BFDBFE', borderRadius: '18px', padding: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '46px', height: '46px', background: '#2563EB', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <MapPin size={22} color="white" />
                    </div>
                    <div>
                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#1E3A8A' }}>बूथ #{booth.number} का फील्ड मैप</div>
                        <div style={{ fontSize: '12px', color: '#3B82F6', fontWeight: '600' }}>हाउसहोल्ड लोकेशन्स व विज़िट स्टेटस नक्शे पर देखें</div>
                    </div>
                </div>
                <Link href={`/households/map?booth=${booth.number}`} style={{ background: '#2563EB', color: 'white', padding: '10px 18px', borderRadius: '10px', fontWeight: '800', fontSize: '13px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    नक्शा खोलें <ChevronRight size={15} />
                </Link>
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

            {/* ── 10. ANALYTICS (Caste, Age, Sentiment, Historical) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 0.8fr', gap: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Caste */}
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <PieChart size={18} color="#2563EB" /> {t.caste}
                            </h3>
                            <span style={{ fontSize: '11px', fontWeight: '800', background: '#EFF6FF', color: '#2563EB', padding: '4px 10px', borderRadius: '8px' }}>
                                कुल {casteList.length} जातियां · {stats.voters || 0} मतदाता
                            </span>
                        </div>

                        {/* Category Badges / Chips */}
                        {categoryList.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px', padding: '10px', background: '#F8FAFC', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                {categoryList.map((cat: any, idx: number) => (
                                    <div key={idx} style={{ background: 'white', border: '1px solid #CBD5E1', borderRadius: '8px', padding: '4px 8px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span style={{ fontWeight: '700', color: '#334155' }}>{cat.label}</span>
                                        <span style={{ fontWeight: '900', color: '#2563EB' }}>{cat.count} ({cat.percent}%)</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.2fr 0.8fr', gap: '20px' }}>
                            <div>
                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', marginBottom: '10px' }}>जातिवार वास्तविक मतदाता (Live Data)</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '340px', overflowY: 'auto', paddingRight: '6px' }}>
                                    {casteList.slice(0, 15).map((c: any, i: number) => {
                                        const pct = c.percent || (stats.voters > 0 ? Math.round((c.count / stats.voters) * 100) : 0);
                                        return (
                                            <div key={i}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                                                    <span style={{ fontWeight: '700', color: '#0F172A' }}>{c.name}</span>
                                                    <span style={{ fontWeight: '800', color: '#1E293B' }}>{c.count} <span style={{ fontSize: '10px', color: '#64748B' }}>({pct}%)</span></span>
                                                </div>
                                                <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '10px', overflow: 'hidden' }}>
                                                    <div style={{ width: `${Math.min(100, pct)}%`, height: '100%', background: '#2563EB', borderRadius: '10px' }}></div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {casteList.length === 0 && (
                                        <div style={{ color: '#94A3B8', fontSize: '12px', padding: '16px 0' }}>डेटा संकलित हो रहा है</div>
                                    )}
                                </div>
                            </div>
                            <div>
                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', marginBottom: '10px' }}>विधानसभा मानक / Target</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
                                    {adminCaste.map((c: any, i: number) => (
                                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', background: '#F8FAFC', borderRadius: '8px' }}>
                                            <span style={{ fontSize: '12px', fontWeight: '700', color: '#334155' }}>{c.name}</span>
                                            <span style={{ fontSize: '12px', fontWeight: '900', color: '#2563EB' }}>{c.percent}%</span>
                                        </div>
                                    ))}
                                    {adminCaste.length === 0 && <div style={{ color: '#94A3B8', fontSize: '12px', padding: '16px 0' }}>विधानसभा स्तर से डेटा सेट करें</div>}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Historical Results (Form 20) */}
                    <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                            <h3 style={{ fontSize: '16px', fontWeight: '800', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <BarChart3 size={18} color="#1E293B" /> {t.historical}
                            </h3>
                            <span style={{ fontSize: '11px', fontWeight: '800', background: '#F1F5F9', color: '#475569', padding: '4px 10px', borderRadius: '8px' }}>
                                2022 चुनाव परिणाम
                            </span>
                        </div>

                        {/* Winner Banner if available */}
                        {winnerInfo && (
                            <div style={{ background: 'linear-gradient(135deg, #F0FDF4 0%, #DCFCE7 100%)', border: '1px solid #BBF7D0', borderRadius: '12px', padding: '12px 14px', marginBottom: '14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                                    <div>
                                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase' }}>🏆 2022 चुनाव विजेता (Winner)</div>
                                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#14532D', marginTop: '2px' }}>
                                            {winnerInfo.winnerCandidate || 'विजेता'} <span style={{ fontSize: '13px', fontWeight: '700', color: '#15803D' }}>({winnerInfo.winnerParty})</span>
                                        </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '11px', color: '#166534', fontWeight: '700' }}>जीत का अंतर</div>
                                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#14532D' }}>
                                            +{Number(winnerInfo.marginVotes || 0).toLocaleString('hi-IN')} <span style={{ fontSize: '11px' }}>वोट ({winnerInfo.marginPercent || 0}%)</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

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
                                {historicalParties.map((h: any, i: number) => (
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
                                {historicalParties.length === 0 && (
                                    <tr>
                                        <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                                            इस बूथ का फॉर्म-20 चुनाव परिणाम अभी उपलब्ध नहीं है
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    {/* Sentiment Card */}
                    <div className="card" style={{ background: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)', color: 'white' }}>
                        <h3 style={{ color: 'white', marginBottom: '18px', fontSize: '16px' }}>{t.sentiment}</h3>
                        <div style={{ display: 'grid', gap: '12px' }}>
                            <div style={{ padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                                <div style={{ fontSize: '11px', opacity: 0.8 }}>पार्टी समर्थक</div>
                                <div style={{ fontSize: '20px', fontWeight: '900' }}>{sentiment.support ?? 0}</div>
                            </div>
                            <div style={{ padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                                <div style={{ fontSize: '11px', opacity: 0.8 }}>सामान्य (Neutral)</div>
                                <div style={{ fontSize: '20px', fontWeight: '900' }}>{sentiment.neutral ?? 0}</div>
                            </div>
                            <div style={{ padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                                <div style={{ fontSize: '11px', opacity: 0.8 }}>विरोध / अन्य</div>
                                <div style={{ fontSize: '20px', fontWeight: '900' }}>{sentiment.oppose ?? 0}</div>
                            </div>
                        </div>
                    </div>

                    {/* Age Card */}
                    <div className="card">
                        <h3 style={{ marginBottom: '16px', fontSize: '16px' }}><Users size={16} /> {t.age}</h3>
                        <div style={{ display: 'grid', gap: '10px' }}>
                            {ageList.map((a: any, i: number) => (
                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '12px', fontWeight: '600' }}>{a.range}</span>
                                    <span style={{ fontWeight: '800', fontSize: '13px' }}>{a.count}</span>
                                </div>
                            ))}
                            {ageList.length === 0 && (
                                <div style={{ color: '#94A3B8', fontSize: '12px' }}>आयु डेटा संकलित हो रहा है</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
