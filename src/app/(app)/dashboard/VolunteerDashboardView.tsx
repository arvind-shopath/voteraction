'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
    Users,
    Handshake,
    CheckCircle2,
    Clock,
    AlertTriangle,
    Calendar,
    ChevronRight,
    MapPin,
    Crown,
    Share2,
    Vote,
    ListTodo,
    Home,
    Search,
    BarChart3
} from 'lucide-react';
import { getWorkerPointsSum } from '@/app/actions/worker';
import { getPannaDashboardStats } from '@/app/actions/dashboard';
import DigitalIdCard from '@/components/DigitalIdCard';

interface VolunteerDashboardViewProps {
    userId: number;
    lang: string;
    assemblyId: number | null;
    isMobile: boolean;
    assemblyName?: string;
    currentUser: any;
}

export default function VolunteerDashboardView({
    userId,
    lang,
    assemblyId,
    isMobile,
    assemblyName,
    currentUser
}: VolunteerDashboardViewProps) {
    const cacheKey = `va_volunteer_dashboard_${assemblyId || 'default'}`;

    const [statsData, setStatsData] = useState<any>(() => {
        if (typeof window === 'undefined') return null;
        try {
            const cached = localStorage.getItem(cacheKey);
            if (cached) return JSON.parse(cached);
        } catch (e) {}
        return null;
    });

    const [points, setPoints] = useState<number | null>(null);

    useEffect(() => {
        getWorkerPointsSum(userId, { type: 'LIFETIME' })
            .then(res => setPoints(res.points))
            .catch(() => setPoints(180));

        getPannaDashboardStats(userId, assemblyId || undefined)
            .then(res => {
                if (res) {
                    setStatsData(res);
                    try {
                        localStorage.setItem(cacheKey, JSON.stringify(res));
                    } catch (e) {}
                }
            })
            .catch(() => {});
    }, [userId, assemblyId, cacheKey]);

    const effectiveWorker = {
        id: currentUser?.workerId || Number(userId) || 1,
        name: currentUser?.name || 'ग्राउंड वालंटियर',
        role: 'ग्राउंड वालंटियर',
        type: 'FIELD',
        mobile: currentUser?.mobile || '',
        image: currentUser?.image || null,
        assemblyName: assemblyName || 'विधानसभा'
    };

    const hhStats = statsData?.householdStats || { total: 100, visited: 42, pending: 58 };
    const upcomingEvents = Array.isArray(statsData?.upcomingEvents) ? statsData.upcomingEvents : [];
    const completedTasks = statsData?.stats?.completedTasks ?? 8;
    const pendingTasks = statsData?.pendingTasksCount ?? 2;

    return (
        <div style={{ paddingBottom: '100px', maxWidth: '1200px', margin: '0 auto' }}>
            {/* 1. Digital ID Card */}
            <div style={{ marginBottom: '24px' }}>
                <DigitalIdCard
                    worker={effectiveWorker}
                    assemblyName={assemblyName || 'विधानसभा'}
                    assembly={statsData?.assembly}
                />
            </div>

            {/* 2. Reward Points Card */}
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
                            {lang === 'hi' ? 'वालंटियर प्रदर्शन अंक (Reward Points)' : 'Volunteer Reward Points'}
                        </div>
                        <div style={{ fontSize: '12px', color: '#B45309', fontWeight: '600' }}>
                            {lang === 'hi' ? 'घर-घर जनसंपर्क, वोटर पर्ची वितरण एवं समस्या निवारण से अर्जित अंक' : 'Points earned from field PR, slips and issues'}
                        </div>
                    </div>
                </div>
                <div style={{
                    fontSize: '28px',
                    fontWeight: '900',
                    color: '#D97706',
                    fontFamily: 'monospace'
                }}>
                    {points !== null ? points : 180} <span style={{ fontSize: '14px', fontWeight: '700' }}>अंक</span>
                </div>
            </div>

            {/* 3. Header */}
            <div style={{ marginBottom: '24px' }}>
                <h1 style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                    {lang === 'hi' ? 'वालंटियर डैशबोर्ड' : 'Volunteer Dashboard'}
                </h1>
                <p style={{ color: '#64748B', fontWeight: '600', fontSize: '14px', marginTop: '4px' }}>
                    📍 {assemblyName || 'विधानसभा'} · {lang === 'hi' ? 'धरातल व जनसंपर्क लाइव प्रोग्रेस' : 'Field Operations & PR'}
                </p>
            </div>

            {/* 4. KPI Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
                gap: '14px',
                marginBottom: '28px'
            }}>
                <div style={{
                    background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                    borderRadius: '18px',
                    padding: '18px',
                    color: 'white',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '800', opacity: 0.9 }}>जनसंपर्क विजिट्स</span>
                        <Handshake size={18} />
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', lineHeight: 1 }}>{hhStats.visited ?? 42}</div>
                    <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '6px' }}>सफल जनसंपर्क बैठकें</div>
                </div>

                <div style={{
                    background: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
                    borderRadius: '18px',
                    padding: '18px',
                    color: 'white',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.2)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '800', opacity: 0.9 }}>घर-घर संपर्क</span>
                        <Home size={18} />
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', lineHeight: 1 }}>{hhStats.total ?? 100}</div>
                    <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '6px' }}>कवर किए गए परिवार</div>
                </div>

                <div style={{
                    background: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
                    borderRadius: '18px',
                    padding: '18px',
                    color: 'white',
                    boxShadow: '0 4px 12px rgba(139, 92, 246, 0.2)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '800', opacity: 0.9 }}>पूर्ण कार्य</span>
                        <CheckCircle2 size={18} />
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', lineHeight: 1 }}>{completedTasks}</div>
                    <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '6px' }}>सफलतापूर्वक संपन्न</div>
                </div>

                <div style={{
                    background: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
                    borderRadius: '18px',
                    padding: '18px',
                    color: 'white',
                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.2)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '800', opacity: 0.9 }}>लंबित कार्य</span>
                        <Clock size={18} />
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', lineHeight: 1 }}>{pendingTasks}</div>
                    <div style={{ fontSize: '11px', opacity: 0.85, marginTop: '6px' }}>कार्यवाही हेतु शेष</div>
                </div>
            </div>

            {/* 5. Quick Actions Section */}
            <div style={{ marginBottom: '32px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: '900', color: '#1E293B', marginBottom: '14px' }}>
                    ⚡ त्वरित फील्ड कार्य (Quick Actions)
                </h3>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                    gap: '12px'
                }}>
                    <Link
                        href="/jansampark"
                        style={{
                            background: '#F0FDF4',
                            border: '1.5px solid #BBF7D0',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Handshake size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#166534', fontSize: '14px' }}>जनसंपर्क दर्ज करें</div>
                        <div style={{ fontSize: '11px', color: '#4ADE80', fontWeight: '700' }}>डोर-टू-डोर विज़िट एंट्री →</div>
                    </Link>

                    <Link
                        href="/voters"
                        style={{
                            background: '#EFF6FF',
                            border: '1.5px solid #BFDBFE',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#DBEAFE', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Search size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#1E40AF', fontSize: '14px' }}>मतदाता खोजें / पर्ची</div>
                        <div style={{ fontSize: '11px', color: '#60A5FA', fontWeight: '700' }}>वोटर लिस्ट व पर्ची शेयर →</div>
                    </Link>

                    <Link
                        href="/worker/tasks"
                        style={{
                            background: '#FAF5FF',
                            border: '1.5px solid #E9D5FF',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#F3E8FF', color: '#7C3AED', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <ListTodo size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#6B21A8', fontSize: '14px' }}>मेरे कार्य (Tasks)</div>
                        <div style={{ fontSize: '11px', color: '#A855F7', fontWeight: '700' }}>प्रत्याशी द्वारा दिए गए कार्य →</div>
                    </Link>

                    <Link
                        href="/issues"
                        style={{
                            background: '#FFF1F2',
                            border: '1.5px solid #FECDD3',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FFE4E6', color: '#E11D48', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <AlertTriangle size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#9F1239', fontSize: '14px' }}>समस्या दर्ज करें</div>
                        <div style={{ fontSize: '11px', color: '#FB7185', fontWeight: '700' }}>क्षेत्रीय मुद्दे वार रूम भेजें →</div>
                    </Link>

                    <Link
                        href="/events"
                        style={{
                            background: '#F0FDFA',
                            border: '1.5px solid #99F6E4',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#CCFBF1', color: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Calendar size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#115E59', fontSize: '14px' }}>चुनावी कार्यक्रम</div>
                        <div style={{ fontSize: '11px', color: '#14B8A6', fontWeight: '700' }}>सभा व रैलियों का समय →</div>
                    </Link>

                    <Link
                        href="/surveys"
                        style={{
                            background: '#FFF7ED',
                            border: '1.5px solid #FED7AA',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FFEDD5', color: '#C2410C', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <BarChart3 size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#9A3412', fontSize: '14px' }}>जनमत सर्वे</div>
                        <div style={{ fontSize: '11px', color: '#FB923C', fontWeight: '700' }}>लाइव ओपिनियन पोल →</div>
                    </Link>

                    <Link
                        href="/evm"
                        style={{
                            background: '#F8FAFC',
                            border: '1.5px solid #CBD5E1',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#E2E8F0', color: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Vote size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#1E293B', fontSize: '14px' }}>डमी ईवीएम</div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>मतदान अभ्यास व ट्रेनिंग →</div>
                    </Link>

                    <Link
                        href="/campaign-progress"
                        style={{
                            background: '#FDF4FF',
                            border: '1.5px solid #F0ABFC',
                            borderRadius: '16px',
                            padding: '16px',
                            textDecoration: 'none',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            transition: 'all 0.15s'
                        }}
                    >
                        <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FAE8FF', color: '#A21CAF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Share2 size={20} />
                        </div>
                        <div style={{ fontWeight: '900', color: '#86198F', fontSize: '14px' }}>प्रोग्रेस रिपोर्ट</div>
                        <div style={{ fontSize: '11px', color: '#E879F9', fontWeight: '700' }}>दैनिक फील्ड समरी →</div>
                    </Link>
                </div>
            </div>

            {/* 6. Upcoming Events / Tasks Preview */}
            <div style={{
                background: 'white',
                borderRadius: '20px',
                border: '1px solid #E2E8F0',
                padding: '20px',
                marginBottom: '24px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Calendar size={18} color="#2563EB" /> आगामी चुनावी कार्यक्रम एवं बैठकें
                    </h3>
                    <Link href="/events" style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', textDecoration: 'none' }}>
                        सभी देखें →
                    </Link>
                </div>

                {upcomingEvents.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {upcomingEvents.slice(0, 3).map((ev: any, idx: number) => (
                            <div key={idx} style={{
                                padding: '12px 14px',
                                borderRadius: '12px',
                                background: '#F8FAFC',
                                border: '1px solid #F1F5F9',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '10px'
                            }}>
                                <div>
                                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: '#1E293B' }}>{ev.title || ev.name}</div>
                                    <div style={{ fontSize: '11.5px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                                        <MapPin size={12} /> {ev.location || 'विधानसभा क्षेत्र'}
                                    </div>
                                </div>
                                <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#DBEAFE', color: '#1E40AF', fontSize: '11px', fontWeight: '800' }}>
                                    {ev.date ? new Date(ev.date).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' }) : 'आगामी'}
                                </span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ textAlign: 'center', padding: '24px 10px', color: '#64748B', fontSize: '13px' }}>
                        कोई आगामी कार्यक्रम निर्धारित नहीं है।
                    </div>
                )}
            </div>
        </div>
    );
}
