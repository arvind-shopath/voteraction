import React from 'react';
import { getAdminStats, getAssemblies } from '@/app/actions/admin';
import { getDeveloperMode } from '@/app/actions/system';
import {
    Tent, Users, Globe, ArrowRight, AlertTriangle,
    ListTodo, Clock, ShieldCheck, Flag, Star,
    Vote, Zap, Settings, Database, Activity,
    ShieldAlert, HardDrive, RefreshCw, Terminal,
    MapPin, Server, Cpu, HeartPulse
} from 'lucide-react';
import Link from 'next/link';
import { auth } from '@/auth';
import { cookies } from 'next/headers';
import SyncAppsButton from '@/components/SyncAppsButton';
import CleanCacheButton from '@/components/CleanCacheButton';
import DeveloperModeToggle from '@/components/DeveloperModeToggle';

export default async function AdminDashboard() {
    const session = await auth();
    const cookieStore = await cookies();
    const effectiveRole = cookieStore.get('effectiveRole')?.value || (session?.user as any)?.role;

    const isSuperAdmin = effectiveRole === 'SUPERADMIN';
    const stats = await getAdminStats();
    const assemblies = await getAssemblies();
    const developerMode = await getDeveloperMode();

    return (
        <div style={{ paddingBottom: '40px', width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
            <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <h1 style={{ fontSize: 'clamp(22px, 5vw, 32px)', fontWeight: '900', color: '#0F172A', letterSpacing: '-0.5px', margin: 0 }}>
                    सुपर एडमिन <span style={{ color: '#2563EB' }}>कंट्रोल पैनल</span>
                </h1>
                <p style={{ color: '#64748B', margin: 0, fontSize: '14px' }}>केंद्रीय एप्लीकेशन डैशबोर्ड और सिस्टम ओवरव्यू</p>
            </div>

            {/* UPGRADED KPI STATS - FOCUSED DATA */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
                gap: '14px',
                marginBottom: '24px'
            }}>
                {[
                    { label: 'कुल विधानसभाएँ', value: stats.totalAssemblies, icon: Tent, color: '#3B82F6', bg: '#EFF6FF', desc: 'Active Constituencies' },
                    { label: 'सक्रिय कैंडिडेट्स', value: (stats as any).totalCandidates || 0, icon: Star, color: '#EC4899', bg: '#FDF2F8', desc: 'Campaign Leads' },
                    { label: 'सर्वर स्टेटस', value: 'Online', icon: Server, color: '#10B981', bg: '#ECFDF5', desc: 'Main API Cluster' },
                    { label: 'डेटाबेस हेल्थ', value: 'Healthy', icon: HeartPulse, color: '#8B5CF6', bg: '#F5F3FF', desc: 'Backup Auto-Sync' }
                ].map((kpi, i) => (
                    <div key={i} style={{
                        background: 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        padding: '18px',
                        borderRadius: '20px',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.8)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        position: 'relative',
                        overflow: 'hidden',
                        minWidth: 0
                    }}>
                        <div style={{
                            width: '48px',
                            height: '48px',
                            flexShrink: 0,
                            background: kpi.bg,
                            borderRadius: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: kpi.color
                        }}>
                            <kpi.icon size={24} />
                        </div>
                        <div style={{ minWidth: 0, overflow: 'hidden' }}>
                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{kpi.label}</div>
                            <div style={{ fontSize: '22px', fontWeight: '900', color: '#1E293B', marginTop: '2px' }}>{kpi.value}</div>
                            <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{kpi.desc}</div>
                        </div>
                    </div>
                ))}
            </div>

            {/* 🔥 LIVE INTERVENTION & LEADS QUICK ACTIONS */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                gap: '14px',
                marginBottom: '32px'
            }}>
                <Link
                    href="/admin/leads"
                    style={{
                        textDecoration: 'none',
                        background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                        borderRadius: '20px',
                        padding: '20px',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 8px 20px -4px rgba(37, 99, 235, 0.35)',
                        transition: 'transform 0.2s'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Users size={24} color="white" />
                        </div>
                        <div>
                            <div style={{ fontSize: '16px', fontWeight: '950' }}>वेबसाइट लीड्स व संपर्क</div>
                            <div style={{ fontSize: '12px', opacity: 0.85, marginTop: '2px' }}>नए डेमो अनुरोध व पूछताछ देखें व कॉल करें</div>
                        </div>
                    </div>
                    <ArrowRight size={20} />
                </Link>

                <Link
                    href="/admin/ai-chats"
                    style={{
                        textDecoration: 'none',
                        background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                        borderRadius: '20px',
                        padding: '20px',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 8px 20px -4px rgba(124, 58, 237, 0.35)',
                        transition: 'transform 0.2s'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'rgba(255, 255, 255, 0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Zap size={24} color="white" />
                        </div>
                        <div>
                            <div style={{ fontSize: '16px', fontWeight: '950' }}>एआई चैट व लाइव इंटरवेंशन</div>
                            <div style={{ fontSize: '12px', opacity: 0.85, marginTop: '2px' }}>यूजर चैट्स देखें और खुद रिप्लाई करके इंटरवीन करें</div>
                        </div>
                    </div>
                    <ArrowRight size={20} />
                </Link>
            </div>

            {/* INFORMATION SECTION: ASSEMBLY OVERVIEW */}
            <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                    <div style={{ width: '4px', height: '20px', background: '#2563EB', borderRadius: '4px' }}></div>
                    <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', margin: 0 }}>विधानसभाओं का सारांश (Constituency Overview)</h2>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
                    {assemblies.map((assembly, i) => {
                        // Correct Candidate detection (Both Direct and Shared)
                        const directCandidates = assembly.users.filter((u: any) => u.role === 'CANDIDATE');
                        const sharedCandidates = assembly.sharedAssignments?.map((sa: any) => sa.user).filter((u: any) => u.role === 'CANDIDATE') || [];

                        const allCandidates = Array.from(new Map([...directCandidates, ...sharedCandidates].map(c => [c.id, c])).values());

                        return (
                            <div key={i} style={{
                                background: 'rgba(255, 255, 255, 0.85)',
                                backdropFilter: 'blur(12px)',
                                borderRadius: '20px',
                                padding: '20px 16px',
                                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                                boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                                minWidth: 0
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px', gap: '10px' }}>
                                    <div style={{ minWidth: 0 }}>
                                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563EB', textTransform: 'uppercase' }}>AC No. {assembly.number}</div>
                                        <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: '2px 0', wordBreak: 'break-word' }}>{assembly.name}</h3>
                                        <div style={{ fontSize: '12px', color: '#64748B' }}>{assembly.district}, {assembly.state}</div>
                                    </div>
                                    <div style={{ width: '42px', height: '42px', flexShrink: 0, borderRadius: '12px', background: assembly.themeColor || '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                                        <Tent size={22} />
                                    </div>
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '800', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>नियुक्त किए गए कैंडिडेट्स</div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                        {allCandidates.length > 0 ? allCandidates.map((candidate: any) => (
                                            <div key={candidate.id} style={{
                                                background: 'rgba(255, 255, 255, 0.6)',
                                                borderRadius: '12px',
                                                padding: '10px 12px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '10px',
                                                border: '1px solid rgba(255, 255, 255, 0.8)',
                                                flex: '1 1 100%',
                                                minWidth: 0,
                                                maxWidth: '100%'
                                            }}>
                                                <div style={{ width: '32px', height: '32px', flexShrink: 0, borderRadius: '50%', background: '#E2E8F0', overflow: 'hidden', border: '2px solid white', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                                    {candidate?.image ? <img src={candidate.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Users size={14} color="#94A3B8" /></div>}
                                                </div>
                                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{candidate?.name || 'Unknown'}</div>
                                            </div>
                                        )) : (
                                            <div style={{ color: '#94A3B8', fontSize: '12px', fontStyle: 'italic' }}>कोई कैंडिडेट असाइन नहीं है</div>
                                        )}
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                    <div style={{ padding: '10px', background: 'rgba(255, 255, 255, 0.6)', border: '1px solid rgba(255, 255, 255, 0.8)', borderRadius: '10px', minWidth: 0 }}>
                                        <div style={{ fontSize: '10px', color: '#94A3B8', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>कुल मतदाता</div>
                                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{assembly._count.voters.toLocaleString()}</div>
                                    </div>
                                    <div style={{ padding: '10px', background: 'rgba(255, 255, 255, 0.6)', border: '1px solid rgba(255, 255, 255, 0.8)', borderRadius: '10px', minWidth: 0 }}>
                                        <div style={{ fontSize: '10px', color: '#94A3B8', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>कुल बूथ संख्या</div>
                                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{assembly._count.booths}</div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* SYSTEM MAINTENANCE SECTION */}
            {isSuperAdmin && (
                <div style={{
                    background: 'rgba(255, 255, 255, 0.75)',
                    backdropFilter: 'blur(16px)',
                    borderRadius: '20px',
                    padding: '20px 16px',
                    border: '1.5px solid rgba(255, 255, 255, 0.8)',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                    maxWidth: '100%'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px' }}>
                        <div style={{ padding: '6px', background: '#0F172A', borderRadius: '8px', color: 'white' }}>
                            <Settings size={18} />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '16px', fontWeight: '900', color: '#1E293B', margin: 0 }}>सिस्टम मेंटेनेंस & यूटिलिटीज</h2>
                            <p style={{ fontSize: '12px', color: '#64748B', margin: 0 }}>एडवांस सर्वर ऑपरेशंस और डेवलपर टूल्स</p>
                        </div>
                    </div>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                        gap: '14px'
                    }}>
                        <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '18px', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.8)', minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                <Terminal size={18} color="#2563EB" />
                                <span style={{ fontWeight: '800', fontSize: '13px', color: '#1E293B' }}>डेवलपर मोड (Developer Mode)</span>
                            </div>
                            <DeveloperModeToggle initialState={developerMode} />
                        </div>

                        <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '18px', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.8)', minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                                <HardDrive size={18} color="#EF4444" />
                                <span style={{ fontWeight: '800', fontSize: '13px', color: '#1E293B' }}>कैश क्लीनर (Clean Cache)</span>
                            </div>
                            <CleanCacheButton />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
