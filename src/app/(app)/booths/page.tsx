'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { getBooths, createBooth, updateBooth, deleteBooth } from '@/app/actions/booth';
import { getWorkersInAssembly } from '@/app/actions/worker';
import { LayoutGrid, List, MapPin, User, CheckCircle2, TrendingUp, Plus, Search, Users, AlertCircle, Edit2, Trash2, X, Phone, Vote, ChevronDown } from 'lucide-react';
import { useSession } from '@/hooks/useSafeSession';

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
    const userRole = (session?.user as any)?.role;
    const isWorker = userRole === 'WORKER';
    const canAddBooth = ['CANDIDATE', 'ADMIN', 'SUPERADMIN', 'ELECTION_MANAGER'].includes(userRole);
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
                        🏛️ बूथ प्रबंधन व चुनावी विश्लेषण
                    </h1>
                    <p style={{ fontSize: '13.5px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                        {loading && booths.length === 0 ? 'डेटा लोड हो रहा है...' : `कुल ${filteredBooths.length} बूथ ${filteredBooths.length > visibleLimit ? `(स्क्रीन पर ${Math.min(visibleLimit, filteredBooths.length)} लोड हैं)` : ''}`}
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

                {/* 4 Filter Button Pills (Matching exact layout from reference photo) */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', width: '100%' }}>
                    {/* 1. बूथ श्रेणी फिल्टर */}
                    <div style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: filters.boothCategory !== 'All' ? '#F0FDF4' : '#FFFFFF',
                        border: filters.boothCategory !== 'All' ? '1.5px solid #22C55E' : '1.5px solid #CBD5E1',
                        borderRadius: '16px',
                        padding: '10px 14px',
                        boxShadow: filters.boothCategory !== 'All' ? '0 2px 8px rgba(34, 197, 94, 0.15)' : '0 2px 6px rgba(0,0,0,0.03)',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: filters.boothCategory !== 'All' ? '#16A34A' : '#94A3B8', flexShrink: 0 }} />
                            <span style={{ fontSize: '13px', fontWeight: '800', color: '#334155', whiteSpace: 'nowrap' }}>
                                बूथ श्रेणी फिल्टर:
                            </span>
                            <span style={{ fontSize: '13px', fontWeight: '900', color: filters.boothCategory !== 'All' ? '#16A34A' : '#0F172A', whiteSpace: 'nowrap' }}>
                                {filters.boothCategory === 'All' ? 'ALL' : (filters.boothCategory === 'Strong' ? 'मजबूत (A)' : (filters.boothCategory === 'Medium' ? 'मुकाबला (B)' : 'कमजोर (C)'))}
                            </span>
                        </div>
                        <ChevronDown size={16} color="#64748B" style={{ flexShrink: 0, marginLeft: '6px', pointerEvents: 'none' }} />
                        <select
                            value={filters.boothCategory}
                            onChange={e => setFilters({ ...filters, boothCategory: e.target.value, status: e.target.value })}
                            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                        >
                            <option value="All">ALL (सभी बूथ श्रेणी)</option>
                            <option value="Strong">मजबूत बूथ (A ग्रेड / &gt;45% वोट)</option>
                            <option value="Medium">कड़ा मुकाबला (B ग्रेड / 30-45% वोट)</option>
                            <option value="Weak">कमजोर बूथ (C ग्रेड / &lt;30% वोट)</option>
                        </select>
                    </div>

                    {/* 2. कवरेज स्थिति */}
                    <div style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: filters.coverageStatus !== 'All' ? '#EFF6FF' : '#FFFFFF',
                        border: filters.coverageStatus !== 'All' ? '1.5px solid #3B82F6' : '1.5px solid #CBD5E1',
                        borderRadius: '16px',
                        padding: '10px 14px',
                        boxShadow: filters.coverageStatus !== 'All' ? '0 2px 8px rgba(59, 130, 246, 0.15)' : '0 2px 6px rgba(0,0,0,0.03)',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: filters.coverageStatus !== 'All' ? '#2563EB' : '#94A3B8', flexShrink: 0 }} />
                            <span style={{ fontSize: '13px', fontWeight: '800', color: '#334155', whiteSpace: 'nowrap' }}>
                                कवरेज स्थिति:
                            </span>
                            <span style={{ fontSize: '13px', fontWeight: '900', color: filters.coverageStatus !== 'All' ? '#2563EB' : '#0F172A', whiteSpace: 'nowrap' }}>
                                {filters.coverageStatus === 'All' ? 'ALL' : (filters.coverageStatus === 'High' ? '>50%' : (filters.coverageStatus === 'Medium' ? '20-50%' : (filters.coverageStatus === 'Low' ? '<20%' : '0% शेष')))}
                            </span>
                        </div>
                        <ChevronDown size={16} color="#64748B" style={{ flexShrink: 0, marginLeft: '6px', pointerEvents: 'none' }} />
                        <select
                            value={filters.coverageStatus}
                            onChange={e => setFilters({ ...filters, coverageStatus: e.target.value })}
                            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                        >
                            <option value="All">ALL (सभी कवरेज स्थिति)</option>
                            <option value="High">&gt;50% उच्च कवरेज</option>
                            <option value="Medium">20% - 50% मध्यम कवरेज</option>
                            <option value="Low">&lt;20% कम कवरेज</option>
                            <option value="Zero">0% सम्पर्क शुरू नहीं</option>
                        </select>
                    </div>

                    {/* 3. संवेदनशीलता */}
                    <div style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: filters.sensitivity !== 'All' ? '#FEF2F2' : '#FFFFFF',
                        border: filters.sensitivity !== 'All' ? '1.5px solid #EF4444' : '1.5px solid #CBD5E1',
                        borderRadius: '16px',
                        padding: '10px 14px',
                        boxShadow: filters.sensitivity !== 'All' ? '0 2px 8px rgba(239, 68, 68, 0.15)' : '0 2px 6px rgba(0,0,0,0.03)',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: filters.sensitivity !== 'All' ? '#DC2626' : '#94A3B8', flexShrink: 0 }} />
                            <span style={{ fontSize: '13px', fontWeight: '800', color: '#334155', whiteSpace: 'nowrap' }}>
                                संवेदनशीलता:
                            </span>
                            <span style={{ fontSize: '13px', fontWeight: '900', color: filters.sensitivity !== 'All' ? '#DC2626' : '#0F172A', whiteSpace: 'nowrap' }}>
                                {filters.sensitivity === 'All' ? 'ALL' : (filters.sensitivity === 'Critical' ? 'अतिसंवेदनशील' : (filters.sensitivity === 'Sensitive' ? 'संवेदनशील' : 'सामान्य'))}
                            </span>
                        </div>
                        <ChevronDown size={16} color="#64748B" style={{ flexShrink: 0, marginLeft: '6px', pointerEvents: 'none' }} />
                        <select
                            value={filters.sensitivity}
                            onChange={e => setFilters({ ...filters, sensitivity: e.target.value })}
                            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                        >
                            <option value="All">ALL (सभी संवेदनशीलता)</option>
                            <option value="Normal">सामान्य बूथ (Normal)</option>
                            <option value="Sensitive">संवेदनशील बूथ (Sensitive)</option>
                            <option value="Critical">अतिसंवेदनशील बूथ (Critical / Alert)</option>
                        </select>
                    </div>

                    {/* 4. मतदाता संख्या */}
                    <div style={{
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: filters.voterRange !== 'All' ? '#FFFBEB' : '#FFFFFF',
                        border: filters.voterRange !== 'All' ? '1.5px solid #F59E0B' : '1.5px solid #CBD5E1',
                        borderRadius: '16px',
                        padding: '10px 14px',
                        boxShadow: filters.voterRange !== 'All' ? '0 2px 8px rgba(245, 158, 11, 0.15)' : '0 2px 6px rgba(0,0,0,0.03)',
                        transition: 'all 0.2s ease',
                        cursor: 'pointer'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: filters.voterRange !== 'All' ? '#D97706' : '#94A3B8', flexShrink: 0 }} />
                            <span style={{ fontSize: '13px', fontWeight: '800', color: '#334155', whiteSpace: 'nowrap' }}>
                                मतदाता संख्या:
                            </span>
                            <span style={{ fontSize: '13px', fontWeight: '900', color: filters.voterRange !== 'All' ? '#D97706' : '#0F172A', whiteSpace: 'nowrap' }}>
                                {filters.voterRange === 'All' ? 'ALL' : (filters.voterRange === 'Small' ? '<600' : (filters.voterRange === 'Medium' ? '600-1000' : '>1000'))}
                            </span>
                        </div>
                        <ChevronDown size={16} color="#64748B" style={{ flexShrink: 0, marginLeft: '6px', pointerEvents: 'none' }} />
                        <select
                            value={filters.voterRange}
                            onChange={e => setFilters({ ...filters, voterRange: e.target.value })}
                            style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                        >
                            <option value="All">ALL (सभी मतदाता संख्या)</option>
                            <option value="Small">&lt; 600 मतदाता (छोटे बूथ)</option>
                            <option value="Medium">600 - 1000 मतदाता (मध्यम बूथ)</option>
                            <option value="Large">&gt; 1000 मतदाता (बड़े बूथ)</option>
                        </select>
                    </div>
                </div>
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
