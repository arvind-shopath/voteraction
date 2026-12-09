'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import {
    MapPin, Search, TrendingUp, Users, CheckCircle2, AlertCircle,
    Edit2, Calendar, Loader2, Check, X, Building2, SlidersHorizontal, ArrowUpDown,
    ChevronDown, ChevronUp
} from 'lucide-react';
import { getVillageCoverageData, renameVillage } from '@/app/actions/jansampark';

interface ClayFilterCardProps {
    id: string;
    title: string;
    icon: React.ReactNode;
    dishBg: string;
    accentColor: string;
    accentBorder: string;
    shadowColor: string;
    isActive: boolean;
    activeLabel?: string;
    options: { label: string; value: any; sublabel?: string; color?: string }[];
    selectedValue: any;
    onSelect: (val: any) => void;
    searchable?: boolean;
    searchPlaceholder?: string;
    openDropdownId: string | null;
    setOpenDropdownId: (id: string | null) => void;
    alignRight?: boolean;
    isMobile?: boolean;
}

function ClayFilterCard({
    id,
    title,
    icon,
    dishBg,
    accentColor,
    accentBorder,
    shadowColor,
    isActive,
    activeLabel,
    options,
    selectedValue,
    onSelect,
    searchable = true,
    searchPlaceholder = 'खोजें...',
    openDropdownId,
    setOpenDropdownId,
    alignRight = false,
    isMobile = false
}: ClayFilterCardProps) {
    const isOpen = openDropdownId === id;
    const [searchQuery, setSearchQuery] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            setSearchQuery('');
            const timer = setTimeout(() => {
                searchInputRef.current?.focus();
            }, 50);
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpenDropdownId(null);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, [isOpen, setOpenDropdownId]);

    const filteredOptions = useMemo(() => {
        if (!searchQuery.trim()) return options;
        const q = searchQuery.toLowerCase().trim();
        return options.filter(opt =>
            opt.label.toLowerCase().includes(q) ||
            String(opt.value).toLowerCase().includes(q) ||
            (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
        );
    }, [options, searchQuery]);

    return (
        <div
            ref={dropdownRef}
            style={{
                position: 'relative',
                userSelect: 'none',
                zIndex: isOpen ? 60 : 1
            }}
        >
            <div
                onClick={() => setOpenDropdownId(isOpen ? null : id)}
                className="clay-tile-hover"
                style={{
                    background: isOpen
                        ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)'
                        : (isActive ? 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)' : 'linear-gradient(145deg, #FFFFFF 0%, #F6F4F0 100%)'),
                    borderRadius: '18px',
                    padding: isMobile ? '10px 4px 8px' : '12px 6px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                    border: isOpen
                        ? `2px solid ${accentColor}`
                        : (isActive ? `2px solid ${accentBorder}` : '1.5px solid rgba(255, 255, 255, 0.9)'),
                    boxShadow: isOpen
                        ? `0 12px 24px -4px ${shadowColor}, inset 0 2px 2px #FFFFFF`
                        : (isActive ? `0 10px 20px -4px ${shadowColor}, inset 0 2px 2px #FFFFFF` : '0 8px 18px -4px rgba(90, 75, 60, 0.08), 0 2px 4px rgba(0, 0, 0, 0.02), inset 0 2px 2px #FFFFFF'),
                    minHeight: isMobile ? '96px' : '108px',
                    width: '100%'
                }}
            >
                <div style={{
                    width: isMobile ? '34px' : '38px',
                    height: isMobile ? '34px' : '38px',
                    borderRadius: '12px',
                    background: dishBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 0 2.5px 5px rgba(90, 75, 60, 0.18), inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                    marginBottom: '5px',
                    transition: 'transform 0.18s ease',
                    transform: isOpen ? 'scale(1.05)' : 'scale(1)',
                    flexShrink: 0
                }}>
                    {icon}
                </div>

                <div style={{
                    fontSize: isMobile ? '12px' : '13px',
                    fontWeight: '850',
                    color: '#1E293B',
                    lineHeight: 1.15,
                    letterSpacing: '-0.2px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    maxWidth: '100%'
                }}>
                    {title}
                </div>

                {isActive ? (
                    <div style={{
                        marginTop: '4px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '2px 6px',
                        borderRadius: '12px',
                        fontSize: '10px',
                        fontWeight: '800',
                        background: 'rgba(255, 255, 255, 0.95)',
                        color: accentColor,
                        border: `1.5px solid ${accentBorder}`,
                        maxWidth: '92%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
                    }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {activeLabel}
                        </span>
                        <ChevronDown size={10} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', flexShrink: 0 }} />
                    </div>
                ) : (
                    <div style={{ marginTop: '3px', color: '#94A3B8', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ChevronDown size={11} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
                    </div>
                )}
            </div>

            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    [alignRight ? 'right' : 'left']: 0,
                    zIndex: 1000,
                    minWidth: isMobile ? '230px' : '260px',
                    maxWidth: '300px',
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1.5px solid #E2E8F0',
                    boxShadow: '0 16px 36px -4px rgba(15, 23, 42, 0.18), 0 4px 12px rgba(0,0,0,0.06)',
                    padding: '8px',
                    animation: 'fadeIn 0.15s ease'
                }}>
                    {searchable && (
                        <div style={{
                            position: 'relative',
                            marginBottom: '6px',
                            paddingBottom: '6px',
                            borderBottom: '1px solid #F1F5F9'
                        }}>
                            <Search size={14} color="#94A3B8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                style={{
                                    width: '100%',
                                    padding: '7px 28px 7px 30px',
                                    borderRadius: '10px',
                                    border: '1px solid #E2E8F0',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    outline: 'none',
                                    background: '#F8FAFC',
                                    color: '#0F172A'
                                }}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    style={{
                                        position: 'absolute',
                                        right: '8px',
                                        top: '8px',
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        color: '#94A3B8',
                                        padding: '2px'
                                    }}
                                >
                                    <X size={12} />
                                </button>
                            )}
                        </div>
                    )}

                    <div style={{
                        maxHeight: '220px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px'
                    }}>
                        {filteredOptions.length === 0 ? (
                            <div style={{ padding: '12px', textAlign: 'center', fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>
                                कोई विकल्प नहीं मिला
                            </div>
                        ) : (
                            filteredOptions.map((opt, i) => {
                                const isSelected = String(selectedValue) === String(opt.value);
                                return (
                                    <div
                                        key={i}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onSelect(opt.value);
                                            setOpenDropdownId(null);
                                        }}
                                        style={{
                                            padding: '8px 10px',
                                            borderRadius: '10px',
                                            cursor: 'pointer',
                                            fontSize: '12.5px',
                                            fontWeight: isSelected ? '800' : '600',
                                            color: isSelected ? accentColor : '#1E293B',
                                            background: isSelected ? `${accentColor}12` : 'transparent',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            transition: 'background 0.12s ease'
                                        }}
                                        onMouseEnter={(e) => {
                                            if (!isSelected) (e.currentTarget as HTMLElement).style.background = '#F8FAFC';
                                        }}
                                        onMouseLeave={(e) => {
                                            if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
                                        }}
                                    >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                                            {opt.color && (
                                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: opt.color, flexShrink: 0 }} />
                                            )}
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                {opt.label}
                                            </span>
                                            {opt.sublabel && (
                                                <span style={{ fontSize: '10px', color: '#64748B', fontWeight: '500' }}>
                                                    ({opt.sublabel})
                                                </span>
                                            )}
                                        </div>
                                        {isSelected && (
                                            <span style={{ fontSize: '13px', fontWeight: '900', color: accentColor }}>✓</span>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}

            <style jsx global>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(-4px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .clay-tile-hover:hover {
                    transform: translateY(-2px);
                }
            `}</style>
        </div>
    );
}

export default function VillageWardPage() {
    const { data: session }: any = useSession();
    const { effectiveRole, effectiveWorkerType, simulationPersona } = useView();
    const assemblyId = (simulationPersona as any)?.assemblyId || (session?.user as any)?.assemblyId || 13;

    const activeRole = effectiveRole || (session?.user as any)?.role;
    const activeWorkerType = effectiveWorkerType || (session?.user as any)?.workerType || (simulationPersona as any)?.workerType;
    const isBoothManager = activeRole === 'WORKER' && activeWorkerType === 'BOOTH_MANAGER';
    const currentBoothNumber = isBoothManager ? (
        Number((simulationPersona as any)?.boothNumber || (session?.user as any)?.boothNumber || 1)
    ) : null;
    const coverageCacheKey = currentBoothNumber 
        ? `va_jansampark_coverage_${assemblyId}_booth_${currentBoothNumber}`
        : `va_jansampark_coverage_${assemblyId}`;

    const [villageCoverage, setVillageCoverage] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [coverageFilter, setCoverageFilter] = useState('All'); // All, Done, Pending
    const [supportFilter, setSupportFilter] = useState('All'); // All, Support, Neutral, Against
    const [sortBy, setSortBy] = useState<'voters_desc' | 'voters_asc' | 'name_asc' | 'name_desc' | 'support_desc'>('voters_desc');
    const [loading, setLoading] = useState(true);
    const [visibleVillageLimit, setVisibleVillageLimit] = useState(24);
    const villageObserverRef = useRef<HTMLDivElement>(null);

    const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
    const [isFilterExpanded, setIsFilterExpanded] = useState(true);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (searchTerm && searchTerm.trim() !== '') count++;
        if (coverageFilter !== 'All') count++;
        if (supportFilter !== 'All') count++;
        if (sortBy !== 'voters_desc') count++;
        return count;
    }, [searchTerm, coverageFilter, supportFilter, sortBy]);

    const handleClearFilters = (e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setSearchTerm('');
        setCoverageFilter('All');
        setSupportFilter('All');
        setSortBy('voters_desc');
        setOpenDropdownId(null);
    };

    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // ⚡ Instant Cache Hydration (0ms load)
    useEffect(() => {
        try {
            const cachedCov = localStorage.getItem(coverageCacheKey);
            if (cachedCov) {
                const parsedCov = JSON.parse(cachedCov);
                if (Array.isArray(parsedCov) && parsedCov.length > 0) {
                    setVillageCoverage(parsedCov);
                    setLoading(false);
                }
            }
        } catch {}
    }, [assemblyId, coverageCacheKey]);

    const loadData = async () => {
        try {
            if (villageCoverage.length === 0) setLoading(true);
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

            if (isOffline) {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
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
                    if (currentBoothNumber) {
                        booths = booths.filter((b: any) => Number(b.number || b.boothNumber) === Number(currentBoothNumber));
                    }
                    const villageMap: Record<string, any> = {};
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

                        let bPos = 0, bNeg = 0, bNeu = 0;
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
                        if (b.number || b.boothNumber) villageMap[vName].booths.add(b.number || b.boothNumber);
                    });

                    const list = Object.values(villageMap).map((vm: any) => ({
                        ...vm,
                        booths: Array.from(vm.booths),
                        boothCount: vm.booths.size,
                        support: {
                            positive: vm.supportCount,
                            negative: vm.opposeCount,
                            neutral: vm.neutralCount
                        },
                        jansamparkDone: vm.contactedCount > 0
                    }));
                    setVillageCoverage(list);
                    setLoading(false);
                };
                return;
            }

            const data = await getVillageCoverageData(assemblyId, currentBoothNumber || undefined);
            if (data && Array.isArray(data)) {
                setVillageCoverage(data);
                try {
                    localStorage.setItem(coverageCacheKey, JSON.stringify(data));
                } catch {}
            }
        } catch (err) {
            console.error('Error fetching village coverage data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [assemblyId, currentBoothNumber]);

    // ⚡ Infinite Scroll Observer
    useEffect(() => {
        const target = villageObserverRef.current;
        if (!target) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    setVisibleVillageLimit((prev) => prev + 24);
                }
            },
            { threshold: 0.1, rootMargin: '300px' }
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [villageCoverage.length, visibleVillageLimit]);

    // Rename Village Modal State
    const [renameModal, setRenameModal] = useState<{
        open: boolean;
        oldName: string;
        newName: string;
        totalVoters: number;
        booths: any[];
        loading: boolean;
        error: string;
        success: boolean;
    }>({
        open: false,
        oldName: '',
        newName: '',
        totalVoters: 0,
        booths: [],
        loading: false,
        error: '',
        success: false
    });

    const handleSaveVillageRename = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = renameModal.newName.trim();
        if (!trimmed || trimmed === renameModal.oldName) {
            setRenameModal(prev => ({ ...prev, open: false }));
            return;
        }

        setRenameModal(prev => ({ ...prev, loading: true, error: '' }));
        try {
            const res = await renameVillage(assemblyId, renameModal.oldName, trimmed);
            if (res.success) {
                setRenameModal(prev => ({ ...prev, success: true, loading: false }));
                setTimeout(() => {
                    setRenameModal({
                        open: false,
                        oldName: '',
                        newName: '',
                        totalVoters: 0,
                        booths: [],
                        loading: false,
                        error: '',
                        success: false
                    });
                    loadData();
                }, 600);
            } else {
                setRenameModal(prev => ({ ...prev, error: res.message || 'नाम बदलने में त्रुटि हुई', loading: false }));
            }
        } catch (err: any) {
            setRenameModal(prev => ({ ...prev, error: err.message || 'सर्वर त्रुटि', loading: false }));
        }
    };

    // Filter & Sort Logic
    const filteredVillages = useMemo(() => {
        let result = villageCoverage.filter(v => {
            const matchesSearch = v.village.toLowerCase().includes(searchTerm.toLowerCase());
            let matchesCoverage = true;
            if (coverageFilter === 'Done') matchesCoverage = v.jansamparkDone;
            if (coverageFilter === 'Pending') matchesCoverage = !v.jansamparkDone;

            let matchesSupport = true;
            const total = v.support.positive + v.support.neutral + v.support.negative;
            const posPct = total > 0 ? (v.support.positive / total) * 100 : 0;
            const negPct = total > 0 ? (v.support.negative / total) * 100 : 0;

            if (supportFilter === 'Support') matchesSupport = posPct > 40;
            if (supportFilter === 'Neutral') matchesSupport = posPct <= 40 && negPct <= 30;
            if (supportFilter === 'Against') matchesSupport = negPct > 30;

            return matchesSearch && matchesCoverage && matchesSupport;
        });

        return result.sort((a, b) => {
            if (sortBy === 'voters_desc') return (b.totalVoters || 0) - (a.totalVoters || 0);
            if (sortBy === 'voters_asc') return (a.totalVoters || 0) - (b.totalVoters || 0);
            if (sortBy === 'name_asc') return a.village.localeCompare(b.village, 'hi');
            if (sortBy === 'name_desc') return b.village.localeCompare(a.village, 'hi');
            if (sortBy === 'support_desc') {
                const totalA = a.support.positive + a.support.neutral + a.support.negative;
                const totalB = b.support.positive + b.support.neutral + b.support.negative;
                const supA = totalA > 0 ? a.support.positive / totalA : 0;
                const supB = totalB > 0 ? b.support.positive / totalB : 0;
                return supB - supA;
            }
            return 0;
        });
    }, [villageCoverage, searchTerm, coverageFilter, supportFilter, sortBy]);

    const displayedVillages = useMemo(() => {
        return filteredVillages.slice(0, visibleVillageLimit);
    }, [filteredVillages, visibleVillageLimit]);

    useEffect(() => {
        setVisibleVillageLimit(24);
    }, [searchTerm, coverageFilter, supportFilter, sortBy]);

    // Aggregate Stats
    const totalVotersSum = useMemo(() => {
        return villageCoverage.reduce((acc, v) => acc + (Number(v.totalVoters) || 0), 0);
    }, [villageCoverage]);

    const totalContactedSum = useMemo(() => {
        return villageCoverage.reduce((acc, v) => acc + (Number(v.contactedCount) || 0), 0);
    }, [villageCoverage]);

    const coveredVillagesCount = useMemo(() => {
        return villageCoverage.filter(v => v.jansamparkDone).length;
    }, [villageCoverage]);

    return (
        <div style={{ padding: isMobile ? '12px 14px 100px' : '24px 32px 100px', maxWidth: '1440px', margin: '0 auto', fontFamily: 'var(--font-geist-sans)' }}>
            {/* Top Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                {/* Hero Stat Counter */}
                <div style={{
                    background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                    borderRadius: '26px',
                    padding: isMobile ? '12px 18px' : '14px 26px',
                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                    boxShadow: '0 18px 40px -6px rgba(70, 55, 40, 0.22), 0 4px 12px rgba(0, 0, 0, 0.06), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: isMobile ? '12px' : '16px'
                }}>
                    <div style={{
                        width: isMobile ? '46px' : '54px',
                        height: isMobile ? '46px' : '54px',
                        borderRadius: '16px',
                        background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: 'inset 0 2px 4px rgba(37,99,235,0.2)'
                    }}>
                        <MapPin size={isMobile ? 24 : 28} color="#2563EB" />
                    </div>
                    <div>
                        <div style={{ fontSize: isMobile ? '11px' : '12px', fontWeight: '850', color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>कुल गांव / वार्ड</span>
                            {isBoothManager && currentBoothNumber && (
                                <span style={{
                                    background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
                                    color: '#78350F',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    fontSize: '10.5px',
                                    fontWeight: '900',
                                    border: '1px solid #FCD34D'
                                }}>
                                    🎪 बूथ #{currentBoothNumber}
                                </span>
                            )}
                        </div>
                        <div style={{ fontSize: isMobile ? '26px' : '32px', fontWeight: '950', color: '#0F172A', lineHeight: 1.1, display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                            <span>{filteredVillages.length}</span>
                            {villageCoverage.length !== filteredVillages.length && (
                                <span style={{ fontSize: isMobile ? '13px' : '15px', fontWeight: '750', color: '#94A3B8' }}>
                                    / {villageCoverage.length}
                                </span>
                            )}
                            <span style={{ fontSize: isMobile ? '11px' : '13px', fontWeight: '800', color: '#64748B' }}>
                                क्षेत्र
                            </span>
                        </div>
                    </div>
                </div>

                {/* Quick Summary Pill Stats */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div
                        className="clay-card-hover"
                        style={{
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                            padding: '10px 18px',
                            borderRadius: '20px',
                            border: '1.5px solid rgba(255, 255, 255, 0.95)',
                            boxShadow: '0 12px 24px -4px rgba(70, 55, 40, 0.16), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(180, 160, 140, 0.14)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}
                    >
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(13, 148, 136, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Users size={17} color="#0D9488" />
                        </div>
                        <div>
                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>कुल मतदाता</div>
                            <div style={{ fontSize: '14px', fontWeight: '950', color: '#0F172A' }}>{totalVotersSum.toLocaleString('en-IN')}</div>
                        </div>
                    </div>

                    <div
                        className="clay-card-hover"
                        style={{
                            background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                            padding: '10px 18px',
                            borderRadius: '20px',
                            border: '1.5px solid rgba(255, 255, 255, 0.95)',
                            boxShadow: '0 12px 24px -4px rgba(70, 55, 40, 0.16), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(180, 160, 140, 0.14)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}
                    >
                        <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: 'rgba(22, 163, 74, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <CheckCircle2 size={17} color="#16A34A" />
                        </div>
                        <div>
                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: '800', textTransform: 'uppercase' }}>कवर्ड क्षेत्र</div>
                            <div style={{ fontSize: '14px', fontWeight: '950', color: '#16A34A' }}>
                                {coveredVillagesCount} <span style={{ fontSize: '11px', color: '#64748B' }}>/ {villageCoverage.length}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter & Search Bar (Matched Exactly to Voter List Style) */}
            <div style={{
                background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                padding: isMobile ? '14px 16px' : '18px 22px',
                borderRadius: '26px',
                border: '1.5px solid rgba(255, 255, 255, 0.95)',
                boxShadow: '0 18px 40px -6px rgba(70, 55, 40, 0.22), 0 4px 12px rgba(0, 0, 0, 0.06), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.18)',
                marginBottom: '24px'
            }}>
                {/* Search Input */}
                <div style={{ position: 'relative', marginBottom: '12px' }}>
                    <Search size={18} color="#64748B" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                        type="text"
                        placeholder="गांव या वार्ड के नाम से खोजें..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: '100%',
                            padding: isMobile ? '12px 38px 12px 44px' : '13px 44px 13px 44px',
                            borderRadius: '14px',
                            border: searchTerm ? '1.5px solid #2563EB' : '1.5px solid #E2E8F0',
                            background: searchTerm ? '#EFF6FF' : '#F8FAFC',
                            fontSize: isMobile ? '13px' : '14px',
                            fontWeight: '600',
                            color: '#0F172A',
                            outline: 'none',
                            boxShadow: searchTerm ? '0 0 0 3px rgba(37, 99, 235, 0.12)' : 'none',
                            transition: 'all 0.2s'
                        }}
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            style={{
                                position: 'absolute',
                                right: '12px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                background: '#E2E8F0',
                                border: 'none',
                                borderRadius: '50%',
                                width: '24px',
                                height: '24px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#475569'
                            }}
                        >
                            <X size={14} />
                        </button>
                    )}
                </div>

                {/* 🎛️ Clickable Filter Bar (Click to Expand / Collapse & Hide) */}
                <div
                    onClick={() => setIsFilterExpanded(!isFilterExpanded)}
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: isMobile ? '10px 14px' : '12px 18px',
                        background: isFilterExpanded ? 'linear-gradient(145deg, #FFFFFF 0%, #EEF2F6 100%)' : 'linear-gradient(145deg, #FFFFFF 0%, #F6F4F0 100%)',
                        borderRadius: '16px',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        border: isFilterExpanded ? '1.5px solid #CBD5E1' : '1.5px solid rgba(255,255,255,0.9)',
                        boxShadow: isFilterExpanded
                            ? '0 6px 16px -2px rgba(90, 75, 60, 0.12), inset 0 2px 2px #FFFFFF'
                            : '0 8px 18px -3px rgba(90, 75, 60, 0.1), inset 0 2px 2px #FFFFFF',
                        marginBottom: isFilterExpanded ? '14px' : '0px'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '10px',
                            background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: 'inset 0 2px 4px rgba(37,99,235,0.2)'
                        }}>
                            <SlidersHorizontal size={16} color="#2563EB" />
                        </div>
                        <h3 style={{ fontSize: isMobile ? '14px' : '15px', fontWeight: '850', display: 'flex', alignItems: 'center', gap: '8px', color: '#0F172A', margin: 0 }}>
                            फ़िल्टर विकल्प
                            {activeFilterCount > 0 && (
                                <span style={{
                                    background: '#2563EB',
                                    color: 'white',
                                    padding: '2px 9px',
                                    borderRadius: '12px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    boxShadow: '0 2px 6px rgba(37,99,235,0.3)'
                                }}>
                                    {activeFilterCount} सक्रिय
                                </span>
                            )}
                        </h3>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {activeFilterCount > 0 && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleClearFilters(e);
                                }}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '5px 12px',
                                    borderRadius: '10px',
                                    border: '1px solid #FECACA',
                                    background: '#FEF2F2',
                                    color: '#DC2626',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                <X size={12} /> साफ़ करें
                            </button>
                        )}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '6px 12px',
                            background: 'white',
                            borderRadius: '20px',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
                            fontSize: '12px',
                            fontWeight: '700',
                            color: '#475569'
                        }}>
                            <span>{isFilterExpanded ? 'छिपाएं' : 'दिखाएं'}</span>
                            {isFilterExpanded ? <ChevronUp size={15} color="#475569" /> : <ChevronDown size={15} color="#475569" />}
                        </div>
                    </div>
                </div>

                {/* 🎛️ Filter Content Section (Tactile 3D Clay Cards) */}
                {isFilterExpanded && (
                    <div style={{ marginTop: '14px' }}>
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(130px, 1fr))' : 'repeat(3, 1fr)',
                            gap: isMobile ? '10px' : '14px'
                        }}>
                            {/* 1. Coverage Filter */}
                            <ClayFilterCard
                                id="coverage"
                                title="विजिट स्थिति"
                                icon={<MapPin size={isMobile ? 20 : 24} color="#2563EB" strokeWidth={2.4} />}
                                dishBg="linear-gradient(135deg, #DBEAFE 0%, #BFDBFE 100%)"
                                accentColor="#2563EB"
                                accentBorder="#60A5FA"
                                shadowColor="rgba(37, 99, 235, 0.22)"
                                isActive={coverageFilter !== 'All'}
                                activeLabel={coverageFilter === 'Done' ? 'विजिट पूर्ण' : coverageFilter === 'Pending' ? 'विजिट बाकी' : undefined}
                                selectedValue={coverageFilter}
                                onSelect={(val) => setCoverageFilter(val)}
                                searchable={false}
                                openDropdownId={openDropdownId}
                                setOpenDropdownId={setOpenDropdownId}
                                isMobile={isMobile}
                                options={[
                                    { label: 'सभी विजिट स्थिति', value: 'All' },
                                    { label: '✓ विजिट पूर्ण', value: 'Done', color: '#16A34A' },
                                    { label: '⏳ विजिट बाकी', value: 'Pending', color: '#EA580C' }
                                ]}
                            />

                            {/* 2. Support Level Filter */}
                            <ClayFilterCard
                                id="support"
                                title="समर्थन स्तर"
                                icon={<TrendingUp size={isMobile ? 20 : 24} color="#059669" strokeWidth={2.4} />}
                                dishBg="linear-gradient(135deg, #DCFCE7 0%, #BBF7D0 100%)"
                                accentColor="#059669"
                                accentBorder="#34D399"
                                shadowColor="rgba(5, 150, 105, 0.22)"
                                isActive={supportFilter !== 'All'}
                                activeLabel={
                                    supportFilter === 'Support' ? 'पक्ष (>40%)' :
                                    supportFilter === 'Neutral' ? 'तटस्थ' :
                                    supportFilter === 'Against' ? 'विरोध (>30%)' : undefined
                                }
                                selectedValue={supportFilter}
                                onSelect={(val) => setSupportFilter(val)}
                                searchable={false}
                                openDropdownId={openDropdownId}
                                setOpenDropdownId={setOpenDropdownId}
                                isMobile={isMobile}
                                options={[
                                    { label: 'सभी समर्थन स्तर', value: 'All' },
                                    { label: '🟢 पक्ष में (>40%)', value: 'Support', color: '#16A34A' },
                                    { label: '🟡 तटस्थ (Neutral)', value: 'Neutral', color: '#D97706' },
                                    { label: '🔴 विरोध में (>30%)', value: 'Against', color: '#DC2626' }
                                ]}
                            />

                            {/* 3. Sort By Filter */}
                            <ClayFilterCard
                                id="sortBy"
                                title="क्रमबद्ध (Sort)"
                                icon={<ArrowUpDown size={isMobile ? 20 : 24} color="#6366F1" strokeWidth={2.4} />}
                                dishBg="linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)"
                                accentColor="#6366F1"
                                accentBorder="#818CF8"
                                shadowColor="rgba(99, 102, 241, 0.22)"
                                isActive={sortBy !== 'voters_desc'}
                                activeLabel={
                                    sortBy === 'voters_asc' ? 'कम मतदाता' :
                                    sortBy === 'name_asc' ? 'नाम (A-Z)' :
                                    sortBy === 'name_desc' ? 'नाम (Z-A)' :
                                    sortBy === 'support_desc' ? 'समर्थन %' : undefined
                                }
                                selectedValue={sortBy}
                                onSelect={(val) => setSortBy(val)}
                                searchable={false}
                                openDropdownId={openDropdownId}
                                setOpenDropdownId={setOpenDropdownId}
                                alignRight={true}
                                isMobile={isMobile}
                                options={[
                                    { label: '📊 सबसे ज्यादा मतदाता (डिफ़ॉल्ट)', value: 'voters_desc' },
                                    { label: '📉 सबसे कम मतदाता', value: 'voters_asc' },
                                    { label: '🔤 नाम: अ से ज्ञ (A-Z)', value: 'name_asc' },
                                    { label: '🔤 नाम: ज्ञ से अ (Z-A)', value: 'name_desc' },
                                    { label: '🟢 समर्थन %: ज्यादा से कम', value: 'support_desc' }
                                ]}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Village Cards Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: isMobile ? '14px' : '20px' }}>
                {loading && villageCoverage.length === 0 ? (
                    [...Array(6)].map((_, i) => (
                        <div key={i} style={{ background: 'white', padding: isMobile ? '20px 16px' : '26px', borderRadius: '22px', border: '1px solid #E2E8F0', minHeight: '200px' }} className="animate-pulse">
                            <div style={{ height: '24px', width: '60%', background: '#E2E8F0', borderRadius: '8px', marginBottom: '16px' }} />
                            <div style={{ height: '12px', width: '40%', background: '#CBD5E1', borderRadius: '4px', marginBottom: '24px' }} />
                            <div style={{ height: '8px', width: '100%', background: '#E2E8F0', borderRadius: '4px', marginBottom: '20px' }} />
                            <div style={{ height: '44px', width: '100%', background: '#F1F5F9', borderRadius: '12px' }} />
                        </div>
                    ))
                ) : displayedVillages.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', padding: '60px 20px', textAlign: 'center', background: 'white', borderRadius: '24px', border: '1px dashed #CBD5E1' }}>
                        <div style={{ fontSize: '36px', marginBottom: '10px' }}>🔍</div>
                        <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A' }}>कोई गांव या वार्ड नहीं मिला</h3>
                        <p style={{ color: '#64748B', fontSize: '13px', marginTop: '4px' }}>कृपया सर्च कीवर्ड या फ़िल्टर बदलकर देखें।</p>
                    </div>
                ) : (
                    displayedVillages.map((vc: any) => {
                        const total = (vc.support?.positive || 0) + (vc.support?.neutral || 0) + (vc.support?.negative || 0);
                        const supportPercent = total > 0 ? Math.round((vc.support.positive / total) * 100) : 0;
                        const negativePercent = total > 0 ? Math.round((vc.support.negative / total) * 100) : 0;

                        const isFavorable = supportPercent > 50 || (vc.support.positive > vc.support.neutral && vc.support.positive > vc.support.negative);
                        const isUnfavorable = negativePercent > 20 || (vc.support.negative > vc.support.positive && vc.support.negative > vc.support.neutral);
                        const accentColor = isFavorable ? '#16A34A' : isUnfavorable ? '#DC2626' : '#64748B';

                        const sortedBooths = (vc.booths || []).sort((a: any, b: any) => a - b);
                        const boothText = sortedBooths.length === 0
                            ? 'N/A'
                            : sortedBooths.length <= 5
                                ? sortedBooths.join(', ')
                                : `${sortedBooths.slice(0, 5).join(', ')} (+${sortedBooths.length - 5} अन्य)`;

                        return (
                            <div
                                key={vc.village}
                                className="clay-card-hover"
                                style={{
                                    background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                                    padding: isMobile ? '18px 16px' : '22px 20px',
                                    borderRadius: '26px',
                                    border: isFavorable ? '1.5px solid rgba(187, 247, 208, 0.95)' : (isUnfavorable ? '1.5px solid rgba(254, 202, 202, 0.95)' : '1.5px solid rgba(255, 255, 255, 0.95)'),
                                    position: 'relative',
                                    overflow: 'hidden',
                                    boxShadow: '0 18px 40px -6px rgba(70, 55, 40, 0.22), 0 4px 12px rgba(0, 0, 0, 0.06), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.18)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    minWidth: 0
                                }}
                            >
                                <div>
                                    {/* Top Card Row */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                                        <div style={{ flex: 1, minWidth: 0, paddingRight: '8px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                                                <span style={{ fontWeight: '950', color: '#0F172A', fontSize: isMobile ? '17px' : '19px', wordBreak: 'break-word' }}>
                                                    {vc.village}
                                                </span>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setRenameModal({
                                                            open: true,
                                                            oldName: vc.village,
                                                            newName: vc.village,
                                                            totalVoters: vc.totalVoters,
                                                            booths: sortedBooths,
                                                            loading: false,
                                                            error: '',
                                                            success: false
                                                        });
                                                    }}
                                                    title="नाम बदलें"
                                                    style={{
                                                        background: '#EFF6FF',
                                                        border: '1px solid #BFDBFE',
                                                        borderRadius: '8px',
                                                        padding: '2px 7px',
                                                        cursor: 'pointer',
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '4px',
                                                        color: '#2563EB',
                                                        fontSize: '11px',
                                                        fontWeight: '800'
                                                    }}
                                                >
                                                    <Edit2 size={11} /> नाम बदलें
                                                </button>
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', fontWeight: '700' }}>
                                                <Building2 size={13} color="#64748B" style={{ flexShrink: 0 }} />
                                                <span style={{ wordBreak: 'break-word' }}>बूथ: {boothText}</span>
                                            </div>
                                        </div>

                                        <div style={{
                                            padding: '4px 10px',
                                            borderRadius: '10px',
                                            fontSize: '11px',
                                            fontWeight: '900',
                                            background: vc.jansamparkDone ? '#DCFCE7' : '#F1F5F9',
                                            color: vc.jansamparkDone ? '#15803D' : '#64748B',
                                            border: `1px solid ${vc.jansamparkDone ? '#BBF7D0' : '#E2E8F0'}`,
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.03)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            whiteSpace: 'nowrap'
                                        }}>
                                            {vc.jansamparkDone ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                                            {vc.jansamparkDone ? 'विजिट पूर्ण' : 'विजिट बाकी'}
                                        </div>
                                    </div>

                                    {/* Support Level Bar */}
                                    <div style={{ marginBottom: '14px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>
                                            <span>समर्थन</span>
                                            <span style={{ color: accentColor, fontWeight: '900' }}>{supportPercent}%</span>
                                        </div>
                                        <div style={{ height: '7px', borderRadius: '4px', background: 'rgba(207, 214, 196, 0.4)', overflow: 'hidden', display: 'flex' }}>
                                            <div style={{ width: `${(vc.support.positive / (total || 1)) * 100}%`, background: '#22C55E' }} />
                                            <div style={{ width: `${(vc.support.neutral / (total || 1)) * 100}%`, background: '#94A3B8' }} />
                                            <div style={{ width: `${(vc.support.negative / (total || 1)) * 100}%`, background: '#EF4444' }} />
                                        </div>
                                    </div>

                                    {/* Support Grid (पक्ष / तटस्थ / विरोध) - Sunken Clay Tray */}
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(3, 1fr)',
                                        gap: '8px',
                                        textAlign: 'center',
                                        marginBottom: '14px',
                                        background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                        padding: '10px 8px',
                                        borderRadius: '16px',
                                        border: '1px solid rgba(207, 214, 196, 0.4)',
                                        boxShadow: 'inset 2px 2.5px 5px rgba(110, 95, 80, 0.14), inset -1.5px -1.5px 3px #FFFFFF'
                                    }}>
                                        <div style={{ background: '#FFFFFF', padding: '8px 4px', borderRadius: '12px', boxShadow: '0 4px 10px rgba(80, 65, 50, 0.1), inset 0 1.5px 1.5px #FFFFFF', border: '1.5px solid rgba(255, 255, 255, 0.95)' }}>
                                            <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748B' }}>पक्ष</div>
                                            <div style={{ fontSize: '16px', fontWeight: '950', color: '#15803D' }}>{vc.support.positive}</div>
                                        </div>
                                        <div style={{ background: '#FFFFFF', padding: '8px 4px', borderRadius: '12px', boxShadow: '0 4px 10px rgba(80, 65, 50, 0.1), inset 0 1.5px 1.5px #FFFFFF', border: '1.5px solid rgba(255, 255, 255, 0.95)' }}>
                                            <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748B' }}>तटस्थ</div>
                                            <div style={{ fontSize: '16px', fontWeight: '950', color: '#475569' }}>{vc.support.neutral}</div>
                                        </div>
                                        <div style={{ background: '#FFFFFF', padding: '8px 4px', borderRadius: '12px', boxShadow: '0 4px 10px rgba(80, 65, 50, 0.1), inset 0 1.5px 1.5px #FFFFFF', border: '1.5px solid rgba(255, 255, 255, 0.95)' }}>
                                            <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748B' }}>विरोध</div>
                                            <div style={{ fontSize: '16px', fontWeight: '950', color: '#B91C1C' }}>{vc.support.negative}</div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    {/* Footer Details */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid rgba(207, 214, 196, 0.5)' }}>
                                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '800' }}>
                                            मतदाता: <span style={{ color: '#0F172A', fontWeight: '950' }}>{vc.totalVoters?.toLocaleString('en-IN')}</span>
                                        </div>
                                        {vc.lastVisit && (
                                            <div style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Calendar size={12} /> {new Date(vc.lastVisit).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short' })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Caste Equation (प्रमुख जातियां) */}
                                    {vc.topCastes && vc.topCastes.length > 0 && (
                                        <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px dashed rgba(207, 214, 196, 0.6)' }}>
                                            <div style={{ fontSize: '10px', fontWeight: '850', color: '#64748B', marginBottom: '5px' }}>
                                                👥 प्रमुख जातियां
                                            </div>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                                                {vc.topCastes.map((c: any, cIdx: number) => (
                                                    <div
                                                        key={cIdx}
                                                        style={{
                                                            fontSize: '10.5px',
                                                            background: '#FFFFFF',
                                                            color: '#1E293B',
                                                            padding: '4px 9px',
                                                            borderRadius: '10px',
                                                            fontWeight: '800',
                                                            border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                                            boxShadow: '0 2px 6px rgba(80, 65, 50, 0.08), inset 0 1px 1px #FFFFFF',
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        <span style={{ fontWeight: '850', color: '#0F172A' }}>{c.name}</span>
                                                        <span style={{ color: '#2563EB', fontWeight: '900' }}>{c.count?.toLocaleString('en-IN')}</span>
                                                        <span style={{ fontSize: '9.5px', color: '#64748B' }}>({c.percent}%)</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}

                {/* Infinite Scroll Trigger */}
                {filteredVillages.length > visibleVillageLimit && (
                    <div ref={villageObserverRef} style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
                        <button
                            onClick={() => setVisibleVillageLimit(prev => prev + 24)}
                            style={{
                                padding: '12px 28px',
                                background: 'white',
                                border: '1.5px solid #CBD5E1',
                                borderRadius: '16px',
                                fontWeight: '800',
                                color: '#334155',
                                cursor: 'pointer',
                                fontSize: '13.5px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
                            }}
                        >
                            <span>और गांव / वार्ड लोड करें (+24)</span>
                            <span style={{ color: '#64748B', fontSize: '12px' }}>
                                ({Math.min(visibleVillageLimit, filteredVillages.length)} / {filteredVillages.length})
                            </span>
                        </button>
                    </div>
                )}
            </div>

            {/* Rename Village Modal */}
            {renameModal.open && (
                <div style={{
                    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '20px'
                }}>
                    <div style={{
                        background: 'white', borderRadius: '24px', padding: '24px', maxWidth: '440px', width: '100%',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', border: '1px solid #E2E8F0'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ background: '#EFF6FF', padding: '8px', borderRadius: '10px' }}>
                                    <Edit2 size={18} color="#2563EB" />
                                </div>
                                <h3 style={{ fontSize: '17px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                    गांव / वार्ड का नाम सुधारें
                                </h3>
                            </div>
                            <button
                                onClick={() => setRenameModal(prev => ({ ...prev, open: false }))}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                            >
                                <X size={16} color="#64748B" />
                            </button>
                        </div>

                        <form onSubmit={handleSaveVillageRename}>
                            <div style={{ background: '#F8FAFC', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '16px' }}>
                                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800' }}>वर्तमान दर्ज नाम</div>
                                <div style={{ fontSize: '14px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{renameModal.oldName}</div>
                                <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                                    कुल मतदाता: <b>{renameModal.totalVoters.toLocaleString('en-IN')}</b> • सम्बद्ध बूथ: <b>{renameModal.booths.join(', ')}</b>
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                    नया सही नाम दर्ज करें
                                </label>
                                <input
                                    type="text"
                                    value={renameModal.newName}
                                    onChange={(e) => setRenameModal(prev => ({ ...prev, newName: e.target.value }))}
                                    placeholder="सही गांव/मोहल्ला/वार्ड नाम..."
                                    required
                                    style={{
                                        width: '100%', padding: '12px 14px', borderRadius: '12px',
                                        border: '1.5px solid #2563EB', fontSize: '14px', fontWeight: '700', outline: 'none'
                                    }}
                                />
                            </div>

                            {renameModal.error && (
                                <div style={{ background: '#FEF2F2', color: '#DC2626', padding: '10px', borderRadius: '10px', fontSize: '12px', fontWeight: '700', marginBottom: '14px' }}>
                                    {renameModal.error}
                                </div>
                            )}

                            {renameModal.success && (
                                <div style={{ background: '#F0FDF4', color: '#16A34A', padding: '10px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Check size={16} /> नाम सफलतापूर्वक बदल दिया गया!
                                </div>
                            )}

                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                                <button
                                    type="button"
                                    onClick={() => setRenameModal(prev => ({ ...prev, open: false }))}
                                    style={{
                                        padding: '10px 16px', borderRadius: '12px', border: '1px solid #CBD5E1',
                                        background: 'white', color: '#475569', fontWeight: '800', fontSize: '13px', cursor: 'pointer'
                                    }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={renameModal.loading || renameModal.success || !renameModal.newName.trim()}
                                    style={{
                                        padding: '10px 20px', borderRadius: '12px', border: 'none',
                                        background: '#2563EB', color: 'white', fontWeight: '800', fontSize: '13px',
                                        cursor: renameModal.loading ? 'not-allowed' : 'pointer',
                                        display: 'flex', alignItems: 'center', gap: '6px'
                                    }}
                                >
                                    {renameModal.loading && <Loader2 className="animate-spin" size={15} />}
                                    <span>{renameModal.loading ? 'सेव हो रहा है...' : 'नाम सेव करें'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
