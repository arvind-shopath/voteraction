'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { getBooths, createBooth, updateBooth, deleteBooth } from '@/app/actions/booth';
import { getWorkersInAssembly } from '@/app/actions/worker';
import { LayoutGrid, List, MapPin, User, CheckCircle2, TrendingUp, Plus, Search, Users, AlertCircle, Edit2, Trash2, X, Phone, Vote, ChevronDown, Award, Target, ShieldAlert, Building2, Tent, ArrowRight, MessageSquare } from 'lucide-react';
import ClayFilterCard from '@/components/common/ClayFilterCard';
import BoothTransportCard from '@/components/BoothTransportCard';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';

export default function BoothsPage() {
    const { data: session, status: sessionStatus }: any = useSession();
    const [booths, setBooths] = useState<any[]>([]);
    const [filteredBooths, setFilteredBooths] = useState<any[]>([]);
    const [workers, setWorkers] = useState<any[]>([]);
    const [selectedWorkerId, setSelectedWorkerId] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState<'grid' | 'list'>('grid');
    const [showAdd, setShowAdd] = useState(false);
    const [editingBooth, setEditingBooth] = useState<any>(null);
    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

    // Filters & Search
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 48;
    const [filters, setFilters] = useState({
        boothCategory: 'All',
        coverageStatus: 'All',
        sensitivity: 'All',
        voterRange: 'All',
        status: 'All',
        category: 'All',
        assignment: 'All',
        winnerParty: 'All',
        favourability: 'All'
    });

    const [formData, setFormData] = useState({
        number: '',
        name: '',
        area: '',
        inchargeName: '',
        inchargeMobile: ''
    });

    const userAsm = session?.user?.assemblyId;
    const assemblyId = userAsm ? parseInt(userAsm.toString(), 10) : 1;
    const { effectiveRole, effectiveWorkerType } = useView();
    const activeRole = effectiveRole || (session?.user as any)?.role;
    const activeWorkerType = effectiveWorkerType || (session?.user as any)?.workerType;
    const isWorker = activeRole === 'WORKER';
    const isStationIncharge = isWorker && (activeWorkerType === 'POLLING_STATION_INCHARGE' || (session?.user as any)?.mobile === '0000000005');
    const [stationViewMode, setStationViewMode] = useState<'station' | 'booth'>('station');
    const canAddBooth = ['CANDIDATE', 'ADMIN', 'SUPERADMIN', 'ELECTION_MANAGER'].includes(activeRole);
    const [visibleLimit, setVisibleLimit] = useState(24);
    const observerTarget = React.useRef<HTMLDivElement>(null);

    // ⚡ Instant Cache Hydration (0ms load)
    useEffect(() => {
        try {
            const cacheKey = isWorker
                ? `va_worker_booths_${(session?.user as any)?.id}`
                : (`va_booths_cache_${assemblyId}` || 'va_booths_cache');
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    setBooths(parsed);
                    setFilteredBooths(parsed);
                    setLoading(false);
                }
            }
        } catch {}
    }, [assemblyId, isWorker, session?.user]);

    // ⚡ URL Query Params reader (e.g. /booths?status=ready, /booths?status=critical)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const urlParams = new URLSearchParams(window.location.search);
            const statusParam = urlParams.get('status');
            if (statusParam) {
                let mappedStatus = 'All';
                const lower = statusParam.toLowerCase();
                if (lower === 'ready' || lower === 'strong') mappedStatus = 'Strong';
                else if (lower === 'attention' || lower === 'medium' || lower === 'swing') mappedStatus = 'Medium';
                else if (lower === 'critical' || lower === 'weak') mappedStatus = 'Weak';
                else mappedStatus = statusParam;

                setFilters(prev => ({ ...prev, status: mappedStatus }));
            }
        }
    }, []);

    // ⚡ Infinite Scroll Observer for Progressive / Lazy Loading
    useEffect(() => {
        const target = observerTarget.current;
        if (!target) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setVisibleLimit((prev) => prev + 24);
                }
            },
            { threshold: 0.1, rootMargin: '300px' }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [filteredBooths.length, visibleLimit]);

    const fetchBooths = async () => {
        if (booths.length === 0) setLoading(true);
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

            if (isOffline) {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                const bTx = db.transaction('booths', 'readonly');
                const bReq = bTx.objectStore('booths').getAll();
                const wTx = db.transaction('workers', 'readonly');
                const wReq = wTx.objectStore('workers').getAll();

                await new Promise<void>((resolve) => {
                    let doneCount = 0;
                    const check = () => {
                        doneCount++;
                        if (doneCount >= 2) resolve();
                    };
                    bReq.onsuccess = () => {
                        let rawBooths = bReq.result || [];
                        if (rawBooths.length === 0) {
                            try {
                                const cached = localStorage.getItem(`va_booths_cache_${assemblyId}`) || localStorage.getItem('va_booths_cache');
                                if (cached) rawBooths = JSON.parse(cached);
                            } catch {}
                        }
                        const localBooths = rawBooths.map((b: any) => ({
                            ...b,
                            number: b.number || b.boothNumber,
                            name: b.nameHi || b.name || b.boothName,
                            displayLocation: b.villageNameHi || b.village || b.nameHi || b.name,
                            totalVoters: b.totalVoters || 0,
                            contactedCount: b.contactedCount || 0,
                            dominantCategory: b.dominantCategory || 'ओबीसी',
                            dominantCaste: b.dominantCaste || 'सामान्य'
                        }));
                        setBooths(localBooths);
                        setFilteredBooths(localBooths);
                        check();
                    };
                    bReq.onerror = () => check();
                    wReq.onsuccess = () => {
                        let rawWorkers = wReq.result || [];
                        if (rawWorkers.length === 0) {
                            try {
                                const cached = localStorage.getItem('va_workers_cache');
                                if (cached) rawWorkers = JSON.parse(cached);
                            } catch {}
                        }
                        setWorkers(rawWorkers);
                        check();
                    };
                    wReq.onerror = () => check();
                });

                setLoading(false);
                return;
            }

            const currentAssemblyId = userAsm ? parseInt(userAsm.toString(), 10) : undefined;
            const [bData, wData] = await Promise.all([
                getBooths(currentAssemblyId).catch(async (err) => {
                    console.warn("getBooths network error, falling back to local DB:", err);
                    try {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const tx = db.transaction('booths', 'readonly');
                        const req = tx.objectStore('booths').getAll();
                        return new Promise((resolve) => {
                            req.onsuccess = () => resolve(req.result || []);
                            req.onerror = () => resolve([]);
                        });
                    } catch {
                        return [];
                    }
                }),
                getWorkersInAssembly(currentAssemblyId).catch(async (err) => {
                    console.warn("getWorkersInAssembly network error, falling back to local DB:", err);
                    try {
                        const { openDB } = await import('@/components/offline/OfflineManager');
                        const db = await openDB();
                        const tx = db.transaction('workers', 'readonly');
                        const req = tx.objectStore('workers').getAll();
                        return new Promise((resolve) => {
                            req.onsuccess = () => resolve(req.result || []);
                            req.onerror = () => resolve([]);
                        });
                    } catch {
                        return [];
                    }
                })
            ]);
            if (bData && Array.isArray(bData) && bData.length > 0) {
                setBooths(bData);
                setFilteredBooths(bData);
                try {
                    localStorage.setItem(`va_booths_cache_${currentAssemblyId || assemblyId}`, JSON.stringify(bData));
                    localStorage.setItem('va_booths_cache', JSON.stringify(bData));
                } catch {}
            }
            if (wData) setWorkers(wData);
        } catch (e) {
            console.error("Error fetching booths:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (sessionStatus !== 'loading') {
            fetchBooths();
        }
    }, [sessionStatus, userAsm, assemblyId]);

    useEffect(() => {
        applyFilters();
    }, [searchTerm, filters, booths]);

    const applyFilters = () => {
        let result = [...booths];

        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            result = result.filter(b =>
                b.number.toString().includes(term) ||
                (b.name && b.name.toLowerCase().includes(term)) ||
                (b.displayLocation && b.displayLocation.toLowerCase().includes(term)) ||
                (b.boothManagerName && b.boothManagerName.toLowerCase().includes(term)) ||
                (b.winnerPartyName && b.winnerPartyName.toLowerCase().includes(term)) ||
                (b.winnerCandidate && b.winnerCandidate.toLowerCase().includes(term)) ||
                (b.area && b.area.toLowerCase().includes(term))
            );
        }

        // 1. बूथ श्रेणी फिल्टर (Category / Favorability)
        const catFilter = filters.boothCategory !== 'All' ? filters.boothCategory : filters.status;
        if (catFilter !== 'All') {
            result = result.filter(b => {
                if (catFilter === 'Strong') return b.status === 'Strong' || b.pastFavourability === 'Strong' || b.candidatePartyRank === 1;
                if (catFilter === 'Medium') return b.status === 'Medium' || b.pastFavourability === 'Medium' || b.candidatePartyRank === 2;
                if (catFilter === 'Weak') return b.status === 'Weak' || b.pastFavourability === 'Weak' || (b.candidatePartyRank > 2 && b.candidatePartyRank > 0);
                return b.status === catFilter;
            });
        }

        // 2. कवरेज स्थिति (Coverage / Contacted status)
        if (filters.coverageStatus !== 'All') {
            result = result.filter(b => {
                const cov = Number(b.coveragePercent || b.janSamparkPercent || 0);
                if (filters.coverageStatus === 'High') return cov >= 50;
                if (filters.coverageStatus === 'Medium') return cov >= 20 && cov < 50;
                if (filters.coverageStatus === 'Low') return cov > 0 && cov < 20;
                if (filters.coverageStatus === 'Zero') return cov === 0;
                return true;
            });
        }

        // 3. संवेदनशीलता (Sensitivity / Criticality)
        if (filters.sensitivity !== 'All') {
            result = result.filter(b => {
                const st = (b.boothStatus || '').toLowerCase();
                const bSt = (b.status || '').toLowerCase();
                if (filters.sensitivity === 'Critical') return st === 'alert' || bSt === 'weak' || b.isCritical === true;
                if (filters.sensitivity === 'Sensitive') return st === 'sensitive' || bSt === 'medium' || (b.totalVoters > 1200);
                if (filters.sensitivity === 'Normal') return st === 'normal' || bSt === 'strong' || (!st && bSt !== 'weak');
                return true;
            });
        }

        // 4. मतदाता संख्या (Voter Count Range)
        if (filters.voterRange !== 'All') {
            result = result.filter(b => {
                const count = Number(b.totalVoters) || 0;
                if (filters.voterRange === 'Small') return count < 600;
                if (filters.voterRange === 'Medium') return count >= 600 && count <= 1000;
                if (filters.voterRange === 'Large') return count > 1000;
                return true;
            });
        }

        if (filters.category !== 'All') {
            result = result.filter(b => {
                const cat = (b.dominantCategory || '').toLowerCase();
                const fCat = filters.category.toLowerCase();
                return cat.includes(fCat) || (b.dominantCaste && b.dominantCaste.toLowerCase().includes(fCat));
            });
        }

        if (filters.assignment !== 'All') {
            const isAssigned = filters.assignment === 'Assigned';
            result = result.filter(b => b.isAssigned === isAssigned);
        }

        if (filters.winnerParty !== 'All') {
            result = result.filter(b => b.winnerPartyCode === filters.winnerParty);
        }

        if (filters.favourability !== 'All') {
            result = result.filter(b => b.pastFavourability === filters.favourability);
        }

        setFilteredBooths(result);
        setCurrentPage(1);
        setVisibleLimit(24);
    };

    const displayedBooths = useMemo(() => {
        return filteredBooths.slice(0, visibleLimit);
    }, [filteredBooths, visibleLimit]);

    const paginatedBooths = displayedBooths;

    const uniqueCastes = useMemo(() => {
        const list = Array.from(new Set(booths.map(b => b.dominantCaste).filter(c => c && c !== 'Unknown' && c !== 'null' && c !== '-')));
        return list.sort();
    }, [booths]);

    const uniqueWinnerParties = useMemo(() => {
        return Array.from(new Set(booths.map(b => b.winnerPartyCode).filter(p => p && p !== 'OTH')));
    }, [booths]);

    const handleOpenAdd = () => {
        setEditingBooth(null);
        setSelectedWorkerId('');
        setFormData({ number: '', name: '', area: '', inchargeName: '', inchargeMobile: '' });
        setShowAdd(true);
    };

    const handleEdit = (booth: any) => {
        setEditingBooth(booth);
        const inchargeName = booth.boothManagerName || booth.inchargeName || (booth.workers?.find((w: any) => w.type === 'BOOTH_MANAGER')?.name) || '';
        const inchargeMobile = booth.boothManagerMobile || booth.inchargeMobile || (booth.workers?.find((w: any) => w.type === 'BOOTH_MANAGER')?.mobile) || '';
        
        const matchedWorker = workers.find((w: any) =>
            (w.boothId === booth.id && (w.type === 'BOOTH_MANAGER' || w.type === 'BOOTH')) ||
            (inchargeMobile && (w.mobile === inchargeMobile || w.user?.mobile === inchargeMobile)) ||
            (inchargeName && w.name === inchargeName)
        );

        setSelectedWorkerId(matchedWorker ? String(matchedWorker.id) : '');
        setFormData({
            number: booth.number.toString(),
            name: booth.name || booth.nameHi || booth.nameEn || '',
            area: booth.area || booth.displayLocation || '',
            inchargeName: inchargeName,
            inchargeMobile: inchargeMobile
        });
        setShowAdd(true);
    };

    const handleDelete = async (id: number) => {
        if (confirm('क्या आप वाकई इस बूथ को हटाना चाहते हैं?')) {
            const res = await deleteBooth(id);
            if (res.success) {
                fetchBooths();
            } else {
                alert(res.error || 'हटाने में समस्या आई');
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            number: parseInt(formData.number),
            name: formData.name,
            area: formData.area,
            inchargeName: formData.inchargeName,
            inchargeMobile: formData.inchargeMobile,
            workerId: selectedWorkerId ? parseInt(selectedWorkerId) : null,
            assemblyId
        };

        let res;
        if (editingBooth) {
            res = await updateBooth(editingBooth.id, payload);
        } else {
            res = await createBooth(payload);
        }

        if (res.success) {
            setShowAdd(false);
            fetchBooths();
        } else {
            alert(res.error || 'सेव करने में समस्या आई');
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Strong': return '#10B981';
            case 'Medium': return '#F59E0B';
            case 'Weak': return '#EF4444';
            default: return '#6B7280';
        }
    };

    return (
        <div className="w-full max-w-[1440px] mx-auto p-3 sm:p-6 overflow-x-hidden">
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {isStationIncharge ? '🏢 पोलिंग स्टेशन प्रबंधन' : '🏛️ बूथ प्रबंधन व चुनावी विश्लेषण'}
                    </h1>
                    <p style={{ fontSize: '13.5px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                        {isStationIncharge 
                            ? `संबद्ध केंद्र: ${(session?.user as any)?.pollingStationName || 'प्राथमिक विद्यालय सीतापुर'} (${filteredBooths.length} सम्बद्ध बूथ)`
                            : (loading && booths.length === 0 ? 'डेटा लोड हो रहा है...' : `कुल ${filteredBooths.length} बूथ ${filteredBooths.length > visibleLimit ? `(स्क्रीन पर ${Math.min(visibleLimit, filteredBooths.length)} लोड हैं)` : ''}`)}
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ display: 'flex', background: '#F1F5F9', padding: '4px', borderRadius: '12px' }}>
                        <button
                            onClick={() => setView('grid')}
                            style={{
                                padding: '8px 12px',
                                border: 'none',
                                borderRadius: '8px',
                                background: view === 'grid' ? 'white' : 'transparent',
                                color: view === 'grid' ? '#0F172A' : '#64748B',
                                cursor: 'pointer',
                                boxShadow: view === 'grid' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none'
                            }}
                        >
                            <LayoutGrid size={16} />
                        </button>
                        <button
                            onClick={() => setView('list')}
                            style={{
                                padding: '8px 12px',
                                border: 'none',
                                borderRadius: '8px',
                                background: view === 'list' ? 'white' : 'transparent',
                                color: view === 'list' ? '#0F172A' : '#64748B',
                                cursor: 'pointer',
                                boxShadow: view === 'list' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none'
                            }}
                        >
                            <List size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* 🚗 Transport & Driver Card for Workers */}
            {isWorker && (
                <BoothTransportCard
                    assemblyId={assemblyId}
                    boothNumber={(session?.user as any)?.boothNumber || booths[0]?.number}
                />
            )}

            {/* 🏢 Polling Station View Mode Switcher */}
            {isStationIncharge && (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: '#F1F5F9',
                    padding: '6px',
                    borderRadius: '16px',
                    marginBottom: '24px',
                    border: '1.5px solid #E2E8F0'
                }}>
                    <button
                        onClick={() => setStationViewMode('station')}
                        style={{
                            flex: 1,
                            padding: '11px 18px',
                            borderRadius: '12px',
                            border: 'none',
                            background: stationViewMode === 'station' ? 'linear-gradient(145deg, #2563EB 0%, #1D4ED8 100%)' : 'transparent',
                            color: stationViewMode === 'station' ? 'white' : '#475569',
                            fontWeight: '900',
                            fontSize: '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: stationViewMode === 'station' ? '0 6px 16px rgba(37, 99, 235, 0.35)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <Building2 size={18} />
                        <span>🏢 पोलिंग स्टेशन दृश्य</span>
                    </button>
                    <button
                        onClick={() => setStationViewMode('booth')}
                        style={{
                            flex: 1,
                            padding: '11px 18px',
                            borderRadius: '12px',
                            border: 'none',
                            background: stationViewMode === 'booth' ? 'linear-gradient(145deg, #2563EB 0%, #1D4ED8 100%)' : 'transparent',
                            color: stationViewMode === 'booth' ? 'white' : '#475569',
                            fontWeight: '900',
                            fontSize: '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: stationViewMode === 'booth' ? '0 6px 16px rgba(37, 99, 235, 0.35)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <Tent size={18} />
                        <span>🎪 संबद्ध बूथ दृश्य ({filteredBooths.length})</span>
                    </button>
                </div>
            )}

            {/* 🏢 Polling Station Overview Content (when in station view mode) */}
            {isStationIncharge && stationViewMode === 'station' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', marginBottom: '28px' }}>
                    {/* Main Station Clay Card */}
                    <div style={{
                        background: 'linear-gradient(145deg, #EFF6FF 0%, #DBEAFE 100%)',
                        border: '2px solid #BFDBFE',
                        borderRadius: '24px',
                        padding: '24px',
                        boxShadow: '0 12px 28px -6px rgba(37, 99, 235, 0.18), inset 0 2px 2px #FFFFFF'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{
                                    width: '56px',
                                    height: '56px',
                                    borderRadius: '18px',
                                    background: 'linear-gradient(145deg, #2563EB 0%, #1D4ED8 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                    boxShadow: '0 8px 16px rgba(37, 99, 235, 0.35)'
                                }}>
                                    <Building2 size={28} />
                                </div>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ background: '#2563EB', color: 'white', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '900' }}>
                                            पोलिंग स्टेशन केंद्र
                                        </span>
                                        <span style={{ fontSize: '13px', color: '#1E40AF', fontWeight: '800' }}>
                                            कुल {booths.length} सम्बद्ध बूथ
                                        </span>
                                    </div>
                                    <h2 style={{ fontSize: '22px', fontWeight: '950', color: '#1E293B', margin: '4px 0 2px 0' }}>
                                        {(session?.user as any)?.pollingStationName || booths[0]?.name?.replace(/\s*[\(\[].*?[\)\]]/g, '').trim() || 'प्राथमिक विद्यालय सीतापुर'}
                                    </h2>
                                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '6px' }}>
                                        {booths.map(b => (
                                            <span key={b.id || b.number} style={{
                                                background: '#FFFFFF',
                                                color: '#1E3A8A',
                                                padding: '3px 10px',
                                                borderRadius: '8px',
                                                fontSize: '12px',
                                                fontWeight: '900',
                                                border: '1px solid #93C5FD'
                                            }}>
                                                बूथ #{b.number} ({b.totalVoters || 0} मतदाता)
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => setStationViewMode('booth')}
                                style={{
                                    background: 'linear-gradient(145deg, #2563EB 0%, #1D4ED8 100%)',
                                    color: 'white',
                                    padding: '10px 18px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    fontSize: '13.5px',
                                    fontWeight: '900',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                }}
                            >
                                <span>संबद्ध बूथों का दृश्य ➔</span>
                            </button>
                        </div>
                    </div>

                    {/* Station Booths Cards Grid */}
                    <div>
                        <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#0F172A', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span>🎪 सम्बद्ध बूथ एवं बूथ अध्यक्ष सूची</span>
                            <span style={{ fontSize: '12px', background: '#E2E8F0', padding: '2px 8px', borderRadius: '12px', color: '#475569' }}>
                                {booths.length} बूथ
                            </span>
                        </h3>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '14px' }}>
                            {booths.map(b => (
                                <div
                                    key={b.id || b.number}
                                    style={{
                                        background: '#FFFFFF',
                                        border: '1.5px solid #E2E8F0',
                                        borderRadius: '18px',
                                        padding: '16px',
                                        boxShadow: '0 8px 18px -4px rgba(0,0,0,0.05)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        gap: '12px'
                                    }}
                                >
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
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
                                        <div style={{ fontSize: '14.5px', fontWeight: '900', color: '#1E293B', marginBottom: '4px' }}>
                                            {b.name || `बूथ संख्या ${b.number}`}
                                        </div>
                                        {b.villageNameHi && (
                                            <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <MapPin size={12} color="#94A3B8" />
                                                <span>गांव: {b.villageNameHi}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Booth Incharge Row */}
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
                                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>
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
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '8px',
                                                        background: '#16A34A',
                                                        color: 'white',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        textDecoration: 'none'
                                                    }}
                                                    title="कॉल करें"
                                                >
                                                    <Phone size={15} />
                                                </a>
                                                <a
                                                    href={`https://wa.me/91${b.boothManagerMobile.replace(/[^0-9]/g, '').slice(-10)}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    style={{
                                                        width: '32px',
                                                        height: '32px',
                                                        borderRadius: '8px',
                                                        background: '#25D366',
                                                        color: 'white',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        textDecoration: 'none'
                                                    }}
                                                    title="व्हाट्सएप"
                                                >
                                                    <MessageSquare size={15} />
                                                </a>
                                            </div>
                                        ) : (
                                            <span style={{ fontSize: '11px', color: '#EF4444', fontWeight: '800' }}>फोन नहीं</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Filter & Search Bar and Booth Grid (shown if not in station view mode) */}
            {(!isStationIncharge || stationViewMode === 'booth') && (
            <>

            {/* Filter & Search Bar */}
            <div style={{ background: 'white', padding: '16px 20px', borderRadius: '20px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.03)', marginBottom: '24px' }}>
                <div style={{ position: 'relative', marginBottom: '14px' }}>
                    <Search size={18} color="#94A3B8" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                        type="text"
                        placeholder="बूथ नंबर, नाम, लोकेशन, प्रत्याशी या मैनेजर से खोजें..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '12px 16px 12px 42px',
                            borderRadius: '12px',
                            border: '1.5px solid #E2E8F0',
                            fontSize: '13.5px',
                            fontWeight: '600',
                            outline: 'none'
                        }}
                    />
                </div>

                {/* 4 3D Clay Filter Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', width: '100%', marginBottom: '10px' }}>
                    {/* 1. बूथ श्रेणी */}
                    <ClayFilterCard
                        id="boothCategory"
                        title="बूथ श्रेणी"
                        icon={<Award size={16} color="#D97706" strokeWidth={2.4} />}
                        dishBg="linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)"
                        accentColor="#D97706"
                        accentBorder="#FBBF24"
                        shadowColor="rgba(217, 119, 6, 0.22)"
                        isActive={filters.boothCategory !== 'All'}
                        activeLabel={filters.boothCategory === 'Strong' ? 'मजबूत (A)' : filters.boothCategory === 'Medium' ? 'मुकाबला (B)' : filters.boothCategory === 'Weak' ? 'कमजोर (C)' : ''}
                        options={[
                            { label: 'ALL (सभी बूथ श्रेणी)', value: 'All' },
                            { label: 'मजबूत बूथ (A ग्रेड / >45% वोट)', value: 'Strong', color: '#16A34A' },
                            { label: 'कड़ा मुकाबला (B ग्रेड / 30-45% वोट)', value: 'Medium', color: '#2563EB' },
                            { label: 'कमजोर बूथ (C ग्रेड / <30% वोट)', value: 'Weak', color: '#DC2626' }
                        ]}
                        selectedValue={filters.boothCategory}
                        onSelect={(val: any) => setFilters(prev => ({ ...prev, boothCategory: val, status: val }))}
                        searchable={false}
                        openDropdownId={openDropdownId}
                        setOpenDropdownId={setOpenDropdownId}
                    />

                    {/* 2. कवरेज स्थिति */}
                    <ClayFilterCard
                        id="coverageStatus"
                        title="कवरेज स्थिति"
                        icon={<Target size={16} color="#2563EB" strokeWidth={2.4} />}
                        dishBg="linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)"
                        accentColor="#2563EB"
                        accentBorder="#93C5FD"
                        shadowColor="rgba(37, 99, 235, 0.22)"
                        isActive={filters.coverageStatus !== 'All'}
                        activeLabel={filters.coverageStatus === 'High' ? '>50% उच्च' : filters.coverageStatus === 'Medium' ? '20-50% मध्यम' : filters.coverageStatus === 'Low' ? '<20% कम' : filters.coverageStatus === 'Zero' ? '0% शेष' : ''}
                        options={[
                            { label: 'ALL (सभी कवरेज स्थिति)', value: 'All' },
                            { label: '>50% उच्च कवरेज', value: 'High', color: '#16A34A' },
                            { label: '20% - 50% मध्यम कवरेज', value: 'Medium', color: '#2563EB' },
                            { label: '<20% कम कवरेज', value: 'Low', color: '#D97706' },
                            { label: '0% सम्पर्क शुरू नहीं', value: 'Zero', color: '#DC2626' }
                        ]}
                        selectedValue={filters.coverageStatus}
                        onSelect={(val: any) => setFilters(prev => ({ ...prev, coverageStatus: val }))}
                        searchable={false}
                        openDropdownId={openDropdownId}
                        setOpenDropdownId={setOpenDropdownId}
                    />

                    {/* 3. संवेदनशीलता */}
                    <ClayFilterCard
                        id="sensitivity"
                        title="संवेदनशीलता"
                        icon={<ShieldAlert size={16} color="#DC2626" strokeWidth={2.4} />}
                        dishBg="linear-gradient(135deg, #FEE2E2 0%, #FECACA 100%)"
                        accentColor="#DC2626"
                        accentBorder="#F87171"
                        shadowColor="rgba(220, 38, 38, 0.22)"
                        isActive={filters.sensitivity !== 'All'}
                        activeLabel={filters.sensitivity === 'Critical' ? 'अतिसंवेदनशील' : filters.sensitivity === 'Sensitive' ? 'संवेदनशील' : filters.sensitivity === 'Normal' ? 'सामान्य' : ''}
                        options={[
                            { label: 'ALL (सभी संवेदनशीलता)', value: 'All' },
                            { label: 'सामान्य बूथ (Normal)', value: 'Normal', color: '#16A34A' },
                            { label: 'संवेदनशील बूथ (Sensitive)', value: 'Sensitive', color: '#D97706' },
                            { label: 'अतिसंवेदनशील बूथ (Critical / Alert)', value: 'Critical', color: '#DC2626' }
                        ]}
                        selectedValue={filters.sensitivity}
                        onSelect={(val: any) => setFilters(prev => ({ ...prev, sensitivity: val }))}
                        searchable={false}
                        openDropdownId={openDropdownId}
                        setOpenDropdownId={setOpenDropdownId}
                    />

                    {/* 4. मतदाता संख्या */}
                    <ClayFilterCard
                        id="voterRange"
                        title="मतदाता संख्या"
                        icon={<Users size={16} color="#0D9488" strokeWidth={2.4} />}
                        dishBg="linear-gradient(135deg, #CCFBF1 0%, #99F6E4 100%)"
                        accentColor="#0D9488"
                        accentBorder="#5EEAD4"
                        shadowColor="rgba(13, 148, 136, 0.22)"
                        isActive={filters.voterRange !== 'All'}
                        activeLabel={filters.voterRange === 'Small' ? '<600' : filters.voterRange === 'Medium' ? '600-1000' : filters.voterRange === 'Large' ? '>1000' : ''}
                        options={[
                            { label: 'ALL (सभी मतदाता संख्या)', value: 'All' },
                            { label: '< 600 मतदाता (छोटे बूथ)', value: 'Small', color: '#0D9488' },
                            { label: '600 - 1000 मतदाता (मध्यम बूथ)', value: 'Medium', color: '#2563EB' },
                            { label: '> 1000 मतदाता (बड़े बूथ)', value: 'Large', color: '#7C3AED' }
                        ]}
                        selectedValue={filters.voterRange}
                        onSelect={(val: any) => setFilters(prev => ({ ...prev, voterRange: val }))}
                        searchable={false}
                        openDropdownId={openDropdownId}
                        setOpenDropdownId={setOpenDropdownId}
                    />
                </div>

                {/* Reset button when any filter or search active */}
                {(filters.boothCategory !== 'All' || filters.coverageStatus !== 'All' || filters.sensitivity !== 'All' || filters.voterRange !== 'All' || searchTerm) && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '6px' }}>
                        <button
                            onClick={() => {
                                setFilters(prev => ({ ...prev, boothCategory: 'All', coverageStatus: 'All', sensitivity: 'All', voterRange: 'All', status: 'All' }));
                                setSearchTerm('');
                                setOpenDropdownId(null);
                            }}
                            style={{
                                padding: '6px 14px',
                                borderRadius: '10px',
                                border: '1.5px solid #DC2626',
                                background: '#FFFFFF',
                                color: '#DC2626',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <X size={13} /> फ़िल्टर साफ़ करें
                        </button>
                    </div>
                )}
            </div>

            {/* Content View */}
            {loading && filteredBooths.length === 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px' }} className="w-full animate-pulse">
                    {[...Array(8)].map((_, i) => (
                        <div key={i} style={{ background: 'white', borderRadius: '20px', border: '1px solid #E2E8F0', padding: '16px', minHeight: '170px' }}>
                            <div style={{ height: '22px', width: '45%', background: '#E2E8F0', borderRadius: '8px', marginBottom: '10px' }} />
                            <div style={{ height: '14px', width: '75%', background: '#F1F5F9', borderRadius: '6px', marginBottom: '24px' }} />
                            <div style={{ height: '32px', width: '100%', background: '#F8FAFC', borderRadius: '10px' }} />
                        </div>
                    ))}
                </div>
            ) : filteredBooths.length === 0 ? (
                <div style={{ background: 'white', padding: '60px', borderRadius: '24px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '40px', marginBottom: '12px' }}>🔍</div>
                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A' }}>कोई बूथ नहीं मिला</h3>
                    <p style={{ fontSize: '13px', color: '#64748B', marginTop: '4px' }}>कृपया सर्च कीवर्ड या फ़िल्टर बदलकर देखें।</p>
                </div>
            ) : view === 'grid' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px' }} className="w-full">
                    {paginatedBooths.map((booth) => {
                        const cardTopColor = booth.winnerPartyColor || '#64748B';

                        return (
                            <div
                                key={booth.id}
                                className="w-full overflow-hidden"
                                style={{
                                    background: 'white',
                                    borderRadius: '20px',
                                    borderTop: `6px solid ${cardTopColor}`,
                                    borderLeft: '1px solid #E2E8F0',
                                    borderRight: '1px solid #E2E8F0',
                                    borderBottom: '1px solid #E2E8F0',
                                    padding: '14px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
                                    transition: 'transform 0.15s, box-shadow 0.15s'
                                }}
                            >
                                <div>
                                    {/* Top Card Row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                                        <div>
                                            <div style={{ fontSize: '20px', fontWeight: '950', color: '#0F172A' }}>
                                                बूथ नं. {booth.number}
                                            </div>
                                            <div style={{ fontSize: '12.5px', color: '#475569', fontWeight: '700', marginTop: '2px', lineHeight: 1.3 }}>
                                                {booth.name || booth.nameHi || 'बेनामी बूथ'}
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                            {booth.winnerPartyCode && booth.winnerPartyCode !== 'OTH' && (
                                                <span style={{
                                                    padding: '3px 8px',
                                                    borderRadius: '8px',
                                                    fontSize: '11px',
                                                    fontWeight: '900',
                                                    background: `${booth.winnerPartyColor}15`,
                                                    color: booth.winnerPartyColor,
                                                    border: `1px solid ${booth.winnerPartyColor}40`
                                                }}>
                                                    🏆 #{booth.winnerPartyCode}
                                                </span>
                                            )}
                                            <span style={{
                                                padding: '3px 8px',
                                                borderRadius: '8px',
                                                fontSize: '11px',
                                                fontWeight: '800',
                                                background: booth.isAssigned ? '#ECFDF5' : '#FEF2F2',
                                                color: booth.isAssigned ? '#059669' : '#DC2626',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '3px'
                                            }}>
                                                {booth.isAssigned ? '✓ नियुक्त' : '✗ रिक्त'}
                                            </span>
                                            <button onClick={() => handleEdit(booth)} title="सुधारें" style={{ background: '#F1F5F9', border: 'none', borderRadius: '8px', padding: '5px 7px', cursor: 'pointer', color: '#475569' }}>
                                                <Edit2 size={13} />
                                            </button>
                                        </div>
                                    </div>

                                    {/* 🗳️ 2022 VOTER TURNOUT BANNER */}
                                    {booth.pastTurnoutPercent > 0 && (
                                        <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', padding: '8px 10px', borderRadius: '12px', marginBottom: '10px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontWeight: '800' }}>
                                                <span style={{ color: '#1E293B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    🗳️ <b>2022 मतदान टर्नआउट:</b>
                                                </span>
                                                <span style={{ color: '#2563EB', fontWeight: '900' }}>
                                                    {booth.pastTurnoutPercent}% ({booth.pastTotalValidVotes?.toLocaleString()} / {(booth.pastTotalElectors || booth.totalVoters)?.toLocaleString()} मत)
                                                </span>
                                            </div>
                                            <div style={{ width: '100%', height: '5px', background: '#E2E8F0', borderRadius: '4px', marginTop: '5px', overflow: 'hidden' }}>
                                                <div style={{ width: `${Math.min(100, booth.pastTurnoutPercent)}%`, height: '100%', background: 'linear-gradient(90deg, #3B82F6, #10B981)', borderRadius: '4px' }} />
                                            </div>
                                        </div>
                                    )}

                                    {/* 🎯 CANDIDATE FAVOURABILITY & GROUND REPORT */}
                                    <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '10px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#475569' }}>
                                                🎯 हमारा फेवर ({booth.candidatePartyCode}):
                                            </span>
                                            <span style={{
                                                fontSize: '12px',
                                                fontWeight: '950',
                                                color: booth.pastFavourability === 'Strong' ? '#059669' : (booth.pastFavourability === 'Medium' ? '#D97706' : '#DC2626')
                                            }}>
                                                {booth.candidatePartyPercent > 0 ? `${booth.candidatePartyPercent}% मत (#स्थान ${booth.candidatePartyRank})` : (booth.pastFavourability === 'New' ? '🆕 नया बूथ' : 'डेटा नहीं')}
                                            </span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px', color: '#64748B', borderTop: '1px dashed #E2E8F0', paddingTop: '4px', marginTop: '4px' }}>
                                            <span>📊 2022 स्थिति: <b style={{ color: booth.pastFavourability === 'Strong' ? '#059669' : (booth.pastFavourability === 'Medium' ? '#D97706' : '#DC2626') }}>{booth.pastFavourability === 'Strong' ? 'मजबूत' : (booth.pastFavourability === 'Medium' ? 'कड़ा मुकाबला' : (booth.pastFavourability === 'New' ? 'नया बूथ' : 'कमजोर'))}</b></span>
                                            <span>🚩 ग्राउंड रिपोर्ट: <b style={{ color: getStatusColor(booth.status) }}>{booth.status === 'Strong' ? 'मजबूत' : (booth.status === 'Medium' ? 'औसत' : 'कमजोर')}</b></span>
                                        </div>
                                    </div>

                                    {/* 📊 PARTY-WISE RESULTS BREAKDOWN (TOP 4 PARTIES) */}
                                    {booth.sortedParties && booth.sortedParties.length > 0 && (
                                        <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '10px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                <div style={{ fontSize: '10px', fontWeight: '900', color: '#475569', textTransform: 'uppercase' }}>
                                                    📊 पिछला चुनाव परिणाम (2022)
                                                </div>
                                                <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748B' }}>
                                                    कुल: {booth.pastTotalValidVotes?.toLocaleString() || 0} मत
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                {booth.sortedParties.filter((p: any) => p.votes > 0).slice(0, 4).map((p: any) => (
                                                    <div key={p.partyCode || p.candidate}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: '700', marginBottom: '2px' }}>
                                                            <span style={{ color: p.partyColor, display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '900' }}>
                                                                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: p.partyColor, display: 'inline-block' }}></span>
                                                                #{p.rank} {p.partyCode}
                                                            </span>
                                                            <span style={{ fontWeight: '900', color: '#0F172A' }}>
                                                                {p.votes} <span style={{ color: '#64748B', fontSize: '10px' }}>({p.percent}%)</span>
                                                            </span>
                                                        </div>
                                                        <div style={{ width: '100%', height: '4px', background: '#E2E8F0', borderRadius: '6px', overflow: 'hidden' }}>
                                                            <div style={{ width: `${Math.min(100, p.percent)}%`, height: '100%', background: p.partyColor, borderRadius: '6px' }}></div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Team Assignment Status */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                                        <div style={{
                                            background: booth.isAssigned ? '#F0FDF4' : '#FEF2F2',
                                            border: `1px solid ${booth.isAssigned ? '#BBF7D0' : '#FECACA'}`,
                                            padding: '8px 10px',
                                            borderRadius: '10px'
                                        }}>
                                            <div style={{ fontSize: '9px', color: booth.isAssigned ? '#166534' : '#991B1B', fontWeight: '800', textTransform: 'uppercase' }}>
                                                👤 बूथ मैनेजर
                                            </div>
                                            {booth.isAssigned ? (
                                                <>
                                                    <div style={{ fontSize: '11.5px', fontWeight: '800', color: '#14532D', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {booth.boothManagerName}
                                                    </div>
                                                    {booth.boothManagerMobile && (
                                                        <div style={{ fontSize: '10px', color: '#15803D', fontWeight: '700' }}>
                                                            📞 {booth.boothManagerMobile}
                                                        </div>
                                                    )}
                                                </>
                                            ) : (
                                                <div style={{ fontSize: '10.5px', fontWeight: '800', color: '#DC2626', marginTop: '2px' }}>
                                                    ⚠️ नियुक्त नहीं
                                                </div>
                                            )}
                                        </div>

                                        <div style={{
                                            background: '#F8FAFC',
                                            border: '1px solid #E2E8F0',
                                            padding: '8px 10px',
                                            borderRadius: '10px'
                                        }}>
                                            <div style={{ fontSize: '9px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>
                                                📄 पन्ना प्रमुख
                                            </div>
                                            <div style={{ fontSize: '12px', fontWeight: '900', color: booth.pannaCount > 0 ? '#4338CA' : '#64748B', marginTop: '2px' }}>
                                                {booth.pannaCount || 0} नियुक्त
                                            </div>
                                        </div>
                                    </div>

                                    {/* Demographics */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                                        <div style={{ background: '#F8FAFC', padding: '6px 10px', borderRadius: '10px', border: '1px solid #F1F5F9' }}>
                                            <div style={{ fontSize: '9px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>प्रमुख वर्ग / जाति</div>
                                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#334155', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {booth.dominantCategory || 'ओबीसी'} {booth.dominantCaste && booth.dominantCaste !== 'Unknown' && booth.dominantCaste !== 'null' && booth.dominantCaste !== 'सामान्य' ? `(${booth.dominantCaste})` : ''}
                                            </div>
                                        </div>
                                        <div style={{ background: '#F8FAFC', padding: '6px 10px', borderRadius: '10px', border: '1px solid #F1F5F9' }}>
                                            <div style={{ fontSize: '9px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>कुल मतदाता</div>
                                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#334155', marginTop: '1px' }}>{booth.totalVoters.toLocaleString('hi-IN')}</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Location Footer */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#64748B', fontWeight: '700', borderTop: '1px solid #F1F5F9', paddingTop: '8px' }}>
                                    <MapPin size={13} color="#0D9488" style={{ flexShrink: 0 }} />
                                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {booth.displayLocation || booth.area || booth.name || 'लोकेशन उपलब्ध नहीं'}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div style={{ background: 'white', borderRadius: '20px', border: '1px solid #E2E8F0', overflowX: 'auto', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                            <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>बूथ नं. व नाम</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>2022 विजेता (#1)</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>2022 टर्नआउट</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>हमारा फेवर</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>बूथ मैनेजर</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>प्रमुख जाति</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569' }}>कुल मतदाता</th>
                                <th style={{ padding: '12px 16px', fontWeight: '900', color: '#475569', textAlign: 'right' }}>एक्शन</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedBooths.map((b: any) => (
                                <tr key={b.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                    <td style={{ padding: '12px 16px', fontWeight: '900', color: '#0F172A' }}>
                                        बूथ #{b.number} • <span style={{ fontWeight: '600', color: '#475569' }}>{b.name}</span>
                                    </td>
                                    <td style={{ padding: '12px 16px' }}>
                                        {b.winnerPartyCode && b.winnerPartyCode !== 'OTH' ? (
                                            <span style={{ fontWeight: '900', color: b.winnerPartyColor }}>
                                                🏆 #{b.winnerPartyCode} ({b.winnerCandidate})
                                            </span>
                                        ) : '-'}
                                    </td>
                                    <td style={{ padding: '12px 16px', fontWeight: '800', color: '#2563EB' }}>
                                        {b.pastTurnoutPercent > 0 ? `${b.pastTurnoutPercent}%` : '-'}
                                    </td>
                                    <td style={{ padding: '12px 16px' }}>
                                        {b.candidatePartyPercent > 0 ? (
                                            <span style={{ fontWeight: '900', color: b.pastFavourability === 'Strong' ? '#059669' : (b.pastFavourability === 'Medium' ? '#D97706' : '#DC2626') }}>
                                                {b.candidatePartyPercent}% (#स्थान {b.candidatePartyRank})
                                            </span>
                                        ) : '-'}
                                    </td>
                                    <td style={{ padding: '12px 16px', fontWeight: '700' }}>
                                        {b.isAssigned ? (
                                            <span style={{ color: '#059669' }}>✓ {b.boothManagerName}</span>
                                        ) : (
                                            <span style={{ color: '#DC2626' }}>✗ रिक्त</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '12px 16px', fontWeight: '700', color: '#475569' }}>
                                        {b.dominantCaste || 'सामान्य'}
                                    </td>
                                    <td style={{ padding: '12px 16px', fontWeight: '800' }}>
                                        {b.totalVoters.toLocaleString('hi-IN')}
                                    </td>
                                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                                        <button onClick={() => handleEdit(b)} style={{ background: '#F1F5F9', border: 'none', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', color: '#475569', fontWeight: '700' }}>
                                            एडिट
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Lazy Loading Progressive Controls */}
            {filteredBooths.length > visibleLimit && (
                <div ref={observerTarget} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '32px', marginBottom: '20px' }}>
                    <button
                        onClick={() => setVisibleLimit(prev => prev + 24)}
                        style={{
                            padding: '12px 28px',
                            background: '#F8FAFC',
                            border: '1px solid #CBD5E1',
                            borderRadius: '16px',
                            fontWeight: '800',
                            color: '#334155',
                            cursor: 'pointer',
                            fontSize: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                        }}
                    >
                        <span>और बूथ लोड करें (+24)</span>
                        <span style={{ color: '#64748B', fontSize: '12px' }}>
                            ({Math.min(visibleLimit, filteredBooths.length)} / {filteredBooths.length} लोड हैं)
                        </span>
                    </button>
                </div>
            )}
            </>
            )}

            {/* Edit / Add Modal */}
            {showAdd && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
                    <div style={{ background: 'white', width: '100%', maxWidth: '520px', borderRadius: '24px', padding: '24px', position: 'relative' }}>
                        <button onClick={() => setShowAdd(false)} style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', color: '#64748B', cursor: 'pointer' }}>
                            <X size={20} />
                        </button>
                        <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A', marginBottom: '16px' }}>
                            {editingBooth ? `बूथ #${formData.number} संपादित करें` : 'नया बूथ जोड़ें'}
                        </h2>

                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'block', marginBottom: '4px' }}>बूथ संख्या *</label>
                                <input
                                    type="number"
                                    required
                                    value={formData.number}
                                    onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: '700' }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'block', marginBottom: '4px' }}>बूथ का नाम (विद्यालय / स्थान) *</label>
                                <input
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: '700' }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'block', marginBottom: '4px' }}>ग्राम / मोहल्ला / क्षेत्र</label>
                                <input
                                    type="text"
                                    value={formData.area}
                                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: '700' }}
                                />
                            </div>

                            <div>
                                <label style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'block', marginBottom: '4px' }}>बूथ मैनेजर चुनें</label>
                                <select
                                    value={selectedWorkerId}
                                    onChange={(e) => {
                                        const wid = e.target.value;
                                        setSelectedWorkerId(wid);
                                        const w = workers.find(item => item.id.toString() === wid);
                                        if (w) {
                                            setFormData(prev => ({
                                                ...prev,
                                                inchargeName: w.name,
                                                inchargeMobile: w.mobile || w.user?.mobile || ''
                                            }));
                                        }
                                    }}
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: '700' }}
                                >
                                    <option value="">-- कार्यकर्ता सूची से चुनें --</option>
                                    {workers.map((w: any) => (
                                        <option key={w.id} value={w.id}>
                                            {w.name} ({w.type === 'BOOTH_MANAGER' ? 'बूथ मैनेजर' : (w.type === 'PANNA_PRAMUKH' ? 'पन्ना प्रमुख' : 'कार्यकर्ता')}) {w.mobile ? `- ${w.mobile}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                                <button type="button" onClick={() => setShowAdd(false)} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #CBD5E1', background: '#F1F5F9', fontWeight: '800', cursor: 'pointer' }}>
                                    रद्द करें
                                </button>
                                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: '#2563EB', color: 'white', fontWeight: '800', cursor: 'pointer' }}>
                                    {editingBooth ? 'अपडेट करें' : 'सेव करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
