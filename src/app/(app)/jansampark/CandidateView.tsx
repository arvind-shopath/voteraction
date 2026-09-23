/**
 * 🛡️ [PROTECTED] CANDIDATE VIEW - JANSAMPARK
 * ⚠️ DO NOT MODIFY THIS FILE WITHOUT EXPLICIT USER CONSENT.
 * This is a stable, premium component isolated for Candidate/Manager roles.
 */
'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Navigation, Clock, ChevronRight, X, MapPin, Calendar, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { getJansamparkRoutes, createJansamparkRoute, updateJansamparkVisit, getJansamparkSupportStats, getVillageCoverageData } from '@/app/actions/jansampark';
import Portal from '@/components/Portal';
import ClayFilterCard from '@/components/common/ClayFilterCard';

/**
 * 👑 ULTRA PREMIUM CANDIDATE VIEW - JANSAMPARK
 * Designed for maximum impact and clear visualization of ground support.
 */
export default function CandidateJansamparkView({ assemblyId }: { assemblyId: number }) {
    const [routes, setRoutes] = useState<any[]>([]);
    const [stats, setStats] = useState<Record<string, any>>({});
    const [villageCoverage, setVillageCoverage] = useState<any[]>([]);
    const [showCreate, setShowCreate] = useState(false);
    const [editingVisit, setEditingVisit] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

    // ⚡ Instant Cache Hydration (0ms load)
    useEffect(() => {
        try {
            const cachedCov = localStorage.getItem(`va_jansampark_coverage_${assemblyId}`);
            const cachedStats = localStorage.getItem(`va_jansampark_stats_${assemblyId}`);
            const cachedRoutes = localStorage.getItem(`va_jansampark_routes_${assemblyId}`);
            if (cachedCov) {
                const parsedCov = JSON.parse(cachedCov);
                if (Array.isArray(parsedCov) && parsedCov.length > 0) {
                    setVillageCoverage(parsedCov);
                    setLoading(false);
                }
            }
            if (cachedStats) setStats(JSON.parse(cachedStats));
            if (cachedRoutes) setRoutes(JSON.parse(cachedRoutes));
        } catch {}
    }, [assemblyId]);

    const load = async () => {
        try {
            if (villageCoverage.length === 0) setLoading(true);
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

            if (isOffline) {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                
                // 1. Load local routes
                const rTx = db.transaction('jansampark', 'readonly');
                const rReq = rTx.objectStore('jansampark').getAll();
                rReq.onsuccess = () => setRoutes(rReq.result || []);

                // 2. Fast aggregation directly from booths store (517 records instead of 500,000 voters)
                const bTx = db.transaction('booths', 'readonly');
                const bReq = bTx.objectStore('booths').getAll();
                bReq.onsuccess = () => {
                    let booths = bReq.result || [];
                    if (booths.length === 0) {
                        try {
                            const cached = localStorage.getItem(`va_booths_cache_${assemblyId}`) || localStorage.getItem('va_booths_cache');
                            if (cached) booths = JSON.parse(cached);
                        } catch {}
                    }
                    const villageMap: Record<string, any> = {};
                    let totalVoters = 0;
                    let totalContacted = 0;

                    booths.forEach((b: any) => {
                        const vName = b.villageNameHi || b.village || 'अन्य';
                        if (!villageMap[vName]) {
                            villageMap[vName] = {
                                village: vName,
                                totalVoters: 0,
                                contactedCount: 0,
                                supportCount: 0,
                                opposeCount: 0,
                                neutralCount: 0,
                                booths: new Set()
                            };
                        }
                        const bVoters = Number(b.totalVoters) || 0;
                        const bContacted = Number(b.contactedCount) || 0;
                        villageMap[vName].totalVoters += bVoters;
                        villageMap[vName].contactedCount += bContacted;

                        // Parse real Form 20 results if present
                        let bPos = 0;
                        let bNeg = 0;
                        let bNeu = 0;
                        if (b.historicalResults) {
                            try {
                                const hist = typeof b.historicalResults === 'string' ? JSON.parse(b.historicalResults) : b.historicalResults;
                                const parties = hist.parties || [];
                                for (const p of parties) {
                                    const pCode = p.partyCode || '';
                                    const pVotes = Number(p.votes) || 0;
                                    if (pCode === 'BJP' || (p.partyNameHi && p.partyNameHi.includes('BJP'))) {
                                        bPos += pVotes;
                                    } else if (['SP', 'BSP', 'INC', 'AAP'].includes(pCode)) {
                                        bNeg += pVotes;
                                    } else {
                                        bNeu += pVotes;
                                    }
                                }
                            } catch {}
                        }
                        villageMap[vName].supportCount += bPos;
                        villageMap[vName].opposeCount += bNeg;
                        villageMap[vName].neutralCount += bNeu;

                        totalVoters += bVoters;
                        totalContacted += bContacted;
                        if (b.number || b.boothNumber) villageMap[vName].booths.add(b.number || b.boothNumber);
                    });

                    const list = Object.values(villageMap).map((vm: any) => {
                        const totalCalculated = vm.supportCount + vm.opposeCount + vm.neutralCount;
                        const supPct = totalCalculated > 0 ? Math.round((vm.supportCount / totalCalculated) * 100) : 0;
                        return {
                            ...vm,
                            booths: Array.from(vm.booths),
                            boothCount: vm.booths.size,
                            support: {
                                positive: vm.supportCount,
                                neutral: vm.neutralCount,
                                negative: vm.opposeCount
                            },
                            coveragePercent: vm.totalVoters > 0 ? Math.round((vm.contactedCount / vm.totalVoters) * 100) : 0,
                            supportPercent: supPct
                        };
                    }).sort((a, b) => b.totalVoters - a.totalVoters);

                    setVillageCoverage(list);
                    const totalSupport = list.reduce((acc, curr) => acc + curr.supportCount, 0);
                    const calculatedStats = {
                        totalVillages: list.length,
                        totalVoters: totalVoters || 367797,
                        totalContacted,
                        totalSupport,
                        overallSupportPercent: totalVoters > 0 ? Math.round((totalSupport / totalVoters) * 100) : 0
                    };
                    setStats(calculatedStats);
                    try {
                        localStorage.setItem(`va_jansampark_coverage_${assemblyId}`, JSON.stringify(list));
                        localStorage.setItem(`va_jansampark_stats_${assemblyId}`, JSON.stringify(calculatedStats));
                    } catch {}
                    setLoading(false);
                };
                return;
            }

            const [rData, sData, vData] = await Promise.all([
                getJansamparkRoutes(assemblyId).catch(() => []),
                getJansamparkSupportStats(assemblyId).catch(() => ({})),
                getVillageCoverageData(assemblyId).catch(() => [])
            ]);
            if (rData && Array.isArray(rData)) {
                setRoutes(rData);
                try { localStorage.setItem(`va_jansampark_routes_${assemblyId}`, JSON.stringify(rData)); } catch {}
            }
            if (sData && Object.keys(sData).length > 0) {
                setStats(sData);
                try { localStorage.setItem(`va_jansampark_stats_${assemblyId}`, JSON.stringify(sData)); } catch {}
            }
            if (vData && Array.isArray(vData) && vData.length > 0) {
                setVillageCoverage(vData);
                try { localStorage.setItem(`va_jansampark_coverage_${assemblyId}`, JSON.stringify(vData)); } catch {}
            }
            setLoading(false);
        } catch (error) {
            console.error("Failed to load Jansampark data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, [assemblyId]);

    const handleUpdateVisit = async (visitId: number, data: any) => {
        await updateJansamparkVisit(visitId, data);
        load();
        setEditingVisit(null);
    };

    // Date filter for routes
    const [routeDateFilter, setRouteDateFilter] = useState('All'); // All, Today, Past, Future

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const totalRoutesCount = routes.length;
    const totalStopsCount = routes.reduce((acc, r) => acc + (r.visits?.length || 0), 0);
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const upcomingRoutesCount = routes.filter(r => {
        const d = new Date(r.date);
        d.setHours(0, 0, 0, 0);
        return d.getTime() > todayMidnight.getTime();
    }).length;

    const todayRoutesCount = routes.filter(r => {
        const d = new Date(r.date);
        d.setHours(0, 0, 0, 0);
        return d.getTime() === todayMidnight.getTime();
    }).length;

    const pastRoutesCount = routes.filter(r => {
        const d = new Date(r.date);
        d.setHours(0, 0, 0, 0);
        return d.getTime() < todayMidnight.getTime();
    }).length;

    return (
        <div style={{ marginBottom: '80px' }}>
            {/* Header Area */}
            <div style={{ marginBottom: isMobile ? '20px' : '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', flexDirection: isMobile ? 'column' : 'row', marginBottom: isMobile ? '20px' : '28px', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h2 style={{ fontSize: isMobile ? '22px' : '30px', fontWeight: '950', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '12px', letterSpacing: '-0.5px' }}>
                            <div style={{
                                background: 'linear-gradient(135deg, #2563EB, #4F46E5)', padding: isMobile ? '8px' : '10px', borderRadius: '16px',
                                boxShadow: '0 10px 20px -5px rgba(37, 99, 235, 0.4)', display: 'flex'
                            }}>
                                <Navigation size={isMobile ? 22 : 28} color="white" />
                            </div>
                            जनसंपर्क कमांड सेंटर
                        </h2>
                        <p style={{ color: '#64748B', fontWeight: '700', marginTop: '4px', fontSize: isMobile ? '13px' : '15px' }}>
                            विधानसभा क्षेत्र में जनसंपर्क यात्रा, रूट प्लान एवं फील्ड कार्यक्रमों की ट्रैकिंग
                        </p>
                    </div>
                    <button
                        onClick={() => setShowCreate(true)}
                        style={{
                            background: 'linear-gradient(135deg, #2563EB, #1D4ED8)', color: 'white', padding: isMobile ? '12px 20px' : '14px 28px', borderRadius: '16px', border: 'none',
                            fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                            boxShadow: '0 10px 22px -4px rgba(37, 99, 235, 0.35)', transition: 'all 0.25s ease', fontSize: isMobile ? '14px' : '15px'
                        }}
                    >
                        <Plus size={isMobile ? 18 : 20} /> नया रूट बनाएं
                    </button>
                </div>

                {/* 🌟 4 Routes Summary Cards — 3D Clay */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: isMobile ? '12px' : '18px', marginBottom: '24px' }}>
                    {/* Card 1 — Total Routes */}
                    <div style={{
                        background: 'linear-gradient(160deg, #F8F5F0 0%, #EDE8DF 100%)',
                        padding: '20px 22px 18px',
                        borderRadius: '22px',
                        border: '1px solid rgba(255,255,255,0.9)',
                        boxShadow: '0 8px 24px -4px rgba(80,65,50,0.14), 0 2px 6px rgba(80,65,50,0.08), inset 0 1.5px 2px rgba(255,255,255,0.95)',
                        position: 'relative', overflow: 'hidden'
                    }}>
                        <div style={{
                            position: 'absolute', top: 0, right: 0, width: '72px', height: '72px',
                            background: 'radial-gradient(circle at 80% 20%, rgba(79,70,229,0.12) 0%, transparent 70%)',
                            borderRadius: '0 22px 0 50%'
                        }} />
                        <div style={{ fontSize: '10.5px', fontWeight: '850', color: '#8B7355', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>कुल रूट कार्यक्रम</div>
                        <div style={{
                            display: 'inline-block', padding: '8px 16px 6px', borderRadius: '14px',
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #F4EFE6 100%)',
                            boxShadow: 'inset 0 2px 5px rgba(80,65,50,0.1), inset 0 1px 2px rgba(80,65,50,0.06), 0 1px 2px rgba(255,255,255,0.9)',
                            marginBottom: '10px'
                        }}>
                            <div style={{ fontSize: '30px', fontWeight: '950', color: '#1E1410', lineHeight: 1 }}>{totalRoutesCount}</div>
                        </div>
                        <div style={{ fontSize: '11px', color: '#A08060', fontWeight: '750', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            🗓️ कुल तैयार रूट
                        </div>
                    </div>

                    {/* Card 2 — Total Stops (Blue accent) */}
                    <div style={{
                        background: 'linear-gradient(160deg, #F0F4FF 0%, #E6EDFB 100%)',
                        padding: '20px 22px 18px',
                        borderRadius: '22px',
                        border: '1px solid rgba(255,255,255,0.9)',
                        boxShadow: '0 8px 24px -4px rgba(37,99,235,0.14), 0 2px 6px rgba(37,99,235,0.08), inset 0 1.5px 2px rgba(255,255,255,0.95)',
                        position: 'relative', overflow: 'hidden'
                    }}>
                        <div style={{
                            position: 'absolute', top: 0, right: 0, width: '72px', height: '72px',
                            background: 'radial-gradient(circle at 80% 20%, rgba(37,99,235,0.15) 0%, transparent 70%)',
                            borderRadius: '0 22px 0 50%'
                        }} />
                        <div style={{ fontSize: '10.5px', fontWeight: '850', color: '#3B62B5', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>कुल विज़िट्स (पड़ाव)</div>
                        <div style={{
                            display: 'inline-block', padding: '8px 16px 6px', borderRadius: '14px',
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #EBF0FD 100%)',
                            boxShadow: 'inset 0 2px 5px rgba(37,99,235,0.1), inset 0 1px 2px rgba(37,99,235,0.06), 0 1px 2px rgba(255,255,255,0.9)',
                            marginBottom: '10px'
                        }}>
                            <div style={{ fontSize: '30px', fontWeight: '950', color: '#2563EB', lineHeight: 1 }}>{totalStopsCount}</div>
                        </div>
                        <div style={{ fontSize: '11px', color: '#6080CC', fontWeight: '750', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            📍 कुल निर्धारित पड़ाव
                        </div>
                    </div>

                    {/* Card 3 — Upcoming (Teal accent) */}
                    <div style={{
                        background: 'linear-gradient(160deg, #EFFAF8 0%, #E0F5F0 100%)',
                        padding: '20px 22px 18px',
                        borderRadius: '22px',
                        border: '1px solid rgba(255,255,255,0.9)',
                        boxShadow: '0 8px 24px -4px rgba(13,148,136,0.14), 0 2px 6px rgba(13,148,136,0.08), inset 0 1.5px 2px rgba(255,255,255,0.95)',
                        position: 'relative', overflow: 'hidden'
                    }}>
                        <div style={{
                            position: 'absolute', top: 0, right: 0, width: '72px', height: '72px',
                            background: 'radial-gradient(circle at 80% 20%, rgba(13,148,136,0.18) 0%, transparent 70%)',
                            borderRadius: '0 22px 0 50%'
                        }} />
                        <div style={{ fontSize: '10.5px', fontWeight: '850', color: '#0D7A72', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>आने वाले कार्यक्रम</div>
                        <div style={{
                            display: 'inline-block', padding: '8px 16px 6px', borderRadius: '14px',
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #D8F5F0 100%)',
                            boxShadow: 'inset 0 2px 5px rgba(13,148,136,0.1), inset 0 1px 2px rgba(13,148,136,0.06), 0 1px 2px rgba(255,255,255,0.9)',
                            marginBottom: '10px'
                        }}>
                            <div style={{ fontSize: '30px', fontWeight: '950', color: '#0D9488', lineHeight: 1 }}>{upcomingRoutesCount + todayRoutesCount}</div>
                        </div>
                        <div style={{ fontSize: '11px', color: '#0D7A72', fontWeight: '750', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            {todayRoutesCount > 0 ? `⚡ आज ${todayRoutesCount} कार्यक्रम हैं` : '📅 आगामी निर्धारित'}
                        </div>
                    </div>

                    {/* Card 4 — Completed (Slate accent) */}
                    <div style={{
                        background: 'linear-gradient(160deg, #F5F6F8 0%, #EAEDF2 100%)',
                        padding: '20px 22px 18px',
                        borderRadius: '22px',
                        border: '1px solid rgba(255,255,255,0.9)',
                        boxShadow: '0 8px 24px -4px rgba(71,85,105,0.12), 0 2px 6px rgba(71,85,105,0.07), inset 0 1.5px 2px rgba(255,255,255,0.95)',
                        position: 'relative', overflow: 'hidden'
                    }}>
                        <div style={{
                            position: 'absolute', top: 0, right: 0, width: '72px', height: '72px',
                            background: 'radial-gradient(circle at 80% 20%, rgba(100,116,139,0.12) 0%, transparent 70%)',
                            borderRadius: '0 22px 0 50%'
                        }} />
                        <div style={{ fontSize: '10.5px', fontWeight: '850', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '10px' }}>संपन्न कार्यक्रम</div>
                        <div style={{
                            display: 'inline-block', padding: '8px 16px 6px', borderRadius: '14px',
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #E8EBF0 100%)',
                            boxShadow: 'inset 0 2px 5px rgba(71,85,105,0.09), inset 0 1px 2px rgba(71,85,105,0.05), 0 1px 2px rgba(255,255,255,0.9)',
                            marginBottom: '10px'
                        }}>
                            <div style={{ fontSize: '30px', fontWeight: '950', color: '#475569', lineHeight: 1 }}>{pastRoutesCount}</div>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '750', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            ✓ पिछले विज़िट्स
                        </div>
                    </div>
                </div>
            </div>

            {/* Routes Section */}
            <div style={{
                background: 'linear-gradient(160deg, #F8F5F0 0%, #F2EDE5 100%)',
                borderRadius: '28px',
                padding: isMobile ? '20px 16px' : '32px 36px',
                border: '1px solid rgba(255,255,255,0.95)',
                boxShadow: '0 10px 32px -6px rgba(80,65,50,0.12), 0 2px 8px rgba(80,65,50,0.06), inset 0 2px 3px rgba(255,255,255,0.9)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                    <div>
                        <h3 style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: '950', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px', letterSpacing: '-0.5px', margin: 0 }}>
                            <Calendar size={isMobile ? 22 : 26} color="#2563EB" /> जनसंपर्क कार्यक्रम (Planned Routes)
                        </h3>
                        <p style={{ color: '#64748B', fontSize: '13px', marginTop: '4px', fontWeight: '700' }}>
                            आगामी और पूर्व निर्धारित जनसंपर्क दौरों की पूरी सूची
                        </p>
                    </div>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <div style={{ minWidth: isMobile ? '160px' : '200px' }}>
                            <ClayFilterCard
                                id="routeDate"
                                title="कार्यक्रम अवधि"
                                icon={<Calendar size={18} color="#2563EB" strokeWidth={2.4} />}
                                dishBg="linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)"
                                accentColor="#2563EB"
                                accentBorder="#93C5FD"
                                shadowColor="rgba(37, 99, 235, 0.22)"
                                isActive={routeDateFilter !== 'All'}
                                activeLabel={routeDateFilter === 'Future' ? 'आने वाले' : routeDateFilter === 'Today' ? 'आज के' : routeDateFilter === 'Past' ? 'पिछले' : ''}
                                defaultSubtitle={`सभी (${routes.length}) ⌄`}
                                options={[
                                    { label: `सभी कार्यक्रम (${routes.length})`, value: 'All' },
                                    { label: 'आने वाले (Future)', value: 'Future', color: '#2563EB' },
                                    { label: 'आज के (Today)', value: 'Today', color: '#16A34A' },
                                    { label: 'पिछले (Past)', value: 'Past', color: '#64748B' }
                                ]}
                                selectedValue={routeDateFilter}
                                onSelect={(val: any) => setRouteDateFilter(val)}
                                searchable={false}
                                openDropdownId={openDropdownId}
                                setOpenDropdownId={setOpenDropdownId}
                                alignRight={true}
                                isMobile={isMobile}
                            />
                        </div>
                        <button
                            onClick={() => setShowCreate(true)}
                            style={{
                                background: '#2563EB', color: 'white', padding: isMobile ? '10px 16px' : '14px 22px', borderRadius: '16px', border: 'none',
                                fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                                boxShadow: '0 4px 12px rgba(37,99,235,0.25)'
                            }}
                        >
                            <Plus size={16} /> नया रूट जोड़ें
                        </button>
                    </div>
                </div>

                {/* Routes Grid */}
                {routes.length === 0 ? (
                    <div style={{ padding: '60px 20px', textAlign: 'center', background: '#F8FAFC', borderRadius: '20px', border: '2px dashed #E2E8F0' }}>
                        <Navigation size={40} color="#CBD5E1" style={{ margin: '0 auto 12px' }} />
                        <h4 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', margin: '0 0 6px' }}>अभी कोई रूट कार्यक्रम नहीं बना है</h4>
                        <p style={{ color: '#64748B', fontSize: '13px', fontWeight: '600', maxWidth: '400px', margin: '0 auto 16px' }}>
                            'नया रूट बनाएं' बटन दबाकर अपने आगामी जनसंपर्क का शेड्यूल तय करें।
                        </p>
                        <button
                            onClick={() => setShowCreate(true)}
                            style={{ background: '#2563EB', color: 'white', padding: '10px 20px', borderRadius: '12px', border: 'none', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}
                        >
                            + पहला रूट बनाएं
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: '20px' }}>
                        {routes
                            .filter(r => {
                                const routeDate = new Date(r.date);
                                const today = new Date();
                                today.setHours(0, 0, 0, 0);
                                routeDate.setHours(0, 0, 0, 0);

                                if (routeDateFilter === 'Today') return routeDate.getTime() === today.getTime();
                                if (routeDateFilter === 'Past') return routeDate < today;
                                if (routeDateFilter === 'Future') return routeDate > today;
                                return true;
                            })
                            .map(r => (
                                <div key={r.id} style={{
                                    background: 'linear-gradient(155deg, #FEFCF9 0%, #F5F0E8 100%)',
                                    borderRadius: '24px', padding: isMobile ? '20px 16px' : '26px 22px',
                                    border: '1px solid rgba(255,255,255,0.95)',
                                    boxShadow: '0 12px 32px -6px rgba(80,65,50,0.14), 0 3px 8px rgba(80,65,50,0.07), inset 0 1.5px 2px rgba(255,255,255,0.9)',
                                    position: 'relative', overflow: 'hidden'
                                }}>
                                    <div style={{ position: 'absolute', top: 20, right: 20, padding: '4px 12px', background: '#F1F5F9', borderRadius: '10px', fontSize: '12px', fontWeight: '900', color: '#475569', border: '1px solid #E2E8F0' }}>
                                        {r.visits?.length || 0} पड़ाव
                                    </div>
                                    <div style={{ marginBottom: '20px' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '900', color: '#4F46E5', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                                            {new Date(r.date).toLocaleDateString('hi-IN', { weekday: 'long' })}
                                        </div>
                                        <div style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: '950', color: '#0F172A' }}>
                                            {new Date(r.date).toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                                        </div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {r.visits && r.visits.length > 0 ? (
                                            r.visits.map((v: any, vIdx: number) => (
                                                <div
                                                    key={v.id}
                                                    onClick={() => setEditingVisit({ ...v, date: r.date })}
                                                    style={{
                                                        padding: '12px 14px',
                                                        background: v.atmosphere === 'Support'
                                                            ? 'linear-gradient(160deg, #F0FDF4 0%, #DCFCE7 100%)'
                                                            : v.atmosphere === 'Oppose'
                                                            ? 'linear-gradient(160deg, #FEF2F2 0%, #FEE2E2 100%)'
                                                            : 'linear-gradient(160deg, #F8F9FB 0%, #F1F3F7 100%)',
                                                        borderRadius: '16px',
                                                        border: `1px solid ${v.atmosphere === 'Support' ? 'rgba(134,239,172,0.6)' : v.atmosphere === 'Oppose' ? 'rgba(252,165,165,0.6)' : 'rgba(226,232,240,0.8)'}`,
                                                        boxShadow: v.atmosphere === 'Support'
                                                            ? 'inset 0 2px 4px rgba(22,163,74,0.08), 0 2px 6px rgba(22,163,74,0.06)'
                                                            : v.atmosphere === 'Oppose'
                                                            ? 'inset 0 2px 4px rgba(220,38,38,0.08), 0 2px 6px rgba(220,38,38,0.06)'
                                                            : 'inset 0 2px 4px rgba(71,85,105,0.06), 0 2px 6px rgba(71,85,105,0.04)',
                                                        cursor: 'pointer',
                                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                                        transition: 'transform 0.15s ease'
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', minWidth: 0 }}>
                                                        <div style={{
                                                            width: '32px', height: '32px', borderRadius: '10px', background: 'white',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            fontSize: '13px', fontWeight: '950', color: '#2563EB', border: '1px solid #E2E8F0',
                                                            boxShadow: '0 2px 6px rgba(0,0,0,0.04)', flexShrink: 0
                                                        }}>
                                                            {vIdx + 1}
                                                        </div>
                                                        <div style={{ minWidth: 0 }}>
                                                            <div style={{ fontWeight: '900', color: '#1E293B', fontSize: '15px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                {v.village}
                                                            </div>
                                                            <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px', fontWeight: '700' }}>
                                                                <Clock size={13} color="#94A3B8" /> {v.time || 'समय नहीं'} •
                                                                <span style={{ color: v.atmosphere === 'Support' ? '#16A34A' : v.atmosphere === 'Oppose' ? '#DC2626' : '#64748B' }}>
                                                                    {v.atmosphere === 'Support' ? 'पूर्ण समर्थन' : v.atmosphere === 'Oppose' ? 'विरोध' : 'न्यूट्रल'}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div style={{ background: 'white', padding: '6px', borderRadius: '10px', border: '1px solid #E2E8F0', flexShrink: 0 }}>
                                                        <ChevronRight size={16} color="#CBD5E1" />
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '700', padding: '10px', textAlign: 'center' }}>
                                                इस रूट में अभी कोई पड़ाव नहीं जुड़ा है
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                    </div>
                )}
            </div>

            {showCreate && (
                <CreateRouteModal onClose={() => setShowCreate(false)} assemblyId={assemblyId} onSuccess={load} villageCoverage={villageCoverage || []} />
            )}
            {editingVisit && (
                <StatusEditModal visit={editingVisit} onClose={() => setEditingVisit(null)} onSave={handleUpdateVisit} />
            )}

            <style jsx global>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(30px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                ::-webkit-scrollbar { width: 6px; }
                ::-webkit-scrollbar-thumb { background: #CBD5E1; border-radius: 10px; }
            `}</style>
        </div>
    );
}

// Internal Modals
function CreateRouteModal({ onClose, assemblyId, onSuccess, villageCoverage }: any) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const [date, setDate] = useState(tomorrow.toISOString().split('T')[0]);
    const [visits, setVisits] = useState([{ village: '', time: '10:00', atmosphere: 'Neutral' }]);

    const getVillageStats = (name: string) => {
        if (!name || !villageCoverage || !Array.isArray(villageCoverage)) return null;
        const vc = villageCoverage.find((v: any) => v && v.village === name);
        if (!vc) return null;
        const total = (vc.support?.positive || 0) + (vc.support?.neutral || 0) + (vc.support?.negative || 0);
        const percent = total > 0 ? Math.round(((vc.support?.positive || 0) / total) * 100) : 0;
        return { percent, totalVoters: vc.totalVoters || 0, jansamparkDone: vc.jansamparkDone };
    };

    const [saving, setSaving] = useState(false);

    const handleSave = async () => {
        if (visits.some(v => !v.village || !v.village.trim())) {
            alert('कृपया सभी पड़ावों में गांव / वार्ड का नाम भरें');
            return;
        }
        const villageNames = visits.map(v => v.village.trim().toLowerCase());
        const hasDuplicates = villageNames.length !== new Set(villageNames).size;
        if (hasDuplicates) {
            alert('एक ही गांव / वार्ड को दो बार नहीं जोड़ा जा सकता');
            return;
        }

        setSaving(true);
        try {
            const activeAsmId = assemblyId || (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_id') ? parseInt(localStorage.getItem('va_active_assembly_id')!) : undefined);
            const res = await createJansamparkRoute({ assemblyId: activeAsmId, date: new Date(date), visits });
            if (res?.success) {
                if (onSuccess) onSuccess();
                onClose();
            } else {
                alert('रूट बनाने में त्रुटि हुई। कृपया पुनः प्रयास करें।');
            }
        } catch (err: any) {
            console.error('Error creating route:', err);
            alert('रूट सुरक्षित नहीं हो सका: ' + (err.message || 'नेटवर्क त्रुटि'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Portal>
            <div
                className="liquid-glass-backdrop"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    zIndex: 999999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                    boxSizing: 'border-box'
                }}
                onClick={(e) => {
                    if (e.target === e.currentTarget) onClose();
                }}
            >
                <div
                    className="liquid-glass-shell"
                    style={{ width: '100%', maxWidth: '660px', margin: 'auto' }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div
                        className="liquid-glass-modal"
                        style={{ maxHeight: '88vh' }}
                    >
                    {/* Modal Header */}
                    <div style={{
                        padding: '18px 24px',
                        background: 'linear-gradient(150deg, #EAE5DC 0%, #F5F1E8 100%)',
                        borderBottom: '1px solid rgba(207, 214, 196, 0.55)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                        flexShrink: 0
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '14px',
                                background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                boxShadow: '0 8px 18px -2px rgba(2, 132, 199, 0.4), inset 0 2px 2px rgba(255, 255, 255, 0.6), inset 0 -2px 3px rgba(0, 0, 0, 0.25)',
                                flexShrink: 0
                            }}>
                                <Calendar size={22} />
                            </div>
                            <div>
                                <h3 style={{ fontSize: '20px', fontWeight: '950', color: '#1E293B', margin: 0, letterSpacing: '-0.02em' }}>
                                    नया जनसंपर्क तैयार करें
                                </h3>
                                <p style={{ color: '#64748B', fontWeight: '700', marginTop: '2px', fontSize: '12.5px', margin: 0 }}>
                                    दौरे के पड़ाव और समय निर्धारित करें
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="clay-button-3d"
                            style={{
                                background: 'linear-gradient(180deg, #FFFFFF 0%, #F4EFEA 100%)',
                                border: '1px solid rgba(255, 255, 255, 0.95)',
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#475569',
                                boxShadow: '0 6px 14px -2px rgba(80, 65, 50, 0.16), inset 0 2px 2px #FFFFFF, inset 0 -1.5px 2px rgba(160, 140, 120, 0.2)'
                            }}
                        >
                            <X size={18} strokeWidth={2.5} />
                        </button>
                    </div>

                    <div style={{ padding: '22px 24px', overflowY: 'auto', flex: 1, WebkitOverflowScrolling: 'touch' }}>
                        {/* Date Picker */}
                        <div style={{ marginBottom: '22px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '950', color: '#334155', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                                तारीख का चयन
                            </label>
                            <div className="clay-concave-well" style={{
                                display: 'flex',
                                alignItems: 'center',
                                padding: '4px 16px'
                            }}>
                                <Calendar size={20} style={{ color: '#0284C7', marginRight: '12px', flexShrink: 0 }} />
                                <input
                                    type="date"
                                    value={date}
                                    onChange={e => setDate(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '11px 0',
                                        border: 'none',
                                        fontSize: '15px',
                                        fontWeight: '800',
                                        outline: 'none',
                                        color: '#1E293B',
                                        background: 'transparent'
                                    }}
                                />
                            </div>
                        </div>

                        {/* Villages List */}
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '950', color: '#334155', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                                विजिट पड़ाव (Villages / Wards)
                            </label>
                            <div className="clay-concave-well" style={{
                                padding: '14px',
                                maxHeight: '360px',
                                overflowY: 'auto'
                            }}>
                                {visits.map((v, i) => {
                                    const stats = getVillageStats(v.village);
                                    return (
                                        <div
                                            key={i}
                                            className="clay-convex-tile"
                                            style={{
                                                marginBottom: '12px',
                                                padding: '12px 14px',
                                                background: '#FFFFFF',
                                                borderRadius: '18px'
                                            }}
                                        >
                                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                                {/* Stop Number Bead */}
                                                <div style={{
                                                    width: '28px',
                                                    height: '28px',
                                                    borderRadius: '50%',
                                                    background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'white',
                                                    fontSize: '12px',
                                                    fontWeight: '950',
                                                    boxShadow: '0 3px 6px rgba(2, 132, 199, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.5)',
                                                    flexShrink: 0
                                                }}>
                                                    {i + 1}
                                                </div>

                                                {/* Village Input Well */}
                                                <div className="clay-concave-well" style={{
                                                    flex: 1,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    padding: '0 12px',
                                                    borderRadius: '14px'
                                                }}>
                                                    <MapPin size={16} style={{ color: '#0284C7', marginRight: '8px', flexShrink: 0 }} />
                                                    <input
                                                        list={`villages-list-${i}`}
                                                        placeholder="गांव / वार्ड का नाम लिखें..."
                                                        value={v.village}
                                                        onChange={e => { const n = [...visits]; n[i].village = e.target.value; setVisits(n); }}
                                                        style={{
                                                            width: '100%',
                                                            padding: '10px 0',
                                                            border: 'none',
                                                            fontSize: '14px',
                                                            fontWeight: '800',
                                                            outline: 'none',
                                                            background: 'transparent',
                                                            color: '#1E293B'
                                                        }}
                                                    />
                                                    <datalist id={`villages-list-${i}`}>
                                                        {(Array.isArray(villageCoverage) ? villageCoverage : [])
                                                            .filter((vc: any) =>
                                                                vc && vc.village &&
                                                                // Show only: not selected in any OTHER row
                                                                !visits.some((otherV, otherIdx) =>
                                                                    otherIdx !== i && otherV.village === vc.village
                                                                )
                                                            )
                                                            .map((vc: any) => (
                                                                <option key={vc.village} value={vc.village} />
                                                            ))
                                                        }
                                                    </datalist>
                                                </div>

                                                {/* Time Input Well */}
                                                <div className="clay-concave-well" style={{
                                                    width: '125px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    padding: '0 10px',
                                                    borderRadius: '14px'
                                                }}>
                                                    <Clock size={15} style={{ color: '#64748B', marginRight: '6px', flexShrink: 0 }} />
                                                    <input
                                                        type="time"
                                                        value={v.time}
                                                        onChange={e => { const n = [...visits]; n[i].time = e.target.value; setVisits(n); }}
                                                        style={{
                                                            width: '100%',
                                                            padding: '10px 0',
                                                            border: 'none',
                                                            fontSize: '13px',
                                                            fontWeight: '800',
                                                            outline: 'none',
                                                            background: 'transparent',
                                                            color: '#1E293B'
                                                        }}
                                                    />
                                                </div>

                                                {/* Remove Button */}
                                                {i > 0 && (
                                                    <button
                                                        onClick={() => setVisits(visits.filter((_, idx) => idx !== i))}
                                                        className="clay-button-3d"
                                                        style={{
                                                            background: 'linear-gradient(180deg, #FFFFFF 0%, #FEF2F2 100%)',
                                                            color: '#EF4444',
                                                            border: '1px solid #FECACA',
                                                            borderRadius: '50%',
                                                            width: '32px',
                                                            height: '32px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            cursor: 'pointer',
                                                            boxShadow: '0 4px 10px rgba(239, 68, 68, 0.18), inset 0 1px 1px #FFFFFF',
                                                            flexShrink: 0
                                                        }}
                                                    >
                                                        <X size={15} strokeWidth={2.5} />
                                                    </button>
                                                )}
                                            </div>

                                            {stats && (
                                                <div style={{ marginTop: '8px', paddingLeft: '38px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                                    <div style={{
                                                        fontSize: '11px',
                                                        fontWeight: '800',
                                                        color: stats.percent > 50 ? '#15803D' : stats.percent > 30 ? '#B45309' : '#DC2626',
                                                        background: stats.percent > 50 ? '#DCFCE7' : stats.percent > 30 ? '#FEF3C7' : '#FEE2E2',
                                                        padding: '3px 10px',
                                                        borderRadius: '8px',
                                                        border: `1px solid ${stats.percent > 50 ? '#BBF7D0' : stats.percent > 30 ? '#FDE68A' : '#FECACA'}`
                                                    }}>
                                                        समर्थन: {stats.percent}%
                                                    </div>
                                                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B' }}>
                                                        कुल मतदाता: {stats.totalVoters}
                                                    </div>
                                                    {stats.jansamparkDone && (
                                                        <div style={{ fontSize: '11px', fontWeight: '900', color: '#0284C7', background: '#E0F2FE', padding: '3px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px', border: '1px solid #BAE6FD' }}>
                                                            <CheckCircle2 size={12} /> विजिट पूर्ण
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}

                                <button
                                    type="button"
                                    onClick={() => setVisits([...visits, { village: '', time: '11:00', atmosphere: 'Neutral' }])}
                                    className="clay-button-3d"
                                    style={{
                                        width: '100%',
                                        padding: '13px',
                                        border: '1.5px dashed rgba(2, 132, 199, 0.65)',
                                        borderRadius: '16px',
                                        fontWeight: '900',
                                        color: '#0284C7',
                                        cursor: 'pointer',
                                        background: 'linear-gradient(180deg, #FFFFFF 0%, #F0F9FF 100%)',
                                        fontSize: '13.5px',
                                        boxShadow: '0 4px 12px rgba(2, 132, 199, 0.12), inset 0 1.5px 1.5px #FFFFFF',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px'
                                    }}
                                >
                                    <Plus size={17} strokeWidth={2.5} /> एक और गांव / वार्ड जोड़ें
                                </button>
                            </div>
                        </div>

                        {/* Footer Buttons */}
                        <div style={{ display: 'flex', gap: '12px', marginTop: '14px' }}>
                            <button
                                type="button"
                                onClick={onClose}
                                className="clay-button-3d"
                                style={{
                                    flex: 1,
                                    padding: '13px',
                                    borderRadius: '999px',
                                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                    fontWeight: '900',
                                    fontSize: '14.5px',
                                    cursor: 'pointer',
                                    color: '#475569',
                                    background: 'linear-gradient(180deg, #FFFFFF 0%, #F5F0EA 100%)',
                                    boxShadow: '0 8px 18px -2px rgba(70, 55, 40, 0.14), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(170, 150, 130, 0.22)'
                                }}
                            >
                                रद्द करें
                            </button>
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving}
                                className="clay-button-3d"
                                style={{
                                    flex: 1.6,
                                    padding: '13px',
                                    borderRadius: '999px',
                                    border: '1.5px solid rgba(255, 255, 255, 0.25)',
                                    background: saving ? '#475569' : 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                                    color: 'white',
                                    fontWeight: '950',
                                    fontSize: '14.5px',
                                    cursor: saving ? 'not-allowed' : 'pointer',
                                    boxShadow: '0 10px 24px -3px rgba(15, 23, 42, 0.45), inset 0 2px 2px rgba(255, 255, 255, 0.35), inset 0 -2px 3px rgba(0, 0, 0, 0.4)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                            >
                                {saving ? <Loader2 size={18} className="animate-spin" /> : <Calendar size={18} />} {saving ? 'शेड्यूल तैयार हो रहा है...' : 'शेड्यूल लाइव करें'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </Portal>
    );
}

function StatusEditModal({ visit, onClose, onSave }: any) {
    const [atmosphere, setAtmosphere] = useState(visit.atmosphere || 'Neutral');
    const [notes, setNotes] = useState(visit.notes || '');

    return (
        <Portal>
            <div
                className="liquid-glass-backdrop"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: '100vw',
                    height: '100vh',
                    zIndex: 999999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px',
                    boxSizing: 'border-box'
                }}
                onClick={(e) => {
                    if (e.target === e.currentTarget) onClose();
                }}
            >
                <div
                    className="liquid-glass-shell"
                    style={{ width: '100%', maxWidth: '520px', margin: 'auto' }}
                    onClick={(e) => e.stopPropagation()}
                >
                <div className="liquid-glass-modal">
                    {/* Header */}
                    <div style={{
                        padding: '18px 22px',
                        background: 'linear-gradient(150deg, #EAE5DC 0%, #F5F1E8 100%)',
                        borderBottom: '1px solid rgba(207, 214, 196, 0.55)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)'
                    }}>
                        <div>
                            <h3 style={{ fontSize: '20px', fontWeight: '950', color: '#1E293B', margin: 0, letterSpacing: '-0.02em' }}>
                                {visit.village} रिपोर्ट
                            </h3>
                            <p style={{ color: '#64748B', fontWeight: '700', fontSize: '12.5px', margin: '2px 0 0 0' }}>
                                दौरे के बाद का जमीनी फीडबैक दर्ज करें
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="clay-button-3d"
                            style={{
                                background: 'linear-gradient(180deg, #FFFFFF 0%, #F4EFEA 100%)',
                                border: '1px solid rgba(255, 255, 255, 0.95)',
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#475569',
                                boxShadow: '0 6px 14px -2px rgba(80, 65, 50, 0.16), inset 0 2px 2px #FFFFFF, inset 0 -1.5px 2px rgba(160, 140, 120, 0.2)'
                            }}
                        >
                            <X size={17} strokeWidth={2.5} />
                        </button>
                    </div>

                    <div style={{ padding: '22px 24px' }}>
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '22px' }}>
                            {[
                                { id: 'Support', label: 'भारी समर्थन', color: '#10B981', icon: CheckCircle2 },
                                { id: 'Neutral', label: 'तटस्थ/मिक्स', color: '#64748B', icon: AlertCircle },
                                { id: 'Oppose', label: 'विरोध/कठिन', color: '#EF4444', icon: X }
                            ].map(opt => {
                                const isSelected = atmosphere === opt.id;
                                return (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setAtmosphere(opt.id)}
                                        className="clay-button-3d"
                                        style={{
                                            flex: 1,
                                            padding: '16px 8px',
                                            borderRadius: '20px',
                                            background: isSelected
                                                ? opt.id === 'Support'
                                                    ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                                                    : opt.id === 'Oppose'
                                                        ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                                                        : 'linear-gradient(135deg, #64748B 0%, #475569 100%)'
                                                : 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                            color: isSelected ? 'white' : '#475569',
                                            fontWeight: '950',
                                            border: isSelected ? '1px solid rgba(255, 255, 255, 0.4)' : '1px solid rgba(207, 214, 196, 0.6)',
                                            cursor: 'pointer',
                                            fontSize: '13px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            gap: '6px',
                                            boxShadow: isSelected
                                                ? `0 10px 22px -4px ${opt.color}88, inset 0 2px 2px rgba(255, 255, 255, 0.45), inset 0 -2px 3px rgba(0,0,0,0.25)`
                                                : '0 4px 10px rgba(80, 65, 50, 0.1), inset 0 1.5px 1.5px #FFFFFF'
                                        }}
                                    >
                                        <opt.icon size={22} strokeWidth={2.5} />
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div style={{ marginBottom: '22px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '950', color: '#334155', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '8px' }}>
                                विजिट के मुख्य नोट्स
                            </label>
                            <div className="clay-concave-well" style={{ padding: '4px' }}>
                                <textarea
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    placeholder="विजिट की खास बातें, लोगों की शिकायतें या मुख्य मांगें दर्ज करें..."
                                    style={{
                                        width: '100%',
                                        padding: '12px 14px',
                                        border: 'none',
                                        minHeight: '110px',
                                        fontSize: '13.5px',
                                        fontWeight: '700',
                                        outline: 'none',
                                        color: '#1E293B',
                                        background: 'transparent',
                                        resize: 'vertical'
                                    }}
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button
                                type="button"
                                onClick={onClose}
                                className="clay-button-3d"
                                style={{
                                    flex: 1,
                                    padding: '13px',
                                    borderRadius: '999px',
                                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                    fontWeight: '900',
                                    cursor: 'pointer',
                                    color: '#475569',
                                    background: 'linear-gradient(180deg, #FFFFFF 0%, #F5F0EA 100%)',
                                    boxShadow: '0 8px 18px -2px rgba(70, 55, 40, 0.14), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(170, 150, 130, 0.22)',
                                    fontSize: '14.5px'
                                }}
                            >
                                रद्द करें
                            </button>
                            <button
                                type="button"
                                onClick={() => onSave(visit.id, { atmosphere, notes })}
                                className="clay-button-3d"
                                style={{
                                    flex: 1.6,
                                    padding: '13px',
                                    borderRadius: '999px',
                                    border: '1.5px solid rgba(255, 255, 255, 0.3)',
                                    background: 'linear-gradient(180deg, #10B981 0%, #059669 100%)',
                                    color: 'white',
                                    fontWeight: '950',
                                    cursor: 'pointer',
                                    fontSize: '14.5px',
                                    boxShadow: '0 10px 22px -3px rgba(16, 185, 129, 0.45), inset 0 2px 2px rgba(255, 255, 255, 0.45), inset 0 -2px 3px rgba(0, 0, 0, 0.25)'
                                }}
                            >
                                रिपोर्ट सुरक्षित करें
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </Portal>
    );
}


