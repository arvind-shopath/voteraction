'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, ArrowUpRight, BarChart3, TrendingUp, Users, List, PieChart, Home, MapPin, Zap, AlertTriangle, CheckCircle, Calendar, Clock, ChevronRight, ChevronDown, ChevronUp, Activity, Target, Star, Crown, Medal, Phone, X, Search } from 'lucide-react';
import { getCasteAnalytics, getDashboardStats, getBoothSentimentAnalytics, getAgeAnalytics } from '@/app/actions/dashboard';
import { getAssemblyLeaderboard, getWorkersInAssembly } from '@/app/actions/worker';
import { PARTY_CONFIG } from '@/lib/constants';
import DashboardMiniMap from '@/components/dashboard/DashboardMiniMap';
import AppLoadingScreen from '@/components/AppLoadingScreen';

interface CandidateDashboardViewProps {
    role: string;
    selectedAssemblyId: number | null;
    selectedCampaignId: number | null;
    setSelectedAssemblyId: (id: number | null) => void;
    setSelectedCampaignId: (id: number | null) => void;
    assemblies: any[];
    candidateUsers?: any[];
    canSwitch: boolean;
    isGlobalDisplay: boolean;
    lang: 'hi' | 'en';
    isMobile: boolean;
    currentUser: any;
    setEffectiveRole: (role: string | null, workerType?: string | null, persona?: any) => void;
    effectiveRole: string | null;
    realRole: string;
}

export default function CandidateDashboardView({
    role,
    selectedAssemblyId,
    selectedCampaignId,
    setSelectedAssemblyId,
    setSelectedCampaignId,
    assemblies,
    candidateUsers = [],
    canSwitch,
    isGlobalDisplay,
    lang,
    isMobile,
    currentUser,
    setEffectiveRole,
    effectiveRole,
    realRole
}: CandidateDashboardViewProps) {
    const DEFAULT_STATS = {
        voters: 0,
        booths: 0,
        workers: 0,
        tasks: 0,
        todayEventsCount: 0,
        todayVisits: 0,
        activeWorkersToday: 0,
        pendingTasksCount: 0,
        overdueTasks: 0,
        criticalIssues: 0,
        totalOpenIssues: 0,
        topIssues: [],
        upcomingEvents: [],
        electionHistory: [],
        historicalResults: '[]',
        casteEquation: '[]',
        householdStats: { total: 0, visited: 0, pending: 0, revisit: 0 },
        boothReadiness: { ready: 0, attention: 0, critical: 0, total: 0, priorityBooths: [] }
    };

    // Fast instant hydration from permanent local storage (0ms instant render on Windows/Android/Web)
    const getCachedData = (assemblyId?: number | null) => {
        if (typeof window !== 'undefined' && assemblyId) {
            try {
                const cached = localStorage.getItem(`dash_cache_${assemblyId}`) || sessionStorage.getItem(`dash_cache_${assemblyId}`);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (parsed?.stats && parsed.stats.voters > 0) return parsed;
                }
            } catch (e) {}
        }
        return null;
    };

    const initialCache = getCachedData(selectedAssemblyId);

    const [stats, setStats] = useState<any>(initialCache?.stats || null);
    const [casteData, setCasteData] = useState<any[]>(initialCache?.casteData || []);
    const [ageData, setAgeData] = useState<any[]>(initialCache?.ageData || []);
    const [boothSentiment, setBoothSentiment] = useState<any[]>(initialCache?.boothSentiment || []);
    const [loading, setLoading] = useState(!initialCache?.stats);
    const [activeHistoryTab, setActiveHistoryTab] = useState<string>('');
    const [hoveredDemographic, setHoveredDemographic] = useState<{
        name: string;
        count: number;
        percent: number;
        categoryLabel?: string;
        color: string;
        isCategory?: boolean;
    } | null>(null);

    // 🏷️ Caste Categories Accordion State
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
    const toggleCategoryExpand = (catKey: string) => {
        setExpandedCategories(prev => ({
            ...prev,
            [catKey]: !prev[catKey]
        }));
    };

    // 🥧 Pie Chart 0% to 100% radial sweep animation
    const [pieAnimProgress, setPieAnimProgress] = useState(0);
    useEffect(() => {
        if (!casteData || casteData.length === 0) return;
        setPieAnimProgress(0);
        let frameId: number;
        let start: number | null = null;
        const duration = 1100; // 1.1s smooth draw from 0% to 100%
        const animate = (timestamp: number) => {
            if (!start) start = timestamp;
            const p = Math.min((timestamp - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setPieAnimProgress(eased);
            if (p < 1) {
                frameId = requestAnimationFrame(animate);
            }
        };
        frameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frameId);
    }, [casteData, selectedAssemblyId]);

    // 🍩 Election Result Donut 0% to 100% radial sweep animation
    const [donutAnimProgress, setDonutAnimProgress] = useState(0);
    useEffect(() => {
        setDonutAnimProgress(0);
        let frameId: number;
        let start: number | null = null;
        const duration = 1100; // 1.1s smooth draw from 0% to 100%
        const animate = (timestamp: number) => {
            if (!start) start = timestamp;
            const p = Math.min((timestamp - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setDonutAnimProgress(eased);
            if (p < 1) {
                frameId = requestAnimationFrame(animate);
            }
        };
        frameId = requestAnimationFrame(animate);
        return () => cancelAnimationFrame(frameId);
    }, [activeHistoryTab, stats?.historicalResults, stats?.electionHistory, selectedAssemblyId]);

    // 👷 Worker List Modal State & Actions
    const [showWorkerModal, setShowWorkerModal] = useState(false);
    const [workerListFilter, setWorkerListFilter] = useState<'ALL' | 'ACTIVE'>('ALL');
    const [workerSearchQuery, setWorkerSearchQuery] = useState('');
    const [assemblyWorkers, setAssemblyWorkers] = useState<any[]>([]);
    const [loadingWorkers, setLoadingWorkers] = useState(false);

    const DEMO_WORKERS = [
        {
            id: 1,
            name: 'राम प्रकाश शर्मा (Demo)',
            type: 'BOOTH_MANAGER',
            mobile: '9876543210',
            booth: { number: 1, name: 'प्राथमिक विद्यालय सीतापुर (कक्ष संख्या 1)' }
        },
        {
            id: 2,
            name: 'सुरेश कुमार वर्मा (Demo)',
            type: 'PANNA_PRAMUKH',
            mobile: '9876543211',
            booth: { number: 1, name: 'प्राथमिक विद्यालय सीतापुर' }
        },
        {
            id: 3,
            name: 'अमित कुमार यादव (Demo)',
            type: 'POLLING_STATION_INCHARGE',
            mobile: '9876543212',
            pollingStationName: 'प्राथमिक विद्यालय सीतापुर'
        },
        {
            id: 4,
            name: 'राजेश सिंह (Demo)',
            type: 'FIELD',
            mobile: '9876543213',
            assignedVillages: ['सीतापुर', 'गांधी नगर']
        }
    ];

    const getWorkerRoleBadge = (type: string) => {
        switch (type) {
            case 'BOOTH_MANAGER':
            case 'BOOTH':
                return { text: 'बूथ अध्यक्ष', color: '#1E40AF', bg: '#DBEAFE' };
            case 'PANNA_PRAMUKH':
            case 'PANNA':
                return { text: 'पन्ना प्रमुख', color: '#7C3AED', bg: '#EDE9FE' };
            case 'POLLING_STATION_INCHARGE':
                return { text: 'स्टेशन इंचार्ज', color: '#065F46', bg: '#D1FAE5' };
            case 'ELECTION_MANAGER':
                return { text: 'इलेक्शन मैनेजर', color: '#991B1B', bg: '#FEE2E2' };
            case 'SOCIAL_MEDIA_INCHARGE':
            case 'SOCIAL_MEDIA':
                return { text: 'सोशल मीडिया', color: '#BE185D', bg: '#FCE7F3' };
            default:
                return { text: 'ग्राउंड वर्कर', color: '#15803D', bg: '#DCFCE7' };
        }
    };

    const getWorkerWorkArea = (w: any) => {
        if (w.booth?.number) return `बूथ #${w.booth.number}: ${w.booth.name || ''}`;
        if (w.pollingStationName) return `स्टेशन: ${w.pollingStationName}`;
        if (w.assignedVillages && w.assignedVillages.length > 0) return `गांव: ${w.assignedVillages.join(', ')}`;
        if (w.area) return w.area;
        return 'विधानसभा क्षेत्र (सामान्य)';
    };

    const handleOpenWorkers = async (filter: 'ALL' | 'ACTIVE' = 'ALL') => {
        setWorkerListFilter(filter);
        setShowWorkerModal(true);
        if (selectedAssemblyId && assemblyWorkers.length === 0) {
            setLoadingWorkers(true);
            try {
                const data = await getWorkersInAssembly(selectedAssemblyId);
                setAssemblyWorkers(data && data.length > 0 ? data : DEMO_WORKERS);
            } catch (e) {
                console.error('Error fetching workers:', e);
                setAssemblyWorkers(DEMO_WORKERS);
            } finally {
                setLoadingWorkers(false);
            }
        }
    };

    const router = useRouter();

    // Background prefetching: Eagerly prefetch other critical pages after dashboard renders
    useEffect(() => {
        const timer = setTimeout(() => {
            const pages = ['/poll-day', '/voters', '/jansampark', '/tasks', '/surveys', '/booths', '/events', '/issues'];
            pages.forEach(p => {
                try {
                    router.prefetch(p);
                } catch (e) {}
            });
        }, 1200);
        return () => clearTimeout(timer);
    }, [router, selectedAssemblyId]);

    // Fast instant hydration when selectedAssemblyId switches
    useEffect(() => {
        if (typeof window !== 'undefined' && selectedAssemblyId) {
            try {
                const cached = localStorage.getItem(`dash_cache_${selectedAssemblyId}`) || sessionStorage.getItem(`dash_cache_${selectedAssemblyId}`);
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (parsed?.stats && parsed.stats.voters > 0) {
                        setStats(parsed.stats);
                        setCasteData(parsed.casteData || []);
                        setBoothSentiment(parsed.boothSentiment || []);
                        setAgeData(parsed.ageData || []);
                        setLoading(false);
                    }
                }
            } catch (e) {}
        }
    }, [selectedAssemblyId]);

    useEffect(() => {
        let isMounted = true;
        const safetyTimer = setTimeout(() => {
            if (isMounted && stats) setLoading(false);
        }, 3000);

        async function fetchData() {
            if (!selectedAssemblyId) {
                setLoading(false);
                return;
            }
            try {
                const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

                if (isOffline) {
                    const localCached = getCachedData(selectedAssemblyId);
                    if (localCached?.stats) {
                        setStats(localCached.stats);
                        setCasteData(localCached.casteData || []);
                        setBoothSentiment(localCached.boothSentiment || []);
                        setAgeData(localCached.ageData || []);
                        setLoading(false);
                        return;
                    }

                    // Dynamically generate from IndexedDB
                    try {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const vTx = db.transaction('voters', 'readonly');
                        const vReq = vTx.objectStore('voters').getAll();
                        const bTx = db.transaction('booths', 'readonly');
                        const bReq = bTx.objectStore('booths').count();
                        const wTx = db.transaction('workers', 'readonly');
                        const wReq = wTx.objectStore('workers').count();

                        vReq.onsuccess = () => {
                            const voters = vReq.result || [];
                            const boothCount = bReq.result || 0;
                            const workerCount = wReq.result || 0;

                            const casteMap: Record<string, number> = {};
                            let supportVoters = 0;
                            let contactedVoters = 0;

                            voters.forEach((v: any) => {
                                const cat = v.casteCategory || 'सामान्य';
                                casteMap[cat] = (casteMap[cat] || 0) + 1;
                                if (v.supportStatus === 'Support') supportVoters++;
                                if (v.supportStatus || v.notes || v.mobile) contactedVoters++;
                            });

                            const fallbackStats = {
                                ...DEFAULT_STATS,
                                voters: voters.length,
                                booths: boothCount,
                                workers: workerCount,
                                todayVisits: contactedVoters,
                                supportPercent: voters.length > 0 ? Math.round((supportVoters / voters.length) * 100) : 0
                            };

                            const fallbackCaste = Object.keys(casteMap).map(k => ({
                                category: k,
                                count: casteMap[k],
                                percent: voters.length > 0 ? Math.round((casteMap[k] / voters.length) * 100) : 0
                            }));

                            setStats(fallbackStats);
                            setCasteData(fallbackCaste);
                            setLoading(false);
                        };
                        return;
                    } catch (e) {
                        setStats(DEFAULT_STATS);
                        setLoading(false);
                        return;
                    }
                }

                // ⚡ Immediate First Paint: Load and display top KPI cards instantly without waiting for heavy aggregations
                getDashboardStats(role, selectedAssemblyId, currentUser?.id)
                    .then(quickStats => {
                        if (!isMounted || !quickStats) return;
                        setStats((prev: any) => ({ ...(prev || {}), ...quickStats }));
                        setLoading(false);
                        if (quickStats?.electionHistory?.length > 0) {
                            const years = [...new Set(quickStats.electionHistory.map((h: any) => h.year.toString()))] as string[];
                            setActiveHistoryTab(years[0]);
                        } else if (quickStats?.historicalResults) {
                            setActiveHistoryTab('Default');
                        }
                    })
                    .catch(() => {});

                // 🔄 Background Drilldowns: Load caste, age, and sentiment analytics in background
                const [dashboardStats, casteStats, sentimentStats, ageStats] = await Promise.all([
                    getDashboardStats(role, selectedAssemblyId, currentUser?.id).catch(err => {
                        console.error("Dashboard stats fetch error", err);
                        return null;
                    }),
                    getCasteAnalytics(selectedAssemblyId).catch(() => []),
                    getBoothSentimentAnalytics(selectedAssemblyId).catch(() => []),
                    getAgeAnalytics(selectedAssemblyId).catch(() => [])
                ]);

                if (!isMounted) return;

                if (dashboardStats) {
                    setStats(dashboardStats);
                    setCasteData(casteStats || []);
                    setBoothSentiment(sentimentStats || []);
                    setAgeData(ageStats || []);

                    try {
                        const payload = JSON.stringify({
                            stats: dashboardStats,
                            casteData: casteStats || [],
                            boothSentiment: sentimentStats || [],
                            ageData: ageStats || []
                        });
                        localStorage.setItem(`dash_cache_${selectedAssemblyId}`, payload);
                        sessionStorage.setItem(`dash_cache_${selectedAssemblyId}`, payload);
                    } catch (e) {}

                    if (dashboardStats?.electionHistory?.length > 0) {
                        const years = [...new Set(dashboardStats.electionHistory.map((h: any) => h.year.toString()))] as string[];
                        setActiveHistoryTab(years[0]);
                    } else if (dashboardStats?.historicalResults) {
                        setActiveHistoryTab('Default');
                    }
                } else {
                    // Try computing from local IndexedDB if server returned null / offline
                    try {
                        const { getOfflineDashboardAnalytics } = await import('@/lib/voter-store');
                        const offlineData = await getOfflineDashboardAnalytics();
                        if (offlineData && offlineData.stats) {
                            setStats(offlineData.stats);
                            setCasteData(offlineData.casteData || []);
                            setAgeData(offlineData.ageData || []);
                        }
                    } catch (e) {}
                }
            } catch (err) {
                console.warn("[OFFLINE] Dashboard server fetch failed, loading from local IndexedDB:", err);
                if (isMounted) {
                    try {
                        const { getOfflineDashboardAnalytics } = await import('@/lib/voter-store');
                        const offlineData = await getOfflineDashboardAnalytics();
                        if (offlineData && offlineData.stats) {
                            setStats(offlineData.stats);
                            setCasteData(offlineData.casteData || []);
                            setAgeData(offlineData.ageData || []);
                        } else {
                            setStats((prev: any) => prev || DEFAULT_STATS);
                        }
                    } catch (e) {
                        setStats((prev: any) => prev || DEFAULT_STATS);
                    }
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        }
        if (selectedAssemblyId) {
            fetchData();
        } else {
            setLoading(false);
        }

        return () => {
            isMounted = false;
            clearTimeout(safetyTimer);
        };
    }, [selectedAssemblyId, role, currentUser?.id]);

    if (loading && !stats) return <AppLoadingScreen text="डैशबोर्ड लोड हो रहा है..." />;

    const t = {
        adminView: lang === 'hi' ? 'प्रत्याशी डैशबोर्ड' : 'Candidate Dashboard',
        liveAnalysis: lang === 'hi' ? 'आपकी विधानसभा का लाइव विश्लेषण' : 'Live analysis of your assembly',
        globalData: lang === 'hi' ? 'रीयल-टाइम डेटा' : 'Real-time data',
        voters: lang === 'hi' ? 'कुल मतदाता' : 'Total Voters',
        booths: lang === 'hi' ? 'कुल बूथ' : 'Total Booths',
        workers: lang === 'hi' ? 'कुल कार्यकर्ता' : 'Total Workers',
        tasks: lang === 'hi' ? 'पूरे कार्य' : 'Completed Tasks',
        boothAnalysis: lang === 'hi' ? 'बूथ विश्लेषण' : 'Booth Analysis',
        casteAnalytics: lang === 'hi' ? 'जातिगत समीकरण' : 'Caste Analytics',
        ageDist: lang === 'hi' ? 'आयु वर्ग' : 'Age Distribution',
        todayStatus: lang === 'hi' ? 'आज की स्थिति' : "Today's Status",
        topBooths: lang === 'hi' ? 'पॉजिटिव बूथ सेंटीमेंट' : 'Top Sentiment Booths',
        feedback: lang === 'hi' ? 'जनसंपर्क फीडबैक' : 'Jansampark Feedback',
        historicalHeader: lang === 'hi' ? 'पिछले चुनाव के आंकड़े' : 'Historical Election Data',
        selectAssembly: lang === 'hi' ? 'विधानसभा चुनें' : 'Select Assembly'
    };

    let historicalLines: any[] = [];
    try { if (stats?.historicalResults) historicalLines = JSON.parse(stats.historicalResults); } catch (e) { }

    let adminCastes: any[] = [];
    try { if (stats?.casteEquation) adminCastes = JSON.parse(stats.casteEquation); } catch (e) { }

    const totalVoters = stats?.voters || 0;
    const readiness = stats?.electionReadiness;
    const hhStats = stats?.householdStats;
    const boothReadiness = stats?.boothReadiness;

    // Format event date
    const formatEventDate = (dateStr: string) => {
        const d = new Date(dateStr);
        const today = new Date();
        const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
        if (d.toDateString() === today.toDateString()) return 'आज';
        if (d.toDateString() === tomorrow.toDateString()) return 'कल';
        return d.toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' });
    };
    const formatTime = (dateStr: string) => {
        return new Date(dateStr).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
    };

    const currentAssembly = assemblies.find(a => a.id === selectedAssemblyId);
    const assemblyHeading = currentAssembly 
        ? `${currentAssembly.nameHindi || currentAssembly.name} विधानसभा (${currentAssembly.number || ''})` 
        : (currentUser?.assemblyName 
            ? `${currentUser.assemblyName} विधानसभा (${currentUser.assemblyNumber || ''})` 
            : 'आपकी विधानसभा');

    return (
        <div className="stagger-entrance" style={{ paddingBottom: '100px' }}>
            {/* ── SECTION 1: 3 COMPACT 3D CLAYMORPHIC KPI CARDS (Single row on mobile & desktop) ── */}
            {/* ── SECTION 1: UNIFIED 8 STATS CARDS NESTLED IN A CARVED SUNKEN CLAY TRAY (धंसा हुआ खांचा) ── */}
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
                        // पंक्ति १: कोर चुनावी आंकड़े (४ कार्ड)
                        {
                            label: t.voters,
                            value: totalVoters.toLocaleString('hi-IN'),
                            icon: '👥',
                            color: '#1E4620',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDF4 100%)',
                            link: '/voters'
                        },
                        {
                            label: t.booths,
                            value: (stats?.booths || 0).toLocaleString('hi-IN'),
                            icon: '🏛️',
                            color: '#5D2919',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFF8F3 100%)',
                            link: '/booths'
                        },
                        {
                            label: t.workers,
                            value: (stats?.workers || 0).toLocaleString('hi-IN'),
                            icon: '👷',
                            color: '#78350F',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFFDF0 100%)',
                            onClick: () => handleOpenWorkers('ALL')
                        },
                        {
                            label: 'सक्रिय कार्यकर्ता',
                            value: (stats?.activeWorkersToday ?? stats?.workers ?? 0).toLocaleString('hi-IN'),
                            icon: '👥',
                            color: '#7E22CE',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FAF5FF 100%)',
                            onClick: () => handleOpenWorkers('ACTIVE')
                        },

                        // पंक्ति २: दैनिक फील्ड व एक्शन आंकड़े (४ कार्ड)
                        {
                            label: 'आज के कार्यक्रम',
                            value: (stats?.todayEventsCount ?? 0).toLocaleString('hi-IN'),
                            icon: '🎯',
                            color: '#1D4ED8',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #EFF6FF 100%)',
                            link: '/events'
                        },
                        {
                            label: 'आज के फील्ड विजिट',
                            value: (stats?.todayVisits ?? 0).toLocaleString('hi-IN'),
                            icon: '🚪',
                            color: '#15803D',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDF4 100%)',
                            link: '/voters?tab=map'
                        },
                        {
                            label: 'लंबित कार्य',
                            value: (stats?.pendingTasksCount ?? 0).toLocaleString('hi-IN'),
                            icon: '📋',
                            color: '#B45309',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFFBEB 100%)',
                            link: '/tasks'
                        },
                        {
                            label: 'पुनः संपर्क योग्य',
                            value: (hhStats?.revisit ?? 0).toLocaleString('hi-IN'),
                            icon: '🔄',
                            color: '#BE123C',
                            bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFF1F2 100%)',
                            link: '/voters?tab=map'
                        }
                    ].map((item: any, i: number) => {
                        const cardInner = (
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
                                {/* Indented Thumb-Dish (अंगूठे का धंसा हुआ खांचा) holding Icon */}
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
                        );

                        if (item.onClick) {
                            return (
                                <div key={i} onClick={item.onClick} style={{ cursor: 'pointer', userSelect: 'none' }}>
                                    {cardInner}
                                </div>
                            );
                        }

                        return (
                            <Link key={i} prefetch={false} href={item.link} style={{ textDecoration: 'none' }}>
                                {cardInner}
                            </Link>
                        );
                    })}
                </div>
            </div>

            {/* ── SECTION 2 & 3: समग्र चुनावी तैयारी एवं बूथ स्थिति (SIDE-BY-SIDE 50%-50% HALF SCREEN GRID) ── */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
                gap: isMobile ? '16px' : '20px',
                marginBottom: isMobile ? '16px' : '24px',
                alignItems: 'stretch'
            }}>
                {/* ── LEFT HALF: समग्र चुनावी तैयारी ── */}
                {readiness && (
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
                                    <span style={{ fontSize: '13px', fontWeight: '950', color: '#1E2B20', letterSpacing: '0.3px' }}>⚡ समग्र चुनावी तैयारी</span>
                                </div>
                                {readiness.grade && (
                                    <span style={{ fontSize: '11px', fontWeight: '900', color: '#15803D', background: '#DCFCE7', padding: '3px 10px', borderRadius: '10px', boxShadow: '0 1px 2px rgba(0,0,0,0.06)' }}>
                                        ग्रेड: {readiness.grade}
                                    </span>
                                )}
                            </div>

                            {/* Score & Status Highlight in Well */}
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '14px', background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)', padding: '10px 14px', borderRadius: '16px', boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1.5px -1.5px 3px #FFFFFF' }}>
                                <div style={{ fontSize: isMobile ? '32px' : '40px', fontWeight: '950', color: readiness.statusColor || '#15803D', lineHeight: 1 }}>
                                    {readiness.score !== null ? `${readiness.score}%` : '—'}
                                </div>
                                <div>
                                    <div style={{ fontSize: '13px', fontWeight: '850', color: readiness.statusColor || '#15803D' }}>
                                        {readiness.statusTextHi || (readiness.score >= 70 ? '🟢 मजबूत स्थिति' : '🟡 सामान्य तैयारी')}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#657166', fontWeight: '700', marginTop: '1px' }}>
                                        कुल तैयारी स्कोर
                                    </div>
                                </div>
                            </div>

                            {/* 4 Metric Components in 2x2 Grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                {(readiness.components || []).map((c: any, i: number) => (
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
                                        <div style={{ fontSize: '16px', fontWeight: '950', color: c.score >= 60 ? '#15803D' : (c.score >= 35 ? '#D97706' : '#DC2626') }}>
                                            {c.score !== null ? `${c.score}%` : <span style={{ fontSize: '10px' }}>डेटा लंबित</span>}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(207, 214, 196, 0.35)', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                            <Link href="/campaign-progress" style={{ color: '#C2410C', fontSize: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                                विस्तृत रिपोर्ट देखें <ChevronRight size={13} />
                            </Link>
                        </div>
                    </div>
                )}

                {/* ── RIGHT HALF: स्थिति (बूथ स्थिति) ── */}
                {boothReadiness && (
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
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #15803D 60%, #14532D 100%)', boxShadow: '0 1.5px 3px rgba(0,0,0,0.25)' }} />
                                    <h3 style={{ fontSize: '13px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>
                                        🏛️ बूथ स्थिति ({boothReadiness.total || 0} बूथ)
                                    </h3>
                                </div>
                                <Link href="/booths" style={{ fontSize: '12px', fontWeight: '800', color: '#C2410C', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    प्रबंधन देखें <ChevronRight size={13} />
                                </Link>
                            </div>

                            {/* 4 Status Breakdown Cards in 2x2 Grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                {[
                                    { label: 'मजबूत', count: boothReadiness.ready, color: '#15803D', bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDF4 100%)', emoji: '🟢', href: '/booths?status=ready' },
                                    { label: 'कड़ा मुकाबला', count: boothReadiness.attention, color: '#D97706', bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFFBEB 100%)', emoji: '🟡', href: '/booths?status=attention' },
                                    { label: 'ज्यादा मेहनत', count: boothReadiness.critical, color: '#DC2626', bg: 'linear-gradient(155deg, #FFFFFF 20%, #FEF2F2 100%)', emoji: '🔴', href: '/booths?status=critical' },
                                    { label: 'स्विंग', count: Math.max(0, boothReadiness.total - boothReadiness.ready - boothReadiness.attention - boothReadiness.critical), color: '#475569', bg: 'linear-gradient(155deg, #FFFFFF 20%, #F1F5F9 100%)', emoji: '⚪', href: '/booths?status=swing' },
                                ].map((item, i) => (
                                    <Link prefetch={false} key={i} href={item.href} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }} title={`${item.label} बूथ देखें`}>
                                        <div className="clay-tile-hover" style={{
                                            background: item.bg,
                                            borderRadius: '16px',
                                            padding: isMobile ? '10px 8px' : '12px 14px',
                                            textAlign: 'center',
                                            cursor: 'pointer',
                                            boxShadow: '0 8px 18px -3px rgba(100, 85, 70, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(140, 120, 100, 0.1)'
                                        }}>
                                            <div style={{ fontSize: isMobile ? '22px' : '26px', fontWeight: '950', color: item.color, lineHeight: 1.1 }}>{item.count}</div>
                                            <div style={{ fontSize: '11px', fontWeight: '850', color: item.color, marginTop: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                                                <span>{item.emoji}</span>
                                                <span>{item.label}</span>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>

                        {/* Priority Focus Booths mini indicator or quick link */}
                        <div style={{ marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(207, 214, 196, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '11px', color: '#657166', fontWeight: '700' }}>
                                {boothReadiness.priorityBooths?.length > 0 ? `⚠️ ${boothReadiness.priorityBooths.length} प्राथमिकता बूथ` : 'सभी बूथ मॉनिटरिंग सक्रिय'}
                            </span>
                            <Link href="/booths" style={{ color: '#C2410C', fontSize: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}>
                                सभी बूथ देखें <ChevronRight size={13} />
                            </Link>
                        </div>
                    </div>
                )}
            </div>

                    {/* ── SECTION 7: UPCOMING EVENTS ── */}
                    {stats?.upcomingEvents !== undefined && (
                        <div className="card" style={{ marginBottom: '24px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>📅 आगामी कार्यक्रम</h3>
                                <Link href="/events" style={{ fontSize: '13px', fontWeight: '800', color: '#C2410C', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    सभी कार्यक्रम <ChevronRight size={14} />
                                </Link>
                            </div>
                            {stats?.upcomingEvents?.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '32px', color: '#657166', fontSize: '14px', fontWeight: '700' }}>
                                    <Calendar size={32} style={{ marginBottom: '8px', opacity: 0.5 }} /><br />
                                    कोई आगामी कार्यक्रम नहीं
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {stats?.upcomingEvents?.map((ev: any, i: number) => {
                                        const typeLabel = ev.type === 'Door_To_Door' ? '🏠 घर-घर संपर्क' :
                                                          ev.type === 'Public_Meeting' ? '📢 जनसभा' :
                                                          ev.type === 'Rally' ? '🚩 रैली' :
                                                          ev.type === 'Meeting' ? '🤝 बैठक' :
                                                          ev.type === 'Corner_Meeting' ? '📍 नुक्कड़ सभा' :
                                                          (ev.type ? ev.type.replace(/_/g, ' ') : '');
                                        return (
                                            <Link key={i} href="/events" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                                <div style={{
                                                    padding: isMobile ? '10px 12px' : '12px 16px',
                                                    background: 'linear-gradient(145deg, #F8FAFC 0%, #F1F5F9 100%)',
                                                    border: '1.5px solid rgba(207, 214, 196, 0.45)',
                                                    borderRadius: '16px',
                                                    display: 'flex',
                                                    flexDirection: isMobile ? 'column' : 'row',
                                                    alignItems: isMobile ? 'stretch' : 'center',
                                                    gap: isMobile ? '8px' : '14px',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.15s ease',
                                                    boxShadow: 'inset 0 1px 1px #fff'
                                                }}>
                                                    {isMobile ? (
                                                        <>
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                                                                <div style={{ fontSize: '11px', fontWeight: '950', color: '#1D4ED8', background: '#EFF6FF', padding: '3px 8px', borderRadius: '8px', border: '1px solid #BFDBFE' }}>
                                                                    📅 {formatEventDate(ev.date)} · {formatTime(ev.date)}
                                                                </div>
                                                                {typeLabel && (
                                                                    <span style={{ fontSize: '10.5px', fontWeight: '800', background: '#DCFCE7', color: '#15803D', padding: '3px 10px', borderRadius: '999px', border: '1px solid #BBF7D0' }}>
                                                                        {typeLabel}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div>
                                                                <div style={{ fontWeight: '900', fontSize: '13.5px', color: '#1E2B20', lineHeight: 1.3 }}>{ev.title}</div>
                                                                <div style={{ fontSize: '11.5px', color: '#657166', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', fontWeight: '700' }}>
                                                                    <MapPin size={11} /> {ev.location || 'स्थान अनिर्धारित'}
                                                                    {ev.expectedAttendance > 0 && <span style={{ marginLeft: '6px' }}>👥 {ev.expectedAttendance}</span>}
                                                                </div>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div style={{ background: '#EFF6FF', borderRadius: '12px', padding: '8px 12px', textAlign: 'center', minWidth: '56px', border: '1px solid #BFDBFE' }}>
                                                                <div style={{ fontSize: '11px', fontWeight: '950', color: '#1D4ED8' }}>{formatEventDate(ev.date)}</div>
                                                                <div style={{ fontSize: '11px', color: '#657166', fontWeight: '800' }}>{formatTime(ev.date)}</div>
                                                            </div>
                                                            <div style={{ flex: 1 }}>
                                                                <div style={{ fontWeight: '900', fontSize: '14px', color: '#1E2B20' }}>{ev.title}</div>
                                                                <div style={{ fontSize: '12px', color: '#657166', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', fontWeight: '700' }}>
                                                                    <MapPin size={11} /> {ev.location || 'स्थान अनिर्धारित'}
                                                                    {ev.expectedAttendance > 0 && <span style={{ marginLeft: '8px' }}>👥 {ev.expectedAttendance}</span>}
                                                                </div>
                                                            </div>
                                                            {typeLabel && (
                                                                <span style={{ fontSize: '11px', fontWeight: '800', background: '#DCFCE7', color: '#15803D', padding: '4px 12px', borderRadius: '999px', border: '1px solid #BBF7D0' }}>
                                                                    {typeLabel}
                                                                </span>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── SECTION 9: TASKS & ISSUES ── */}
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
                        {/* Tasks */}
                        <div className="card" style={{ padding: '22px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>📋 कार्य</h3>
                                <Link href="/tasks" style={{ fontSize: '13px', fontWeight: '800', color: '#C2410C', textDecoration: 'none' }}>सभी देखें →</Link>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                                <Link href="/tasks?status=Pending" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                    <div style={{
                                        background: 'linear-gradient(155deg, #FFFFFF 20%, #FFFBEB 100%)',
                                        borderRadius: '16px',
                                        padding: '14px',
                                        textAlign: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        boxShadow: '0 8px 18px -3px rgba(180, 83, 9, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(180, 83, 9, 0.1)'
                                    }}>
                                        <div style={{ fontSize: '28px', fontWeight: '950', color: '#D97706' }}>{stats?.pendingTasksCount ?? 0}</div>
                                        <div style={{ fontSize: '11.5px', color: '#92400E', fontWeight: '800', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #D97706 60%, #78350F 100%)', display: 'inline-block' }}></span>
                                            लंबित
                                        </div>
                                    </div>
                                </Link>
                                <Link href="/tasks?status=Overdue" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                    <div style={{
                                        background: 'linear-gradient(155deg, #FFFFFF 20%, #FEF2F2 100%)',
                                        borderRadius: '16px',
                                        padding: '14px',
                                        textAlign: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        boxShadow: '0 8px 18px -3px rgba(220, 38, 38, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(220, 38, 38, 0.1)'
                                    }}>
                                        <div style={{ fontSize: '28px', fontWeight: '950', color: '#DC2626' }}>{stats?.overdueTasks ?? 0}</div>
                                        <div style={{ fontSize: '11.5px', color: '#991B1B', fontWeight: '800', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #DC2626 60%, #7F1D1D 100%)', display: 'inline-block' }}></span>
                                            समय बीता
                                        </div>
                                    </div>
                                </Link>
                            </div>
                            <Link href="/tasks" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                <div style={{ fontSize: '12px', color: '#657166', fontWeight: '800', textAlign: 'center', cursor: 'pointer', background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)', padding: '8px 12px', borderRadius: '12px', boxShadow: 'inset 1.5px 2px 3px rgba(110, 95, 80, 0.1)' }}>
                                    ✅ {stats?.tasks || 0} पूर्ण हुए · कुल {(stats?.tasks || 0) + (stats?.pendingTasksCount || 0)} कार्य
                                </div>
                            </Link>
                        </div>

                        {/* Issues */}
                        <div className="card" style={{ padding: '22px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                                <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>⚠️ समस्याएं</h3>
                                <Link href="/issues" style={{ fontSize: '13px', fontWeight: '800', color: '#C2410C', textDecoration: 'none' }}>सभी देखें →</Link>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                                <Link href="/issues?priority=Critical" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                    <div style={{
                                        background: 'linear-gradient(155deg, #FFFFFF 20%, #FEF2F2 100%)',
                                        borderRadius: '16px',
                                        padding: '14px',
                                        textAlign: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        boxShadow: '0 8px 18px -3px rgba(220, 38, 38, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(220, 38, 38, 0.1)'
                                    }}>
                                        <div style={{ fontSize: '28px', fontWeight: '950', color: '#DC2626' }}>{stats?.criticalIssues ?? 0}</div>
                                        <div style={{ fontSize: '11.5px', color: '#991B1B', fontWeight: '800', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #DC2626 60%, #7F1D1D 100%)', display: 'inline-block' }}></span>
                                            अति गंभीर
                                        </div>
                                    </div>
                                </Link>
                                <Link href="/issues?status=Open" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                    <div style={{
                                        background: 'linear-gradient(155deg, #FFFFFF 20%, #FFFBEB 100%)',
                                        borderRadius: '16px',
                                        padding: '14px',
                                        textAlign: 'center',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        boxShadow: '0 8px 18px -3px rgba(180, 83, 9, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(180, 83, 9, 0.1)'
                                    }}>
                                        <div style={{ fontSize: '28px', fontWeight: '950', color: '#D97706' }}>{(stats?.totalOpenIssues ?? 0) - (stats?.criticalIssues ?? 0)}</div>
                                        <div style={{ fontSize: '11.5px', color: '#92400E', fontWeight: '800', marginTop: '2px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #FFFFFF 0%, #D97706 60%, #78350F 100%)', display: 'inline-block' }}></span>
                                            सामान्य
                                        </div>
                                    </div>
                                </Link>
                            </div>
                            {stats?.topIssues?.length > 0 && (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {stats?.topIssues?.map((issue: any, i: number) => (
                                        <Link key={i} href="/issues" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', background: '#F8FAFC', borderRadius: '10px', fontSize: '12px', cursor: 'pointer', transition: 'background 0.15s ease', border: '1px solid #E2E8F0' }}>
                                                <span style={{ fontWeight: '800', color: '#1E2B20' }}>{issue.title?.slice(0, 30) || 'समस्या'}</span>
                                                <span style={{ fontWeight: '900', color: issue.priority === 'Critical' ? '#DC2626' : '#D97706' }}>{issue.priority === 'Critical' ? 'गंभीर' : 'सामान्य'}</span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ── SECTION 10: ANALYTICS (Caste + Age) ── */}
                    {/* ── SECTION 10: UNIFIED CASTE DEMOGRAPHICS (Donut Pie + Bar Breakdown) ── */}
                    <div className="dashboard-layout">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            <div className="card" style={{ padding: isMobile ? '16px' : '24px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {/* Tactile 3D Clay Pin / Accent Bead */}
                                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'linear-gradient(145deg, #FDE8D3, #C2410C)', boxShadow: '0 2px 5px rgba(194,65,12,0.35), inset 0 1px 1px #fff', flexShrink: 0 }} />
                                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(145deg, #DBEAFE, #BFDBFE)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(37,99,235,0.15), inset 0 1px 1px #fff' }}>
                                            <PieChart size={18} color="#1E40AF" />
                                        </div>
                                        <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>
                                            जातिगत समीकरण
                                        </h3>
                                    </div>
                                    <span style={{ fontSize: '11.5px', fontWeight: '800', background: 'linear-gradient(145deg, #EFF6FF, #DBEAFE)', color: '#1E40AF', padding: '5px 12px', borderRadius: '12px', border: '1px solid #BFDBFE', boxShadow: 'inset 0 1px 1px #fff' }}>
                                        कुल {casteData?.length || 0} जातियां
                                    </span>
                                </div>

                                {(() => {
                                    if (!casteData || !Array.isArray(casteData) || casteData.length === 0) {
                                        return <div style={{ textAlign: 'center', color: '#94A3B8', padding: '40px' }}>डेटा लोड हो रहा है...</div>;
                                    }

                                    const validList = casteData.filter((c: any) => c && (c.name || '').trim() !== '');
                                    const totalDemographicSum = validList.reduce((sum: number, item: any) => sum + (Number(item.count) || 0), 0) || (totalVoters > 0 ? totalVoters : 1);

                                    const CATEGORY_CONFIG: Record<string, { label: string, color: string, ringColor: string, subPalette: string[] }> = {
                                        'SC': {
                                            label: 'अनुसूचित जाति (SC)',
                                            color: '#D97706',
                                            ringColor: '#F59E0B',
                                            subPalette: ['#D97706', '#F59E0B', '#B45309', '#FBBF24', '#78350F']
                                        },
                                        'OBC': {
                                            label: 'अन्य पिछड़ा वर्ग (OBC)',
                                            color: '#2563EB',
                                            ringColor: '#3B82F6',
                                            subPalette: ['#2563EB', '#3B82F6', '#1D4ED8', '#60A5FA', '#1E40AF', '#93C5FD']
                                        },
                                        'EBC': {
                                            label: 'अत्यंत पिछड़ा वर्ग (EBC)',
                                            color: '#0284C7',
                                            ringColor: '#0EA5E9',
                                            subPalette: ['#0284C7', '#0EA5E9', '#0369A1', '#38BDF8', '#075985', '#7DD3FC']
                                        },
                                        'General': {
                                            label: 'सामान्य वर्ग (General)',
                                            color: '#7C3AED',
                                            ringColor: '#8B5CF6',
                                            subPalette: ['#7C3AED', '#8B5CF6', '#6D28D9', '#A78BFA', '#5B21B6', '#C4B5FD']
                                        },
                                        'Minority': {
                                            label: 'अल्पसंख्यक (Minority)',
                                            color: '#059669',
                                            ringColor: '#10B981',
                                            subPalette: ['#059669', '#10B981', '#047857', '#34D399', '#065F46', '#6EE7B7']
                                        },
                                        'ST': {
                                            label: 'अनुसूचित जनजाति (ST)',
                                            color: '#DC2626',
                                            ringColor: '#EF4444',
                                            subPalette: ['#DC2626', '#EF4444', '#B91C1C', '#F87171', '#991B1B']
                                        },
                                        'Other': {
                                            label: 'अन्य वर्ग (Other)',
                                            color: '#475569',
                                            ringColor: '#64748B',
                                            subPalette: ['#475569', '#64748B', '#334155', '#94A3B8', '#1E293B']
                                        }
                                    };

                                    const map = new Map<string, { categoryKey: string, label: string, color: string, ringColor: string, subPalette: string[], totalCount: number, totalPercent: number, items: any[] }>();

                                    validList.forEach((c: any) => {
                                        let catKey = (c.category || 'General').trim();
                                        if (catKey === 'ओबीसी' || catKey === 'obc') catKey = 'OBC';
                                        else if (catKey === 'ईबीसी' || catKey === 'ebc' || catKey === 'EBC') catKey = 'EBC';
                                        else if (catKey === 'एससी' || catKey === 'sc') catKey = 'SC';
                                        else if (catKey === 'एसटी' || catKey === 'st') catKey = 'ST';
                                        else if (catKey === 'अल्पसंख्यक' || catKey === 'minority' || catKey === 'Minority' || catKey === 'मुस्लिम' || catKey === 'Muslim' || catKey === 'muslim') catKey = 'Minority';
                                        else if (catKey === 'सामान्य' || catKey === 'General' || catKey === 'general') catKey = 'General';
                                        else if (!CATEGORY_CONFIG[catKey]) catKey = 'Other';

                                        const config = CATEGORY_CONFIG[catKey] || CATEGORY_CONFIG['Other'];

                                        if (!map.has(catKey)) {
                                            map.set(catKey, {
                                                categoryKey: catKey,
                                                label: config.label,
                                                color: config.color,
                                                ringColor: config.ringColor,
                                                subPalette: config.subPalette,
                                                totalCount: 0,
                                                totalPercent: 0,
                                                items: []
                                            });
                                        }

                                        const group = map.get(catKey)!;
                                        const count = Number(c.count) || 0;
                                        const pct = Number(c.percent) > 0 ? Number(c.percent) : ((count / totalDemographicSum) * 100);
                                        group.totalCount += count;
                                        group.totalPercent += pct;
                                        group.items.push({
                                            ...c,
                                            count,
                                            percent: parseFloat(pct.toFixed(1))
                                        });
                                    });

                                    map.forEach((g) => {
                                        g.items.sort((a, b) => (b.count || 0) - (a.count || 0));
                                        g.totalPercent = parseFloat(g.totalPercent.toFixed(1));
                                    });

                                    const sortedCategories = Array.from(map.values()).sort((a, b) => b.totalCount - a.totalCount);

                                    // 🥧 SOLID 3D CLAY PIE CHART (Matching media_1790056644765.png reference)
                                    const rPie = 62;
                                    const cxPie = 75;
                                    const cyPie = 75;
                                    let currentPieAngle = -Math.PI / 2;

                                    return (
                                        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '230px 1fr', gap: isMobile ? '16px' : '20px', alignItems: 'start' }}>
                                            {/* ── Solid 3D Sculpted Clay Pie Slate (Recessed Dish Well) ── */}
                                            <div style={{ 
                                                display: 'flex', 
                                                flexDirection: 'column', 
                                                alignItems: 'center', 
                                                justifyContent: 'center', 
                                                background: 'linear-gradient(155deg, #ECE8DF 0%, #F5F1E9 100%)', 
                                                padding: isMobile ? '12px 10px' : '18px 16px', 
                                                borderRadius: '22px', 
                                                boxShadow: 'inset 2.5px 3.5px 6px rgba(110, 95, 80, 0.14), inset -2px -2px 5px #FFFFFF'
                                            }}>
                                                <div style={{ position: 'relative', width: isMobile ? '145px' : '165px', height: isMobile ? '145px' : '165px' }}>
                                                    <svg viewBox="0 0 150 150" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                                                        <defs>
                                                            {/* 3D Clay Outer Shadow */}
                                                            <filter id="clayPieOuterShadow" x="-30%" y="-30%" width="160%" height="160%">
                                                                <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="rgba(40, 50, 45, 0.25)" />
                                                                <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="rgba(0, 0, 0, 0.12)" />
                                                            </filter>

                                                            {/* Individual 3D Clay Radial Lighting Gradients for each slice */}
                                                            {sortedCategories.map((cat, idx) => (
                                                                <radialGradient
                                                                    key={`grad_clay_${idx}`}
                                                                    id={`grad_clay_${idx}`}
                                                                    cx="40%"
                                                                    cy="35%"
                                                                    r="65%"
                                                                >
                                                                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
                                                                    <stop offset="25%" stopColor={cat.color} stopOpacity="1" />
                                                                    <stop offset="85%" stopColor={cat.color} stopOpacity="1" />
                                                                    <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
                                                                </radialGradient>
                                                            ))}
                                                        </defs>

                                                        <g filter="url(#clayPieOuterShadow)">
                                                            {/* PASS 1: 3D Depth Extrusion / Base Slab Under Slices */}
                                                            {(() => {
                                                                let currentAnglePass1 = -Math.PI / 2;
                                                                return sortedCategories.map((cat, idx) => {
                                                                    const fullSliceAngle = (cat.totalCount / totalDemographicSum) * 2 * Math.PI;
                                                                    const sliceAngle = fullSliceAngle * Math.max(0.0001, pieAnimProgress);
                                                                    const startA = currentAnglePass1;
                                                                    const endA = currentAnglePass1 + sliceAngle;
                                                                    currentAnglePass1 = endA;

                                                                    if (sliceAngle < 0.005) return null;

                                                                    const midA = startA + sliceAngle / 2;
                                                                    const isExpanded = !!expandedCategories[cat.categoryKey];
                                                                    const shift = isExpanded ? 7 : 2.5; // Natural 3D gap
                                                                    const shiftX = Math.cos(midA) * shift;
                                                                    const shiftY = Math.sin(midA) * shift + 3.5; // Base extrusion offset downwards

                                                                    const px1 = cxPie + shiftX + rPie * Math.cos(startA);
                                                                    const py1 = cyPie + shiftY + rPie * Math.sin(startA);
                                                                    const px2 = cxPie + shiftX + rPie * Math.cos(endA);
                                                                    const py2 = cyPie + shiftY + rPie * Math.sin(endA);
                                                                    const pcx = cxPie + shiftX;
                                                                    const pcy = cyPie + shiftY;
                                                                    const largeArc = sliceAngle > Math.PI ? 1 : 0;
                                                                    const baseD = `M ${pcx} ${pcy} L ${px1} ${py1} A ${rPie} ${rPie} 0 ${largeArc} 1 ${px2} ${py2} Z`;

                                                                    return (
                                                                        <path
                                                                            key={`base_${idx}`}
                                                                            d={baseD}
                                                                            fill={cat.color}
                                                                            style={{ filter: 'brightness(0.62) contrast(1.15)', opacity: 0.95 }}
                                                                        />
                                                                    );
                                                                });
                                                            })()}

                                                            {/* PASS 2: 3D Raised Clay Top Face Slices */}
                                                            {(() => {
                                                                let currentAnglePass2 = -Math.PI / 2;
                                                                return sortedCategories.map((cat, idx) => {
                                                                    const fullSliceAngle = (cat.totalCount / totalDemographicSum) * 2 * Math.PI;
                                                                    const sliceAngle = fullSliceAngle * Math.max(0.0001, pieAnimProgress);
                                                                    const startA = currentAnglePass2;
                                                                    const endA = currentAnglePass2 + sliceAngle;
                                                                    currentAnglePass2 = endA;

                                                                    if (sliceAngle < 0.005) return null;

                                                                    const isExpanded = !!expandedCategories[cat.categoryKey];
                                                                    const midA = startA + sliceAngle / 2;
                                                                    const shift = isExpanded ? 7 : 2.5;
                                                                    const shiftX = Math.cos(midA) * shift;
                                                                    const shiftY = Math.sin(midA) * shift;

                                                                    const px1 = cxPie + shiftX + rPie * Math.cos(startA);
                                                                    const py1 = cyPie + shiftY + rPie * Math.sin(startA);
                                                                    const px2 = cxPie + shiftX + rPie * Math.cos(endA);
                                                                    const py2 = cyPie + shiftY + rPie * Math.sin(endA);
                                                                    const pcx = cxPie + shiftX;
                                                                    const pcy = cyPie + shiftY;
                                                                    const largeArc = sliceAngle > Math.PI ? 1 : 0;

                                                                    const wedgeD = `M ${pcx} ${pcy} L ${px1} ${py1} A ${rPie} ${rPie} 0 ${largeArc} 1 ${px2} ${py2} Z`;

                                                                    return (
                                                                        <g
                                                                            key={`pie_clay_group_${idx}`}
                                                                            style={{
                                                                                transformOrigin: `${cxPie}px ${cyPie}px`,
                                                                                animation: `claySlicePop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) backwards`,
                                                                                animationDelay: `${idx * 80}ms`
                                                                            }}
                                                                        >
                                                                            {/* Main Clay Slice with Tactile Gradient */}
                                                                            <path
                                                                                d={wedgeD}
                                                                                fill={cat.color}
                                                                                stroke="rgba(255, 255, 255, 0.6)"
                                                                                strokeWidth="1"
                                                                                strokeLinejoin="round"
                                                                                style={{
                                                                                    cursor: 'pointer',
                                                                                    transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                                                                                    filter: isExpanded ? 'brightness(1.15) drop-shadow(0 4px 6px rgba(0,0,0,0.3))' : 'drop-shadow(0 2px 3px rgba(0,0,0,0.15))'
                                                                                }}
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    router.push(`/voters?casteCategory=${encodeURIComponent(cat.categoryKey)}`);
                                                                                }}
                                                                            >
                                                                                <title>{`${cat.label} (${cat.totalPercent}%): मतदाता सूची देखें`}</title>
                                                                            </path>

                                                                            {/* Tactile Highlight Overlay */}
                                                                            <path
                                                                                d={wedgeD}
                                                                                fill={`url(#grad_clay_${idx})`}
                                                                                style={{ pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.85 }}
                                                                            />
                                                                        </g>
                                                                    );
                                                                });
                                                            })()}
                                                        </g>
                                                    </svg>
                                                </div>
                                            </div>

                                            {/* ── ALL CATEGORIES ACCORDION LIST (Tactile Pillowed Cushion Rows) ── */}
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {sortedCategories.map((cat, idx) => {
                                                    const isExpanded = !!expandedCategories[cat.categoryKey];
                                                    return (
                                                        <div
                                                            key={cat.categoryKey || idx}
                                                            style={{
                                                                background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                                                                borderRadius: '16px',
                                                                boxShadow: isExpanded
                                                                    ? `0 8px 18px -2px rgba(90, 80, 70, 0.15), 0 2px 5px rgba(0,0,0,0.03), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(140, 120, 100, 0.12)`
                                                                    : '0 4px 10px -2px rgba(90, 80, 70, 0.08), 0 1px 3px rgba(0,0,0,0.02), inset 0 1.5px 1.5px #FFFFFF, inset 0 -1.5px 2px rgba(160, 140, 120, 0.08)',
                                                                overflow: 'hidden',
                                                                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
                                                            }}
                                                        >
                                                            {/* Category Header Row (Click to Expand / Collapse) */}
                                                            <div
                                                                onClick={() => toggleCategoryExpand(cat.categoryKey)}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'space-between',
                                                                    padding: isMobile ? '10px 12px' : '12px 16px',
                                                                    cursor: 'pointer',
                                                                    userSelect: 'none'
                                                                }}
                                                            >
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                                                    {/* 3D Clay Sphere Bead (Click to open voters filtered) */}
                                                                    <button
                                                                        type="button"
                                                                        title={`${cat.label} के मतदाता देखें`}
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            router.push(`/voters?casteCategory=${encodeURIComponent(cat.categoryKey)}`);
                                                                        }}
                                                                        style={{
                                                                            width: '18px',
                                                                            height: '18px',
                                                                            borderRadius: '50%',
                                                                            background: `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${cat.color} 55%, #1F2937 100%)`,
                                                                            border: 'none',
                                                                            boxShadow: `0 2px 5px rgba(0, 0, 0, 0.22)`,
                                                                            cursor: 'pointer',
                                                                            flexShrink: 0,
                                                                            padding: 0
                                                                        }}
                                                                    />
                                                                    <span style={{ fontSize: isMobile ? '13px' : '14px', fontWeight: '900', color: '#1E2B20' }}>
                                                                        {cat.label}
                                                                    </span>
                                                                </div>

                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                                                                    <div style={{ textAlign: 'right' }}>
                                                                        <span style={{ fontSize: isMobile ? '13px' : '14px', fontWeight: '950', color: cat.color }}>
                                                                            {cat.totalCount.toLocaleString('hi-IN')}
                                                                        </span>
                                                                        <span style={{ fontSize: '11px', color: '#657166', fontWeight: '800', marginLeft: '4px' }}>
                                                                            ({cat.totalPercent}%)
                                                                        </span>
                                                                    </div>
                                                                    <div style={{
                                                                        width: '24px',
                                                                        height: '24px',
                                                                        borderRadius: '50%',
                                                                        background: isExpanded ? `${cat.color}15` : 'linear-gradient(145deg, #ECE8DF, #F4F0E8)',
                                                                        boxShadow: 'inset 1px 1px 2px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
                                                                        color: isExpanded ? cat.color : '#657166',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center'
                                                                    }}>
                                                                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Expanded Sub-Castes */}
                                                            {isExpanded && (
                                                                <div style={{
                                                                    padding: isMobile ? '10px 12px 14px' : '12px 16px 16px',
                                                                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                                                    boxShadow: 'inset 0 2px 4px rgba(110, 95, 80, 0.1)'
                                                                }}>
                                                                    <div style={{ fontSize: '11px', fontWeight: '800', color: '#657166', marginBottom: '8px' }}>
                                                                        प्रमुख जातियां ({cat.items.length}):
                                                                    </div>
                                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                                        {cat.items.map((subItem: any, sIdx: number) => {
                                                                            const subColor = cat.subPalette[sIdx % cat.subPalette.length];
                                                                            return (
                                                                                <Link
                                                                                    key={sIdx}
                                                                                    prefetch={false}
                                                                                    href={`/voters?caste=${encodeURIComponent(subItem.name)}`}
                                                                                    style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                                                                                >
                                                                                    <div style={{
                                                                                        background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                                                                                        padding: '7px 12px',
                                                                                        borderRadius: '10px',
                                                                                        boxShadow: '0 2px 6px -1px rgba(90, 80, 70, 0.08), inset 0 1px 1px #FFFFFF, inset 0 -1px 2px rgba(140, 120, 100, 0.08)',
                                                                                        display: 'flex',
                                                                                        justifyContent: 'space-between',
                                                                                        alignItems: 'center',
                                                                                        fontSize: '12px',
                                                                                        cursor: 'pointer',
                                                                                        transition: 'all 0.15s ease'
                                                                                    }}>
                                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                                                                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: subColor }} />
                                                                                            <span style={{ fontWeight: '800', color: '#334155' }}>{subItem.name}</span>
                                                                                        </div>
                                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                                            <span style={{ fontWeight: '950', color: '#1E293B' }}>{Number(subItem.count).toLocaleString('hi-IN')}</span>
                                                                                            <span style={{ fontWeight: '800', color: subColor, fontSize: '11px' }}>({subItem.percent}%)</span>
                                                                                            <ChevronRight size={13} color="#94A3B8" />
                                                                                        </div>
                                                                                    </div>
                                                                                </Link>
                                                                            );
                                                                        })}
                                                                    </div>

                                                                    <div style={{ marginTop: '10px', textAlign: 'right' }}>
                                                                        <Link prefetch={false} href={`/voters?casteCategory=${encodeURIComponent(cat.categoryKey)}`} style={{ fontSize: '12px', fontWeight: '850', color: '#C2410C', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                                                            {cat.label.split(' ')[0]} के सभी मतदाता देखें →
                                                                        </Link>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* Historical Election Results with 3D Clay Pie Chart & Party Logos */}
                            <div className="card" style={{ padding: isMobile ? '16px' : '24px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {/* Tactile 3D Clay Pin / Accent Bead */}
                                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'linear-gradient(145deg, #FDE8D3, #C2410C)', boxShadow: '0 2px 5px rgba(194,65,12,0.35), inset 0 1px 1px #fff', flexShrink: 0 }} />
                                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(145deg, #DBEAFE, #BFDBFE)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(37,99,235,0.15), inset 0 1px 1px #fff' }}>
                                            <List size={18} color="#1E40AF" />
                                        </div>
                                        <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>
                                            इलेक्शन रिजल्ट
                                        </h3>
                                    </div>

                                    {/* Year Tabs in Concave Inset Well */}
                                    <div style={{ 
                                        display: 'flex', 
                                        background: '#EEF3F0', 
                                        padding: '5px', 
                                        borderRadius: '16px', 
                                        gap: '5px', 
                                        overflowX: 'auto', 
                                        maxWidth: '100%', 
                                        WebkitOverflowScrolling: 'touch',
                                        boxShadow: 'inset 1.5px 2px 4px rgba(45, 60, 48, 0.08), inset -1.5px -1.5px 3px #FFFFFF'
                                    }}>
                                        {(() => {
                                            const historyArr = Array.isArray(stats?.electionHistory) ? stats.electionHistory : [];
                                            const availableYears = [...new Set(historyArr.map((h: any) => h.year?.toString()).filter(Boolean))] as string[];
                                            const effectiveTab = (activeHistoryTab && (availableYears.includes(activeHistoryTab) || activeHistoryTab === 'Default'))
                                                ? activeHistoryTab
                                                : (availableYears[0] || (stats?.historicalResults ? 'Default' : ''));

                                            return availableYears.map((year: any) => {
                                                const isActive = effectiveTab === year;
                                                return (
                                                    <button 
                                                        key={year} 
                                                        onClick={() => setActiveHistoryTab(year)} 
                                                        style={{ 
                                                            padding: '7px 16px', 
                                                            borderRadius: '12px', 
                                                            border: isActive ? '1px solid rgba(243, 195, 178, 0.8)' : 'none', 
                                                            background: isActive ? 'linear-gradient(145deg, #FDE8D3, #F3C3B2)' : 'transparent', 
                                                            fontWeight: '850', 
                                                            fontSize: '12.5px', 
                                                            color: isActive ? '#5D2919' : '#657166', 
                                                            cursor: 'pointer', 
                                                            boxShadow: isActive ? '0 3px 8px rgba(110, 45, 25, 0.18), inset 0 1px 1px #FFFFFF' : 'none', 
                                                            transition: 'all 0.15s ease', 
                                                            whiteSpace: 'nowrap', 
                                                            flexShrink: 0 
                                                        }}
                                                    >
                                                        {year}
                                                    </button>
                                                );
                                            });
                                        })()}
                                    </div>
                                </div>

                                {(() => {
                                    const historyArr = Array.isArray(stats?.electionHistory) ? stats.electionHistory : [];
                                    const availableYears = [...new Set(historyArr.map((h: any) => h.year?.toString()).filter(Boolean))] as string[];
                                    const effectiveTab = (activeHistoryTab && (availableYears.includes(activeHistoryTab) || activeHistoryTab === 'Default'))
                                        ? activeHistoryTab
                                        : (availableYears[0] || (stats?.historicalResults ? 'Default' : ''));

                                    let rawLines = effectiveTab === 'Default'
                                        ? (historicalLines || []).map((l: any) => ({ partyName: l.party || 'अन्य', candidateName: l.candidate || '—', votesReceived: l.votes || 0, votePercentage: l.percent }))
                                        : historyArr.filter((h: any) => h.year?.toString() === effectiveTab);

                                    if (!rawLines || rawLines.length === 0) {
                                        return (
                                            <div style={{ textAlign: 'center', padding: '40px', color: '#94A3B8', fontWeight: '700', background: '#F8FAFC', borderRadius: '18px', border: '1.5px dashed rgba(207, 214, 196, 0.6)' }}>
                                                इस वर्ष के चुनाव परिणाम अभी दर्ज नहीं हैं
                                            </div>
                                        );
                                    }

                                    const sortedLines = [...rawLines].sort((a: any, b: any) => (b.votesReceived || 0) - (a.votesReceived || 0));
                                    const winner = sortedLines[0];
                                    const runnerUp = sortedLines[1];
                                    const manualMargin = Number(winner?.margin) || 0;
                                    const winningMargin = manualMargin > 0 ? manualMargin : ((winner && runnerUp) ? ((winner.votesReceived || 0) - (runnerUp.votesReceived || 0)) : 0);

                                    const yearTotalVotesInEntry = Number(rawLines.find((l: any) => Number(l.totalVotes) > 0)?.totalVotes) || 0;
                                    const totalVotes = yearTotalVotesInEntry > 0 
                                        ? yearTotalVotesInEntry 
                                        : (sortedLines.reduce((acc, curr) => acc + (Number(curr.votesReceived) || 0), 0) || 1);

                                    return (
                                        <div style={{ width: '100%' }}>
                                            {/* ── High-Level 3D Clay Historical Metric Badges ── */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px', width: '100%' }}>
                                                {/* Metric 1: कुल मतदान */}
                                                <div style={{ 
                                                    background: 'linear-gradient(145deg, #FFFFFF 0%, #F5F7FF 100%)', 
                                                    border: '1.5px solid rgba(147, 197, 253, 0.7)', 
                                                    borderBottom: '3.5px solid #93C5FD',
                                                    borderRadius: '18px', 
                                                    padding: '13px 16px', 
                                                    boxShadow: '0 10px 22px -4px rgba(37, 99, 235, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(147, 197, 253, 0.25)' 
                                                }}>
                                                    <div style={{ fontSize: '11px', color: '#1E40AF', fontWeight: '850', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                        🗳️ कुल मतदान
                                                    </div>
                                                    <div style={{ fontSize: isMobile ? '19px' : '23px', fontWeight: '950', color: '#1E3A8A', marginTop: '3px' }}>
                                                        {totalVotes.toLocaleString('hi-IN')} <span style={{ fontSize: '12px', fontWeight: '800', color: '#3B82F6' }}>वोट</span>
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#2563EB', fontWeight: '800', marginTop: '2px' }}>
                                                        {totalVoters > 0 ? `${((totalVotes / totalVoters) * 100).toFixed(1)}% मतदान` : 'विधानसभा में कुल पड़े वोट'}
                                                    </div>
                                                </div>

                                                {/* Metric 2: जीत का अंतर */}
                                                <div style={{ 
                                                    background: 'linear-gradient(145deg, #FFFFFF 0%, #F0FDF4 100%)', 
                                                    border: '1.5px solid rgba(134, 239, 172, 0.7)', 
                                                    borderBottom: '3.5px solid #86EFAC',
                                                    borderRadius: '18px', 
                                                    padding: '13px 16px', 
                                                    boxShadow: '0 10px 22px -4px rgba(22, 163, 74, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(134, 239, 172, 0.25)' 
                                                }}>
                                                    <div style={{ fontSize: '11px', color: '#166534', fontWeight: '850', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                        🏆 जीत का अंतर
                                                    </div>
                                                    <div style={{ fontSize: isMobile ? '19px' : '23px', fontWeight: '950', color: '#14532D', marginTop: '3px' }}>
                                                        {winningMargin > 0 ? `+${winningMargin.toLocaleString('hi-IN')}` : '—'} <span style={{ fontSize: '12px', fontWeight: '800', color: '#22C55E' }}>वोट</span>
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', marginTop: '2px' }}>
                                                        {winningMargin > 0 && totalVotes > 0 ? `${((winningMargin / totalVotes) * 100).toFixed(2)}% मार्जिन` : '1st बनाम 2nd प्रत्याशी'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '240px 1fr', gap: isMobile ? '16px' : '24px', alignItems: 'center', minWidth: 0, width: '100%' }}>
                                                {/* ── Left Column: 3D Sculpted Clay Pie Chart ── */}
                                                <div style={{ 
                                                    display: 'flex', 
                                                    flexDirection: 'column', 
                                                    alignItems: 'center', 
                                                    justifyContent: 'center', 
                                                    background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)', 
                                                    padding: isMobile ? '14px' : '18px', 
                                                    borderRadius: '24px', 
                                                    border: '1.5px solid rgba(255, 255, 255, 0.95)', 
                                                    boxShadow: '0 12px 28px -6px rgba(45, 60, 48, 0.12), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(207, 214, 196, 0.25)',
                                                    minWidth: 0, 
                                                    width: '100%', 
                                                    boxSizing: 'border-box' 
                                                }}>
                                                    <div style={{ position: 'relative', width: isMobile ? '180px' : '205px', height: isMobile ? '180px' : '205px', maxWidth: '100%' }}>
                                                        <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)', overflow: 'visible' }}>
                                                            <defs>
                                                                {/* 3D Clay Soft Directional Drop Shadow Filter */}
                                                                <filter id="electionPieShadow" x="-30%" y="-30%" width="160%" height="160%">
                                                                    <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="rgba(45, 60, 48, 0.25)" />
                                                                    <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="rgba(0, 0, 0, 0.12)" />
                                                                </filter>

                                                                {/* Party-Specific 3D Clay Linear Gradients */}
                                                                {sortedLines.map((line: any, idx: number) => {
                                                                    const pConfig = PARTY_CONFIG[line.partyName] || PARTY_CONFIG[line.partyName?.replace(/\s*\([^)]*\)/, '')] || { color: '#64748B' };
                                                                    const baseColor = pConfig.color || '#64748B';
                                                                    return (
                                                                        <linearGradient key={`grad_${idx}`} id={`pieGrad_${idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                                                            <stop offset="0%" stopColor={baseColor} stopOpacity="1" />
                                                                            <stop offset="100%" stopColor={baseColor} stopOpacity="0.82" />
                                                                        </linearGradient>
                                                                    );
                                                                })}
                                                            </defs>

                                                            {/* 3D Cylindrical Extrusion Layer (Shifted Downwards for Depth) */}
                                                            {(() => {
                                                                let extOffset = 0;
                                                                const r = 68;
                                                                const circ = 2 * Math.PI * r;
                                                                const sweepPct = 100 * Math.max(0.0001, donutAnimProgress);

                                                                return (
                                                                    <g transform="translate(0, 5)" opacity="0.38" filter="blur(1px)">
                                                                        {sortedLines.map((line: any, idx: number) => {
                                                                            const rawPct = (Number(line.votePercentage) > 0)
                                                                                ? Number(line.votePercentage)
                                                                                : (((Number(line.votesReceived) || 0) / totalVotes) * 100);
                                                                            const pct = Math.max(0, isNaN(rawPct) ? 0 : rawPct);
                                                                            const sliceStart = extOffset;
                                                                            const sliceEnd = extOffset + pct;
                                                                            let visiblePct = 0;
                                                                            if (sweepPct >= sliceEnd) {
                                                                                visiblePct = pct;
                                                                            } else if (sweepPct > sliceStart) {
                                                                                visiblePct = sweepPct - sliceStart;
                                                                            }
                                                                            extOffset += pct;

                                                                            if (visiblePct <= 0.01) return null;
                                                                            const dashLength = (visiblePct / 100) * circ;
                                                                            const dashOffset = -((sliceStart / 100) * circ);

                                                                            return (
                                                                                <circle
                                                                                    key={`ext_${idx}`}
                                                                                    cx="100"
                                                                                    cy="100"
                                                                                    r={r}
                                                                                    fill="transparent"
                                                                                    stroke="#1E2B20"
                                                                                    strokeWidth="24"
                                                                                    strokeDasharray={`${Math.max(0, dashLength - 1.5)} ${circ}`}
                                                                                    strokeDashoffset={dashOffset}
                                                                                />
                                                                            );
                                                                        })}
                                                                    </g>
                                                                );
                                                            })()}

                                                            {/* Top Face 3D Sculpted Donut Ring */}
                                                            <g filter="url(#electionPieShadow)">
                                                                {(() => {
                                                                    let currentOffset = 0;
                                                                    const r = 68;
                                                                    const circ = 2 * Math.PI * r;
                                                                    const sweepPct = 100 * Math.max(0.0001, donutAnimProgress);

                                                                    return sortedLines.map((line: any, idx: number) => {
                                                                        const rawPct = (Number(line.votePercentage) > 0)
                                                                            ? Number(line.votePercentage)
                                                                            : (((Number(line.votesReceived) || 0) / totalVotes) * 100);
                                                                        const pct = Math.max(0, isNaN(rawPct) ? 0 : rawPct);
                                                                        const sliceStart = currentOffset;
                                                                        const sliceEnd = currentOffset + pct;
                                                                        let visiblePct = 0;
                                                                        if (sweepPct >= sliceEnd) {
                                                                            visiblePct = pct;
                                                                        } else if (sweepPct > sliceStart) {
                                                                            visiblePct = sweepPct - sliceStart;
                                                                        }
                                                                        currentOffset += pct;

                                                                        if (visiblePct <= 0.01) return null;
                                                                        const dashLength = (visiblePct / 100) * circ;
                                                                        const dashOffset = -((sliceStart / 100) * circ);

                                                                        return (
                                                                            <circle
                                                                                key={`top_${idx}`}
                                                                                cx="100"
                                                                                cy="100"
                                                                                r={r}
                                                                                fill="transparent"
                                                                                stroke={`url(#pieGrad_${idx})`}
                                                                                strokeWidth="25"
                                                                                strokeDasharray={`${Math.max(0, dashLength - 1.8)} ${circ}`}
                                                                                strokeDashoffset={dashOffset}
                                                                            />
                                                                        );
                                                                    });
                                                                })()}
                                                            </g>
                                                        </svg>

                                                        {/* ── 3D Sculpted Ceramic Center Hub ── */}
                                                        <div style={{ 
                                                            position: 'absolute', 
                                                            top: '25%', 
                                                            left: '25%', 
                                                            right: '25%', 
                                                            bottom: '25%', 
                                                            borderRadius: '50%',
                                                            background: 'linear-gradient(145deg, #FFFFFF 0%, #F5F3ED 100%)',
                                                            border: '2px solid rgba(255, 255, 255, 0.95)',
                                                            boxShadow: '0 6px 16px rgba(45, 60, 48, 0.14), inset 0 2px 3px #FFFFFF, inset 0 -2px 4px rgba(0, 0, 0, 0.06)',
                                                            display: 'flex', 
                                                            flexDirection: 'column', 
                                                            alignItems: 'center', 
                                                            justifyContent: 'center', 
                                                            pointerEvents: 'none', 
                                                            textAlign: 'center',
                                                            padding: '4px'
                                                        }}>
                                                            <span style={{ fontSize: '9.5px', fontWeight: '800', color: '#657166', textTransform: 'uppercase', letterSpacing: '0.4px' }}>कुल मतदान</span>
                                                            <span style={{ fontSize: '17px', fontWeight: '950', color: '#1E2B20', marginTop: '1px', lineHeight: 1.1 }}>
                                                                {totalVotes.toLocaleString('hi-IN')}
                                                            </span>
                                                            {winningMargin > 0 && (
                                                                <span style={{ fontSize: '9px', fontWeight: '850', color: '#15803D', marginTop: '2px', background: '#DCFCE7', padding: '1px 6px', borderRadius: '8px', border: '1px solid #86EFAC' }}>
                                                                    अंतर: +{winningMargin.toLocaleString('hi-IN')}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* ── Right Column: Candidates Breakdown with 3D Clay Micro-Cards & Logos ── */}
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0, width: '100%' }}>
                                                    {sortedLines.map((line: any, idx: number) => {
                                                        const cleanParty = (line.partyName || '').trim();
                                                        const cleanNoParen = cleanParty.replace(/\s*\([^)]*\)/, '').trim();
                                                        const pConfig = PARTY_CONFIG[cleanParty] || PARTY_CONFIG[cleanNoParen] || { color: '#64748B', nameEn: 'OTH' };
                                                        
                                                        // Resolve real party logo image (DB or static)
                                                        let partyLogoUrl: string | null = null;
                                                        if (stats?.partyDetails?.[cleanParty]?.logo) {
                                                            partyLogoUrl = stats.partyDetails[cleanParty].logo;
                                                        } else if (stats?.partyDetails?.[cleanNoParen]?.logo) {
                                                            partyLogoUrl = stats.partyDetails[cleanNoParen].logo;
                                                        } else if ((pConfig as any)?.logo) {
                                                            partyLogoUrl = (pConfig as any).logo;
                                                        } else {
                                                            const low = cleanParty.toLowerCase();
                                                            if (low.includes('सपा') || low.includes('sp') || low.includes('samajwadi') || low.includes('समाजवादी')) partyLogoUrl = '/logos/sp.png';
                                                            else if (low.includes('भाजपा') || low.includes('bjp') || low.includes('bharatiya') || low.includes('भारतीय जनता')) partyLogoUrl = '/logos/bjp.png';
                                                            else if (low.includes('बसपा') || low.includes('bsp') || low.includes('bahujan') || low.includes('बहुजन')) partyLogoUrl = '/logos/bsp.avif';
                                                            else if (low.includes('कांग्रेस') || low.includes('inc') || low.includes('congress')) partyLogoUrl = '/logos/inc.png';
                                                            else if (low.includes('रालोद') || low.includes('rld')) partyLogoUrl = '/logos/rld.png';
                                                            else if (low.includes('आप') || low.includes('aap')) partyLogoUrl = '/logos/aap.png';
                                                            else if (low.includes('सुभासपा') || low.includes('sbsp')) partyLogoUrl = '/logos/sbsp.png';
                                                        }

                                                        const pct = (Number(line.votePercentage) > 0)
                                                            ? Number(line.votePercentage)
                                                            : Math.round(((Number(line.votesReceived) || 0) / totalVotes) * 1000) / 10;
                                                        const isWinner = idx === 0;

                                                        return (
                                                            <div 
                                                                key={idx} 
                                                                style={{ 
                                                                    background: isWinner ? 'linear-gradient(145deg, #FFFFFF 0%, #F0FDF4 100%)' : 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)', 
                                                                    padding: isMobile ? '10px 12px' : '12px 16px', 
                                                                    borderRadius: '16px', 
                                                                    border: isWinner ? '1.5px solid #86EFAC' : '1px solid rgba(207, 214, 196, 0.5)',
                                                                    borderBottom: isWinner ? '3px solid #86EFAC' : '2.5px solid rgba(207, 214, 196, 0.7)',
                                                                    boxShadow: isWinner ? '0 8px 18px rgba(34, 197, 94, 0.12), inset 0 1px 1px #fff' : '0 4px 12px rgba(45, 60, 48, 0.05), inset 0 1px 1px #fff',
                                                                    minWidth: 0,
                                                                    transition: 'all 0.15s ease'
                                                                }}
                                                            >
                                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '8px' }}>
                                                                    {/* Party & Candidate Info */}
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 180px' }}>
                                                                        {/* Official Party Logo in 3D Squircle */}
                                                                        {partyLogoUrl ? (
                                                                            <div style={{ 
                                                                                width: isMobile ? '36px' : '40px', 
                                                                                height: isMobile ? '36px' : '40px', 
                                                                                borderRadius: '12px', 
                                                                                background: '#FFFFFF', 
                                                                                border: `1.5px solid ${pConfig.color || '#CBD5E1'}`, 
                                                                                display: 'flex', 
                                                                                alignItems: 'center', 
                                                                                justifyContent: 'center',
                                                                                padding: '3px',
                                                                                overflow: 'hidden',
                                                                                flexShrink: 0,
                                                                                boxShadow: '0 3px 6px rgba(0,0,0,0.06), inset 0 1px 1px #fff'
                                                                            }}>
                                                                                <img 
                                                                                    src={partyLogoUrl} 
                                                                                    alt={line.partyName} 
                                                                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                                                                                />
                                                                            </div>
                                                                        ) : (
                                                                            <div style={{ 
                                                                                width: isMobile ? '36px' : '40px', 
                                                                                height: isMobile ? '36px' : '40px', 
                                                                                borderRadius: '12px', 
                                                                                background: pConfig.color ? `${pConfig.color}15` : '#F1F5F9', 
                                                                                border: `1.5px solid ${pConfig.color || '#CBD5E1'}`, 
                                                                                display: 'flex', 
                                                                                alignItems: 'center', 
                                                                                justifyContent: 'center', 
                                                                                fontWeight: '950', 
                                                                                fontSize: '11px', 
                                                                                color: pConfig.color || '#64748B',
                                                                                flexShrink: 0,
                                                                                boxShadow: '0 3px 6px rgba(0,0,0,0.06), inset 0 1px 1px #fff'
                                                                            }}>
                                                                                {pConfig.nameEn || 'OTH'}
                                                                            </div>
                                                                        )}

                                                                        <div style={{ minWidth: 0, flex: 1 }}>
                                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                                                                <span style={{ fontWeight: '950', fontSize: isMobile ? '13px' : '14px', color: '#1E2B20', wordBreak: 'break-word' }}>
                                                                                    {line.partyName || 'अन्य'}
                                                                                </span>
                                                                                {isWinner && (
                                                                                    <span style={{ fontSize: '9.5px', fontWeight: '850', background: '#DCFCE7', color: '#15803D', padding: '2px 7px', borderRadius: '6px', border: '1px solid #BBF7D0', flexShrink: 0 }}>
                                                                                        🏆 विजयी {winningMargin > 0 ? `(+${winningMargin.toLocaleString('hi-IN')})` : ''}
                                                                                    </span>
                                                                                )}
                                                                                {idx === 1 && winningMargin > 0 && (
                                                                                    <span style={{ fontSize: '9.5px', fontWeight: '850', background: '#FEF3C7', color: '#B45309', padding: '2px 7px', borderRadius: '6px', border: '1px solid #FDE68A', flexShrink: 0 }}>
                                                                                        🥈 उपविजेता (-{winningMargin.toLocaleString('hi-IN')})
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <div style={{ fontSize: '11.5px', color: '#657166', fontWeight: '700', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                                                {line.candidateName || '—'}
                                                                            </div>
                                                                        </div>
                                                                    </div>

                                                                    {/* Votes & Percentage Badge */}
                                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', textAlign: 'right', flexShrink: 0 }}>
                                                                        <div>
                                                                            <div style={{ fontSize: isMobile ? '13px' : '14.5px', fontWeight: '950', color: '#1E2B20' }}>
                                                                                {Number(line.votesReceived || 0).toLocaleString('hi-IN')} <span style={{ fontSize: '10.5px', color: '#657166', fontWeight: '700' }}>वोट</span>
                                                                            </div>
                                                                        </div>
                                                                        <div style={{ 
                                                                            background: pConfig.color ? `${pConfig.color}15` : '#EEF3F0', 
                                                                            color: pConfig.color || '#1E2B20', 
                                                                            padding: '3px 8px', 
                                                                            borderRadius: '8px', 
                                                                            fontWeight: '950', 
                                                                            fontSize: isMobile ? '12px' : '13px',
                                                                            border: `1px solid ${pConfig.color ? `${pConfig.color}35` : '#CBD5E1'}`
                                                                        }}>
                                                                            {pct}%
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Recessed Groove Vote Share Progress Bar */}
                                                                <div style={{ height: '7px', background: '#EEF3F0', borderRadius: '999px', overflow: 'hidden', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.12)' }}>
                                                                    <div 
                                                                        style={{ 
                                                                            width: `${Math.min(100, Math.max(2, pct))}%`, 
                                                                            height: '100%', 
                                                                            background: pConfig.color || '#2563EB', 
                                                                            borderRadius: '999px',
                                                                            boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
                                                                            transition: 'width 0.5s ease'
                                                                        }} 
                                                                    />
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                 })()}
                            </div>
                        </div>

                        {/* ── RIGHT COLUMN ── */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                            {selectedAssemblyId && (role !== 'WORKER' || canSwitch) && <LeaderboardCard assemblyId={selectedAssemblyId} />}

                            {/* ── SECTION 11: AGE DISTRIBUTION (आयु वर्ग - वर्टिकल लेआउट, इलेक्शन रिजल्ट के बगल में) ── */}
                            <div className="card" style={{ padding: isMobile ? '16px' : '22px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'linear-gradient(145deg, #FDE8D3, #C2410C)', boxShadow: '0 2px 5px rgba(194,65,12,0.35), inset 0 1px 1px #fff', flexShrink: 0 }} />
                                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'linear-gradient(145deg, #EDE9FE, #DDD6FE)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(124,58,237,0.15), inset 0 1px 1px #fff' }}>
                                            <Users size={18} color="#6D28D9" />
                                        </div>
                                        <h3 style={{ fontSize: '18px', fontWeight: '950', margin: 0, color: '#1E2B20' }}>
                                            {t.ageDist}
                                        </h3>
                                    </div>
                                    <span style={{ fontSize: '11px', fontWeight: '800', background: 'linear-gradient(145deg, #F1F5F9, #E2E8F0)', color: '#475569', padding: '4px 10px', borderRadius: '10px', boxShadow: 'inset 0 1px 1px #fff' }}>
                                        {totalVoters > 0 ? `${totalVoters.toLocaleString('hi-IN')} वोटर` : 'आयु समूह'}
                                    </span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {(() => {
                                        const totalAgeCount = ageData.reduce((sum: number, item: any) => sum + (item.count || 0), 0);
                                        const ageColors = [
                                            { bar: '#D97706', bg: 'linear-gradient(155deg, #FFFFFF 20%, #FFFBEB 100%)', text: '#B45309' },
                                            { bar: '#15803D', bg: 'linear-gradient(155deg, #FFFFFF 20%, #F0FDF4 100%)', text: '#15803D' },
                                            { bar: '#2563EB', bg: 'linear-gradient(155deg, #FFFFFF 20%, #EFF6FF 100%)', text: '#1D4ED8' },
                                            { bar: '#7C3AED', bg: 'linear-gradient(155deg, #FFFFFF 20%, #FAF5FF 100%)', text: '#6D28D9' }
                                        ];
                                        return ageData.map((item: any, idx: number) => {
                                            const percent = totalAgeCount > 0 ? Math.round((item.count / totalAgeCount) * 100) : 0;
                                            const cConfig = ageColors[idx % ageColors.length];
                                            return (
                                                 <Link prefetch={false} key={idx} href={`/voters?ageRange=${encodeURIComponent(item.range)}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }} title={`${item.range} आयु वर्ग के मतदाता देखें`}>
                                                    <div className="clay-tile-hover" style={{
                                                        background: cConfig.bg,
                                                        borderRadius: '16px',
                                                        padding: '12px 14px',
                                                        cursor: 'pointer',
                                                        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                                                        boxShadow: '0 6px 14px -2px rgba(90, 80, 70, 0.08), inset 0 1.5px 1.5px #FFFFFF, inset 0 -1.5px 2px rgba(140, 120, 100, 0.08)'
                                                    }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                <div style={{
                                                                    width: '10px',
                                                                    height: '10px',
                                                                    borderRadius: '50%',
                                                                    background: `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${cConfig.bar} 60%, #1F2937 100%)`,
                                                                    boxShadow: '0 1.5px 3px rgba(0,0,0,0.2)'
                                                                }} />
                                                                <span style={{ fontSize: '13px', fontWeight: '900', color: '#1E2B20' }}>{item.range}</span>
                                                            </div>
                                                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                                                <span style={{ fontSize: '18px', fontWeight: '950', color: cConfig.bar }}>{percent}%</span>
                                                                {item.count !== undefined && (
                                                                    <span style={{ fontSize: '11px', color: '#657166', fontWeight: '700' }}>
                                                                        ({Number(item.count).toLocaleString('hi-IN')})
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                        {/* Tactile 3D Recessed Groove Progress Bar */}
                                                        <div style={{ height: '6px', background: '#ECE8DF', borderRadius: '999px', overflow: 'hidden', boxShadow: 'inset 0 1px 2px rgba(110, 95, 80, 0.12)' }}>
                                                            <div style={{ width: `${Math.min(100, Math.max(2, percent))}%`, height: '100%', background: cConfig.bar, borderRadius: '999px', transition: 'width 0.5s ease' }} />
                                                        </div>
                                                    </div>
                                                </Link>
                                            );
                                        });
                                    })()}
                                </div>
                                <div style={{ marginTop: '12px', textAlign: 'center', fontSize: '11px', color: '#657166', fontWeight: '700' }}>
                                    💡 किसी भी आयु वर्ग पर क्लिक करके मतदाता देखें
                                </div>
                            </div>
                        </div>
                    </div>



            {/* ── WORKER LIST MODAL (Direct Call & Profile) ── */}
            {showWorkerModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 99999,
                    background: 'rgba(20, 30, 25, 0.65)',
                    backdropFilter: 'blur(8px)',
                    display: 'flex',
                    alignItems: isMobile ? 'flex-end' : 'center',
                    justifyContent: 'center',
                    padding: isMobile ? '0' : '20px',
                    animation: 'fadeIn 0.2s ease'
                }} onClick={() => setShowWorkerModal(false)}>
                    <div style={{
                        background: '#F7F5F0',
                        width: '100%',
                        maxWidth: '750px',
                        maxHeight: isMobile ? '90vh' : '85vh',
                        borderRadius: isMobile ? '24px 24px 0 0' : '24px',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '0 24px 60px rgba(0,0,0,0.3)',
                        border: '2px solid rgba(255,255,255,0.85)',
                        overflow: 'hidden'
                    }} onClick={(e) => e.stopPropagation()}>
                        {/* Modal Header */}
                        <div style={{
                            padding: isMobile ? '14px 16px' : '18px 22px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            borderBottom: '1.5px solid rgba(207, 214, 196, 0.6)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center'
                        }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: isMobile ? '16px' : '19px', fontWeight: '950', color: '#1E2B20', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span>👷</span>
                                    <span>कार्यकर्ता सूची</span>
                                    <span style={{ fontSize: '12px', background: '#DCFCE7', color: '#15803D', padding: '2px 10px', borderRadius: '999px', fontWeight: '800' }}>
                                        {(() => {
                                            const list = assemblyWorkers.length > 0 ? assemblyWorkers : DEMO_WORKERS;
                                            return `${list.length} कार्यकर्ता`;
                                        })()}
                                    </span>
                                </h3>
                                <p style={{ margin: '3px 0 0', fontSize: '11.5px', color: '#657166', fontWeight: '700' }}>
                                    कार्यकर्ता से सीधे संपर्क करने के लिए कॉल बटन दबाएं
                                </p>
                            </div>
                            <button
                                onClick={() => setShowWorkerModal(false)}
                                style={{
                                    background: '#FFFFFF',
                                    border: '1px solid rgba(207, 214, 196, 0.8)',
                                    borderRadius: '50%',
                                    width: '34px',
                                    height: '34px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#657166',
                                    boxShadow: '0 2px 5px rgba(0,0,0,0.05)'
                                }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Search Input */}
                        <div style={{ padding: isMobile ? '10px 14px' : '12px 20px', background: '#FFFFFF', borderBottom: '1px solid rgba(207, 214, 196, 0.4)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: '#F1F5F9',
                                borderRadius: '12px',
                                padding: '8px 12px'
                            }}>
                                <Search size={16} color="#657166" />
                                <input
                                    type="text"
                                    placeholder="नाम, पद, कार्यक्षेत्र या मोबाइल से खोजें..."
                                    value={workerSearchQuery}
                                    onChange={(e) => setWorkerSearchQuery(e.target.value)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        outline: 'none',
                                        width: '100%',
                                        fontSize: '13px',
                                        fontWeight: '700',
                                        color: '#1E2B20'
                                    }}
                                />
                                {workerSearchQuery && (
                                    <button onClick={() => setWorkerSearchQuery('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8', padding: 0 }}>
                                        <X size={15} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Worker Cards List */}
                        <div style={{ flex: 1, overflowY: 'auto', padding: isMobile ? '12px 14px' : '16px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {loadingWorkers ? (
                                <div style={{ textAlign: 'center', padding: '36px', color: '#657166', fontWeight: '800' }}>
                                    कार्यकर्ता सूची लोड हो रही है...
                                </div>
                            ) : (() => {
                                const baseList = assemblyWorkers.length > 0 ? assemblyWorkers : DEMO_WORKERS;
                                const filtered = baseList.filter((w: any) => {
                                    if (!workerSearchQuery.trim()) return true;
                                    const q = workerSearchQuery.toLowerCase().trim();
                                    const nameMatch = (w.name || '').toLowerCase().includes(q);
                                    const mobileMatch = (w.mobile || w.user?.mobile || '').includes(q);
                                    const areaMatch = getWorkerWorkArea(w).toLowerCase().includes(q);
                                    const roleMatch = getWorkerRoleBadge(w.type).text.toLowerCase().includes(q);
                                    return nameMatch || mobileMatch || areaMatch || roleMatch;
                                });

                                if (filtered.length === 0) {
                                    return (
                                        <div style={{ textAlign: 'center', padding: '36px', color: '#657166', fontWeight: '700', fontSize: '13px' }}>
                                            खोज के अनुसार कोई कार्यकर्ता नहीं मिला
                                        </div>
                                    );
                                }

                                return filtered.map((w: any, idx: number) => {
                                    const role = getWorkerRoleBadge(w.type);
                                    const area = getWorkerWorkArea(w);
                                    const phone = w.mobile || w.user?.mobile;
                                    return (
                                        <div key={w.id || idx} style={{
                                            background: '#FFFFFF',
                                            border: '1.5px solid rgba(207, 214, 196, 0.6)',
                                            borderRadius: '16px',
                                            padding: isMobile ? '10px 12px' : '12px 16px',
                                            boxShadow: '0 4px 12px rgba(45, 60, 48, 0.05)',
                                            display: 'flex',
                                            flexDirection: isMobile ? 'column' : 'row',
                                            alignItems: isMobile ? 'stretch' : 'center',
                                            justifyContent: 'space-between',
                                            gap: '10px'
                                        }}>
                                            {/* नाम & पद */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1 }}>
                                                <div style={{
                                                    width: '38px',
                                                    height: '38px',
                                                    borderRadius: '12px',
                                                    background: 'linear-gradient(145deg, #FEF3C7, #FDE68A)',
                                                    color: '#78350F',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '17px',
                                                    fontWeight: '900',
                                                    flexShrink: 0,
                                                    boxShadow: 'inset 0 1px 1px #fff'
                                                }}>
                                                    {w.name ? w.name.charAt(0) : 'क'}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                        <span style={{ fontSize: '14.5px', fontWeight: '950', color: '#1E2B20' }}>{w.name}</span>
                                                        <span style={{
                                                            fontSize: '10px',
                                                            fontWeight: '850',
                                                            color: role.color,
                                                            background: role.bg,
                                                            padding: '2px 8px',
                                                            borderRadius: '6px',
                                                            border: `1px solid ${role.color}30`
                                                        }}>
                                                            {role.text}
                                                        </span>
                                                    </div>
                                                    {/* कार्यक्षेत्र */}
                                                    <div style={{ fontSize: '11.5px', color: '#657166', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '750' }}>
                                                        <span>📍 {area}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* मोबाइल नंबर एवं कॉल बटन */}
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px',
                                                justifyContent: isMobile ? 'space-between' : 'flex-end',
                                                paddingTop: isMobile ? '8px' : '0',
                                                borderTop: isMobile ? '1px dashed #E2E8F0' : 'none'
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <span style={{ fontSize: '12px', color: '#657166' }}>📱</span>
                                                    <span style={{ fontSize: '13px', fontWeight: '850', color: '#334155' }}>
                                                        {phone || 'उपलब्ध नहीं'}
                                                    </span>
                                                </div>
                                                {phone ? (
                                                    <a
                                                        href={`tel:${phone}`}
                                                        style={{
                                                            background: 'linear-gradient(145deg, #10B981, #059669)',
                                                            color: '#FFFFFF',
                                                            padding: '6px 14px',
                                                            borderRadius: '10px',
                                                            fontSize: '12.5px',
                                                            fontWeight: '850',
                                                            textDecoration: 'none',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '5px',
                                                            boxShadow: '0 4px 10px rgba(16, 185, 129, 0.3)',
                                                            cursor: 'pointer'
                                                        }}
                                                    >
                                                        <Phone size={13} /> कॉल
                                                    </a>
                                                ) : (
                                                    <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>नंबर नहीं है</span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                });
                            })()}
                        </div>
                    </div>
                </div>
            )}

            <style jsx>{`
        .dashboard-layout { display: grid; grid-template-columns: minmax(0, 1fr) 350px; gap: 24px; margin-top: 24px; }
        .dashboard-subgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .caste-grid { display: grid; grid-template-columns: 300px 1fr; gap: 40px; align-items: center; }
        @media (max-width: 900px) {
          .dashboard-layout { grid-template-columns: 1fr; }
          .dashboard-subgrid { grid-template-columns: 1fr; }
          .caste-grid { grid-template-columns: 1fr; justify-items: center; }
        }
        @keyframes claySlicePop {
            0% { transform: scale(0.3); opacity: 0; }
            70% { transform: scale(1.08); opacity: 1; }
            100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
        </div>
    );
}

function LeaderboardCard({ assemblyId }: { assemblyId: number }) {
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [filterType, setFilterType] = useState<'THIS_MONTH' | 'LAST_MONTH' | 'LIFETIME' | 'CUSTOM'>('THIS_MONTH');
    const [loading, setLoading] = useState(false);
    const currentYear = new Date().getFullYear();
    const [year, setYear] = useState(currentYear);
    const [month, setMonth] = useState(new Date().getMonth());

    useEffect(() => { fetchLeaderboard(); }, [filterType, year, month, assemblyId]);
    const fetchLeaderboard = async () => {
        setLoading(true);
        try {
            const data = await getAssemblyLeaderboard(assemblyId, { type: filterType, year: filterType === 'CUSTOM' ? year : undefined, month: filterType === 'CUSTOM' ? month : undefined });
            setLeaderboard(data || []);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    return (
        <div className="card" style={{ padding: '22px', overflow: 'hidden', minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'linear-gradient(145deg, #FDE8D3, #C2410C)', boxShadow: '0 2px 5px rgba(194,65,12,0.35), inset 0 1px 1px #fff', flexShrink: 0 }} />
                    <h3 style={{ fontSize: '18px', fontWeight: '950', display: 'flex', alignItems: 'center', gap: '8px', margin: 0, color: '#1E2B20' }}>
                        <Crown size={18} color="#D97706" /> शीर्ष कार्यकर्ता
                    </h3>
                </div>
                <span style={{ fontSize: '11px', fontWeight: '850', background: 'linear-gradient(145deg, #FEF3C7, #FDE68A)', color: '#92400E', padding: '4px 10px', borderRadius: '10px', border: '1px solid #FCD34D', boxShadow: 'inset 0 1px 1px #fff' }}>
                    लीडरबोर्ड
                </span>
            </div>

            <div style={{ marginBottom: '14px', background: '#EEF3F0', padding: '4px', borderRadius: '12px', boxShadow: 'inset 1.5px 2px 4px rgba(45, 60, 48, 0.08), inset -1.5px -1.5px 3px #FFFFFF' }}>
                <select 
                    value={filterType} 
                    onChange={(e) => setFilterType(e.target.value as any)} 
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '10px', border: 'none', fontSize: '12.5px', fontWeight: '800', color: '#1E2B20', background: 'white', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', cursor: 'pointer' }}
                >
                    <option value="THIS_MONTH">इस महीने</option>
                    <option value="LAST_MONTH">पिछले महीने</option>
                    <option value="LIFETIME">कुल समय</option>
                    <option value="CUSTOM">कस्टम</option>
                </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {loading ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: '#94A3B8', fontSize: '13px', fontWeight: '700' }}>लोड हो रहा है...</div>
                ) : leaderboard.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '24px', color: '#94A3B8', fontSize: '13px', fontWeight: '700' }}>कोई कार्यकर्ता गतिविधि नहीं</div>
                ) : (
                    leaderboard.slice(0, 8).map((worker, index) => (
                        <Link key={worker.id || index} href="/workers" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }} title={`${worker.name} (कार्यकर्ता प्रोफाइल देखें)`}>
                            <div 
                                style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'space-between', 
                                    padding: '10px 14px', 
                                    background: index === 0 ? 'linear-gradient(145deg, #FFFFFF 0%, #FFFBEB 100%)' : 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)', 
                                    borderRadius: '16px', 
                                    border: index === 0 ? '1.5px solid #FDE68A' : '1px solid rgba(207, 214, 196, 0.5)',
                                    borderBottom: index === 0 ? '3px solid #FCD34D' : '2.5px solid rgba(207, 214, 196, 0.7)',
                                    boxShadow: index === 0 ? '0 4px 12px rgba(120, 53, 15, 0.1), inset 0 1px 1px #fff' : '0 2px 6px rgba(45, 60, 48, 0.04), inset 0 1px 1px #fff',
                                    gap: '8px',
                                    minWidth: 0,
                                    cursor: 'pointer',
                                    transition: 'transform 0.15s ease'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                                    <div style={{ 
                                        width: '28px', 
                                        height: '28px', 
                                        borderRadius: '10px', 
                                        background: index === 0 ? 'linear-gradient(145deg, #FEF3C7, #FDE68A)' : 'linear-gradient(145deg, #EEF3F0, #E2E8F0)', 
                                        color: index === 0 ? '#854D0E' : '#475569',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center', 
                                        fontSize: '12px', 
                                        fontWeight: '950',
                                        flexShrink: 0,
                                        boxShadow: '0 2px 4px rgba(0,0,0,0.06), inset 0 1px 1px #fff'
                                    }}>
                                        {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                                    </div>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontWeight: '900', fontSize: '13.5px', color: '#1E2B20', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {worker.name}
                                        </div>
                                        {worker.role && (
                                            <div style={{ fontSize: '11px', color: '#657166', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {worker.role === 'BOOTH_MANAGER' ? 'बूथ अध्यक्ष' : worker.role === 'PANNA_PRAMUKH' ? 'पन्ना प्रमुख' : worker.role}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div style={{ fontWeight: '950', color: '#1D4ED8', fontSize: '13px', flexShrink: 0, background: 'linear-gradient(145deg, #EFF6FF, #DBEAFE)', padding: '3px 9px', borderRadius: '8px', border: '1px solid #BFDBFE' }}>
                                    {worker.points ?? 0} <span style={{ fontSize: '10px', fontWeight: '800' }}>अंक</span>
                                </div>
                            </div>
                        </Link>
                    ))
                )}
            </div>
        </div>
    );
}
