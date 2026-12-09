/**
 * 🛡️ [PROTECTED] CANDIDATE WAR ROOM - LIVE MONITORING & COMMAND CENTER
 * ⚠️ Full interactive command center for Candidate & War Room Commander.
 */
'use client';

import React, { useState, useEffect, useMemo, useRef, memo } from 'react';
import Link from 'next/link';
import {
    AlertTriangle, TrendingUp, CheckCircle2, Clock, MapPin, Search, Eye, X,
    Phone, MessageSquare, Send, Megaphone, Users, ShieldAlert, ArrowUpRight,
    Loader2, Check, UserCheck, AlertOctagon, Sparkles, ExternalLink, RefreshCw,
    Activity, Truck, Building2
} from 'lucide-react';
import {
    getWarRoomStats, updateIssueStatus, getBoothWarRoomDetails,
    sendWarRoomAlert, getAssemblyWorkersList
} from '@/app/actions/dashboard';
import { getVigilanceAlerts, updateVigilanceAlertStatus } from '@/app/actions/voters';
import { getBoothTransports } from '@/app/actions/transport';
import { useSession } from '@/hooks/useSafeSession';

// Isolated clock component that only re-renders itself every second
const LiveClock = memo(function LiveClock() {
    const [currentTime, setCurrentTime] = useState<string | null>(null);

    useEffect(() => {
        setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        const clock = setInterval(() => {
            setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        }, 1000);
        return () => clearInterval(clock);
    }, []);

    if (!currentTime) return null;

    return (
        <div style={{
            background: 'rgba(2, 6, 23, 0.65)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            padding: '7px 14px',
            borderRadius: '12px',
            color: '#34D399',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '14.5px',
            fontWeight: '900',
            letterSpacing: '0.5px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)'
        }}>
            <Clock size={15} color="#34D399" />
            <span>{currentTime}</span>
        </div>
    );
});

export default function CandidateWarRoom({ assemblyId }: { assemblyId: number }) {
    const { data: session } = useSession();
    const [data, setData] = useState<any>(null);
    const [vigilanceAlerts, setVigilanceAlerts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All'); // All, Alert, Low, High
    const [searchTerm, setSearchTerm] = useState('');
    const [visibleBoothCount, setVisibleBoothCount] = useState<number>(60);

    const [showDrawer, setShowDrawer] = useState(false);
    const [activeTab, setActiveTab] = useState<'live' | 'history'>('live');
    const [isMobile, setIsMobile] = useState(false);

    // --- BOOTH COMMAND MODAL STATE ---
    const [selectedBoothNumber, setSelectedBoothNumber] = useState<number | null>(null);
    const [boothDetails, setBoothDetails] = useState<any>(null);
    const [loadingBoothDetails, setLoadingBoothDetails] = useState(false);

    // --- BROADCAST / DIRECT ALERT MODAL STATE ---
    const [showAlertModal, setShowAlertModal] = useState(false);
    const [workersList, setWorkersList] = useState<any[]>([]);
    const [alertTargetType, setAlertTargetType] = useState<string>('ALL'); // ALL, BOOTH_MANAGERS, PANNA_PRAMUKHS, BOOTH, WORKER
    const [alertTargetBooth, setAlertTargetBooth] = useState<number | ''>('');
    const [alertTargetWorkerId, setAlertTargetWorkerId] = useState<number | ''>('');
    const [alertPriority, setAlertPriority] = useState<string>('High');
    const [alertTitle, setAlertTitle] = useState<string>('');
    const [alertMessage, setAlertMessage] = useState<string>('');
    const [sendingAlert, setSendingAlert] = useState(false);
    const [alertSuccessMsg, setAlertSuccessMsg] = useState<string | null>(null);

    // --- BOOTH SPECIFIC INCIDENT FORM STATE ---
    const [showBoothIncidentForm, setShowBoothIncidentForm] = useState(false);
    const [incidentTitle, setIncidentTitle] = useState('');
    const [incidentDesc, setIncidentDesc] = useState('');
    const [incidentPriority, setIncidentPriority] = useState('High');
    const [submittingIncident, setSubmittingIncident] = useState(false);

    // --- BOOTH TRANSPORT MODAL STATE ---
    const [transportModalBooth, setTransportModalBooth] = useState<{ boothNumber: number; boothName: string } | null>(null);
    const [boothTransportsList, setBoothTransportsList] = useState<any[]>([]);
    const [transportIncharge, setTransportIncharge] = useState<{ name: string; mobile: string } | null>(null);
    const [loadingBoothTransports, setLoadingBoothTransports] = useState(false);
    const boothTransportsCacheRef = useRef<Map<number, any[]>>(new Map());

    const openBoothTransportModal = async (boothNum: number, bName: string) => {
        setTransportModalBooth({ boothNumber: boothNum, boothName: bName });
        const cached = boothTransportsCacheRef.current.get(boothNum);
        if (cached) {
            setBoothTransportsList(cached);
            setLoadingBoothTransports(false);
        } else {
            setBoothTransportsList([]);
            setLoadingBoothTransports(true);
        }
        try {
            const res = await getBoothTransports(assemblyId, boothNum);
            if (res.success && Array.isArray(res.data)) {
                boothTransportsCacheRef.current.set(boothNum, res.data);
                setBoothTransportsList(res.data);
                setTransportIncharge(res.transportIncharge || null);
            } else if (!cached) {
                setBoothTransportsList([]);
                setTransportIncharge(null);
            }
        } catch (e) {
            console.error('Error fetching booth transports:', e);
            if (!cached) {
                setBoothTransportsList([]);
                setTransportIncharge(null);
            }
        } finally {
            setLoadingBoothTransports(false);
        }
    };

    const load = async () => {
        try {
            // ⚡ Instant Cache Hydration on initial execution (0ms load)
            const cached = typeof window !== 'undefined' ? localStorage.getItem(`va_warroom_cache_${assemblyId}`) || localStorage.getItem('va_warroom_cache') : null;
            if (cached && !data) {
                try {
                    const parsed = JSON.parse(cached);
                    setData(parsed);
                    setLoading(false);
                } catch {}
            }

            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            if (isOffline) {
                if (cached) {
                    setLoading(false);
                    return;
                }
                // Fallback: build war room stats directly from 517 cached booths
                try {
                    const boothsRaw = localStorage.getItem('va_booths_cache');
                    const localBooths = boothsRaw ? JSON.parse(boothsRaw) : [];
                    if (localBooths.length > 0) {
                        let totalVoters = 0;
                        const boothsList = localBooths.map((b: any) => {
                            const bVoters = Number(b.totalVoters) || 0;
                            totalVoters += bVoters;
                            return {
                                id: b.id,
                                number: b.number || b.boothNumber,
                                name: b.nameHi || b.name || b.villageNameHi || `बूथ #${b.number}`,
                                turnout: 0,
                                voted: 0,
                                totalVoters: bVoters,
                                status: 'Normal',
                                inchargeName: b.inchargeName || 'प्रभारी',
                                inchargeMobile: b.inchargeMobile || ''
                            };
                        });
                        setData({
                            stats: {
                                avgTurnout: 0,
                                totalVoted: 0,
                                totalVoters: totalVoters || 367797,
                                activeIncidents: 0,
                                incidents: [],
                                resolvedIncidents: []
                            },
                            booths: boothsList
                        });
                        setLoading(false);
                        return;
                    }
                } catch {}
            }

            const [res, vAlerts] = await Promise.all([
                getWarRoomStats(assemblyId),
                getVigilanceAlerts(assemblyId).catch(() => [])
            ]);
            if (res) {
                setData(res);
                try {
                    localStorage.setItem('va_warroom_cache', JSON.stringify(res));
                    localStorage.setItem(`va_warroom_cache_${assemblyId}`, JSON.stringify(res));
                } catch {}
            }
            setVigilanceAlerts(vAlerts || []);
        } catch (error) {
            console.error("Failed to load War Room stats:", error);
            const cached = typeof window !== 'undefined' ? localStorage.getItem(`va_warroom_cache_${assemblyId}`) || localStorage.getItem('va_warroom_cache') : null;
            if (cached) {
                try {
                    setData(JSON.parse(cached));
                } catch {}
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
        const interval = setInterval(load, 15000); // 15s refresh for War Room
        return () => clearInterval(interval);
    }, [assemblyId]);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Load booth details when a booth card is clicked
    const handleBoothClick = async (boothNum: number) => {
        setSelectedBoothNumber(boothNum);
        setLoadingBoothDetails(true);
        try {
            const res = await getBoothWarRoomDetails(boothNum, assemblyId);
            setBoothDetails(res);
        } catch (err) {
            console.error("Failed to load booth details:", err);
        } finally {
            setLoadingBoothDetails(false);
        }
    };

    const handleOpenAlertModal = async (defaultBooth?: number, defaultWorkerId?: number, defaultTarget?: string) => {
        setShowAlertModal(true);
        setAlertSuccessMsg(null);
        if (defaultBooth) {
            setAlertTargetType('BOOTH');
            setAlertTargetBooth(defaultBooth);
        } else if (defaultWorkerId) {
            setAlertTargetType('WORKER');
            setAlertTargetWorkerId(defaultWorkerId);
        } else if (defaultTarget) {
            setAlertTargetType(defaultTarget);
        }
        try {
            const wList = await getAssemblyWorkersList(assemblyId);
            setWorkersList(wList);
        } catch (e) {
            console.error("Failed to load workers list:", e);
        }
    };

    const handleSendAlert = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!alertTitle.trim() || !alertMessage.trim()) {
            alert("कृपया अलर्ट का शीर्षक और संदेश दर्ज करें।");
            return;
        }
        setSendingAlert(true);
        try {
            await sendWarRoomAlert({
                assemblyId,
                targetType: alertTargetType,
                targetId: alertTargetWorkerId ? Number(alertTargetWorkerId) : undefined,
                boothNumber: alertTargetBooth ? Number(alertTargetBooth) : undefined,
                title: alertTitle.trim(),
                message: alertMessage.trim(),
                priority: alertPriority
            });
            setAlertSuccessMsg("अलर्ट सफलतापूर्वक भेजा गया और वॉर रूम में दर्ज हो गया!");
            setAlertTitle('');
            setAlertMessage('');
            load();
            if (selectedBoothNumber) {
                const updated = await getBoothWarRoomDetails(selectedBoothNumber, assemblyId);
                setBoothDetails(updated);
            }
            setTimeout(() => {
                setShowAlertModal(false);
                setAlertSuccessMsg(null);
            }, 1500);
        } catch (err: any) {
            alert(err.message || "अलर्ट भेजने में विफल।");
        } finally {
            setSendingAlert(false);
        }
    };

    const handleReportBoothIncident = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedBoothNumber || !incidentTitle.trim()) return;
        setSubmittingIncident(true);
        try {
            await sendWarRoomAlert({
                assemblyId,
                targetType: 'BOOTH',
                boothNumber: selectedBoothNumber,
                title: incidentTitle.trim(),
                message: incidentDesc.trim() || 'बूथ पर आपातकालीन स्थिति दर्ज की गई।',
                priority: incidentPriority
            });
            setIncidentTitle('');
            setIncidentDesc('');
            setShowBoothIncidentForm(false);
            load();
            const updated = await getBoothWarRoomDetails(selectedBoothNumber, assemblyId);
            setBoothDetails(updated);
        } catch (err: any) {
            alert(err.message || "शिकायत दर्ज करने में विफल।");
        } finally {
            setSubmittingIncident(false);
        }
    };

    const filteredBooths = useMemo(() => {
        if (!data?.booths) return [];
        let filtered = [...data.booths];
        if (filter === 'Alert') filtered = filtered.filter((b: any) => b.status === 'Alert');
        if (filter === 'Low') filtered = filtered.filter((b: any) => (b.turnout || 0) < 30);
        if (filter === 'High') filtered = filtered.filter((b: any) => (b.turnout || 0) > 60);

        if (searchTerm) {
            filtered = filtered.filter((b: any) =>
                b.number.toString().includes(searchTerm) ||
                (b.name && b.name.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        // Scope to assigned booth if user is a Booth Manager
        const myBoothNum = (session?.user as any)?.boothNumber;
        const currentRole = (session?.user as any)?.role;
        const currentWorkerType = (session?.user as any)?.workerType;
        if (myBoothNum && (currentRole === 'WORKER' || currentRole === 'BOOTH_MANAGER' || currentWorkerType === 'BOOTH_MANAGER')) {
            filtered = filtered.filter((b: any) => Number(b.number) === Number(myBoothNum));
        }

        return filtered.sort((a: any, b: any) => {
            if (a.status === 'Alert' && b.status !== 'Alert') return -1;
            if (a.status !== 'Alert' && b.status === 'Alert') return 1;
            return a.number - b.number;
        });
    }, [data?.booths, filter, searchTerm, session?.user]);

    if (loading) {
        return (
            <div style={{ height: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexDirection: 'column', gap: '20px' }}>
                <div className="animate-spin" style={{ width: '40px', height: '40px', border: '4px solid #F1F5F9', borderTopColor: '#2563EB', borderRadius: '50%' }}></div>
                <p style={{ fontWeight: '700' }}>वार रूम डेटा लोड हो रहा है...</p>
            </div>
        );
    }

    if (!data) {
        return (
            <div style={{ height: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', flexDirection: 'column', gap: '16px', textAlign: 'center', padding: '20px' }}>
                <AlertTriangle size={48} color="#F59E0B" />
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0F172A' }}>वार रूम डेटा लोड नहीं हो सका</h3>
                <p style={{ fontSize: '14px', color: '#64748B' }}>कृपया इंटरनेट कनेक्शन जाँचें या पुनः प्रयास करें।</p>
                <button
                    onClick={load}
                    style={{ background: '#2563EB', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' }}
                >
                    पुनः लोड करें
                </button>
            </div>
        );
    }

    const stats = {
        avgTurnout: 0,
        totalVoted: 0,
        totalVoters: 0,
        activeIncidents: 0,
        incidents: [],
        resolvedIncidents: [],
        ...(data?.stats || {})
    };

    if (!Array.isArray(stats.incidents)) stats.incidents = [];
    if (!Array.isArray(stats.resolvedIncidents)) stats.resolvedIncidents = [];

    return (
        <div className="stagger-entrance" style={{ padding: isMobile ? '10px' : '24px', maxWidth: '1600px', margin: '0 auto', fontFamily: 'var(--font-geist-sans)', overflowX: 'hidden' }}>

            {/* 1. HEADER & STATS BANNER */}
            <div style={{
                background: 'linear-gradient(135deg, #0F172A, #1E293B)',
                borderRadius: isMobile ? '24px' : '32px',
                padding: isMobile ? '24px' : '36px',
                color: 'white',
                marginBottom: isMobile ? '24px' : '32px',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 20px 40px -10px rgba(15, 23, 42, 0.3)'
            }}>
                <div style={{ display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: isMobile ? 'stretch' : 'center', position: 'relative', zIndex: 10, gap: isMobile ? '14px' : '16px', flexWrap: 'nowrap' }}>
                    {/* Left: Title */}
                    <h1 style={{ fontSize: isMobile ? '20px' : '22px', fontWeight: '950', display: 'flex', alignItems: 'center', gap: '10px', letterSpacing: '-0.5px', margin: 0, color: 'white', whiteSpace: 'nowrap' }}>
                        <Activity size={24} color="#EF4444" /> मतदान वॉर रूम - LIVE
                    </h1>

                    {/* Center: Live Tracking Badge + Clock */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: isMobile ? 'flex-start' : 'center', flexWrap: 'wrap' }}>
                        <span style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#FCA5A5', padding: '6px 14px', borderRadius: '24px', fontSize: '12.5px', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '8px', letterSpacing: '0.5px' }}>
                            <div style={{ width: '9px', height: '9px', borderRadius: '50%', background: '#EF4444' }} className="animate-ping"></div> LIVE TRACKING
                        </span>

                        <LiveClock />
                    </div>

                    {/* Right: Alert Action Button */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'stretch' : 'flex-end' }}>
                        <button
                            onClick={() => handleOpenAlertModal()}
                            style={{
                                width: isMobile ? '100%' : 'auto',
                                background: 'linear-gradient(135deg, #EF4444, #DC2626)',
                                color: 'white',
                                border: 'none',
                                padding: isMobile ? '12px 16px' : '10px 20px',
                                borderRadius: '14px',
                                fontWeight: '900',
                                fontSize: '13.5px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                boxShadow: '0 8px 20px -4px rgba(239, 68, 68, 0.5)',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            <Megaphone size={16} /> 📢 अलर्ट / निर्देश भेजें
                        </button>
                    </div>
                </div>

                {/* STATS + LIVE DYNAMIC VOTES BAR CHART SECTION */}
                {(() => {
                    const totalVoted = stats.totalVoted || 0;
                    
                    // Prepare candidate/party live data
                    const defaultParties = [
                        { id: 'sp', name: 'समाजवादी पार्टी (सपा)', candidate: 'राहुल कुमार वर्मा (प्रत्याशी)', color: '#EF4444', symbol: '🚴', isTarget: true, count: Math.round(totalVoted * 0.54) },
                        { id: 'bjp', name: 'भारतीय जनता पार्टी (भाजपा)', candidate: 'मुख्य प्रतिद्वंद्वी', color: '#F97316', symbol: '🪷', isTarget: false, count: Math.round(totalVoted * 0.33) },
                        { id: 'bsp', name: 'बहुजन समाज पार्टी (बसपा)', candidate: 'प्रत्याशी', color: '#3B82F6', symbol: '🐘', isTarget: false, count: Math.round(totalVoted * 0.08) },
                        { id: 'inc', name: 'कांग्रेस / अन्य', candidate: 'अन्य प्रत्याशी', color: '#06B6D4', symbol: '✋', isTarget: false, count: Math.round(totalVoted * 0.05) }
                    ];

                    const partyList = (stats.partyStats && stats.partyStats.length > 0)
                        ? stats.partyStats.map((ps: any) => ({
                            ...ps,
                            symbol: ps.symbol || (ps.name?.includes('सपा') ? '🚴' : ps.name?.includes('भाजपा') ? '🪷' : ps.name?.includes('बसपा') ? '🐘' : ps.name?.includes('पता नहीं') ? '❓' : '🏛️'),
                            isTarget: ps.isTarget || ps.name?.includes('सपा') || ps.name?.includes('SP')
                        }))
                        : defaultParties;

                    // Sort so candidate with highest votes is first
                    const sortedParties = [...partyList].sort((a, b) => (b.count || 0) - (a.count || 0));
                    const maxPartyVotes = Math.max(...sortedParties.map(p => p.count || 0), 1);
                    const ourCandidateParty = partyList.find(p => p.isTarget) || sortedParties[0];
                    const ourVotes = ourCandidateParty?.count || Math.round(totalVoted * 0.54);

                    return (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, 1fr)',
                            gap: isMobile ? '16px' : '24px',
                            marginTop: isMobile ? '20px' : '28px',
                            position: 'relative',
                            zIndex: 10
                        }}>
                            {/* LEFT: 5 COMPACT STAT CARDS IN 2 COLUMNS (EQUAL 50% AREA) */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(2, 1fr)',
                                gap: '12px'
                            }}>
                                {/* Card 1: कुल मतदाता */}
                                <div style={{
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                    padding: '12px 14px',
                                    borderRadius: '16px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08), 0 4px 12px rgba(0,0,0,0.2)'
                                }}>
                                    <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '800' }}>कुल मतदाता</div>
                                    <div style={{ fontSize: '18px', fontWeight: '950', color: '#E2E8F0' }}>
                                        {stats.totalVoters?.toLocaleString() || 0}
                                    </div>
                                </div>

                                {/* Card 2: कुल मतदान */}
                                <div style={{
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                    padding: '12px 14px',
                                    borderRadius: '16px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08), 0 4px 12px rgba(0,0,0,0.2)'
                                }}>
                                    <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '800' }}>कुल मतदान</div>
                                    <div style={{ fontSize: '18px', fontWeight: '950', color: '#FFFFFF' }}>
                                        {stats.totalVoted?.toLocaleString() || 0}
                                    </div>
                                </div>

                                {/* Card 3: मतदान प्रतिशत */}
                                <div style={{
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '1px solid rgba(255, 255, 255, 0.12)',
                                    padding: '12px 14px',
                                    borderRadius: '16px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.08), 0 4px 12px rgba(0,0,0,0.2)'
                                }}>
                                    <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '800' }}>मतदान प्रतिशत</div>
                                    <div style={{ fontSize: '18px', fontWeight: '950', color: stats.avgTurnout > 50 ? '#4ADE80' : '#FCD34D' }}>
                                        {stats.avgTurnout}%
                                    </div>
                                </div>

                                {/* Card 4: हमारे वोट */}
                                <div style={{
                                    background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.22) 0%, rgba(185, 28, 28, 0.22) 100%)',
                                    border: '1.5px solid rgba(239, 68, 68, 0.45)',
                                    padding: '12px 14px',
                                    borderRadius: '16px',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    boxShadow: '0 4px 14px rgba(239, 68, 68, 0.25), inset 0 1px 1px rgba(255,255,255,0.1)'
                                }}>
                                    <div style={{ fontSize: '12px', color: '#FCA5A5', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <span>🚴</span> हमारे वोट
                                    </div>
                                    <div style={{ fontSize: '19px', fontWeight: '950', color: '#FCA5A5' }}>
                                        {ourVotes.toLocaleString()}
                                    </div>
                                </div>

                                {/* Card 5: सक्रिय अलर्ट */}
                                <div
                                    onClick={() => setShowDrawer(true)}
                                    style={{
                                        gridColumn: '1 / -1',
                                        background: (stats.activeIncidents || 0) > 0 ? 'rgba(239, 68, 68, 0.22)' : 'rgba(255, 255, 255, 0.05)',
                                        border: (stats.activeIncidents || 0) > 0 ? '1.5px solid #EF4444' : '1px solid rgba(255, 255, 255, 0.12)',
                                        padding: '12px 16px',
                                        borderRadius: '16px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        cursor: 'pointer',
                                        boxShadow: (stats.activeIncidents || 0) > 0 ? '0 4px 16px rgba(239,68,68,0.3)' : 'inset 0 1px 1px rgba(255,255,255,0.08), 0 4px 12px rgba(0,0,0,0.2)',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    <div style={{ fontSize: '13px', color: (stats.activeIncidents || 0) > 0 ? '#FCA5A5' : '#E2E8F0', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span>🚨</span> सक्रिय अलर्ट
                                    </div>
                                    <div style={{
                                        fontSize: '16px',
                                        fontWeight: '950',
                                        color: (stats.activeIncidents || 0) > 0 ? '#EF4444' : '#4ADE80',
                                        background: (stats.activeIncidents || 0) > 0 ? '#FEE2E2' : 'rgba(74, 222, 128, 0.15)',
                                        padding: '3px 14px',
                                        borderRadius: '12px',
                                        boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                                    }}>
                                        {stats.activeIncidents || 0}
                                    </div>
                                </div>
                            </div>

                            {/* RIGHT: LIVE DYNAMIC VOTES BAR CHART (EQUAL 50% AREA) */}
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.04)',
                                border: '1px solid rgba(255, 255, 255, 0.1)',
                                borderRadius: '24px',
                                padding: isMobile ? '16px 14px' : '20px 24px',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.06), 0 8px 24px rgba(0,0,0,0.25)'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} className="animate-ping" />
                                        <span style={{ fontSize: '12px', fontWeight: '900', color: '#F8FAFC', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                            📊 लाइव पार्टी व प्रत्याशी वोट रुझान (Live Votes Chart)
                                        </span>
                                    </div>
                                    <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '8px' }}>
                                        हर वोट के साथ स्वतः अपडेट
                                    </span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                    {sortedParties.map((p, pIdx) => {
                                        const count = p.count || 0;
                                        const sharePct = totalVoted > 0 ? Math.round((count / totalVoted) * 100) : (pIdx === 0 ? 54 : 33);
                                        const widthPct = Math.max(12, Math.round((count / maxPartyVotes) * 100));
                                        const isLeader = pIdx === 0;

                                        return (
                                            <div key={p.id || pIdx} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <span style={{ fontSize: '15px' }}>{p.symbol}</span>
                                                        <span style={{ fontWeight: isLeader ? '950' : '800', color: isLeader ? '#FFFFFF' : '#CBD5E1' }}>
                                                            {p.name}
                                                        </span>
                                                        {isLeader && (
                                                            <span style={{ fontSize: '10px', fontWeight: '900', background: 'linear-gradient(135deg, #10B981, #059669)', color: 'white', padding: '1px 7px', borderRadius: '8px', boxShadow: '0 2px 6px rgba(16,185,129,0.3)' }}>
                                                                👑 बढ़त
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                        <span style={{ fontWeight: '950', fontSize: isLeader ? '15px' : '13px', color: p.color }}>
                                                            {count.toLocaleString()} वोट
                                                        </span>
                                                        <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '800' }}>
                                                            ({sharePct}%)
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* 3D Cylindrical Bar Container & Track */}
                                                <div style={{
                                                    width: '100%',
                                                    height: isLeader ? '20px' : '16px',
                                                    background: 'rgba(15, 23, 42, 0.75)',
                                                    borderRadius: '999px',
                                                    overflow: 'hidden',
                                                    position: 'relative',
                                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.7), inset 0 -1px 2px rgba(255, 255, 255, 0.05)'
                                                }}>
                                                    <div style={{
                                                        width: `${widthPct}%`,
                                                        height: '100%',
                                                        background: `linear-gradient(180deg, rgba(255, 255, 255, 0.4) 0%, ${p.color} 30%, ${p.color} 70%, rgba(0, 0, 0, 0.4) 100%)`,
                                                        borderRadius: '999px',
                                                        transition: 'width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
                                                        boxShadow: `0 2px 6px rgba(0, 0, 0, 0.5), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.75), inset 0 -2px 3px rgba(0, 0, 0, 0.5), 0 0 14px ${p.color}55`,
                                                        position: 'relative'
                                                    }}>
                                                        {/* Top specular highlight pill */}
                                                        <div style={{
                                                            position: 'absolute',
                                                            top: '1px',
                                                            left: '4px',
                                                            right: '4px',
                                                            height: '35%',
                                                            borderRadius: '999px',
                                                            background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.65) 0%, rgba(255, 255, 255, 0) 100%)',
                                                            pointerEvents: 'none'
                                                        }} />
                                                        {isLeader && (
                                                            <div style={{
                                                                position: 'absolute',
                                                                inset: 0,
                                                                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                                                                animation: 'barGleam 2.5s infinite linear'
                                                            }} />
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    );
                })()}

                {/* DECORATIVE BACKGROUND GLOW */}
                <div style={{ position: 'absolute', top: '-20%', right: '-10%', width: '600px', height: '600px', background: 'radial-gradient(circle, rgba(37, 99, 235, 0.15) 0%, rgba(0,0,0,0) 70%)', pointerEvents: 'none' }}></div>
            </div>

            {/* 🚨 LIVE VIGILANCE ALERTS (MCC & Booth Tension Alerts) */}
            {vigilanceAlerts && vigilanceAlerts.filter(a => a.status === 'active').length > 0 && (
                <div style={{ background: 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)', border: '2px solid #FCA5A5', borderRadius: '20px', padding: '18px 24px', marginBottom: '24px', boxShadow: '0 8px 20px rgba(239, 68, 68, 0.15)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#EF4444' }} className="animate-ping" />
                            <h3 style={{ fontSize: '17px', fontWeight: 900, color: '#991B1B', margin: 0 }}>
                                🚨 लाइव विजिलेंस अलर्ट ({vigilanceAlerts.filter(a => a.status === 'active').length} सक्रिय)
                            </h3>
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: 800, color: '#DC2626', background: 'white', padding: '4px 10px', borderRadius: '8px' }}>
                            तत्काल हस्तक्षेप आवश्यक
                        </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {vigilanceAlerts.filter(a => a.status === 'active').map(alert => (
                            <div key={alert.id} style={{ background: 'white', borderRadius: '14px', padding: '14px 18px', border: '1px solid #FECACA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                                <div style={{ flex: 1, minWidth: '240px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        <span style={{ background: '#DC2626', color: 'white', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 900 }}>
                                            बूथ #{alert.boothNumber}
                                        </span>
                                        <span style={{ fontWeight: 800, color: '#0F172A', fontSize: '14px' }}>
                                            {alert.alertType === 'cash_liquor_distribution' ? '💰 शराब / नकद वितरण' :
                                             alert.alertType === 'fake_voting_attempt' ? '🗳️ फर्जी मतदान प्रयास' :
                                             alert.alertType === 'booth_tension' ? '⚡ बूथ पर तनाव / दबाव' :
                                             alert.alertType === 'evm_malfunction' ? '⚙️ ईवीएम खराबी' : '📢 आचार संहिता उल्लंघन (MCC)'}
                                        </span>
                                        <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                                            • {alert.reportedByName || 'बूथ इंचार्ज'} ({new Date(alert.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })})
                                        </span>
                                    </div>
                                    {alert.description && (
                                        <div style={{ fontSize: '13px', color: '#475569', marginTop: '4px', fontWeight: 600 }}>
                                            {alert.description}
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                        onClick={async () => {
                                            await updateVigilanceAlertStatus(alert.id, 'escalated_to_eci');
                                            load();
                                        }}
                                        style={{ padding: '6px 12px', background: '#DC2626', color: 'white', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                                    >
                                        ECI को सूचित
                                    </button>
                                    <button
                                        onClick={async () => {
                                            await updateVigilanceAlertStatus(alert.id, 'resolved');
                                            load();
                                        }}
                                        style={{ padding: '6px 12px', background: '#10B981', color: 'white', border: 'none', borderRadius: '8px', fontSize: '12px', fontWeight: 800, cursor: 'pointer' }}
                                    >
                                        ✓ निस्तारित
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* 2. BOOTH MONITORING BAR & SEARCH */}
            <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                <div>
                    <h2 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: '950', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px', margin: 0 }}>
                        <div style={{ width: '12px', height: '12px', background: '#10B981', borderRadius: '50%', boxShadow: '0 0 0 4px #D1FAE5' }}></div>
                        बूथ लाइव स्थिति ({filteredBooths.length})
                    </h2>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
                    <div style={{ position: 'relative', flex: isMobile ? 1 : 'none' }}>
                        <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} size={16} />
                        <input
                            placeholder="बूथ नंबर या नाम से खोजें..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ padding: '10px 16px 10px 38px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontWeight: '700', fontSize: '13px', width: isMobile ? '100%' : '220px', background: 'white' }}
                        />
                    </div>
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', outline: 'none', fontWeight: '800', fontSize: '13px', background: 'white', cursor: 'pointer' }}
                    >
                        <option value="All">सभी बूथ ({data.booths?.length || 0})</option>
                        <option value="Alert">⚠️ केवल अलर्ट्स</option>
                        <option value="Low">🔻 कम मतदान (&lt;30%)</option>
                        <option value="High">🔥 तेज़ मतदान (&gt;60%)</option>
                    </select>
                    <button
                        onClick={() => setShowDrawer(true)}
                        style={{
                            background: '#0F172A',
                            color: 'white',
                            padding: '10px 18px',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '13px',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                        }}
                    >
                        शिकायतें <span style={{ background: '#EF4444', padding: '2px 7px', borderRadius: '6px', fontSize: '11px', fontWeight: '900' }}>{stats.activeIncidents || 0}</span>
                    </button>
                </div>
            </div>

            {/* 3. INTERACTIVE BOOTH GRID (CLICKABLE CARDS) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: isMobile ? '12px' : '16px' }}>
                {filteredBooths.slice(0, visibleBoothCount).map((b: any) => {
                    const isAlert = b.status === 'Alert';
                    const isLow = b.turnout < 30;
                    return (
                        <div
                            key={b.id}
                            onClick={() => handleBoothClick(b.number)}
                            style={{
                                background: 'white',
                                borderRadius: '20px',
                                padding: '20px',
                                border: isAlert ? '2px solid #EF4444' : '1px solid #E2E8F0',
                                animation: isAlert ? 'pulse-soft-red 2s infinite' : 'none',
                                position: 'relative',
                                overflow: 'hidden',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                            }}
                            className="hover:shadow-lg hover:border-blue-400"
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                                <div>
                                    <div style={{ fontSize: '11px', fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                        बूथ #{b.number}
                                    </div>
                                    <div style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>
                                        {b.name || `बूथ संख्या ${b.number}`}
                                    </div>
                                </div>
                                <div style={{
                                    background: isLow ? '#FEF2F2' : (b.turnout > 60 ? '#F0FDF4' : '#EFF6FF'),
                                    padding: '4px 12px',
                                    borderRadius: '10px',
                                    fontSize: '16px',
                                    fontWeight: '950',
                                    color: isLow ? '#EF4444' : (b.turnout > 60 ? '#16A34A' : '#2563EB')
                                }}>
                                    {b.turnout}%
                                </div>
                            </div>

                            {/* Progress bar */}
                            <div style={{ height: '7px', width: '100%', background: '#F1F5F9', borderRadius: '4px', overflow: 'hidden', marginBottom: '10px' }}>
                                <div style={{
                                    width: `${Math.min(100, b.turnout)}%`,
                                    height: '100%',
                                    background: isLow ? '#EF4444' : (b.turnout > 60 ? '#10B981' : '#2563EB'),
                                    transition: 'width 0.5s ease-in-out'
                                }}></div>
                            </div>

                            {/* Booth Support Status Summary */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '800', marginBottom: '12px', background: '#F8FAFC', padding: '6px 10px', borderRadius: '8px' }}>
                                <span style={{ color: (b.supportPercent || 0) > 50 ? '#16A34A' : ((b.supportPercent || 0) > 30 ? '#D97706' : '#DC2626'), fontWeight: '950', fontSize: '14px' }}>
                                    {b.supportPercent || 0}%
                                </span>
                                <span style={{ color: '#64748B', fontSize: '11px' }}>🟩 {b.supportStats?.support || 0} | ⬜ {b.supportStats?.neutral || 0} | 🟥 {b.supportStats?.oppose || 0}</span>
                            </div>

                            {isAlert && (
                                <div style={{ fontSize: '11px', fontWeight: '800', color: '#EF4444', background: '#FEF2F2', padding: '6px 10px', borderRadius: '8px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <AlertTriangle size={14} /> सक्रिय अलर्ट दर्ज है
                                </div>
                            )}

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: '800', color: '#64748B', borderTop: '1px solid #F1F5F9', paddingTop: '12px' }}>
                                <span>{b.voted} / {b.total} वोट पड़े</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            openBoothTransportModal(b.number, b.name || `बूथ संख्या ${b.number}`);
                                        }}
                                        style={{
                                            background: '#FEF3C7',
                                            color: '#92400E',
                                            border: '1px solid #FCD34D',
                                            padding: '4px 9px',
                                            borderRadius: '8px',
                                            fontSize: '11.5px',
                                            fontWeight: '900',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            boxShadow: '0 2px 4px rgba(180, 83, 9, 0.1)',
                                            transition: 'transform 0.1s ease'
                                        }}
                                        title="इस बूथ के पोलिंग स्टेशन का वाहन व ड्राइवर देखें"
                                    >
                                        <Truck size={13} />
                                        <span>वाहन</span>
                                    </button>
                                    <span style={{ color: '#2563EB', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                        कमांड <ArrowUpRight size={14} />
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Load More Booths Button */}
            {filteredBooths.length > visibleBoothCount && (
                <div style={{ textAlign: 'center', marginTop: '24px', marginBottom: '16px' }}>
                    <button
                        onClick={() => setVisibleBoothCount(prev => prev + 60)}
                        style={{
                            background: '#0F172A',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '12px 28px',
                            borderRadius: '16px',
                            fontWeight: '800',
                            fontSize: '14px',
                            cursor: 'pointer',
                            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)',
                            transition: 'all 0.2s ease'
                        }}
                    >
                        + और बूथ देखें ({filteredBooths.length - visibleBoothCount} बूथ शेष)
                    </button>
                </div>
            )}

            {/* ============================================================ */}
            {/* 4. BOOTH COMMAND & ACTION MODAL (CLICKED BOOTH) */}
            {/* ============================================================ */}
            {selectedBoothNumber !== null && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(15, 23, 42, 0.7)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: isMobile ? '12px' : '24px', backdropFilter: 'blur(6px)' }}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        width: '100%',
                        maxWidth: '750px',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                        display: 'flex',
                        flexDirection: 'column',
                        position: 'relative'
                    }}>
                        {/* Modal Header */}
                        <div style={{ padding: '20px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAFC', position: 'sticky', top: 0, zIndex: 10 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '950', fontSize: '18px' }}>
                                    #{selectedBoothNumber}
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: 0 }}>
                                        {boothDetails?.booth?.name || `बूथ #${selectedBoothNumber}`}
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#64748B', fontWeight: '700', margin: '2px 0 0 0' }}>
                                        📍 {boothDetails?.booth?.location || 'विधानसभा क्षेत्र'}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => { setSelectedBoothNumber(null); setBoothDetails(null); }}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '10px', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748B' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            {loadingBoothDetails ? (
                                <div style={{ padding: '60px', textAlign: 'center', color: '#64748B' }}>
                                    <Loader2 className="animate-spin" size={36} style={{ margin: '0 auto 12px auto', color: '#2563EB' }} />
                                    <p style={{ fontWeight: '800' }}>बूथ विवरण व टीम लोड हो रही है...</p>
                                </div>
                            ) : boothDetails ? (
                                <>
                                    {/* Turnout Summary Cards */}
                                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: '12px' }}>
                                        <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>मतदान प्रतिशत</div>
                                            <div style={{ fontSize: '24px', fontWeight: '950', color: boothDetails.booth.turnout < 30 ? '#EF4444' : '#16A34A', marginTop: '2px' }}>
                                                {boothDetails.booth.turnout}%
                                            </div>
                                        </div>
                                        <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>कुल मतदाता</div>
                                            <div style={{ fontSize: '24px', fontWeight: '950', color: '#0F172A', marginTop: '2px' }}>
                                                {boothDetails.booth.totalVoters}
                                            </div>
                                        </div>
                                        <div style={{ background: '#F0FDF4', padding: '14px', borderRadius: '14px', border: '1px solid #DCFCE7' }}>
                                            <div style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', textTransform: 'uppercase' }}>वोट डल चुके</div>
                                            <div style={{ fontSize: '24px', fontWeight: '950', color: '#16A34A', marginTop: '2px' }}>
                                                {boothDetails.booth.votedCount}
                                            </div>
                                        </div>
                                        <div style={{ background: '#FEF2F2', padding: '14px', borderRadius: '14px', border: '1px solid #FEE2E2' }}>
                                            <div style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800', textTransform: 'uppercase' }}>बाकी वोटर्स</div>
                                            <div style={{ fontSize: '24px', fontWeight: '950', color: '#EF4444', marginTop: '2px' }}>
                                                {boothDetails.booth.pendingCount}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Support Status Banner in Booth Modal */}
                                    {boothDetails.booth?.supportStats && (
                                        <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', padding: '14px 18px', borderRadius: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                                            <div>
                                                <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase' }}>समर्थन</div>
                                                <div style={{ fontSize: '18px', fontWeight: '950', color: '#15803D', marginTop: '2px' }}>
                                                    {boothDetails.booth.supportPercent}% पक्ष में
                                                </div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                                <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#DCFCE7', color: '#166534', fontSize: '12px', fontWeight: '800' }}>
                                                    ✓ समर्थक: {boothDetails.booth.supportStats.support || 0}
                                                </span>
                                                <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#F1F5F9', color: '#475569', fontSize: '12px', fontWeight: '800' }}>
                                                    ● न्यूट्रल: {boothDetails.booth.supportStats.neutral || 0}
                                                </span>
                                                <span style={{ padding: '4px 10px', borderRadius: '8px', background: '#FEE2E2', color: '#991B1B', fontSize: '12px', fontWeight: '800' }}>
                                                    ✗ विरोधी: {boothDetails.booth.supportStats.oppose || 0}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Quick Actions Row */}
                                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                        <Link
                                            href={`/voters?booth=${selectedBoothNumber}`}
                                            target="_blank"
                                            style={{
                                                flex: 1,
                                                background: '#EFF6FF',
                                                color: '#2563EB',
                                                border: '1px solid #DBEAFE',
                                                padding: '12px 16px',
                                                borderRadius: '12px',
                                                fontWeight: '800',
                                                fontSize: '13px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                textDecoration: 'none'
                                            }}
                                        >
                                            <Users size={16} /> 📋 इस बूथ की मतदाता सूची देखें <ExternalLink size={14} />
                                        </Link>

                                        <button
                                            onClick={() => setShowBoothIncidentForm(!showBoothIncidentForm)}
                                            style={{
                                                background: '#FEF2F2',
                                                color: '#EF4444',
                                                border: '1px solid #FECACA',
                                                padding: '12px 16px',
                                                borderRadius: '12px',
                                                fontWeight: '800',
                                                fontSize: '13px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px'
                                            }}
                                        >
                                            <AlertOctagon size={16} /> 🚨 इस बूथ पर शिकायत / अलर्ट दर्ज करें
                                        </button>

                                        <button
                                            onClick={() => handleOpenAlertModal(selectedBoothNumber)}
                                            style={{
                                                background: '#0F172A',
                                                color: 'white',
                                                border: 'none',
                                                padding: '12px 16px',
                                                borderRadius: '12px',
                                                fontWeight: '800',
                                                fontSize: '13px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px'
                                            }}
                                        >
                                            <Send size={16} /> 📢 बूथ टीम को निर्देश भेजें
                                        </button>
                                    </div>

                                    {/* Embedded Booth Incident Form */}
                                    {showBoothIncidentForm && (
                                        <form onSubmit={handleReportBoothIncident} style={{ background: '#FFF1F2', padding: '18px', borderRadius: '16px', border: '1px solid #FECDD3', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                            <div style={{ fontSize: '14px', fontWeight: '900', color: '#9F1239', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <AlertTriangle size={16} /> बूथ #{selectedBoothNumber} पर नई शिकायत / इमरजेंसी अलर्ट दर्ज करें
                                            </div>
                                            <input
                                                placeholder="शिकायत का शीर्षक (जैसे: EVM खराबी, धीमी वोटिंग, सुरक्षा समस्या)..."
                                                value={incidentTitle}
                                                onChange={(e) => setIncidentTitle(e.target.value)}
                                                required
                                                style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid #FDA4AF', outline: 'none', fontWeight: '700', fontSize: '13px', background: 'white' }}
                                            />
                                            <textarea
                                                placeholder="विवरण (आवश्यकता, स्थान, संपर्क व्यक्ति)..."
                                                value={incidentDesc}
                                                onChange={(e) => setIncidentDesc(e.target.value)}
                                                rows={2}
                                                style={{ padding: '10px 14px', borderRadius: '10px', border: '1px solid #FDA4AF', outline: 'none', fontWeight: '600', fontSize: '13px', background: 'white' }}
                                            />
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <select
                                                    value={incidentPriority}
                                                    onChange={(e) => setIncidentPriority(e.target.value)}
                                                    style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #FDA4AF', fontWeight: '800', fontSize: '12px', background: 'white' }}
                                                >
                                                    <option value="Urgent">🔴 अति आवश्यक (Urgent)</option>
                                                    <option value="High">🟠 उच्च प्राथमिकता (High)</option>
                                                    <option value="Medium">🟡 सामान्य (Medium)</option>
                                                </select>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    <button type="button" onClick={() => setShowBoothIncidentForm(false)} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#E2E8F0', fontWeight: '800', fontSize: '12px', cursor: 'pointer' }}>रद्द करें</button>
                                                    <button type="submit" disabled={submittingIncident} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#E11D48', color: 'white', fontWeight: '900', fontSize: '12px', cursor: 'pointer' }}>
                                                        {submittingIncident ? 'दर्ज हो रहा है...' : 'दर्ज करें'}
                                                    </button>
                                                </div>
                                            </div>
                                        </form>
                                    )}

                                    {/* BOOTH MANAGER SECTION */}
                                    <div style={{ border: '1px solid #E2E8F0', borderRadius: '18px', padding: '18px', background: '#FAFAFA' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <UserCheck size={16} color="#2563EB" /> बूथ मैनेजर (Booth Incharge)
                                        </div>
                                        {boothDetails.boothManager ? (
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                                                <div>
                                                    <div style={{ fontSize: '16px', fontWeight: '950', color: '#0F172A' }}>
                                                        {boothDetails.boothManager.name}
                                                    </div>
                                                    <div style={{ fontSize: '13px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>
                                                        📞 {boothDetails.boothManager.mobile || 'नंबर उपलब्ध नहीं'}
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    {boothDetails.boothManager.mobile && (
                                                        <>
                                                            <a
                                                                href={`tel:${boothDetails.boothManager.mobile}`}
                                                                style={{
                                                                    background: '#10B981', color: 'white', padding: '8px 16px',
                                                                    borderRadius: '10px', fontWeight: '800', fontSize: '13px',
                                                                    textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px'
                                                                }}
                                                            >
                                                                <Phone size={15} /> कॉल करें
                                                            </a>
                                                            <a
                                                                href={`https://wa.me/91${boothDetails.boothManager.mobile}?text=${encodeURIComponent(`नमस्ते ${boothDetails.boothManager.name} जी, मैं वॉर रूम से बात कर रहा हूँ। बूथ #${selectedBoothNumber} पर अभी तक ${boothDetails.booth.turnout}% मतदान हुआ है। कृपया मतदान की गति बढ़ाएँ और कोई समस्या हो तो बताएं।`)}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                style={{
                                                                    background: '#25D366', color: 'white', padding: '8px 16px',
                                                                    borderRadius: '10px', fontWeight: '800', fontSize: '13px',
                                                                    textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '6px'
                                                                }}
                                                            >
                                                                <MessageSquare size={15} /> व्हाट्सएप
                                                            </a>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <div style={{ color: '#EF4444', fontWeight: '700', fontSize: '13px' }}>
                                                ⚠️ इस बूथ पर कोई बूथ मैनेजर नियुक्त नहीं है।
                                            </div>
                                        )}
                                    </div>

                                    {/* PANNA PRAMUKH TEAM SECTION */}
                                    <div style={{ border: '1px solid #E2E8F0', borderRadius: '18px', padding: '18px', background: 'white' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Users size={16} color="#7C3AED" /> पन्ना प्रमुख टीम ({boothDetails.pannaPramukhs.length})
                                            </span>
                                            <span style={{ fontSize: '11px', color: '#94A3B8' }}>पन्ना-वार वोटिंग स्थिति</span>
                                        </div>

                                        {boothDetails.pannaPramukhs.length === 0 ? (
                                            <div style={{ padding: '20px', textAlign: 'center', color: '#94A3B8', fontWeight: '700', fontSize: '13px' }}>
                                                इस बूथ पर अभी तक कोई पन्ना प्रमुख असाइन नहीं है।
                                            </div>
                                        ) : (
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                {boothDetails.pannaPramukhs.map((p: any) => {
                                                    const isLowPanna = p.turnout < 30;
                                                    return (
                                                        <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: isLowPanna ? '#FFF7ED' : '#F8FAFC', padding: '12px 16px', borderRadius: '14px', border: isLowPanna ? '1px solid #FFEDD5' : '1px solid #E2E8F0', flexWrap: 'wrap', gap: '10px' }}>
                                                            <div>
                                                                <div style={{ fontSize: '14px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                    {p.name}
                                                                    <span style={{ background: isLowPanna ? '#FEE2E2' : '#DCFCE7', color: isLowPanna ? '#EF4444' : '#16A34A', fontSize: '11px', padding: '2px 8px', borderRadius: '6px', fontWeight: '900' }}>
                                                                        {p.turnout}% वोटिंग
                                                                    </span>
                                                                </div>
                                                                <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '700', marginTop: '2px' }}>
                                                                    वोट्स: <strong style={{ color: '#16A34A' }}>{p.votedCount}</strong> / कुल: {p.totalVoters} (बाकी: {p.pendingCount})
                                                                </div>
                                                            </div>

                                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                                                {p.mobile && (
                                                                    <>
                                                                        <a
                                                                            href={`tel:${p.mobile}`}
                                                                            style={{ background: '#10B981', color: 'white', padding: '6px 12px', borderRadius: '8px', fontWeight: '800', fontSize: '12px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                        >
                                                                            <Phone size={13} /> कॉल
                                                                        </a>
                                                                        <a
                                                                            href={`https://wa.me/91${p.mobile}?text=${encodeURIComponent(`नमस्ते ${p.name} जी, वॉर रूम से सूचना: आपके पन्ने के कुल ${p.totalVoters} वोटर्स में से अभी तक केवल ${p.votedCount} वोट पड़े हैं (${p.turnout}%)। कृपया बाकी ${p.pendingCount} वोटर्स को तुरंत बूथ तक लाएं!`)}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            style={{ background: '#25D366', color: 'white', padding: '6px 12px', borderRadius: '8px', fontWeight: '800', fontSize: '12px', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                        >
                                                                            <MessageSquare size={13} /> व्हाट्सएप
                                                                        </a>
                                                                    </>
                                                                )}
                                                                <button
                                                                    onClick={() => handleOpenAlertModal(undefined, p.id)}
                                                                    style={{ background: '#0F172A', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '8px', fontWeight: '800', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                                >
                                                                    <Send size={13} /> निर्देश
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* 5. BROADCAST / DIRECT ALERT MODAL (MODERN WARM CLAY THEME WITH RICH DEPTH) */}
            {/* ============================================================ */}
            {showAlertModal && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    width: '100vw',
                    height: '100vh',
                    background: 'rgba(15, 23, 42, 0.7)',
                    zIndex: 10000,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: isMobile ? '12px' : '24px',
                    backdropFilter: 'blur(8px)'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '28px',
                        width: '100%',
                        maxWidth: '620px',
                        maxHeight: '92vh',
                        overflowY: 'auto',
                        border: '1.5px solid rgba(255, 255, 255, 0.8)',
                        boxShadow: '0 30px 60px -12px rgba(15, 23, 42, 0.4), 0 16px 32px -8px rgba(15, 23, 42, 0.2), inset 0 1px 1px #FFFFFF',
                        position: 'relative'
                    }}>
                        {/* Header */}
                        <div style={{
                            padding: isMobile ? '18px 20px' : '22px 28px',
                            borderBottom: '1.5px solid #F1F5F9',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: 'linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div style={{
                                    width: '46px',
                                    height: '46px',
                                    borderRadius: '16px',
                                    background: 'linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%)',
                                    border: '1.5px solid #FCA5A5',
                                    color: '#EF4444',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.2), inset 0 1px 1px #FFFFFF'
                                }}>
                                    <Megaphone size={22} strokeWidth={2.4} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '19px', fontWeight: '950', color: '#0F172A', margin: 0, letterSpacing: '-0.3px' }}>
                                        अलर्ट व निर्देश भेजें
                                    </h3>
                                    <p style={{ fontSize: '12.5px', color: '#64748B', fontWeight: '700', margin: '3px 0 0 0' }}>
                                        वॉर रूम से कार्यकर्ताओं तक सीधा संदेश
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowAlertModal(false)}
                                style={{
                                    background: '#F1F5F9',
                                    border: '1px solid #E2E8F0',
                                    borderRadius: '12px',
                                    width: '38px',
                                    height: '38px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748B',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
                                    transition: 'all 0.15s'
                                }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSendAlert} style={{ padding: isMobile ? '20px' : '26px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {alertSuccessMsg && (
                                <div style={{
                                    background: 'linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)',
                                    border: '1.5px solid #86EFAC',
                                    color: '#15803D',
                                    padding: '14px 18px',
                                    borderRadius: '16px',
                                    fontWeight: '900',
                                    fontSize: '13.5px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    boxShadow: '0 4px 12px rgba(22, 163, 74, 0.15)'
                                }}>
                                    <CheckCircle2 size={20} /> {alertSuccessMsg}
                                </div>
                            )}

                            {/* Target Selection */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>
                                    1. किसे भेजना है (Target Audience):
                                </label>
                                <select
                                    value={alertTargetType}
                                    onChange={(e) => setAlertTargetType(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '13px 16px',
                                        borderRadius: '14px',
                                        border: '1.5px solid #CBD5E1',
                                        fontWeight: '800',
                                        fontSize: '14px',
                                        background: '#F8FAFC',
                                        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                                        outline: 'none',
                                        cursor: 'pointer',
                                        color: '#0F172A'
                                    }}
                                >
                                    <option value="ALL">🌐 पूरी विधानसभा टीम (सभी बूथ मैनेजर व पन्ना प्रमुख)</option>
                                    <option value="BOOTH_MANAGERS">👤 केवल सभी बूथ मैनेजर्स (All Booth Managers)</option>
                                    <option value="PANNA_PRAMUKHS">📄 केवल सभी पन्ना प्रमुख (All Panna Pramukhs)</option>
                                    <option value="BOOTH">🎯 विशिष्ट बूथ टीम (Specific Booth Team)</option>
                                    <option value="WORKER">📱 किसी एक विशेष कार्यकर्ता को (Specific Person)</option>
                                </select>
                            </div>

                            {/* If Target is BOOTH */}
                            {alertTargetType === 'BOOTH' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>
                                        बूथ चुनें:
                                    </label>
                                    <select
                                        value={alertTargetBooth}
                                        onChange={(e) => setAlertTargetBooth(Number(e.target.value))}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '13px 16px',
                                            borderRadius: '14px',
                                            border: '1.5px solid #CBD5E1',
                                            fontWeight: '800',
                                            fontSize: '14px',
                                            background: '#F8FAFC',
                                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                                            outline: 'none',
                                            cursor: 'pointer',
                                            color: '#0F172A'
                                        }}
                                    >
                                        <option value="">-- बूथ संख्या चुनें --</option>
                                        {data.booths?.map((b: any) => (
                                            <option key={b.id} value={b.number}>बूथ #{b.number} - {b.name}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* If Target is WORKER */}
                            {alertTargetType === 'WORKER' && (
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>
                                        कार्यकर्ता चुनें:
                                    </label>
                                    <select
                                        value={alertTargetWorkerId}
                                        onChange={(e) => setAlertTargetWorkerId(Number(e.target.value))}
                                        required
                                        style={{
                                            width: '100%',
                                            padding: '13px 16px',
                                            borderRadius: '14px',
                                            border: '1.5px solid #CBD5E1',
                                            fontWeight: '800',
                                            fontSize: '14px',
                                            background: '#F8FAFC',
                                            boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                                            outline: 'none',
                                            cursor: 'pointer',
                                            color: '#0F172A'
                                        }}
                                    >
                                        <option value="">-- कार्यकर्ता चुनें --</option>
                                        {workersList.map((w: any) => (
                                            <option key={w.id} value={w.id}>
                                                {w.name} ({w.type === 'BOOTH_MANAGER' ? 'बूथ मैनेजर' : (w.type === 'PANNA_PRAMUKH' ? 'पन्ना प्रमुख' : 'कार्यकर्ता')}) - 📞 {w.mobile || w.user?.mobile || 'N/A'} {w.boothNumber ? `(बूथ #${w.boothNumber})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Priority Level */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>
                                    2. प्राथमिकता (Priority Level):
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                                    <button
                                        type="button"
                                        onClick={() => setAlertPriority('Urgent')}
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '14px',
                                            border: alertPriority === 'Urgent' ? '2px solid #EF4444' : '1.5px solid #E2E8F0',
                                            background: alertPriority === 'Urgent' ? 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)' : '#F8FAFC',
                                            boxShadow: alertPriority === 'Urgent' ? '0 4px 12px rgba(239,68,68,0.25), inset 0 1px 1px #FFFFFF' : '0 2px 4px rgba(0,0,0,0.03)',
                                            color: alertPriority === 'Urgent' ? '#DC2626' : '#64748B',
                                            fontWeight: '950',
                                            fontSize: '12.5px',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s'
                                        }}
                                    >
                                        🔴 अति आवश्यक (Urgent)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAlertPriority('High')}
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '14px',
                                            border: alertPriority === 'High' ? '2px solid #F59E0B' : '1.5px solid #E2E8F0',
                                            background: alertPriority === 'High' ? 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)' : '#F8FAFC',
                                            boxShadow: alertPriority === 'High' ? '0 4px 12px rgba(245,158,11,0.25), inset 0 1px 1px #FFFFFF' : '0 2px 4px rgba(0,0,0,0.03)',
                                            color: alertPriority === 'High' ? '#B45309' : '#64748B',
                                            fontWeight: '950',
                                            fontSize: '12.5px',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s'
                                        }}
                                    >
                                        ⚡ टर्नआउट बढ़ाएँ (High)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAlertPriority('Medium')}
                                        style={{
                                            padding: '12px 14px',
                                            borderRadius: '14px',
                                            border: alertPriority === 'Medium' ? '2px solid #3B82F6' : '1.5px solid #E2E8F0',
                                            background: alertPriority === 'Medium' ? 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)' : '#F8FAFC',
                                            boxShadow: alertPriority === 'Medium' ? '0 4px 12px rgba(59,130,246,0.25), inset 0 1px 1px #FFFFFF' : '0 2px 4px rgba(0,0,0,0.03)',
                                            color: alertPriority === 'Medium' ? '#1D4ED8' : '#64748B',
                                            fontWeight: '950',
                                            fontSize: '12.5px',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s'
                                        }}
                                    >
                                        ℹ️ सामान्य निर्देश (Normal)
                                    </button>
                                </div>
                            </div>

                            {/* Title & Message */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>
                                    3. अलर्ट का शीर्षक:
                                </label>
                                <input
                                    placeholder="जैसे: दोपहर 2 बजे तक 50% मतदान का लक्ष्य, धीमी वोटिंग पर तुरंत संज्ञान लें..."
                                    value={alertTitle}
                                    onChange={(e) => setAlertTitle(e.target.value)}
                                    required
                                    style={{
                                        width: '100%',
                                        padding: '13px 16px',
                                        borderRadius: '14px',
                                        border: '1.5px solid #CBD5E1',
                                        fontWeight: '700',
                                        fontSize: '14px',
                                        background: '#F8FAFC',
                                        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                                        outline: 'none',
                                        color: '#0F172A'
                                    }}
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '8px' }}>
                                    4. संदेश / दिशा-निर्देश:
                                </label>
                                <textarea
                                    placeholder="कार्यकर्ताओं के लिए विस्तृत निर्देश लिखें..."
                                    value={alertMessage}
                                    onChange={(e) => setAlertMessage(e.target.value)}
                                    required
                                    rows={3}
                                    style={{
                                        width: '100%',
                                        padding: '13px 16px',
                                        borderRadius: '14px',
                                        border: '1.5px solid #CBD5E1',
                                        fontWeight: '600',
                                        fontSize: '14px',
                                        background: '#F8FAFC',
                                        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.04)',
                                        outline: 'none',
                                        color: '#0F172A'
                                    }}
                                />
                            </div>

                            {/* Buttons */}
                            <div style={{ display: 'flex', gap: '12px', marginTop: '8px', flexWrap: 'wrap' }}>
                                <button
                                    type="submit"
                                    disabled={sendingAlert}
                                    style={{
                                        flex: 1,
                                        minWidth: '220px',
                                        background: 'linear-gradient(180deg, #F87171 0%, #EF4444 35%, #DC2626 100%)',
                                        color: 'white',
                                        border: '1px solid #B91C1C',
                                        padding: '15px 20px',
                                        borderRadius: '16px',
                                        fontWeight: '950',
                                        fontSize: '15px',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '10px',
                                        boxShadow: '0 8px 24px -4px rgba(239, 68, 68, 0.45), inset 0 1.5px 2px rgba(255,255,255,0.4), inset 0 -2px 3px rgba(0,0,0,0.3)',
                                        transition: 'all 0.15s'
                                    }}
                                >
                                    {sendingAlert ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                                    {sendingAlert ? 'अलर्ट भेजा जा रहा है...' : 'अलर्ट जारी करें (Send Broadcast)'}
                                </button>

                                {alertTitle && (
                                    <a
                                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`📢 *[वॉर रूम अलर्ट]*\n\n📌 *${alertTitle}*\n${alertMessage}\n\n- वॉर रूम कमांड सेंटर`)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                            background: 'linear-gradient(180deg, #4ADE80 0%, #22C55E 35%, #16A34A 100%)',
                                            border: '1px solid #15803D',
                                            color: 'white',
                                            padding: '15px 22px',
                                            borderRadius: '16px',
                                            fontWeight: '950',
                                            fontSize: '14px',
                                            textDecoration: 'none',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            boxShadow: '0 8px 24px -4px rgba(34, 197, 94, 0.45), inset 0 1.5px 2px rgba(255,255,255,0.4), inset 0 -2px 3px rgba(0,0,0,0.3)'
                                        }}
                                        title="व्हाट्सएप पर शेयर करें"
                                    >
                                        <MessageSquare size={18} /> व्हाट्सएप
                                    </a>
                                )}
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ============================================================ */}
            {/* 6. INCIDENTS DRAWER (ALL ISSUES) - CONDITIONALLY MOUNTED */}
            {/* ============================================================ */}
            {showDrawer && (
                <>
                    {/* Dark Blurred Backdrop */}
                    <div
                        onClick={() => setShowDrawer(false)}
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            width: '100vw',
                            height: '100vh',
                            background: 'rgba(15, 23, 42, 0.65)',
                            backdropFilter: 'blur(6px)',
                            zIndex: 9999
                        }}
                    />

                    {/* Sliding Drawer Panel */}
                    <div style={{
                        position: 'fixed',
                        top: 0,
                        right: 0,
                        height: '100vh',
                        width: isMobile ? '100%' : '460px',
                        background: '#FAF9F6',
                        zIndex: 10000,
                        boxShadow: '-12px 0 50px rgba(0,0,0,0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        animation: 'slideInRight 0.28s cubic-bezier(0.16, 1, 0.3, 1)'
                    }}>
                        {/* Drawer Header */}
                        <div style={{
                            padding: '22px 24px',
                            borderBottom: '1.5px solid #E2E8F0',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: '#FFFFFF'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '14px',
                                    background: 'linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%)',
                                    border: '1.5px solid #FCA5A5',
                                    color: '#EF4444',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 3px 8px rgba(239,68,68,0.18)'
                                }}>
                                    <AlertTriangle size={20} strokeWidth={2.4} />
                                </div>
                                <div>
                                    <h2 style={{ fontSize: '19px', fontWeight: '950', color: '#0F172A', margin: 0 }}>
                                        शिकायत व अलर्ट नियंत्रण
                                    </h2>
                                    <p style={{ fontSize: '12.5px', color: '#64748B', fontWeight: '700', margin: '2px 0 0 0' }}>
                                        लाइव अलर्ट्स और इतिहास
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowDrawer(false)}
                                style={{
                                    background: '#F1F5F9',
                                    border: '1px solid #CBD5E1',
                                    borderRadius: '12px',
                                    width: '36px',
                                    height: '36px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748B'
                                }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Drawer Tabs */}
                        <div style={{ padding: '8px 16px', borderBottom: '1.5px solid #E2E8F0', display: 'flex', gap: '8px', background: '#FFFFFF' }}>
                            <button
                                onClick={() => setActiveTab('live')}
                                style={{
                                    flex: 1,
                                    padding: '10px 14px',
                                    borderRadius: '12px',
                                    fontWeight: '900',
                                    fontSize: '13px',
                                    border: activeTab === 'live' ? '1.5px solid #EF4444' : '1px solid transparent',
                                    background: activeTab === 'live' ? '#FEF2F2' : 'transparent',
                                    color: activeTab === 'live' ? '#DC2626' : '#64748B',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s'
                                }}
                            >
                                सक्रिय अलर्ट ({stats.incidents.length})
                            </button>
                            <button
                                onClick={() => setActiveTab('history')}
                                style={{
                                    flex: 1,
                                    padding: '10px 14px',
                                    borderRadius: '12px',
                                    fontWeight: '900',
                                    fontSize: '13px',
                                    border: activeTab === 'history' ? '1.5px solid #10B981' : '1px solid transparent',
                                    background: activeTab === 'history' ? '#DCFCE7' : 'transparent',
                                    color: activeTab === 'history' ? '#15803D' : '#64748B',
                                    cursor: 'pointer',
                                    transition: 'all 0.15s'
                                }}
                            >
                                समाधान इतिहास
                            </button>
                        </div>

                        {/* Drawer Content */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: '20px', background: '#F8FAFC' }}>
                            {activeTab === 'live' && (
                                <div style={{ display: 'grid', gap: '14px' }}>
                                    {stats.incidents.length === 0 && (
                                        <div style={{ textAlign: 'center', padding: '50px 20px', color: '#94A3B8', fontWeight: '800' }}>
                                            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🎉</div>
                                            कोई सक्रिय अलर्ट नहीं है
                                        </div>
                                    )}
                                    {stats.incidents.map((incident: any) => (
                                        <div
                                            key={incident.id}
                                            style={{
                                                background: 'white',
                                                padding: '16px',
                                                borderRadius: '18px',
                                                border: '1.5px solid #FECACA',
                                                borderLeft: '5px solid #EF4444',
                                                boxShadow: '0 4px 12px rgba(239,68,68,0.08)'
                                            }}
                                        >
                                            <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                                                <div style={{
                                                    background: '#FEE2E2',
                                                    padding: '8px',
                                                    borderRadius: '12px',
                                                    height: 'fit-content',
                                                    color: '#EF4444'
                                                }}>
                                                    <AlertTriangle size={18} strokeWidth={2.4} />
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ fontSize: '14px', fontWeight: '950', color: '#0F172A' }}>
                                                        {incident.title} {incident.boothNumber ? `(बूथ #${incident.boothNumber})` : ''}
                                                    </div>
                                                    <div style={{ fontSize: '13px', color: '#334155', marginTop: '4px', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                                                        {incident.description}
                                                    </div>
                                                    <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '800', display: 'block', marginTop: '6px' }}>
                                                        {incident.createdAt ? new Date(incident.createdAt).toLocaleTimeString('hi-IN') : '--:--'} • द्वारा: {incident.reportedBy || 'वॉर रूम'}
                                                    </span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={async () => {
                                                    if (confirm('क्या यह समस्या सुलझ गई है?')) {
                                                        await updateIssueStatus(incident.id, 'Resolved');
                                                        load();
                                                    }
                                                }}
                                                style={{
                                                    width: '100%',
                                                    padding: '10px',
                                                    borderRadius: '12px',
                                                    background: 'linear-gradient(180deg, #DCFCE7 0%, #BBF7D0 100%)',
                                                    color: '#15803D',
                                                    border: '1px solid #86EFAC',
                                                    fontWeight: '900',
                                                    fontSize: '13px',
                                                    cursor: 'pointer',
                                                    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.1)'
                                                }}
                                            >
                                                ✓ समाधान हो गया (Mark Resolved)
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {activeTab === 'history' && (
                                <div style={{ display: 'grid', gap: '12px' }}>
                                    {stats.resolvedIncidents?.length === 0 && (
                                        <div style={{ textAlign: 'center', padding: '50px 20px', color: '#94A3B8', fontWeight: '800' }}>
                                            कोई हल की गई शिकायत नहीं है
                                        </div>
                                    )}
                                    {stats.resolvedIncidents?.map((incident: any) => (
                                        <div
                                            key={incident.id}
                                            style={{
                                                background: 'white',
                                                padding: '14px 16px',
                                                borderRadius: '16px',
                                                border: '1.5px solid #E2E8F0',
                                                borderLeft: '5px solid #10B981',
                                                boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                                            }}
                                        >
                                            <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#0F172A' }}>{incident.title}</div>
                                            <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '3px' }}>{incident.description}</div>
                                            <div style={{ fontSize: '11px', color: '#10B981', fontWeight: '900', marginTop: '6px' }}>✓ हल हो चुका है</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* 🚗 BOOTH TRANSPORT / DRIVER DETAILS MODAL */}
            {transportModalBooth && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(6px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '28px',
                        maxWidth: '520px',
                        width: '100%',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: '24px',
                        boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35)',
                        border: '2px solid #FFFFFF'
                    }}>
                        {/* Header */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #F1F5F9', paddingBottom: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '14px',
                                    background: 'linear-gradient(135deg, #F59E0B, #D97706)',
                                    color: 'white',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)'
                                }}>
                                    <Truck size={22} />
                                </div>
                                <div>
                                    <div style={{ fontSize: '11px', fontWeight: '900', color: '#92400E', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                                        पोलिंग स्टेशन वाहन व ड्राइवर
                                    </div>
                                    <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#0F172A', margin: '2px 0 0 0' }}>
                                        बूथ #{transportModalBooth.boothNumber} - {transportModalBooth.boothName}
                                    </h3>
                                </div>
                            </div>
                            <button
                                onClick={() => setTransportModalBooth(null)}
                                style={{
                                    width: '34px',
                                    height: '34px',
                                    borderRadius: '10px',
                                    border: 'none',
                                    background: '#F1F5F9',
                                    color: '#64748B',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    fontWeight: '900',
                                    fontSize: '15px'
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        {loadingBoothTransports ? (
                            <div style={{ padding: '40px 16px', textAlign: 'center', color: '#64748B' }}>
                                <Loader2 size={32} className="animate-spin" style={{ margin: '0 auto 12px', color: '#2563EB' }} />
                                <div style={{ fontSize: '14px', fontWeight: '800' }}>वाहन जानकारी लोड हो रही है...</div>
                            </div>
                        ) : boothTransportsList.length === 0 ? (
                            <div style={{ textAlign: 'center', padding: '36px 16px', background: '#F8FAFC', borderRadius: '20px', border: '1.5px dashed #CBD5E1' }}>
                                <div style={{ fontSize: '38px', marginBottom: '8px' }}>🚗</div>
                                <h4 style={{ fontSize: '16px', fontWeight: '950', color: '#0F172A', margin: '0 0 6px 0' }}>
                                    इस पोलिंग स्टेशन पर अभी कोई वाहन नियुक्त नहीं है
                                </h4>
                                <p style={{ fontSize: '12.5px', color: '#64748B', margin: '0 0 18px 0' }}>
                                    {transportIncharge?.mobile
                                        ? 'मतदाता आवागमन अथवा वाहन सहायता के लिए ट्रांसपोर्ट इंचार्ज से संपर्क करें या नया वाहन नियुक्त करें।'
                                        : 'मतदाता आवागमन सहायता हेतु इस स्टेशन के लिए नया वाहन नियुक्त करें।'}
                                </p>
                                <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    {transportIncharge?.mobile ? (
                                        <a
                                            href={`tel:${transportIncharge.mobile}`}
                                            style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                background: '#16A34A',
                                                color: 'white',
                                                padding: '10px 18px',
                                                borderRadius: '12px',
                                                fontWeight: '900',
                                                fontSize: '13px',
                                                textDecoration: 'none',
                                                boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)'
                                            }}
                                        >
                                            <Phone size={15} />
                                            <span>ट्रांसपोर्ट इंचार्ज को कॉल ({transportIncharge.name ? `${transportIncharge.name} - ` : ''}{transportIncharge.mobile})</span>
                                        </a>
                                    ) : null}
                                    <Link
                                        href="/transport"
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            background: '#2563EB',
                                            color: 'white',
                                            padding: '10px 18px',
                                            borderRadius: '12px',
                                            fontWeight: '900',
                                            fontSize: '13px',
                                            textDecoration: 'none',
                                            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                        }}
                                    >
                                        <Truck size={15} />
                                        <span>वाहन नियुक्त करें ➔</span>
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {boothTransportsList[0]?.pollingStationName && (
                                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '10px 14px', borderRadius: '14px', fontSize: '12.5px', color: '#1E40AF', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Building2 size={16} />
                                        <span>संबद्ध स्टेशन: <strong>{boothTransportsList[0].pollingStationName}</strong></span>
                                    </div>
                                )}

                                {boothTransportsList.map((t: any) => {
                                    const cleanMobile = (t.driverMobile || '').replace(/[^0-9]/g, '').slice(-10);
                                    return (
                                        <div
                                            key={t.id}
                                            style={{
                                                background: '#FFFFFF',
                                                border: '1.5px solid #FDE68A',
                                                borderRadius: '18px',
                                                padding: '14px',
                                                boxShadow: '0 4px 12px rgba(245, 158, 11, 0.08)',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '10px'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                                <div>
                                                    <div style={{ fontSize: '15px', fontWeight: '950', color: '#0F172A' }}>
                                                        {t.vehicleType} {t.vehicleNumber && `· ${t.vehicleNumber}`}
                                                    </div>
                                                    <div style={{ fontSize: '12.5px', color: '#475569', fontWeight: '800', marginTop: '2px' }}>
                                                        चालक: <strong style={{ color: '#0F172A' }}>{t.driverName}</strong> (क्षमता: {t.capacity || 4} सीट्स)
                                                    </div>
                                                </div>
                                                <span style={{ background: '#DCFCE7', color: '#166534', padding: '3px 9px', borderRadius: '8px', fontSize: '11px', fontWeight: '900' }}>
                                                    ✓ सक्रिय तैनात
                                                </span>
                                            </div>

                                            {t.notes && (
                                                <div style={{ fontSize: '12px', color: '#64748B', background: '#F8FAFC', padding: '6px 10px', borderRadius: '8px' }}>
                                                    📝 {t.notes}
                                                </div>
                                            )}

                                            <div style={{ display: 'flex', gap: '10px' }}>
                                                <a
                                                    href={`tel:${cleanMobile}`}
                                                    style={{
                                                        flex: 1,
                                                        background: '#16A34A',
                                                        color: 'white',
                                                        padding: '10px',
                                                        borderRadius: '12px',
                                                        fontSize: '13px',
                                                        fontWeight: '900',
                                                        textDecoration: 'none',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '6px',
                                                        boxShadow: '0 3px 8px rgba(22, 163, 74, 0.25)'
                                                    }}
                                                >
                                                    <Phone size={14} />
                                                    <span>कॉल करें ({cleanMobile})</span>
                                                </a>
                                                <a
                                                    href={`https://wa.me/91${cleanMobile}?text=${encodeURIComponent(`नमस्कार ${t.driverName} जी, प्रत्याशी वॉर रूम से संपर्क किया जा रहा है। बूथ #${transportModalBooth.boothNumber} (${t.pollingStationName || ''}) के संबंध में।`)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{
                                                        background: '#25D366',
                                                        color: 'white',
                                                        padding: '10px 16px',
                                                        borderRadius: '12px',
                                                        fontSize: '13px',
                                                        fontWeight: '900',
                                                        textDecoration: 'none',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        gap: '6px',
                                                        boxShadow: '0 3px 8px rgba(37, 211, 102, 0.25)'
                                                    }}
                                                >
                                                    <MessageSquare size={14} />
                                                    <span>व्हाट्सएप</span>
                                                </a>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {(stats.activeIncidents || 0) > 0 && <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', border: '6px solid #EF4444', pointerEvents: 'none', zIndex: 9990, animation: 'emergency-flash 1.5s infinite' }}></div>}

            <style jsx global>{`
                @keyframes slideInRight {
                    from { transform: translateX(100%); }
                    to { transform: translateX(0); }
                }
                @keyframes pulse-soft-red {
                    0% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.2); }
                    50% { transform: scale(1.01); box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
                    100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
                }
                @keyframes emergency-flash {
                    0% { opacity: 0; }
                    50% { opacity: 0.4; }
                    100% { opacity: 0; }
                }
            `}</style>
        </div>
    );
}
