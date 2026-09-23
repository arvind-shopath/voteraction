'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
    ArrowLeft,
    Building2,
    MapPin,
    Search,
    Edit2,
    CheckCircle2,
    AlertTriangle,
    Users,
    RotateCcw,
    Loader2,
    X,
    Layers,
    Save,
    ChevronDown,
    Hash,
    School,
    Home,
    Sparkles,
    Eye,
    Filter,
    ArrowUpDown,
    FileSpreadsheet
} from 'lucide-react';
import {
    getAssemblyBoothsAndVillages,
    updateBoothDetails,
    renameVillageWard,
    toggleBoothExcelUploadStatus
} from '@/app/actions/admin-booths';

// 🔍 Searchable Dropdown Component with in-dropdown search box
interface SearchableOption {
    value: string;
    label: string;
    subLabel?: string;
    badge?: string;
}

interface SearchableSelectProps {
    title: string;
    placeholder: string;
    value: string;
    options: SearchableOption[];
    onChange: (val: string) => void;
    icon: React.ReactNode;
    accentColor?: string;
}

function SearchableSelect({
    title,
    placeholder,
    value,
    options,
    onChange,
    icon,
    accentColor = '#2563EB'
}: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(o => o.value === value);

    const filtered = options.filter(o => {
        if (!search.trim()) return true;
        const q = search.toLowerCase().trim();
        return (
            o.label.toLowerCase().includes(q) ||
            (o.subLabel && o.subLabel.toLowerCase().includes(q)) ||
            (o.badge && o.badge.toLowerCase().includes(q)) ||
            o.value.toLowerCase().includes(q)
        );
    });

    return (
        <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
            <label style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                fontWeight: '800',
                color: '#334155',
                marginBottom: '6px'
            }}>
                {icon}
                <span>{title}</span>
            </label>

            {/* Trigger Button */}
            <div
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    padding: '11px 14px',
                    borderRadius: '12px',
                    border: isOpen ? `2px solid ${accentColor}` : value ? `1.5px solid ${accentColor}` : '1.5px solid #CBD5E1',
                    fontSize: '13px',
                    fontWeight: '700',
                    background: value ? '#F0F7FF' : '#F8FAFC',
                    color: value ? '#0F172A' : '#64748B',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    boxShadow: isOpen ? `0 0 0 3px ${accentColor}25` : 'none',
                    userSelect: 'none',
                    transition: 'all 0.15s ease'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                    {selectedOption?.badge && (
                        <span style={{
                            background: '#E2E8F0',
                            color: '#334155',
                            padding: '2px 6px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            flexShrink: 0
                        }}>
                            {selectedOption.badge}
                        </span>
                    )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {value && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onChange('');
                                setSearch('');
                            }}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#94A3B8',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                                alignItems: 'center'
                            }}
                            title="हटाएं"
                        >
                            <X size={14} />
                        </button>
                    )}
                    <ChevronDown
                        size={16}
                        color={isOpen ? accentColor : '#64748B'}
                        style={{
                            transform: isOpen ? 'rotate(180deg)' : 'none',
                            transition: 'transform 0.2s',
                            flexShrink: 0
                        }}
                    />
                </div>
            </div>

            {/* Dropdown Popover */}
            {isOpen && (
                <div style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    minWidth: '260px',
                    background: '#FFFFFF',
                    borderRadius: '16px',
                    border: '1.5px solid #E2E8F0',
                    boxShadow: '0 12px 30px -5px rgba(15, 23, 42, 0.2)',
                    zIndex: 2000,
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                }}>
                    {/* Search input inside dropdown */}
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Search size={14} color="#64748B" style={{ position: 'absolute', left: '10px' }} />
                        <input
                            type="text"
                            autoFocus
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="🔍 टाइप करके तुरंत खोजें..."
                            style={{
                                width: '100%',
                                padding: '8px 10px 8px 32px',
                                borderRadius: '8px',
                                border: '1.5px solid #CBD5E1',
                                fontSize: '12px',
                                fontWeight: '700',
                                outline: 'none',
                                background: '#F8FAFC',
                                color: '#0F172A'
                            }}
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                style={{
                                    position: 'absolute',
                                    right: '8px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#94A3B8',
                                    cursor: 'pointer'
                                }}
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>

                    {/* Options list */}
                    <div style={{
                        maxHeight: '250px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px'
                    }}>
                        {/* Default 'All' option */}
                        <div
                            onClick={() => {
                                onChange('');
                                setIsOpen(false);
                                setSearch('');
                            }}
                            style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '13px',
                                fontWeight: '700',
                                cursor: 'pointer',
                                background: value === '' ? '#EFF6FF' : 'transparent',
                                color: value === '' ? '#2563EB' : '#475569'
                            }}
                        >
                            {placeholder}
                        </div>

                        {filtered.map(o => (
                            <div
                                key={o.value}
                                onClick={() => {
                                    onChange(o.value);
                                    setIsOpen(false);
                                    setSearch('');
                                }}
                                style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    fontSize: '13px',
                                    fontWeight: '700',
                                    cursor: 'pointer',
                                    background: value === o.value ? '#EFF6FF' : 'transparent',
                                    color: value === o.value ? '#2563EB' : '#1E293B',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '8px'
                                }}
                                onMouseOver={e => {
                                    if (value !== o.value) e.currentTarget.style.background = '#F8FAFC';
                                }}
                                onMouseOut={e => {
                                    if (value !== o.value) e.currentTarget.style.background = 'transparent';
                                }}
                            >
                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {o.label}
                                </div>
                                {o.subLabel && (
                                    <span style={{
                                        fontSize: '11px',
                                        color: '#64748B',
                                        fontWeight: '600',
                                        flexShrink: 0
                                    }}>
                                        {o.subLabel}
                                    </span>
                                )}
                            </div>
                        ))}

                        {filtered.length === 0 && (
                            <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#94A3B8' }}>
                                कोई मेल नहीं मिला
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function AssemblyBoothsManagementPage() {
    const params = useParams();
    const router = useRouter();
    
    // Safely parse assembly ID
    const rawId = params?.id;
    const assemblyId = rawId ? parseInt(Array.isArray(rawId) ? rawId[0] : rawId, 10) : 0;

    const [loading, setLoading] = useState(true);
    const [assembly, setAssembly] = useState<any>(null);
    const [booths, setBooths] = useState<any[]>([]);
    const [allVillages, setAllVillages] = useState<any[]>([]);

    // 🎯 3 Smart Interlinked Filters + Text Search + Excel Upload Status Filter
    const [selectedBoothNumber, setSelectedBoothNumber] = useState<string>('');
    const [selectedBoothName, setSelectedBoothName] = useState<string>('');
    const [selectedVillage, setSelectedVillage] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [excelFilter, setExcelFilter] = useState<'all' | 'marked' | 'unmarked'>('all');
    const [togglingBoothNumber, setTogglingBoothNumber] = useState<number | null>(null);

    // 🔄 View Mode: 'booths' | 'villages'
    const [viewMode, setViewMode] = useState<'booths' | 'villages'>('booths');

    // ⚡ Lazy Loading Limit (Progressive Rendering for ultra-smooth UI)
    const [visibleCount, setVisibleCount] = useState<number>(24);

    // Count of booths marked for Excel upload
    const markedBoothsCount = useMemo(() => {
        return booths.filter(b => b.needsExcelUpload).length;
    }, [booths]);

    // ✏️ Edit Booth Modal State
    const [editingBooth, setEditingBooth] = useState<any>(null);
    const [boothFormData, setBoothFormData] = useState({ number: '', nameHi: '' });
    const [savingBooth, setSavingBooth] = useState(false);

    // 🏷️ Edit Village/Ward Modal State
    const [editingVillage, setEditingVillage] = useState<{
        oldName: string;
        boothNumber?: number;
        scope: 'booth' | 'assembly';
    } | null>(null);
    const [newVillageName, setNewVillageName] = useState('');
    const [savingVillage, setSavingVillage] = useState(false);

    // ⚠️ Merge Confirmation Alert Modal State
    const [mergeAlert, setMergeAlert] = useState<{
        isOpen: boolean;
        message: string;
        oldName: string;
        newName: string;
        boothNumber?: number;
        existingCount: number;
    } | null>(null);

    // Toast message state
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const showToast = (type: 'success' | 'error', message: string) => {
        setToast({ type, message });
        setTimeout(() => setToast(null), 4000);
    };

    // 🚩 Handler to Mark / Unmark booth for Excel upload
    const handleToggleExcelUpload = async (boothNumber: number, currentStatus: boolean) => {
        const newStatus = !currentStatus;
        setTogglingBoothNumber(boothNumber);

        // Optimistic UI update
        setBooths(prev => prev.map(b => b.number === boothNumber ? { ...b, needsExcelUpload: newStatus } : b));

        try {
            const res = await toggleBoothExcelUploadStatus(assemblyId, boothNumber, newStatus);
            if (res.success) {
                showToast(
                    'success',
                    newStatus
                        ? `बूथ #${boothNumber} को 'एक्सेल अपलोड पेंडिंग' मार्क कर दिया गया!`
                        : `बूथ #${boothNumber} का एक्सेल मार्क हटा दिया गया!`
                );
            } else {
                // Revert on error
                setBooths(prev => prev.map(b => b.number === boothNumber ? { ...b, needsExcelUpload: currentStatus } : b));
                showToast('error', res.error || 'स्थिति बदलने में विफल');
            }
        } catch (e: any) {
            setBooths(prev => prev.map(b => b.number === boothNumber ? { ...b, needsExcelUpload: currentStatus } : b));
            showToast('error', e.message || 'त्रुटि हुई');
        } finally {
            setTogglingBoothNumber(null);
        }
    };

    const loadData = async (silent = false) => {
        if (!assemblyId || isNaN(assemblyId)) return;
        if (!silent && booths.length === 0) setLoading(true);
        try {
            // ⚡ Priority 1: High-Speed Direct API Route (sub-100ms)
            const apiRes = await fetch(`/api/assembly/${assemblyId}/booths`, { cache: 'no-store' })
                .then(r => r.ok ? r.json() : null)
                .catch(() => null);

            if (apiRes && apiRes.success) {
                setAssembly(apiRes.assembly);
                setBooths(apiRes.booths || []);
                setAllVillages(apiRes.allVillages || []);
                try {
                    sessionStorage.setItem(`va_admin_booths_${assemblyId}`, JSON.stringify(apiRes));
                } catch {}
                setLoading(false);
                return;
            }

            // ⚡ Priority 2: Fallback Server Action
            const res = await getAssemblyBoothsAndVillages(assemblyId);
            if (res.success) {
                setAssembly(res.assembly);
                setBooths(res.booths || []);
                setAllVillages(res.allVillages || []);
                try {
                    sessionStorage.setItem(`va_admin_booths_${assemblyId}`, JSON.stringify(res));
                } catch {}
            } else {
                showToast('error', res.error || 'डेटा लोड नहीं हो सका');
            }
        } catch (e: any) {
            console.error('loadData error:', e);
            showToast('error', e.message || 'नेटवर्क त्रुटि: कृपया पुनः प्रयास करें');
        } finally {
            setLoading(false);
        }
    };

    // ⚡ 0ms Instant Cache Hydration + Fresh Data Sync
    useEffect(() => {
        if (!assemblyId) return;

        // Step 1: Immediately restore from cache in 0 milliseconds
        try {
            const cached = sessionStorage.getItem(`va_admin_booths_${assemblyId}`);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed.assembly && Array.isArray(parsed.booths) && parsed.booths.length > 0) {
                    setAssembly(parsed.assembly);
                    setBooths(parsed.booths);
                    setAllVillages(parsed.allVillages || []);
                    setLoading(false); // Render 0ms instant UI!
                    // Silent background sync
                    loadData(true);
                    return;
                }
            }
        } catch {}

        // Step 2: Fresh load if no cache
        loadData(false);
    }, [assemblyId]);

    // Reset visible count on filter or view changes
    useEffect(() => {
        setVisibleCount(24);
    }, [selectedBoothNumber, selectedBoothName, selectedVillage, searchQuery, viewMode, excelFilter]);

    // 🔄 Cascading Interlinked Logic
    const handleBoothNumberChange = (bNumStr: string) => {
        setSelectedBoothNumber(bNumStr);
        if (!bNumStr) return;
        const bNum = parseInt(bNumStr, 10);
        const match = booths.find(b => b.number === bNum);
        if (match) {
            setSelectedBoothName(match.nameHi || match.name);
            if (match.villages && match.villages.length === 1) {
                setSelectedVillage(match.villages[0].village);
            }
        }
        setViewMode('booths');
    };

    const handleBoothNameChange = (bName: string) => {
        setSelectedBoothName(bName);
        if (!bName) return;
        const match = booths.find(b => (b.nameHi || b.name) === bName);
        if (match) {
            setSelectedBoothNumber(match.number.toString());
            if (match.villages && match.villages.length === 1) {
                setSelectedVillage(match.villages[0].village);
            }
        }
        setViewMode('booths');
    };

    const handleVillageChange = (vName: string) => {
        setSelectedVillage(vName);
        if (!vName) return;
        
        // Auto-switch to Village View when a village is selected!
        setViewMode('villages');

        const matchingBooths = booths.filter(b =>
            (b.villages || []).some((v: any) => v.village === vName)
        );
        if (matchingBooths.length === 1) {
            setSelectedBoothNumber(matchingBooths[0].number.toString());
            setSelectedBoothName(matchingBooths[0].nameHi || matchingBooths[0].name);
        } else if (matchingBooths.length > 1) {
            if (selectedBoothNumber) {
                const currentStillValid = matchingBooths.some(b => b.number === parseInt(selectedBoothNumber, 10));
                if (!currentStillValid) {
                    setSelectedBoothNumber('');
                    setSelectedBoothName('');
                }
            }
        }
    };

    const resetFilters = () => {
        setSelectedBoothNumber('');
        setSelectedBoothName('');
        setSelectedVillage('');
        setSearchQuery('');
        setExcelFilter('all');
        setViewMode('booths');
    };

    // Filtered list of booths
    const filteredBooths = useMemo(() => {
        return booths.filter(b => {
            // Excel status filter
            if (excelFilter === 'marked' && !b.needsExcelUpload) {
                return false;
            }
            if (excelFilter === 'unmarked' && b.needsExcelUpload) {
                return false;
            }

            if (selectedBoothNumber && b.number !== parseInt(selectedBoothNumber, 10)) {
                return false;
            }
            if (selectedBoothName && (b.nameHi || b.name) !== selectedBoothName) {
                return false;
            }
            if (selectedVillage) {
                const hasVil = (b.villages || []).some((v: any) => v.village === selectedVillage);
                if (!hasVil) return false;
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const numMatch = b.number.toString().includes(q);
                const nameMatch = (b.nameHi || b.name || '').toLowerCase().includes(q);
                const vilMatch = (b.villages || []).some((v: any) =>
                    v.village.toLowerCase().includes(q)
                );
                if (!numMatch && !nameMatch && !vilMatch) return false;
            }
            return true;
        });
    }, [booths, selectedBoothNumber, selectedBoothName, selectedVillage, searchQuery, excelFilter]);

    // Filtered list of villages (with connected booth objects) - Ultra Fast O(1) Map
    const filteredVillages = useMemo(() => {
        const boothByNum = new Map(booths.map(b => [b.number, b]));

        return allVillages.filter(v => {
            if (selectedVillage && v.village !== selectedVillage) {
                return false;
            }
            if (selectedBoothNumber) {
                const bNum = parseInt(selectedBoothNumber, 10);
                if (!v.boothNumbers || !v.boothNumbers.includes(bNum)) {
                    return false;
                }
            }
            if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const vilMatch = v.village.toLowerCase().includes(q);
                const boothMatch = (v.boothNumbers || []).some((bNum: number) => bNum.toString().includes(q));
                if (!vilMatch && !boothMatch) return false;
            }
            return true;
        }).map(v => {
            const connectedBooths = (v.boothNumbers || [])
                .map((bNum: number) => boothByNum.get(bNum))
                .filter(Boolean);
            return {
                ...v,
                connectedBooths
            };
        });
    }, [allVillages, booths, selectedVillage, selectedBoothNumber, searchQuery]);

    // Options for SearchableSelect 1: Booth Numbers
    const boothNumberOptions: SearchableOption[] = useMemo(() => {
        const source = selectedVillage
            ? booths.filter(b => (b.villages || []).some((v: any) => v.village === selectedVillage))
            : booths;

        return source.map(b => ({
            value: b.number.toString(),
            label: `बूथ #${b.number} - ${b.nameHi || b.name}`,
            subLabel: `${b.totalVoters || 0} मतदाता`,
            badge: `#${b.number}`
        }));
    }, [booths, selectedVillage]);

    // Options for SearchableSelect 2: Booth Names
    const boothNameOptions: SearchableOption[] = useMemo(() => {
        const source = selectedVillage
            ? booths.filter(b => (b.villages || []).some((v: any) => v.village === selectedVillage))
            : booths;

        return source.map(b => ({
            value: b.nameHi || b.name,
            label: `${b.nameHi || b.name}`,
            subLabel: `बूथ #${b.number}`,
            badge: `#${b.number}`
        }));
    }, [booths, selectedVillage]);

    // Options for SearchableSelect 3: Villages / Wards
    const villageOptions: SearchableOption[] = useMemo(() => {
        const source = selectedBoothNumber
            ? allVillages.filter(v => (v.boothNumbers || []).includes(parseInt(selectedBoothNumber, 10)))
            : allVillages;

        return source.map(v => ({
            value: v.village,
            label: v.village,
            subLabel: `${(v.boothNumbers || []).length} बूथ | ~${v.voterCount || 0} मतदाता`,
            badge: `${(v.boothNumbers || []).length} बूथ`
        }));
    }, [allVillages, selectedBoothNumber]);

    // ✏️ Edit Booth Handlers
    const openEditBooth = (b: any) => {
        setEditingBooth(b);
        setBoothFormData({
            number: b.number.toString(),
            nameHi: b.nameHi || b.name || ''
        });
    };

    const handleSaveBooth = async () => {
        if (!editingBooth) return;
        const num = parseInt(boothFormData.number, 10);
        if (isNaN(num) || num <= 0) {
            showToast('error', 'कृपया मान्य बूथ संख्या दर्ज करें');
            return;
        }
        if (!boothFormData.nameHi.trim()) {
            showToast('error', 'कृपया बूथ का नाम दर्ज करें');
            return;
        }

        setSavingBooth(true);
        try {
            const res = await updateBoothDetails(assemblyId, editingBooth.id, {
                number: num,
                nameHi: boothFormData.nameHi.trim()
            });

            if (res.success) {
                showToast('success', 'बूथ विवरण सफलतापूर्वक अपडेट किया गया!');
                setEditingBooth(null);
                loadData();
            } else {
                showToast('error', res.error || 'अपडेट विफल रहा');
            }
        } catch (e: any) {
            showToast('error', e.message || 'त्रुटि हुई');
        } finally {
            setSavingBooth(false);
        }
    };

    // 🏷️ Edit Village Handlers
    const openEditVillage = (villageName: string, boothNumber?: number) => {
        setEditingVillage({
            oldName: villageName,
            boothNumber,
            scope: boothNumber ? 'booth' : 'assembly'
        });
        setNewVillageName(villageName);
    };

    const handleSaveVillage = async (forceMerge = false) => {
        if (!editingVillage) return;
        const cleanNew = newVillageName.trim();
        if (!cleanNew) {
            showToast('error', 'गांव/वार्ड का नया नाम खाली नहीं हो सकता');
            return;
        }

        setSavingVillage(true);
        try {
            const res = await renameVillageWard(
                assemblyId,
                editingVillage.oldName,
                cleanNew,
                {
                    boothNumber: editingVillage.scope === 'booth' ? editingVillage.boothNumber : undefined,
                    forceMerge
                }
            );

            if (res.requiresMergeConfirmation) {
                setMergeAlert({
                    isOpen: true,
                    message: res.message || '',
                    oldName: editingVillage.oldName,
                    newName: cleanNew,
                    boothNumber: editingVillage.scope === 'booth' ? editingVillage.boothNumber : undefined,
                    existingCount: res.existingCount || 0
                });
                return;
            }

            if (res.success) {
                showToast('success', res.message || 'गांव/वार्ड का नाम अपडेट हो गया!');
                setEditingVillage(null);
                setMergeAlert(null);
                loadData();
            } else {
                showToast('error', res.error || 'नाम अपडेट नहीं हो सका');
            }
        } catch (e: any) {
            showToast('error', e.message || 'त्रुटि हुई');
        } finally {
            setSavingVillage(false);
        }
    };

    const confirmMerge = () => {
        if (!mergeAlert) return;
        setMergeAlert(null);
        handleSaveVillage(true);
    };

    // Total voter count calculation
    const totalVoterCount = useMemo(() => {
        if (assembly?.totalVoters) return assembly.totalVoters;
        return booths.reduce((sum, b) => sum + (b.totalVoters || 0), 0);
    }, [assembly, booths]);

    const isFilterActive = Boolean(selectedBoothNumber || selectedBoothName || selectedVillage || searchQuery || excelFilter !== 'all');

    // Progressive / Lazy loading slice
    const visibleBooths = useMemo(() => {
        return filteredBooths.slice(0, visibleCount);
    }, [filteredBooths, visibleCount]);

    const visibleVillages = useMemo(() => {
        return filteredVillages.slice(0, visibleCount);
    }, [filteredVillages, visibleCount]);

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(180deg, #F8FAFC 0%, #EEF2F6 100%)',
            padding: '24px',
            fontFamily: "'Inter', 'Roboto', 'Noto Sans Devanagari', sans-serif"
        }}>
            {/* 🍞 Toast Notification */}
            {toast && (
                <div style={{
                    position: 'fixed',
                    top: '24px',
                    right: '24px',
                    zIndex: 99999,
                    background: toast.type === 'success' ? '#059669' : '#DC2626',
                    color: '#FFFFFF',
                    padding: '12px 20px',
                    borderRadius: '12px',
                    fontWeight: '700',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
                    animation: 'fadeIn 0.2s ease-out'
                }}>
                    {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
                    <span>{toast.message}</span>
                </div>
            )}

            {/* 🔝 RICH GRADIENT HEADER & STATS BAR */}
            <div style={{
                background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
                borderRadius: '20px',
                padding: '22px 28px',
                marginBottom: '20px',
                boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.25)',
                color: '#FFFFFF'
            }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '16px'
                }}>
                    {/* Left Title Area */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <button
                            onClick={() => router.push('/admin/assemblies')}
                            style={{
                                background: 'rgba(255, 255, 255, 0.12)',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                borderRadius: '12px',
                                padding: '10px 14px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                color: '#FFFFFF',
                                fontWeight: '700',
                                fontSize: '13px',
                                backdropFilter: 'blur(6px)',
                                transition: 'all 0.15s'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.22)'}
                            onMouseOut={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)'}
                        >
                            <ArrowLeft size={16} />
                            <span>वापस</span>
                        </button>

                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <span style={{
                                    background: 'linear-gradient(135deg, #3B82F6 0%, #1D4ED8 100%)',
                                    color: '#FFFFFF',
                                    padding: '3px 10px',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: '800',
                                    letterSpacing: '0.5px',
                                    boxShadow: '0 2px 6px rgba(59, 130, 246, 0.4)'
                                }}>
                                    AC {assembly?.number || assemblyId}
                                </span>
                                <h1 style={{
                                    fontSize: '24px',
                                    fontWeight: '900',
                                    color: '#FFFFFF',
                                    margin: 0,
                                    letterSpacing: '-0.3px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px'
                                }}>
                                    <span>{assembly ? (assembly.nameHindi || assembly.name) : 'विधानसभा'}</span>
                                    <span style={{ fontSize: '18px', fontWeight: '600', color: '#94A3B8' }}>— बूथ व गांव/वार्ड प्रबंधन</span>
                                </h1>
                            </div>
                            <p style={{
                                fontSize: '13px',
                                color: '#94A3B8',
                                fontWeight: '600',
                                marginTop: '5px',
                                marginBottom: 0,
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px'
                            }}>
                                <span>📍 जिला: <strong style={{ color: '#F1F5F9' }}>{assembly?.district || '-'}</strong></span>
                                <span>•</span>
                                <span>🏛️ राज्य: <strong style={{ color: '#F1F5F9' }}>{assembly?.state || 'उत्तर प्रदेश'}</strong></span>
                            </p>
                        </div>
                    </div>

                    {/* Stats Badges + Refresh */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        {/* Booths Stat */}
                        <div style={{
                            background: 'rgba(59, 130, 246, 0.18)',
                            border: '1px solid rgba(59, 130, 246, 0.35)',
                            borderRadius: '14px',
                            padding: '8px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            <Building2 size={22} color="#60A5FA" />
                            <div>
                                <div style={{ fontSize: '11px', fontWeight: '700', color: '#93C5FD' }}>कुल बूथ</div>
                                <div style={{ fontSize: '18px', fontWeight: '900', color: '#FFFFFF' }}>
                                    {loading ? '...' : booths.length.toLocaleString('hi-IN')}
                                </div>
                            </div>
                        </div>

                        {/* Villages Stat */}
                        <div style={{
                            background: 'rgba(168, 85, 247, 0.18)',
                            border: '1px solid rgba(168, 85, 247, 0.35)',
                            borderRadius: '14px',
                            padding: '8px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            <Home size={22} color="#C084FC" />
                            <div>
                                <div style={{ fontSize: '11px', fontWeight: '700', color: '#E9D5FF' }}>यूनिक गांव/वार्ड</div>
                                <div style={{ fontSize: '18px', fontWeight: '900', color: '#FFFFFF' }}>
                                    {loading ? '...' : allVillages.length.toLocaleString('hi-IN')}
                                </div>
                            </div>
                        </div>

                        {/* Voters Stat */}
                        <div style={{
                            background: 'rgba(16, 185, 129, 0.18)',
                            border: '1px solid rgba(16, 185, 129, 0.35)',
                            borderRadius: '14px',
                            padding: '8px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px'
                        }}>
                            <Users size={22} color="#34D399" />
                            <div>
                                <div style={{ fontSize: '11px', fontWeight: '700', color: '#A7F3D0' }}>कुल मतदाता</div>
                                <div style={{ fontSize: '18px', fontWeight: '900', color: '#FFFFFF' }}>
                                    {loading ? '...' : totalVoterCount.toLocaleString('hi-IN')}
                                </div>
                            </div>
                        </div>

                        {/* Refresh Button */}
                        <button
                            onClick={() => { loadData(false); }}
                            disabled={loading}
                            title="डेटा रीलोड करें"
                            style={{
                                background: 'rgba(255, 255, 255, 0.15)',
                                border: '1px solid rgba(255, 255, 255, 0.25)',
                                borderRadius: '12px',
                                padding: '11px 14px',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '13px',
                                fontWeight: '700',
                                color: '#FFFFFF'
                            }}
                        >
                            <RotateCcw size={15} />
                            <span>रिफ्रेश</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 🎯 SMART INTERLINKED FILTER CARD WITH IN-DROPDOWN SEARCH */}
            <div style={{
                background: '#FFFFFF',
                borderRadius: '20px',
                border: '1.5px solid #E2E8F0',
                padding: '22px 24px',
                marginBottom: '22px',
                boxShadow: '0 8px 20px -3px rgba(0, 0, 0, 0.05)'
            }}>
                <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '18px',
                    flexWrap: 'wrap',
                    gap: '12px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                            color: '#FFFFFF',
                            padding: '8px',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center'
                        }}>
                            <Filter size={18} />
                        </div>
                        <div>
                            <div style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A' }}>
                                स्मार्ट सर्च व इंटरलिंक्ड फिल्टर्स (Searchable Filters)
                            </div>
                            <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0 0', fontWeight: '600' }}>
                                किसी भी ड्रॉपडाउन में क्लिक करके नाम/नंबर टाइप करें • चयन करने पर संबंधित डेटा अपने आप सामने आ जाएगा।
                            </p>
                        </div>
                    </div>

                    {isFilterActive && (
                        <button
                            onClick={resetFilters}
                            style={{
                                background: '#FEE2E2',
                                color: '#DC2626',
                                border: '1px solid #FCA5A5',
                                borderRadius: '10px',
                                padding: '8px 16px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                transition: 'all 0.15s'
                            }}
                            onMouseOver={e => e.currentTarget.style.background = '#FECACA'}
                            onMouseOut={e => e.currentTarget.style.background = '#FEE2E2'}
                        >
                            <X size={14} />
                            <span>सभी फ़िल्टर हटाएं (Reset)</span>
                        </button>
                    )}
                </div>

                {/* 3 Searchable Select Filters in a Row */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '16px',
                    marginBottom: '16px'
                }}>
                    {/* 1. Booth Number Searchable Select */}
                    <SearchableSelect
                        title="1. बूथ नंबर चुनें या सर्च करें:"
                        placeholder={`-- सभी बूथ (${boothNumberOptions.length}) --`}
                        value={selectedBoothNumber}
                        options={boothNumberOptions}
                        onChange={handleBoothNumberChange}
                        icon={<Hash size={14} color="#2563EB" />}
                        accentColor="#2563EB"
                    />

                    {/* 2. Booth Name Searchable Select */}
                    <SearchableSelect
                        title="2. बूथ का नाम (स्कूल / भवन):"
                        placeholder={`-- सभी बूथ स्टेशन (${boothNameOptions.length}) --`}
                        value={selectedBoothName}
                        options={boothNameOptions}
                        onChange={handleBoothNameChange}
                        icon={<School size={14} color="#059669" />}
                        accentColor="#059669"
                    />

                    {/* 3. Village / Ward Searchable Select */}
                    <SearchableSelect
                        title="3. गांव / वार्ड / मोहल्ला चुनें:"
                        placeholder={`-- सभी गांव/वार्ड (${villageOptions.length}) --`}
                        value={selectedVillage}
                        options={villageOptions}
                        onChange={handleVillageChange}
                        icon={<Home size={14} color="#7C3AED" />}
                        accentColor="#7C3AED"
                    />
                </div>

                {/* Global Quick Search Input */}
                <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: '14px', top: '13px', color: '#64748B' }} />
                    <input
                        type="text"
                        placeholder="⚡ त्वरित खोज (Quick Search): किसी भी बूथ संख्या, स्कूल या गांव का नाम यहां टाइप करें..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '11px 16px 11px 40px',
                            borderRadius: '12px',
                            border: '1.5px solid #CBD5E1',
                            fontSize: '13px',
                            color: '#0F172A',
                            background: '#F8FAFC',
                            fontWeight: '700',
                            outline: 'none',
                            transition: 'border 0.2s'
                        }}
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            style={{
                                position: 'absolute',
                                right: '12px',
                                top: '11px',
                                background: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#94A3B8'
                            }}
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>
            </div>

            {/* 🔀 VIEW TOGGLE & FILTER STATUS BAR */}
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '14px',
                marginBottom: '18px'
            }}>
                {/* Left Controls: View Mode + Excel Status Filter */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {/* View Mode Segmented Switch */}
                    <div style={{
                        background: '#E2E8F0',
                        borderRadius: '12px',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                    }}>
                        <button
                            onClick={() => setViewMode('booths')}
                            style={{
                                background: viewMode === 'booths' ? '#FFFFFF' : 'transparent',
                                color: viewMode === 'booths' ? '#1E293B' : '#64748B',
                                border: 'none',
                                borderRadius: '9px',
                                padding: '8px 18px',
                                fontSize: '13px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '7px',
                                boxShadow: viewMode === 'booths' ? '0 2px 5px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s'
                            }}
                        >
                            <Building2 size={16} color={viewMode === 'booths' ? '#2563EB' : '#64748B'} />
                            <span>बूथ-वार दृश्य ({filteredBooths.length})</span>
                        </button>

                        <button
                            onClick={() => setViewMode('villages')}
                            style={{
                                background: viewMode === 'villages' ? '#FFFFFF' : 'transparent',
                                color: viewMode === 'villages' ? '#1E293B' : '#64748B',
                                border: 'none',
                                borderRadius: '9px',
                                padding: '8px 18px',
                                fontSize: '13px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '7px',
                                boxShadow: viewMode === 'villages' ? '0 2px 5px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s'
                            }}
                        >
                            <Home size={16} color={viewMode === 'villages' ? '#7C3AED' : '#64748B'} />
                            <span>गांव/वार्ड-वार दृश्य ({filteredVillages.length})</span>
                        </button>
                    </div>

                    {/* 📄 Excel Upload Status Filter Tabs */}
                    <div style={{
                        background: '#F1F5F9',
                        border: '1.5px solid #E2E8F0',
                        borderRadius: '12px',
                        padding: '3px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                    }}>
                        <button
                            onClick={() => setExcelFilter('all')}
                            style={{
                                background: excelFilter === 'all' ? '#FFFFFF' : 'transparent',
                                color: excelFilter === 'all' ? '#0F172A' : '#64748B',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '7px 12px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                boxShadow: excelFilter === 'all' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s'
                            }}
                        >
                            सभी ({booths.length})
                        </button>

                        <button
                            onClick={() => setExcelFilter('marked')}
                            style={{
                                background: excelFilter === 'marked' ? '#DC2626' : 'transparent',
                                color: excelFilter === 'marked' ? '#FFFFFF' : '#B91C1C',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '7px 12px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                boxShadow: excelFilter === 'marked' ? '0 2px 6px rgba(220, 38, 38, 0.3)' : 'none',
                                transition: 'all 0.15s'
                            }}
                        >
                            <FileSpreadsheet size={13} />
                            <span>मार्क किए गए ({markedBoothsCount})</span>
                        </button>

                        <button
                            onClick={() => setExcelFilter('unmarked')}
                            style={{
                                background: excelFilter === 'unmarked' ? '#FFFFFF' : 'transparent',
                                color: excelFilter === 'unmarked' ? '#0F172A' : '#64748B',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '7px 12px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                boxShadow: excelFilter === 'unmarked' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s'
                            }}
                        >
                            अनमार्क्ड ({booths.length - markedBoothsCount})
                        </button>
                    </div>
                </div>

                {/* Filter tags info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {excelFilter === 'marked' && (
                        <div style={{
                            background: '#FEF2F2',
                            border: '1.5px solid #FECACA',
                            borderRadius: '10px',
                            padding: '5px 12px',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#DC2626',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <FileSpreadsheet size={13} />
                            <span>फ़िल्टर: केवल मार्क किए गए बूथ ({markedBoothsCount})</span>
                            <button
                                onClick={() => setExcelFilter('all')}
                                style={{ background: 'transparent', border: 'none', color: '#DC2626', cursor: 'pointer', display: 'flex' }}
                            >
                                <X size={13} />
                            </button>
                        </div>
                    )}

                    {selectedVillage && (
                        <div style={{
                            background: '#F3E8FF',
                            border: '1.5px solid #D8B4FE',
                            borderRadius: '10px',
                            padding: '5px 12px',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#7E22CE',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <Home size={13} />
                            <span>चयनित गांव: {selectedVillage}</span>
                            <button
                                onClick={() => setSelectedVillage('')}
                                style={{ background: 'transparent', border: 'none', color: '#7E22CE', cursor: 'pointer', display: 'flex' }}
                            >
                                <X size={13} />
                            </button>
                        </div>
                    )}

                    {selectedBoothNumber && (
                        <div style={{
                            background: '#EFF6FF',
                            border: '1.5px solid #BFDBFE',
                            borderRadius: '10px',
                            padding: '5px 12px',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#1D4ED8',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}>
                            <Hash size={13} />
                            <span>चयनित बूथ: #{selectedBoothNumber}</span>
                            <button
                                onClick={() => setSelectedBoothNumber('')}
                                style={{ background: 'transparent', border: 'none', color: '#1D4ED8', cursor: 'pointer', display: 'flex' }}
                            >
                                <X size={13} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* ⏳ LOADING SPINNER */}
            {loading && (
                <div style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    border: '1.5px solid #E2E8F0',
                    padding: '70px 20px',
                    textAlign: 'center',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                }}>
                    <Loader2 size={40} color="#2563EB" style={{ margin: '0 auto 16px auto', animation: 'spin 1s linear infinite' }} />
                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                        डेटा लोड हो रहा है...
                    </h3>
                    <p style={{ fontSize: '13px', color: '#64748B', marginTop: '6px' }}>
                        कृपया एक क्षण प्रतीक्षा करें
                    </p>
                </div>
            )}

            {/* 🛑 EMPTY STATE */}
            {!loading && ((viewMode === 'booths' && filteredBooths.length === 0) || (viewMode === 'villages' && filteredVillages.length === 0)) && (
                <div style={{
                    background: '#FFFFFF',
                    borderRadius: '20px',
                    border: '1.5px solid #E2E8F0',
                    padding: '70px 20px',
                    textAlign: 'center',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
                }}>
                    <Building2 size={44} color="#94A3B8" style={{ margin: '0 auto 12px auto' }} />
                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', margin: 0 }}>
                        कोई परिणाम नहीं मिला
                    </h3>
                    <p style={{ fontSize: '13px', color: '#64748B', marginTop: '6px' }}>
                        चुने गए फ़िल्टर या खोज के अनुसार कोई बूथ या गांव नहीं है।
                    </p>
                    <button
                        onClick={resetFilters}
                        style={{
                            marginTop: '14px',
                            background: '#2563EB',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '10px',
                            padding: '9px 20px',
                            fontSize: '13px',
                            fontWeight: '800',
                            cursor: 'pointer'
                        }}
                    >
                        फ़िल्टर रीसेट करें
                    </button>
                </div>
            )}

            {/* ========================================================================= */}
            {/* 🏘️ VIEW 1: VILLAGE-CENTRIC VIEW (गांव के हिसाब से - गांव हाईलाइटेड + नीचे बूथ) */}
            {/* ========================================================================= */}
            {!loading && viewMode === 'villages' && filteredVillages.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {visibleVillages.map(v => (
                        <div
                            key={v.village}
                            style={{
                                background: '#FFFFFF',
                                borderRadius: '20px',
                                border: '2px solid #E2E8F0',
                                padding: '24px',
                                boxShadow: '0 4px 15px -2px rgba(0, 0, 0, 0.06)',
                                position: 'relative',
                                overflow: 'hidden'
                            }}
                        >
                            {/* Color Accent Top Bar */}
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                height: '4px',
                                background: 'linear-gradient(90deg, #7C3AED 0%, #3B82F6 100%)'
                            }} />

                            {/* Village Main Header: Name, Voters, Booth Count, Edit Village Button */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '14px',
                                marginBottom: '18px',
                                paddingBottom: '16px',
                                borderBottom: '1.5px solid #F1F5F9'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                                    <div style={{
                                        background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                                        color: '#FFFFFF',
                                        borderRadius: '14px',
                                        padding: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        boxShadow: '0 4px 10px rgba(124, 58, 237, 0.3)'
                                    }}>
                                        <Home size={24} />
                                    </div>

                                    <div>
                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                            गांव / वार्ड / मोहल्ला
                                        </div>
                                        <div style={{
                                            fontSize: '22px',
                                            fontWeight: '900',
                                            color: '#0F172A',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '10px'
                                        }}>
                                            <span>{v.village}</span>
                                            {/* Edit Village Name Button */}
                                            <button
                                                onClick={() => openEditVillage(v.village)}
                                                title={`'${v.village}' का नाम बदलें`}
                                                style={{
                                                    background: '#F3E8FF',
                                                    color: '#7C3AED',
                                                    border: '1.5px solid #D8B4FE',
                                                    borderRadius: '8px',
                                                    padding: '4px 8px',
                                                    cursor: 'pointer',
                                                    fontSize: '12px',
                                                    fontWeight: '800',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '5px'
                                                }}
                                                onMouseOver={e => e.currentTarget.style.background = '#E9D5FF'}
                                                onMouseOut={e => e.currentTarget.style.background = '#F3E8FF'}
                                            >
                                                <Edit2 size={13} />
                                                <span>नाम बदलें</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Right Stats for Village */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                    <span style={{
                                        background: '#ECFDF5',
                                        color: '#059669',
                                        border: '1.5px solid #A7F3D0',
                                        borderRadius: '10px',
                                        padding: '6px 14px',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}>
                                        <Users size={16} />
                                        <span>कुल ~{v.voterCount || 0} मतदाता</span>
                                    </span>

                                    <span style={{
                                        background: '#EFF6FF',
                                        color: '#2563EB',
                                        border: '1.5px solid #BFDBFE',
                                        borderRadius: '10px',
                                        padding: '6px 14px',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}>
                                        <Building2 size={16} />
                                        <span>{v.connectedBooths ? v.connectedBooths.length : v.boothNumbers?.length || 0} बूथों में फैला</span>
                                    </span>
                                </div>
                            </div>

                            {/* Section: List of Connected Booths in this Village */}
                            <div>
                                <div style={{
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    color: '#475569',
                                    marginBottom: '12px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}>
                                    <Building2 size={15} color="#2563EB" />
                                    <span>इस गांव/वार्ड से जुड़े सभी बूथ (Booths in this Village):</span>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                                    gap: '12px'
                                }}>
                                    {(v.connectedBooths || []).map((b: any) => (
                                        <div
                                            key={b.id}
                                            style={{
                                                background: '#F8FAFC',
                                                borderRadius: '14px',
                                                border: '1.5px solid #E2E8F0',
                                                padding: '14px 16px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                justifyContent: 'space-between',
                                                gap: '10px',
                                                transition: 'all 0.15s'
                                            }}
                                            onMouseOver={e => e.currentTarget.style.borderColor = '#CBD5E1'}
                                            onMouseOut={e => e.currentTarget.style.borderColor = '#E2E8F0'}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <span style={{
                                                        background: '#0F172A',
                                                        color: '#FFFFFF',
                                                        borderRadius: '8px',
                                                        padding: '3px 9px',
                                                        fontSize: '12px',
                                                        fontWeight: '800'
                                                    }}>
                                                        बूथ #{b.number}
                                                    </span>
                                                    <span style={{
                                                        background: '#ECFDF5',
                                                        color: '#059669',
                                                        border: '1px solid #A7F3D0',
                                                        borderRadius: '8px',
                                                        padding: '3px 8px',
                                                        fontSize: '11px',
                                                        fontWeight: '700'
                                                    }}>
                                                        👥 {b.totalVoters || 0} मतदाता
                                                    </span>
                                                </div>

                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    {b.needsExcelUpload && (
                                                        <span style={{
                                                            background: '#FEF2F2',
                                                            color: '#DC2626',
                                                            border: '1px solid #FECACA',
                                                            borderRadius: '6px',
                                                            padding: '2px 7px',
                                                            fontSize: '10px',
                                                            fontWeight: '800',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '3px'
                                                        }}>
                                                            <FileSpreadsheet size={11} />
                                                            <span>एक्सेल पेंडिंग</span>
                                                        </span>
                                                    )}
                                                    <button
                                                        onClick={() => openEditBooth(b)}
                                                        title="बूथ नंबर या नाम बदलें"
                                                        style={{
                                                            background: '#FFFFFF',
                                                            color: '#2563EB',
                                                            border: '1px solid #CBD5E1',
                                                            borderRadius: '8px',
                                                            padding: '4px 8px',
                                                            fontSize: '11px',
                                                            fontWeight: '800',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '4px'
                                                        }}
                                                    >
                                                        <Edit2 size={11} />
                                                        <span>एडिट</span>
                                                    </button>
                                                </div>
                                            </div>

                                            <div style={{ fontSize: '14px', fontWeight: '800', color: '#1E293B', lineHeight: 1.35 }}>
                                                {b.nameHi || b.name}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    ))}

                    {/* Lazy Load Trigger for Villages */}
                    {visibleVillages.length < filteredVillages.length && (
                        <div style={{ textAlign: 'center', padding: '16px' }}>
                            <button
                                onClick={() => setVisibleCount(prev => prev + 24)}
                                style={{
                                    background: '#FFFFFF',
                                    color: '#7C3AED',
                                    border: '2px solid #D8B4FE',
                                    borderRadius: '12px',
                                    padding: '12px 28px',
                                    fontSize: '14px',
                                    fontWeight: '800',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
                                }}
                            >
                                <span>और गांव/वार्ड दिखाएं ({filteredVillages.length - visibleVillages.length} बाकी)</span>
                                <ChevronDown size={16} />
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* ========================================================================= */}
            {/* 🏢 VIEW 2: BOOTH-CENTRIC VIEW (बूथ के हिसाब से - बूथ कार्ड + अंदर गांव) */}
            {/* ========================================================================= */}
            {!loading && viewMode === 'booths' && filteredBooths.length > 0 && (
                <div>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
                        gap: '18px'
                    }}>
                        {visibleBooths.map(booth => (
                            <div
                                key={booth.id}
                                style={{
                                    background: '#FFFFFF',
                                    borderRadius: '18px',
                                    border: booth.needsExcelUpload ? '2px solid #F87171' : '2px solid #E2E8F0',
                                    padding: '20px',
                                    boxShadow: booth.needsExcelUpload ? '0 4px 14px -2px rgba(239, 68, 68, 0.12)' : '0 4px 10px -2px rgba(0, 0, 0, 0.04)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    transition: 'all 0.15s ease-in-out',
                                    position: 'relative'
                                }}
                                onMouseOver={e => e.currentTarget.style.borderColor = booth.needsExcelUpload ? '#EF4444' : '#BFDBFE'}
                                onMouseOut={e => e.currentTarget.style.borderColor = booth.needsExcelUpload ? '#F87171' : '#E2E8F0'}
                            >
                                {/* Card Header */}
                                <div>
                                    {/* ⚠️ Flagged Banner if marked for Excel upload */}
                                    {booth.needsExcelUpload && (
                                        <div style={{
                                            background: 'linear-gradient(90deg, #FEF2F2 0%, #FFF1F2 100%)',
                                            borderBottom: '1.5px solid #FECACA',
                                            margin: '-20px -20px 14px -20px',
                                            padding: '8px 16px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            fontSize: '11px',
                                            fontWeight: '800',
                                            color: '#DC2626',
                                            borderTopLeftRadius: '16px',
                                            borderTopRightRadius: '16px'
                                        }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <FileSpreadsheet size={14} color="#DC2626" />
                                                <span>⚠️ एक्सेल अपलोड पेंडिंग (मार्क किया गया)</span>
                                            </span>
                                            <button
                                                onClick={() => handleToggleExcelUpload(booth.number, true)}
                                                disabled={togglingBoothNumber === booth.number}
                                                title="एक्सेल अपलोड का मार्क हटाएं"
                                                style={{
                                                    background: '#FFFFFF',
                                                    border: '1px solid #FCA5A5',
                                                    color: '#DC2626',
                                                    borderRadius: '6px',
                                                    padding: '2px 8px',
                                                    fontSize: '10px',
                                                    fontWeight: '800',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                ✕ अनमार्क करें
                                            </button>
                                        </div>
                                    )}

                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: '12px'
                                    }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{
                                                background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
                                                color: '#FFFFFF',
                                                borderRadius: '10px',
                                                padding: '5px 12px',
                                                fontSize: '13px',
                                                fontWeight: '900',
                                                letterSpacing: '0.4px',
                                                boxShadow: '0 2px 5px rgba(0,0,0,0.15)'
                                            }}>
                                                बूथ #{booth.number}
                                            </span>
                                            <span style={{
                                                background: '#ECFDF5',
                                                color: '#059669',
                                                border: '1.5px solid #A7F3D0',
                                                borderRadius: '10px',
                                                padding: '4px 10px',
                                                fontSize: '12px',
                                                fontWeight: '800',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px'
                                            }}>
                                                <Users size={13} />
                                                <span>{booth.totalVoters || 0}</span>
                                            </span>
                                        </div>

                                        {/* Action Buttons: Mark/Unmark Excel + Edit Booth */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            {/* Mark to upload Excel button (if not already marked) */}
                                            {!booth.needsExcelUpload && (
                                                <button
                                                    onClick={() => handleToggleExcelUpload(booth.number, false)}
                                                    disabled={togglingBoothNumber === booth.number}
                                                    title="इस बूथ को एक्सेल री-अपलोड के लिए मार्क करें"
                                                    style={{
                                                        background: '#F8FAFC',
                                                        color: '#475569',
                                                        border: '1.5px dashed #CBD5E1',
                                                        borderRadius: '10px',
                                                        padding: '6px 10px',
                                                        fontSize: '11px',
                                                        fontWeight: '800',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '5px',
                                                        transition: 'all 0.15s'
                                                    }}
                                                    onMouseOver={e => {
                                                        e.currentTarget.style.background = '#FEF2F2';
                                                        e.currentTarget.style.borderColor = '#F87171';
                                                        e.currentTarget.style.color = '#DC2626';
                                                    }}
                                                    onMouseOut={e => {
                                                        e.currentTarget.style.background = '#F8FAFC';
                                                        e.currentTarget.style.borderColor = '#CBD5E1';
                                                        e.currentTarget.style.color = '#475569';
                                                    }}
                                                >
                                                    <FileSpreadsheet size={13} />
                                                    <span>मार्क एक्सेल</span>
                                                </button>
                                            )}

                                            {/* Edit Booth Button */}
                                            <button
                                                onClick={() => openEditBooth(booth)}
                                                title="बूथ नंबर या नाम बदलें"
                                                style={{
                                                    background: '#EFF6FF',
                                                    color: '#2563EB',
                                                    border: '1.5px solid #BFDBFE',
                                                    borderRadius: '10px',
                                                    padding: '6px 12px',
                                                    fontSize: '12px',
                                                    fontWeight: '800',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px'
                                                }}
                                                onMouseOver={e => e.currentTarget.style.background = '#DBEAFE'}
                                                onMouseOut={e => e.currentTarget.style.background = '#EFF6FF'}
                                            >
                                                <Edit2 size={13} />
                                                <span>एडिट</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Station / Building Name */}
                                    <div style={{
                                        fontSize: '15px',
                                        fontWeight: '800',
                                        color: '#0F172A',
                                        lineHeight: 1.4,
                                        marginBottom: '16px',
                                        minHeight: '42px'
                                    }}>
                                        {booth.nameHi || booth.name || 'बूथ स्टेशन नाम उपलब्ध नहीं'}
                                    </div>
                                </div>

                                {/* Card Footer: Villages / Wards Chips with individual edit buttons */}
                                <div style={{
                                    borderTop: '1.5px dashed #E2E8F0',
                                    paddingTop: '14px',
                                    marginTop: '4px'
                                }}>
                                    <div style={{
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        color: '#64748B',
                                        marginBottom: '10px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}>
                                        <MapPin size={14} color="#7C3AED" />
                                        <span>गांव / वार्ड / अनुभाग ({(booth.villages || []).length}):</span>
                                    </div>

                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                        {(booth.villages || []).map((vObj: any, idx: number) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    background: '#F8FAFC',
                                                    border: '1.5px solid #CBD5E1',
                                                    borderRadius: '10px',
                                                    padding: '6px 10px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '8px'
                                                }}
                                            >
                                                <div>
                                                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>
                                                        {vObj.village}
                                                    </div>
                                                    {vObj.voterCount > 0 && (
                                                        <div style={{ fontSize: '10px', fontWeight: '700', color: '#64748B' }}>
                                                            ~{vObj.voterCount} मतदाता
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Edit Village Pencil Button */}
                                                <button
                                                    onClick={() => openEditVillage(vObj.village, booth.number)}
                                                    title={`'${vObj.village}' का नाम बदलें`}
                                                    style={{
                                                        background: '#FFFFFF',
                                                        border: '1px solid #CBD5E1',
                                                        borderRadius: '6px',
                                                        padding: '4px',
                                                        cursor: 'pointer',
                                                        color: '#7C3AED',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}
                                                    onMouseOver={e => e.currentTarget.style.background = '#F3E8FF'}
                                                    onMouseOut={e => e.currentTarget.style.background = '#FFFFFF'}
                                                >
                                                    <Edit2 size={12} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Lazy Load Trigger for Booths */}
                    {visibleBooths.length < filteredBooths.length && (
                        <div style={{ textAlign: 'center', padding: '24px 16px' }}>
                            <button
                                onClick={() => setVisibleCount(prev => prev + 24)}
                                style={{
                                    background: '#FFFFFF',
                                    color: '#2563EB',
                                    border: '2px solid #BFDBFE',
                                    borderRadius: '12px',
                                    padding: '12px 28px',
                                    fontSize: '14px',
                                    fontWeight: '800',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
                                }}
                            >
                                <span>और बूथ दिखाएं ({filteredBooths.length - visibleBooths.length} बाकी)</span>
                                <ChevronDown size={16} />
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* ✏️ MODAL 1: EDIT BOOTH (Number & Name) */}
            {editingBooth && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.7)',
                    backdropFilter: 'blur(5px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '22px',
                        width: '100%',
                        maxWidth: '520px',
                        padding: '26px',
                        boxShadow: '0 25px 35px -5px rgba(0, 0, 0, 0.25)'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '18px',
                            borderBottom: '1.5px solid #F1F5F9',
                            paddingBottom: '14px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ background: '#EFF6FF', color: '#2563EB', padding: '8px', borderRadius: '10px' }}>
                                    <Building2 size={20} />
                                </div>
                                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                    बूथ विवरण संपादित करें
                                </h3>
                            </div>
                            <button
                                onClick={() => setEditingBooth(null)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                1. बूथ नंबर (संख्या) <span style={{ color: 'red' }}>*</span>
                            </label>
                            <input
                                type="number"
                                value={boothFormData.number}
                                onChange={e => setBoothFormData({ ...boothFormData, number: e.target.value })}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #CBD5E1',
                                    fontSize: '14px',
                                    fontWeight: '800',
                                    outline: 'none'
                                }}
                            />
                            <span style={{ fontSize: '11px', color: '#64748B', marginTop: '4px', display: 'block' }}>
                                यदि बूथ नंबर बदला जाएगा तो संबंधित सभी मतदाताओं का बूथ नंबर स्वतः अपडेट हो जाएगा।
                            </span>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                2. बूथ स्टेशन का नाम (हिन्दी) <span style={{ color: 'red' }}>*</span>
                            </label>
                            <textarea
                                rows={3}
                                value={boothFormData.nameHi}
                                onChange={e => setBoothFormData({ ...boothFormData, nameHi: e.target.value })}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #CBD5E1',
                                    fontSize: '14px',
                                    fontWeight: '800',
                                    outline: 'none',
                                    resize: 'vertical'
                                }}
                            />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button
                                onClick={() => setEditingBooth(null)}
                                style={{
                                    background: '#F1F5F9',
                                    color: '#475569',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '11px 20px',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                रद्द करें
                            </button>
                            <button
                                onClick={handleSaveBooth}
                                disabled={savingBooth}
                                style={{
                                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '11px 24px',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    cursor: savingBooth ? 'not-allowed' : 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                }}
                            >
                                {savingBooth ? <Loader2 size={16} /> : <Save size={16} />}
                                <span>{savingBooth ? 'सेव हो रहा है...' : 'सुरक्षित करें'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* 🏷️ MODAL 2: EDIT VILLAGE / WARD */}
            {editingVillage && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.7)',
                    backdropFilter: 'blur(5px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '22px',
                        width: '100%',
                        maxWidth: '520px',
                        padding: '26px',
                        boxShadow: '0 25px 35px -5px rgba(0, 0, 0, 0.25)'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '18px',
                            borderBottom: '1.5px solid #F1F5F9',
                            paddingBottom: '14px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ background: '#F3E8FF', color: '#7C3AED', padding: '8px', borderRadius: '10px' }}>
                                    <Home size={20} />
                                </div>
                                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                    गांव / वार्ड का नाम बदलें
                                </h3>
                            </div>
                            <button
                                onClick={() => setEditingVillage(null)}
                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#64748B' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div style={{
                            background: '#F8FAFC',
                            border: '1.5px solid #E2E8F0',
                            borderRadius: '14px',
                            padding: '14px 18px',
                            marginBottom: '18px'
                        }}>
                            <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>वर्तमान नाम:</div>
                            <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>
                                {editingVillage.oldName}
                            </div>
                            {editingVillage.boothNumber && (
                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', marginTop: '4px' }}>
                                    चयनित बूथ: #{editingVillage.boothNumber}
                                </div>
                            )}
                        </div>

                        <div style={{ marginBottom: '18px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                नया नाम दर्ज करें <span style={{ color: 'red' }}>*</span>
                            </label>
                            <input
                                type="text"
                                value={newVillageName}
                                onChange={e => setNewVillageName(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '12px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #CBD5E1',
                                    fontSize: '14px',
                                    fontWeight: '800',
                                    outline: 'none'
                                }}
                                placeholder="जैसे: नया गांव / वार्ड का नाम"
                            />
                        </div>

                        {/* Scope Selection: This booth vs whole assembly */}
                        <div style={{ marginBottom: '24px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '8px' }}>
                                बदलाव का दायरा (Scope):
                            </label>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {editingVillage.boothNumber && (
                                    <label style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        color: '#1E293B',
                                        background: editingVillage.scope === 'booth' ? '#EFF6FF' : '#F8FAFC',
                                        border: editingVillage.scope === 'booth' ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                                        padding: '12px 16px',
                                        borderRadius: '12px'
                                    }}>
                                        <input
                                            type="radio"
                                            name="scope"
                                            checked={editingVillage.scope === 'booth'}
                                            onChange={() => setEditingVillage({ ...editingVillage, scope: 'booth' })}
                                        />
                                        <span>सिर्फ बूथ #{editingVillage.boothNumber} के लिए बदलें</span>
                                    </label>
                                )}

                                <label style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    cursor: 'pointer',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    color: '#1E293B',
                                    background: editingVillage.scope === 'assembly' ? '#F3E8FF' : '#F8FAFC',
                                    border: editingVillage.scope === 'assembly' ? '1.5px solid #7C3AED' : '1px solid #E2E8F0',
                                    padding: '12px 16px',
                                    borderRadius: '12px'
                                }}>
                                    <input
                                        type="radio"
                                        name="scope"
                                        checked={editingVillage.scope === 'assembly'}
                                        onChange={() => setEditingVillage({ ...editingVillage, scope: 'assembly' })}
                                    />
                                    <span>पूरी विधानसभा में जहां भी '{editingVillage.oldName}' है, सब जगह बदलें</span>
                                </label>
                            </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button
                                onClick={() => setEditingVillage(null)}
                                style={{
                                    background: '#F1F5F9',
                                    color: '#475569',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '11px 20px',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                रद्द करें
                            </button>
                            <button
                                onClick={() => handleSaveVillage(false)}
                                disabled={savingVillage}
                                style={{
                                    background: 'linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '11px 24px',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    cursor: savingVillage ? 'not-allowed' : 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)'
                                }}
                            >
                                {savingVillage ? <Loader2 size={16} /> : <Save size={16} />}
                                <span>{savingVillage ? 'सेव हो रहा है...' : 'सुरक्षित करें'}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ⚠️ MODAL 3: MERGE CONFIRMATION ALERT DIALOG */}
            {mergeAlert && mergeAlert.isOpen && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(5px)',
                    zIndex: 10000,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '22px',
                        width: '100%',
                        maxWidth: '500px',
                        padding: '26px',
                        boxShadow: '0 25px 35px -5px rgba(0, 0, 0, 0.3)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '18px' }}>
                            <div style={{
                                background: '#FEF3C7',
                                color: '#D97706',
                                borderRadius: '14px',
                                padding: '12px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 4px 10px rgba(217, 119, 6, 0.15)'
                            }}>
                                <AlertTriangle size={28} />
                            </div>
                            <div>
                                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#92400E', margin: 0 }}>
                                    क्या आप दोनों को मर्ज (Merge) करना चाहते हैं?
                                </h3>
                                <p style={{ fontSize: '13px', color: '#78350F', marginTop: '6px', lineHeight: 1.4 }}>
                                    नाम <strong style={{ color: '#0F172A' }}>'{mergeAlert.newName}'</strong> इस विधानसभा में पहले से मौजूद है ({mergeAlert.existingCount} मतदाता)।
                                </p>
                            </div>
                        </div>

                        <div style={{
                            background: '#FFFBEB',
                            border: '1.5px solid #FDE68A',
                            borderRadius: '14px',
                            padding: '16px',
                            marginBottom: '22px',
                            fontSize: '13px',
                            color: '#92400E',
                            lineHeight: 1.5
                        }}>
                            यदि आप कन्फर्म करते हैं, तो पुराने गांव <strong>'{mergeAlert.oldName}'</strong> के सभी मतदाता और बूथ नए गांव <strong>'{mergeAlert.newName}'</strong> में जोड़कर एक (Merge) कर दिए जाएंगे।
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                            <button
                                onClick={() => setMergeAlert(null)}
                                style={{
                                    background: '#F1F5F9',
                                    color: '#475569',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '11px 20px',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    cursor: 'pointer'
                                }}
                            >
                                रद्द करें
                            </button>
                            <button
                                onClick={confirmMerge}
                                style={{
                                    background: '#059669',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '11px 24px',
                                    fontSize: '13px',
                                    fontWeight: '900',
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.3)'
                                }}
                            >
                                हाँ, दोनों को मर्ज करें
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
