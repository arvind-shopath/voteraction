'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { TrendingUp, Users, Handshake, Crown, Medal, Home, MapPin, CheckCircle, AlertTriangle, Calendar, ChevronRight, Activity, Zap, Star } from 'lucide-react';
import { getPannaDashboardStats } from '@/app/actions/dashboard';
import { getWorkerPointsSum } from '@/app/actions/worker';
import { useSession } from '@/hooks/useSafeSession';
import AppLoadingScreen from '@/components/AppLoadingScreen';
import DigitalIdCard from '@/components/DigitalIdCard';
import BoothTransportCard from '@/components/BoothTransportCard';

interface PannaDashboardViewProps {
    userId: number;
    lang: string;
    assemblyId: number | null;
    isMobile: boolean;
    assemblyName?: string;
}

function getSafePannaFallback(assemblyId: number | null, assemblyName?: string) {
    return {
        worker: {
            id: 1,
            name: 'पन्ना प्रमुख',
            booth: { number: 1, name: 'बूथ 1' }
        },
        assembly: {
            id: assemblyId || 1,
            name: assemblyName || 'विधानसभा',
            themeColor: '#1E3A8A'
        },
        stats: {
            totalVoters: 0,
            completedTasks: 0,
            pendingTasks: 0,
            visitedHouseholds: 0
        },
        householdStats: { total: 0, visited: 0, pending: 0, revisit: 0 },
        todayEventsCount: 0,
        todayVisits: 0,
        pendingTasksCount: 0,
        upcomingEvents: [],
        analytics: {
            sentiment: { support: 0, neutral: 0, oppose: 0 },
            age: [],
            caste: []
        },
        electionReadiness: {
            score: 0,
            components: [
                { label: 'मतदाता संपर्क', weight: 40, score: 0, icon: '👥' },
                { label: 'हाउसहोल्ड विज़िट', weight: 40, score: 0, icon: '🏠' },
                { label: 'टास्क पूर्णता', weight: 20, score: 0, icon: '✅' },
            ]
        }
    };
}

export default function PannaDashboardView({ userId, lang, assemblyId, isMobile, assemblyName }: PannaDashboardViewProps) {
    const cacheKey = `va_panna_dashboard_${assemblyId || 'default'}`;

    // ⚡ INSTANT OFFLINE HYDRATION: Load from localStorage first (0ms load)
    const [data, setData] = useState<any>(() => {
        if (typeof window === 'undefined') return null;
        try {
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed) return parsed;
            }
        } catch (e) {}
        return null;
    });

    const [loading, setLoading] = useState(() => !data);
    const [error, setError] = useState<string | null>(null);
    const dataLoadedRef = React.useRef(false);

    useEffect(() => {
        dataLoadedRef.current = false;
        let isMounted = true;

        const fetchData = async () => {
            try {
                const res = await getPannaDashboardStats(userId, assemblyId || undefined);
                if (!isMounted) return;

                if (res) {
                    dataLoadedRef.current = true;
                    setData(res);
                    setError(null);
                    try {
                        localStorage.setItem(cacheKey, JSON.stringify(res));
                    } catch (e) {}
                } else if (!data) {
                    setData(getSafePannaFallback(assemblyId, assemblyName));
                }
            } catch (err) {
                console.warn('Panna dashboard background fetch:', err);
                if (!data && isMounted) {
                    setData(getSafePannaFallback(assemblyId, assemblyName));
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchData();

        const timeoutId = setTimeout(() => {
            if (isMounted && !dataLoadedRef.current && !data) {
                setData(getSafePannaFallback(assemblyId, assemblyName));
                setLoading(false);
            }
        }, 3000);

        return () => {
            isMounted = false;
            clearTimeout(timeoutId);
        };
    }, [userId, assemblyId, cacheKey, assemblyName]);

    if (loading && !data) return <AppLoadingScreen text="LOADING" />;

    const safeData = data || getSafePannaFallback(assemblyId, assemblyName);
    const boothNumber = safeData?.worker?.booth?.number ?? '1';
    const boothName = safeData?.worker?.booth?.name || 'बूथ 1';
    const readiness = safeData?.electionReadiness || { score: 0, components: [] };
    const readinessComponents = Array.isArray(readiness.components) ? readiness.components : [];
    const hhStats = safeData?.householdStats || { total: 0, visited: 0, pending: 0, revisit: 0 };
    const upcomingEvents = Array.isArray(safeData?.upcomingEvents) ? safeData.upcomingEvents : [];
    const casteList = Array.isArray(safeData?.analytics?.caste) ? safeData.analytics.caste : [];
    const sentiment = safeData?.analytics?.sentiment || { support: 0, neutral: 0, oppose: 0 };
    const stats = safeData?.stats || { totalVoters: 0, completedTasks: 0 };

    const t = {
        title: lang === 'hi' ? 'मेरा पन्ना (My Page)' : 'My Page',
        liveAnalysis: lang === 'hi' ? 'आपके पन्ना का लाइव विश्लेषण' : 'Live Analysis of Your Page',
        voters: lang === 'hi' ? 'मेरे मतदाता' : 'My Voters',
        tasks: lang === 'hi' ? 'पूर्ण कार्य' : 'Completed Tasks',
        pending: lang === 'hi' ? 'पेंडिंग कार्य' : 'Pending Tasks',
        coverage: lang === 'hi' ? 'कवरेज' : 'Coverage',
        sentiment: lang === 'hi' ? 'वोटर सेंटिमेंट' : 'Voter Sentiment',
        age: lang === 'hi' ? 'आयु वर्ग' : 'Age Groups',
        caste: lang === 'hi' ? 'जाति वितरण' : 'Caste Distribution',
    };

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
                number: Number(boothNumber) || 1,
                name: boothName || ''
            }
    } : {
        id: session?.user?.workerId || Number(userId) || 1,
        name: session?.user?.name || 'पन्ना प्रमुख',
        role: 'पन्ना प्रमुख',
        type: 'PANNA_PRAMUKH',
        mobile: session?.user?.mobile || '',
        image: session?.user?.image || null,
        booth: {
            number: Number(boothNumber) || 1,
            name: boothName || ''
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
                        {t.title} {boothNumber ? `— बूथ #${boothNumber}` : ''}
                    </h1>
                    <p style={{ color: '#64748B', fontWeight: '600', fontSize: '14px' }}>
                        📍 {assemblyName || safeData.assembly?.name || 'विधानसभा'} {boothName ? `· ${boothName}` : ''}
                    </p>
                </div>
            </div>

            {/* ── 3.5 BOOTH TRANSPORT ALLOCATION CARD ── */}
            <BoothTransportCard
                assemblyId={assemblyId || safeData.assembly?.id}
                boothNumber={boothNumber}
                isMobile={isMobile}
            />

            {/* ── 4. KPI STATS ── */}
            <div className="kpi-grid" style={{ gap: '16px', marginBottom: '24px' }}>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.voters}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>{stats.totalVoters ?? 0}</div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>असाइन किए गए कुल मतदाता</div>
                </div>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.tasks}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>{stats.completedTasks ?? 0}</div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>पूर्ण कार्य</div>
                </div>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.pending}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>{safeData.pendingTasksCount ?? 0}</div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>लंबित कार्य</div>
                </div>
                <div className="kpi-card" style={{ background: 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)', color: 'white', borderRadius: '18px', padding: '18px' }}>
                    <div className="kpi-label" style={{ color: 'rgba(255,255,255,0.85)', fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.sentiment}</div>
                    <div className="kpi-value" style={{ color: 'white', fontSize: '28px', fontWeight: '900', marginTop: '4px' }}>
                        {Math.round(((sentiment.support || 0) / (stats.totalVoters || 1)) * 100)}% +
                    </div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: '11px', marginTop: '2px' }}>समर्थक वोटर</div>
                </div>
            </div>

            {/* ── 5. READINESS SCORE ── */}
            {readinessComponents.length > 0 && (
                <div style={{ background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)', borderRadius: '20px', padding: '22px', marginBottom: '24px', color: 'white' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                        <div>
                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '6px' }}>⚡ पन्ना चुनावी तैयारी</div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
                                <div style={{ fontSize: '48px', fontWeight: '900', color: readiness.score === null ? '#94A3B8' : readiness.score >= 70 ? '#10B981' : readiness.score >= 40 ? '#F59E0B' : '#EF4444', lineHeight: 1 }}>
                                    {readiness.score !== null ? `${readiness.score}%` : '—'}
                                </div>
                                <div style={{ fontSize: '13px', color: '#94A3B8' }}>
                                    {(readiness.score ?? 0) >= 70 ? '🟢 ऑन ट्रैक' : (readiness.score ?? 0) >= 40 ? '🟡 ध्यान दें' : '🔴 कमजोर स्थिति'}
                                </div>
                            </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)', gap: '10px', flex: 1, minWidth: '240px' }}>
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
            )}

            {/* ── 6. TODAY'S SNAPSHOT ── */}
            <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '13px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>📅 आज की स्थिति (Today's Snapshot)</div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)', gap: '12px' }}>
                    {[
                        { label: 'आज के कार्यक्रम', value: safeData?.todayEventsCount ?? 0, icon: '🎯', color: '#2563EB', link: '/events' },
                        { label: 'आज मेरे Visits', value: safeData?.todayVisits ?? 0, icon: '🚪', color: '#10B981', link: '/households' },
                        { label: 'पेंडिंग कार्य', value: safeData?.pendingTasksCount ?? 0, icon: '📋', color: '#F59E0B', link: '/worker/tasks' },
                        { label: 'Revisit Required', value: hhStats?.revisit ?? 0, icon: '🔄', color: '#EF4444', link: '/households' },
                    ].map((item, i) => (
                        <Link key={i} href={item.link} style={{ textDecoration: 'none' }}>
                            <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '14px', textAlign: 'center', cursor: 'pointer' }}>
                                <div style={{ fontSize: '20px', marginBottom: '4px' }}>{item.icon}</div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: item.color }}>{item.value}</div>
                                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>{item.label}</div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>

            {/* ── 7. HOUSEHOLD COVERAGE FOR MY PANNA ── */}
            <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '22px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Home size={18} color="#2563EB" /> मेरे पन्ने के हाउसहोल्ड कवरेज
                    </h3>
                    <Link href="/households" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        हाउसहोल्ड विज़िट दर्ज करें <ChevronRight size={14} />
                    </Link>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: '10px', marginBottom: '14px' }}>
                    {[
                        { label: 'कुल परिवार', value: hhStats.total, color: '#1E293B' },
                        { label: 'विज़िट हुए', value: hhStats.visited, color: '#10B981' },
                        { label: 'पेंडिंग', value: hhStats.pending, color: '#F59E0B' },
                        { label: 'Revisit Required', value: hhStats.revisit, color: '#EF4444' },
                    ].map((item, i) => (
                        <div key={i} style={{ background: '#F8FAFC', borderRadius: '12px', padding: '12px', textAlign: 'center' }}>
                            <div style={{ fontSize: '22px', fontWeight: '900', color: item.color }}>{item.value}</div>
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>{item.label}</div>
                        </div>
                    ))}
                </div>
                {hhStats.total > 0 && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>कवरेज प्रोग्रेस</span>
                            <span style={{ fontSize: '12px', fontWeight: '900', color: '#10B981' }}>{Math.round((hhStats.visited / hhStats.total) * 100)}%</span>
                        </div>
                        <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '10px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, Math.round((hhStats.visited / hhStats.total) * 100))}%`, height: '100%', background: '#10B981', borderRadius: '10px' }}></div>
                        </div>
                    </div>
                )}
            </div>

            {/* ── 8. MAP SNAPSHOT ── */}
            <div style={{ background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)', border: '1px solid #BFDBFE', borderRadius: '18px', padding: '18px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '46px', height: '46px', background: '#2563EB', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <MapPin size={22} color="white" />
                    </div>
                    <div>
                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#1E3A8A' }}>फील्ड मैप (Field Map)</div>
                        <div style={{ fontSize: '12px', color: '#3B82F6', fontWeight: '600' }}>अपने क्षेत्र के परिवारों की लोकेशन व विज़िट स्थिति देखें</div>
                    </div>
                </div>
                <Link href="/households/map" style={{ background: '#2563EB', color: 'white', padding: '10px 18px', borderRadius: '10px', fontWeight: '800', fontSize: '13px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    नक्शा खोलें <ChevronRight size={15} />
                </Link>
            </div>

            {/* ── 9. UPCOMING EVENTS & MY TASKS ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                {/* Events */}
                <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A' }}>📅 आगामी कार्यक्रम</h3>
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

                {/* My Tasks */}
                <div style={{ background: 'white', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                        <h3 style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A' }}>📋 मेरे कार्य (My Tasks)</h3>
                        <Link href="/worker/tasks" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none' }}>सभी देखें →</Link>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', marginBottom: '12px' }}>
                        <div style={{ background: '#FFFBEB', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', fontWeight: '900', color: '#D97706' }}>{safeData?.pendingTasksCount ?? 0}</div>
                            <div style={{ fontSize: '11px', color: '#92400E', fontWeight: '800' }}>🟡 Pending</div>
                        </div>
                        <div style={{ background: '#F0FDF4', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                            <div style={{ fontSize: '24px', fontWeight: '900', color: '#16A34A' }}>{stats.completedTasks ?? 0}</div>
                            <div style={{ fontSize: '11px', color: '#166534', fontWeight: '800' }}>🟢 Completed</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── 10. ANALYTICS (Sentiment, Caste on My Page) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '24px' }}>
                {/* Sentiment */}
                <div className="card" style={{ background: 'linear-gradient(135deg, #2563EB 0%, #1E3A8A 100%)', color: 'white' }}>
                    <h3 style={{ color: 'white', marginBottom: '18px', fontSize: '16px' }}>{t.sentiment}</h3>
                    <div style={{ display: 'grid', gap: '12px' }}>
                        <div style={{ padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                            <div style={{ fontSize: '11px', opacity: 0.8 }}>समर्थक (Support)</div>
                            <div style={{ fontSize: '20px', fontWeight: '900' }}>{sentiment.support ?? 0}</div>
                        </div>
                        <div style={{ padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                            <div style={{ fontSize: '11px', opacity: 0.8 }}>सामान्य (Neutral)</div>
                            <div style={{ fontSize: '20px', fontWeight: '900' }}>{sentiment.neutral ?? 0}</div>
                        </div>
                        <div style={{ padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '10px' }}>
                            <div style={{ fontSize: '11px', opacity: 0.8 }}>विरोध / अन्य (Oppose)</div>
                            <div style={{ fontSize: '20px', fontWeight: '900' }}>{sentiment.oppose ?? 0}</div>
                        </div>
                    </div>
                </div>

                {/* Caste */}
                <div className="card">
                    <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Users size={18} color="#2563EB" /> {t.caste}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                        {casteList.slice(0, 5).map((c: any, i: number) => (
                            <div key={i}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                                    <span style={{ fontWeight: '700' }}>{c.name}</span>
                                    <span style={{ fontWeight: '800' }}>{c.count}</span>
                                </div>
                                <div style={{ height: '6px', background: '#F1F5F9', borderRadius: '10px', overflow: 'hidden' }}>
                                    <div style={{ width: `${(c.count / (stats.totalVoters || 1)) * 100}%`, height: '100%', background: '#2563EB', borderRadius: '10px' }}></div>
                                </div>
                            </div>
                        ))}
                        {casteList.length === 0 && (
                            <div style={{ color: '#94A3B8', fontSize: '12px' }}>जाति विवरण संकलित हो रहा है</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function PointsKPICard({ workerId, isMobile }: { workerId: number; isMobile: boolean }) {
    const [points, setPoints] = useState<number | null>(null);

    useEffect(() => {
        getWorkerPointsSum(workerId, { type: 'LIFETIME' })
            .then(res => setPoints(res.points))
            .catch(err => console.error("Error fetching points:", err));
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
                {points !== null ? points : '...'} <span style={{ fontSize: '13px', fontWeight: '700', color: '#92400E' }}>अंक</span>
            </div>
        </div>
    );
}
