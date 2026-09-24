'use client';

import React, { useState, useEffect, useTransition, useMemo } from 'react';
import { 
    Clock, 
    User, 
    Building2, 
    Shield, 
    Search, 
    Filter, 
    Download, 
    RefreshCw, 
    Calendar, 
    ChevronLeft, 
    ChevronRight,
    Smartphone,
    Monitor,
    Globe,
    CheckCircle2,
    ArrowRight,
    FileSpreadsheet,
    Layers,
    Tag,
    AlertCircle,
    MapPin
} from 'lucide-react';
import { getDataLogs } from '@/app/actions/admin';
import { SearchableSelect } from '@/components/SearchableSelect';

interface DataLogsClientProps {
    initialData: any;
    userRole: string;
    assemblyId?: number;
}

export default function DataLogsClient({ initialData, userRole, assemblyId }: DataLogsClientProps) {
    const [logs, setLogs] = useState<any[]>(initialData?.logs || []);
    const [totalCount, setTotalCount] = useState<number>(initialData?.totalCount || 0);
    const [totalPages, setTotalPages] = useState<number>(initialData?.totalPages || 1);
    const [assemblies, setAssemblies] = useState<any[]>(initialData?.assemblies || []);
    const [isPending, startTransition] = useTransition();

    // Filters State
    const [selectedState, setSelectedState] = useState<string>('ALL');
    const [selectedDistrict, setSelectedDistrict] = useState<string>('ALL');
    const [selectedAssembly, setSelectedAssembly] = useState<string>(assemblyId ? String(assemblyId) : 'ALL');
    const [selectedRole, setSelectedRole] = useState<string>('ALL');
    const [selectedChangeType, setSelectedChangeType] = useState<string>('ALL');
    const [dateQuickFilter, setDateQuickFilter] = useState<'ALL' | 'TODAY' | 'YESTERDAY' | 'WEEK' | 'CUSTOM'>('ALL');
    const [startDate, setStartDate] = useState<string>('');
    const [endDate, setEndDate] = useState<string>('');
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [selectedLogForDiff, setSelectedLogForDiff] = useState<any | null>(null);

    // States & Districts Extraction
    const availableStates = useMemo(() => {
        const set = new Set<string>();
        assemblies.forEach((a: any) => {
            if (a.state) set.add(a.state);
        });
        if (set.size === 0) set.add('उत्तर प्रदेश');
        return Array.from(set);
    }, [assemblies]);

    const availableDistricts = useMemo(() => {
        const set = new Set<string>();
        assemblies.forEach((a: any) => {
            if (selectedState === 'ALL' || (a.state || 'उत्तर प्रदेश') === selectedState) {
                if (a.district) set.add(a.district);
            }
        });
        return Array.from(set);
    }, [assemblies, selectedState]);

    const filteredAssemblies = useMemo(() => {
        let list = assemblies;
        if (selectedState !== 'ALL') {
            list = list.filter((a: any) => (a.state || 'उत्तर प्रदेश') === selectedState);
        }
        if (selectedDistrict !== 'ALL') {
            list = list.filter((a: any) => a.district === selectedDistrict);
        }
        return list;
    }, [assemblies, selectedState, selectedDistrict]);

    // Apply quick date preset
    const handleQuickDate = (type: 'ALL' | 'TODAY' | 'YESTERDAY' | 'WEEK' | 'CUSTOM') => {
        setDateQuickFilter(type);
        const today = new Date();
        const formatDate = (d: Date) => d.toISOString().split('T')[0];

        if (type === 'ALL') {
            setStartDate('');
            setEndDate('');
        } else if (type === 'TODAY') {
            const todayStr = formatDate(today);
            setStartDate(todayStr);
            setEndDate(todayStr);
        } else if (type === 'YESTERDAY') {
            const yest = new Date(today);
            yest.setDate(yest.getDate() - 1);
            const yestStr = formatDate(yest);
            setStartDate(yestStr);
            setEndDate(yestStr);
        } else if (type === 'WEEK') {
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            setStartDate(formatDate(weekAgo));
            setEndDate(formatDate(today));
        }
        setCurrentPage(1);
    };

    const fetchFilteredLogs = (page = 1) => {
        startTransition(async () => {
            try {
                const res = await getDataLogs({
                    state: selectedState !== 'ALL' ? selectedState : undefined,
                    district: selectedDistrict !== 'ALL' ? selectedDistrict : undefined,
                    assemblyId: selectedAssembly !== 'ALL' ? Number(selectedAssembly) : undefined,
                    userRole: selectedRole !== 'ALL' ? selectedRole : undefined,
                    changeType: selectedChangeType !== 'ALL' ? selectedChangeType : undefined,
                    startDate: startDate || undefined,
                    endDate: endDate || undefined,
                    search: searchQuery || undefined,
                    page,
                    limit: 50
                });
                setLogs(res.logs || []);
                setTotalCount(res.totalCount || 0);
                setTotalPages(res.totalPages || 1);
                setCurrentPage(page);
                if (res.assemblies) setAssemblies(res.assemblies);
            } catch (err) {
                console.error("Failed to load data logs:", err);
            }
        });
    };

    useEffect(() => {
        fetchFilteredLogs(1);
    }, [selectedState, selectedDistrict, selectedAssembly, selectedRole, selectedChangeType, startDate, endDate]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        fetchFilteredLogs(1);
    };

    const getRoleBadge = (roleName?: string) => {
        const r = (roleName || '').toUpperCase();
        if (r.includes('PANNA') || r.includes('PAGE')) {
            return { label: '📄 पन्ना प्रमुख', bg: '#FFF7ED', text: '#C2410C', border: '#FFEDD5' };
        }
        if (r.includes('BOOTH') || r.includes('बूथ')) {
            return { label: '🏛️ बूथ मैनेजर', bg: '#FAF5FF', text: '#7E22CE', border: '#F3E8FF' };
        }
        if (r.includes('CANDIDATE') || r.includes('प्रत्याशी')) {
            return { label: '👑 प्रत्याशी', bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
        }
        if (r.includes('SUPERADMIN')) {
            return { label: '⚡ सुपर एडमिन', bg: '#EFF6FF', text: '#1D4ED8', border: '#DBEAFE' };
        }
        if (r.includes('ADMIN')) {
            return { label: '🛡️ एडमिन', bg: '#F1F5F9', text: '#334155', border: '#E2E8F0' };
        }
        return { label: `👷 ${roleName || 'कार्यकर्ता'}`, bg: '#F0FDF4', text: '#15803D', border: '#DCFCE7' };
    };

    const getPlatformIcon = (plat?: string) => {
        const p = (plat || '').toUpperCase();
        if (p.includes('APP') || p.includes('MOBILE') || p.includes('ANDROID')) {
            return <span title="मोबाइल ऐप" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#16A34A', fontSize: '11px', fontWeight: '700', background: '#F0FDF4', padding: '3px 7px', borderRadius: '6px' }}><Smartphone size={12} /> ऐप</span>;
        }
        if (p.includes('DESKTOP') || p.includes('WINDOWS')) {
            return <span title="डेस्कटॉप ऐप" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#2563EB', fontSize: '11px', fontWeight: '700', background: '#EFF6FF', padding: '3px 7px', borderRadius: '6px' }}><Monitor size={12} /> डेस्कटॉप</span>;
        }
        return <span title="वेब पोर्टल" style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#64748B', fontSize: '11px', fontWeight: '700', background: '#F8FAFC', padding: '3px 7px', borderRadius: '6px' }}><Globe size={12} /> वेब</span>;
    };

    const exportToCSV = () => {
        if (logs.length === 0) return;
        const headers = ["विधानसभा", "प्रत्याशी", "रोल", "नाम", "मोबाइल", "डेटा बदलाव", "माध्यम", "तारीख व समय"];
        const rows = logs.map(l => [
            l.assembly ? `${l.assembly.number} - ${l.assembly.name}` : 'N/A',
            l.candidateName || l.assembly?.candidateName || 'N/A',
            l.userRole || 'USER',
            l.userName || l.user?.name || 'अज्ञात',
            l.userMobile || l.user?.mobile || '',
            `"${(l.details || '').replace(/"/g, '""')}"`,
            l.platform || 'WEB',
            new Date(l.createdAt).toLocaleString('hi-IN')
        ]);

        const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Voteraction_DataLogs_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div style={{ paddingBottom: '40px', width: '100%' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(22px, 4vw, 26px)', fontWeight: '900', color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        📊 डेटा ऑडिट लॉग्स (Data Change Logs)
                        {isPending && <RefreshCw size={18} className="animate-spin" color="#2563EB" />}
                    </h1>
                    <p style={{ color: '#64748B', marginTop: '4px', fontSize: '13.5px', fontWeight: '600' }}>
                        किसने, कब, किस विधानसभा में क्या डेटा बदला — संपूर्ण पारदर्शी रिकॉर्ड
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                        onClick={() => fetchFilteredLogs(currentPage)}
                        disabled={isPending}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'white',
                            border: '1px solid #CBD5E1',
                            padding: '9px 15px',
                            borderRadius: '12px',
                            fontSize: '13px',
                            fontWeight: '700',
                            color: '#334155',
                            cursor: 'pointer',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                        }}
                    >
                        <RefreshCw size={14} className={isPending ? 'animate-spin' : ''} />
                        रिफ्रेश
                    </button>

                    <button
                        onClick={exportToCSV}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#16A34A',
                            border: 'none',
                            padding: '9px 16px',
                            borderRadius: '12px',
                            fontSize: '13px',
                            fontWeight: '800',
                            color: 'white',
                            cursor: 'pointer',
                            boxShadow: '0 2px 6px rgba(22, 163, 74, 0.25)'
                        }}
                    >
                        <Download size={14} />
                        एक्सेल एक्सपोर्ट (.CSV)
                    </button>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="card" style={{ padding: '18px 20px', borderRadius: '18px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', border: '1.5px solid rgba(255, 255, 255, 0.9)', marginBottom: '20px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                {/* Date Quick Presets */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid #F1F5F9' }}>
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Calendar size={14} color="#2563EB" /> तारीख:
                    </span>
                    {[
                        { id: 'ALL', label: 'सभी तारीखें' },
                        { id: 'TODAY', label: 'आज (Today)' },
                        { id: 'YESTERDAY', label: 'कल (Yesterday)' },
                        { id: 'WEEK', label: 'पिछले 7 दिन' },
                        { id: 'CUSTOM', label: 'कस्टम तारीख' }
                    ].map(p => (
                        <button
                            key={p.id}
                            onClick={() => handleQuickDate(p.id as any)}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '700',
                                border: dateQuickFilter === p.id ? '1px solid #2563EB' : '1px solid #E2E8F0',
                                background: dateQuickFilter === p.id ? '#EFF6FF' : '#F8FAFC',
                                color: dateQuickFilter === p.id ? '#2563EB' : '#475569',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            {p.label}
                        </button>
                    ))}

                    {dateQuickFilter === 'CUSTOM' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
                            <input
                                type="date"
                                value={startDate}
                                onChange={e => { setStartDate(e.target.value); setCurrentPage(1); }}
                                style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: '600' }}
                            />
                            <span style={{ fontSize: '12px', color: '#94A3B8' }}>से</span>
                            <input
                                type="date"
                                value={endDate}
                                onChange={e => { setEndDate(e.target.value); setCurrentPage(1); }}
                                style={{ padding: '5px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: '600' }}
                            />
                        </div>
                    )}
                </div>

                {/* Dropdown Filters & Search */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', alignItems: 'center' }}>
                    {/* State Filter */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>राज्य (State)</label>
                        <select
                            value={selectedState}
                            onChange={e => { setSelectedState(e.target.value); setSelectedDistrict('ALL'); setSelectedAssembly('ALL'); setCurrentPage(1); }}
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700', background: '#F8FAFC', color: '#1E293B' }}
                        >
                            <option value="ALL">सभी राज्य</option>
                            {availableStates.map(s => (
                                <option key={s} value={s}>{s}</option>
                            ))}
                        </select>
                    </div>

                    {/* District Filter */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>जिला (District)</label>
                        <select
                            value={selectedDistrict}
                            onChange={e => { setSelectedDistrict(e.target.value); setSelectedAssembly('ALL'); setCurrentPage(1); }}
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700', background: '#F8FAFC', color: '#1E293B' }}
                        >
                            <option value="ALL">सभी जिले</option>
                            {availableDistricts.map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>
                    </div>

                    {/* Assembly Filter (Searchable) */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>विधानसभा (खोजें / चुनें)</label>
                        <SearchableSelect
                            options={[
                                { label: `सभी विधानसभाएं (${filteredAssemblies.length})`, value: 'ALL' },
                                ...filteredAssemblies.map((a: any) => ({
                                    label: `${a.number} - ${a.nameHindi || a.name}${a.candidateName ? ` (${a.candidateName})` : ''}`,
                                    value: String(a.id)
                                }))
                            ]}
                            value={selectedAssembly}
                            onChange={val => { setSelectedAssembly(val); setCurrentPage(1); }}
                            placeholder="विधानसभा चुनें..."
                            searchPlaceholder="विधानसभा नंबर, नाम या प्रत्याशी खोजें..."
                            icon={<Building2 size={15} color="#2563EB" />}
                        />
                    </div>

                    {/* Role Filter */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>रोल (Role)</label>
                        <select
                            value={selectedRole}
                            onChange={e => { setSelectedRole(e.target.value); setCurrentPage(1); }}
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700', background: '#F8FAFC', color: '#1E293B' }}
                        >
                            <option value="ALL">सभी रोल (All Roles)</option>
                            <option value="PANNA_PRAMUKH">📄 पन्ना प्रमुख</option>
                            <option value="BOOTH_MANAGER">🏛️ बूथ मैनेजर</option>
                            <option value="FIELD">👷 फील्ड वालंटियर</option>
                            <option value="CANDIDATE">👑 प्रत्याशी</option>
                            <option value="ELECTION_MANAGER">👔 इलेक्शन मैनेजर</option>
                            <option value="ADMIN">🛡️ एडमिन / सुपरएडमिन</option>
                        </select>
                    </div>

                    {/* Action / Change Type Filter */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>बदलाव का प्रकार</label>
                        <select
                            value={selectedChangeType}
                            onChange={e => { setSelectedChangeType(e.target.value); setCurrentPage(1); }}
                            style={{ width: '100%', padding: '9px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700', background: '#F8FAFC', color: '#1E293B' }}
                        >
                            <option value="ALL">सभी बदलाव प्रकार</option>
                            <option value="SUPPORT_STATUS">🟢 समर्थन स्थिति बदलाव</option>
                            <option value="VOTER_UPDATE">👤 मतदाता डेटा अपडेट</option>
                            <option value="VILLAGE_RENAME">✏️ गांव / वार्ड नाम बदलाव</option>
                            <option value="EXPENSE_ADD">💰 चुनावी खर्च प्रविष्टि</option>
                            <option value="TASK_UPDATE">📋 टास्क अपडेट</option>
                            <option value="ISSUE_REPORT">⚠️ समस्या दर्ज</option>
                        </select>
                    </div>

                    {/* Search Bar */}
                    <div>
                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '4px', textTransform: 'uppercase' }}>खोजें</label>
                        <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '6px' }}>
                            <div style={{ position: 'relative', width: '100%' }}>
                                <Search size={15} style={{ position: 'absolute', left: '10px', top: '11px', color: '#94A3B8' }} />
                                <input
                                    type="text"
                                    placeholder="नाम, मोबाइल, विवरण खोजें..."
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    style={{ width: '100%', padding: '9px 12px 9px 32px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '600' }}
                                />
                            </div>
                            <button
                                type="submit"
                                style={{ background: '#2563EB', color: 'white', border: 'none', padding: '0 14px', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}
                            >
                                खोजें
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Results Count Info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '0 4px' }}>
                <span style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>
                    कुल रिकॉर्ड: <strong style={{ color: '#0F172A' }}>{totalCount.toLocaleString('hi-IN')}</strong> (पेज {currentPage} / {totalPages})
                </span>
            </div>

            {/* Logs Table Card */}
            <div className="card" style={{ padding: '0', borderRadius: '18px', overflow: 'hidden', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.03)' }}>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '900px' }}>
                        <thead>
                            <tr style={{ background: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>विधानसभा</th>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>प्रत्याशी</th>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>रोल</th>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>बदलाव करने वाला</th>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>डेटा बदलाव (Data Change)</th>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>माध्यम</th>
                                <th style={{ padding: '14px 16px', fontSize: '12px', fontWeight: '800', color: '#475569', textTransform: 'uppercase' }}>तारीख व समय</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.length === 0 ? (
                                <tr>
                                    <td colSpan={7} style={{ padding: '60px 20px', textAlign: 'center', color: '#64748B' }}>
                                        <div style={{ fontSize: '32px', marginBottom: '8px' }}>📂</div>
                                        <div style={{ fontSize: '15px', fontWeight: '700', color: '#1E293B' }}>कोई डेटा लॉग नहीं मिला</div>
                                        <div style={{ fontSize: '13px', marginTop: '4px' }}>चयनित फिल्टर के अनुसार इस अवधि में कोई डेटा बदलाव रिकॉर्ड नहीं हुआ है।</div>
                                    </td>
                                </tr>
                            ) : (
                                logs.map((log: any, idx: number) => {
                                    const roleBadge = getRoleBadge(log.userRole || log.user?.role);
                                    return (
                                        <tr key={log.id} style={{ borderBottom: idx === logs.length - 1 ? 'none' : '1px solid #F1F5F9', transition: 'background 0.15s' }}>
                                            {/* 1. Assembly */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                                                {log.assembly ? (
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <span style={{ fontSize: '11px', fontWeight: '800', background: '#EFF6FF', color: '#2563EB', padding: '2px 6px', borderRadius: '6px' }}>
                                                            #{log.assembly.number}
                                                        </span>
                                                        <span style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>
                                                            {log.assembly.name}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>मास्टर सिस्टम</span>
                                                )}
                                            </td>

                                            {/* 2. Candidate */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                                                <div style={{ fontSize: '13px', fontWeight: '700', color: '#0F172A' }}>
                                                    {log.candidateName || log.assembly?.candidateName || '—'}
                                                </div>
                                            </td>

                                            {/* 3. Role */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                                                <span style={{
                                                    display: 'inline-block',
                                                    padding: '3px 8px',
                                                    borderRadius: '6px',
                                                    fontSize: '11px',
                                                    fontWeight: '800',
                                                    background: roleBadge.bg,
                                                    color: roleBadge.text,
                                                    border: `1px solid ${roleBadge.border}`
                                                }}>
                                                    {roleBadge.label}
                                                </span>
                                            </td>

                                            {/* 4. User Name & Mobile */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>
                                                    {log.userName || log.user?.name || 'अज्ञात यूजर'}
                                                </div>
                                                {(log.userMobile || log.user?.mobile) && (
                                                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                                                        📞 {log.userMobile || log.user?.mobile}
                                                    </div>
                                                )}
                                            </td>

                                            {/* 5. Data Change Details */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle', maxWidth: '350px' }}>
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#1E293B', lineHeight: '1.4' }}>
                                                    {log.details || 'डेटा अपडेट किया गया'}
                                                </div>
                                                {log.action && (
                                                    <span style={{ fontSize: '10px', color: '#64748B', background: '#F1F5F9', padding: '1px 5px', borderRadius: '4px', marginTop: '4px', display: 'inline-block', fontWeight: '700' }}>
                                                        {log.action}
                                                    </span>
                                                )}
                                            </td>

                                            {/* 6. Platform */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle' }}>
                                                {getPlatformIcon(log.platform)}
                                            </td>

                                            {/* 7. Date & Time */}
                                            <td style={{ padding: '14px 16px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                                                <div style={{ fontSize: '12px', fontWeight: '700', color: '#1E293B' }}>
                                                    {new Date(log.createdAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                </div>
                                                <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '3px', marginTop: '2px', fontWeight: '600' }}>
                                                    <Clock size={11} />
                                                    {new Date(log.createdAt).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' })}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div style={{ padding: '14px 20px', background: '#F8FAFC', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <span style={{ fontSize: '13px', color: '#64748B', fontWeight: '600' }}>
                            पेज {currentPage} / {totalPages} (कुल {totalCount} लॉग्स)
                        </span>

                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                onClick={() => fetchFilteredLogs(currentPage - 1)}
                                disabled={currentPage <= 1 || isPending}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '7px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #CBD5E1',
                                    background: 'white',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    color: currentPage <= 1 ? '#94A3B8' : '#1E293B',
                                    cursor: currentPage <= 1 ? 'not-allowed' : 'pointer'
                                }}
                            >
                                <ChevronLeft size={14} /> पिछला
                            </button>

                            <button
                                onClick={() => fetchFilteredLogs(currentPage + 1)}
                                disabled={currentPage >= totalPages || isPending}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    padding: '7px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #CBD5E1',
                                    background: 'white',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    color: currentPage >= totalPages ? '#94A3B8' : '#1E293B',
                                    cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer'
                                }}
                            >
                                अगला <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
