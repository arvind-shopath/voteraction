'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    getAdminLoginSessions,
    AdminLoginSessionsResponse,
    CandidateGroupData,
    UserSessionData
} from '@/app/actions/admin-logins';
import {
    Users, Smartphone, Globe, Shield, RefreshCw,
    Search, Filter, ChevronDown, ChevronUp, Clock,
    MapPin, Phone, Eye, CheckCircle2, AlertCircle,
    Activity, Laptop, ChevronRight, Sparkles, UserCheck,
    Layers, Zap, ShieldCheck, Flag
} from 'lucide-react';
import Link from 'next/link';

export default function AdminLoginsPage() {
    const [data, setData] = useState<AdminLoginSessionsResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [secondsToRefresh, setSecondsToRefresh] = useState(15);

    // Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [platformFilter, setPlatformFilter] = useState<'ALL' | 'APP' | 'WEB'>('ALL');
    const [statusFilter, setStatusFilter] = useState<'ALL' | 'ONLINE' | 'AWAY'>('ALL');
    const [roleFilter, setRoleFilter] = useState<string>('ALL');

    // Accordion Open/Collapse Map (Default open top 5 active teams)
    const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({});
    const [unassignedOpen, setUnassignedOpen] = useState(false);

    const loadData = useCallback(async (isSilent = false) => {
        if (!isSilent) setLoading(true);
        else setRefreshing(true);

        try {
            const res = await getAdminLoginSessions();
            if (res.success) {
                setData(res);
                setLastUpdated(new Date());
                setSecondsToRefresh(15);

                // Set default open groups on initial load
                if (!isSilent) {
                    const initialOpen: Record<number, boolean> = {};
                    res.groups.slice(0, 4).forEach(g => {
                        initialOpen[g.candidateId] = true;
                    });
                    setOpenGroups(initialOpen);
                }
            }
        } catch (e) {
            console.error('Error fetching admin logins:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Auto-refresh countdown timer
    useEffect(() => {
        if (!autoRefresh) return;
        const timer = setInterval(() => {
            setSecondsToRefresh(prev => {
                if (prev <= 1) {
                    loadData(true);
                    return 15;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [autoRefresh, loadData]);

    const toggleGroup = (candId: number) => {
        setOpenGroups(prev => ({
            ...prev,
            [candId]: !prev[candId]
        }));
    };

    const expandAll = () => {
        if (!data) return;
        const allOpen: Record<number, boolean> = {};
        data.groups.forEach(g => { allOpen[g.candidateId] = true; });
        setOpenGroups(allOpen);
        setUnassignedOpen(true);
    };

    const collapseAll = () => {
        setOpenGroups({});
        setUnassignedOpen(false);
    };

    // Filter Candidate Groups and Members
    const filteredGroups = useMemo(() => {
        if (!data?.groups) return [];

        const query = searchQuery.trim().toLowerCase();

        return data.groups.map(group => {
            // Filter members of this group
            const filteredMembers = group.members.filter(m => {
                // Platform Filter
                if (platformFilter !== 'ALL' && m.lastPlatform !== platformFilter) return false;

                // Status Filter
                if (statusFilter === 'ONLINE' && !m.isOnline) return false;
                if (statusFilter === 'AWAY' && m.activeState !== 'AWAY' && !m.isOnline) return false;

                // Role Filter
                if (roleFilter !== 'ALL') {
                    if (roleFilter === 'CANDIDATE' && m.role !== 'CANDIDATE') return false;
                    if (roleFilter === 'MANAGER' && !['ELECTION_MANAGER', 'CAMPAIGN_MANAGER'].includes(m.role)) return false;
                    if (roleFilter === 'WORKER' && m.role !== 'WORKER') return false;
                    if (roleFilter === 'DESIGNER' && !m.role.includes('DESIGNER') && !m.role.includes('SOCIAL')) return false;
                }

                // Search Query Filter
                if (query) {
                    const matchName = m.name?.toLowerCase().includes(query);
                    const matchMobile = m.mobile?.includes(query);
                    const matchRole = m.role?.toLowerCase().includes(query);
                    const matchDevice = m.lastDevice?.toLowerCase().includes(query);
                    const matchCandidate = group.candidateName?.toLowerCase().includes(query);
                    const matchAssembly = `${group.assemblyNumber} ${group.assemblyName}`.toLowerCase().includes(query);
                    return matchName || matchMobile || matchRole || matchDevice || matchCandidate || matchAssembly;
                }

                return true;
            });

            // Keep group if it has matching members OR if group header matches search query
            const groupHeaderMatch = query && (
                group.candidateName?.toLowerCase().includes(query) ||
                `${group.assemblyNumber} ${group.assemblyName}`.toLowerCase().includes(query) ||
                group.party?.toLowerCase().includes(query) ||
                group.district?.toLowerCase().includes(query)
            );

            return {
                ...group,
                visibleMembers: filteredMembers,
                hasMatches: filteredMembers.length > 0 || groupHeaderMatch
            };
        }).filter(g => g.hasMatches);
    }, [data?.groups, searchQuery, platformFilter, statusFilter, roleFilter]);

    // Format Relative Time in Hindi
    const formatTimeAgo = (isoString: string | null, minutesAgo: number | null) => {
        if (!isoString || minutesAgo === null) return 'लॉगइन नहीं हुआ';
        if (minutesAgo < 1) return 'अभी सक्रिय (Just now)';
        if (minutesAgo < 60) return `${minutesAgo} मिनट पहले`;
        const hours = Math.floor(minutesAgo / 60);
        if (hours < 24) return `${hours} घंटे पहले`;
        const days = Math.floor(hours / 24);
        return `${days} दिन पहले`;
    };

    // Role Label & Badge Style
    const getRoleBadge = (role: string, workerType?: string | null) => {
        switch (role) {
            case 'SUPERADMIN':
                return { label: '🛡️ सुपरएडमिन', bg: '#FEE2E2', color: '#991B1B', border: '#FECACA' };
            case 'ADMIN':
                return { label: '⚙️ एडमिन', bg: '#FEF3C7', color: '#92400E', border: '#FDE68A' };
            case 'CANDIDATE':
                return { label: '👑 प्रत्याशी', bg: '#DBEAFE', color: '#1E40AF', border: '#BFDBFE' };
            case 'ELECTION_MANAGER':
            case 'CAMPAIGN_MANAGER':
                return { label: '🎯 चुनाव प्रबंधक', bg: '#E0E7FF', color: '#3730A3', border: '#C7D2FE' };
            case 'WORKER':
                if (workerType === 'PANNA_PRAMUKH') return { label: '📋 पन्ना प्रमुख', bg: '#F3E8FF', color: '#6B21A8', border: '#E9D5FF' };
                if (workerType === 'BOOTH_INCHARGE') return { label: '🚩 बूथ प्रभारी', bg: '#FFEDD5', color: '#9A3412', border: '#FED7AA' };
                return { label: '🚩 कार्यकर्ता', bg: '#DCFCE7', color: '#166534', border: '#BBF7D0' };
            case 'CENTRAL_DESIGNER':
            case 'DESIGNER':
                return { label: '🎨 सोशल डिज़ाइनर', bg: '#FCE7F3', color: '#9D174D', border: '#FBCFE8' };
            default:
                return { label: `👤 ${role}`, bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
        }
    };

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '16px 20px 60px' }}>
            
            {/* ── Top Header ── */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, #1E3A8A, #3B82F6)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 4px 12px rgba(37,99,235,0.25)' }}>
                            <ShieldCheck size={22} />
                        </div>
                        <div>
                            <h1 style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', margin: 0, letterSpacing: '-0.5px' }}>
                                लॉगइन व लाइव एक्टिविटी डेटा
                            </h1>
                            <p style={{ fontSize: '13px', color: '#64748B', margin: '2px 0 0', fontWeight: '600' }}>
                                प्रत्याशीवार टीमें, मोबाइल एप्प vs वेब उपयोग, और रियल-टाइम सक्रियता मॉनिटरिंग
                            </p>
                        </div>
                    </div>
                </div>

                {/* Auto-Refresh & Refresh Button */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                        onClick={() => setAutoRefresh(!autoRefresh)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '7px 14px',
                            borderRadius: '10px',
                            border: `1.5px solid ${autoRefresh ? '#86EFAC' : '#CBD5E1'}`,
                            background: autoRefresh ? '#F0FDF4' : '#F8FAFC',
                            color: autoRefresh ? '#15803D' : '#64748B',
                            fontSize: '12px',
                            fontWeight: '800',
                            cursor: 'pointer'
                        }}
                    >
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: autoRefresh ? '#22C55E' : '#94A3B8', display: 'inline-block' }} />
                        ऑटो-रिफ्रेश {autoRefresh ? `(${secondsToRefresh}s)` : 'बंद'}
                    </button>

                    <button
                        onClick={() => loadData(true)}
                        disabled={refreshing}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 16px',
                            borderRadius: '10px',
                            border: 'none',
                            background: '#2563EB',
                            color: 'white',
                            fontSize: '13px',
                            fontWeight: '800',
                            cursor: refreshing ? 'not-allowed' : 'pointer',
                            boxShadow: '0 2px 6px rgba(37,99,235,0.3)'
                        }}
                    >
                        <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                        {refreshing ? 'रिफ्रेश हो रहा है...' : 'रिफ्रेश'}
                    </button>
                </div>
            </div>

            {/* ── KPI Summary Cards ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '22px' }}>
                {/* 1. Online Now */}
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '16px 18px', borderRadius: '18px', border: '1.5px solid #BBF7D0', boxShadow: '0 8px 32px -4px rgba(34,197,94,0.08)', display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#DCFCE7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#15803D', flexShrink: 0 }}>
                        <Zap size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#15803D', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            🟢 लाइव ऑनलाइन
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', marginTop: '1px' }}>
                            {data?.stats?.totalOnlineNow ?? 0} <span style={{ fontSize: '13px', color: '#64748B', fontWeight: '700' }}>यूज़र्स</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#16A34A', fontWeight: '700' }}>
                            पिछले 3 मिनट में सक्रिय
                        </div>
                    </div>
                </div>

                {/* 2. Mobile App Users */}
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '16px 18px', borderRadius: '18px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB', flexShrink: 0 }}>
                        <Smartphone size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#2563EB', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            📱 मोबाइल एप्प
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', marginTop: '1px' }}>
                            {data?.stats?.totalMobileAppUsers ?? 0} <span style={{ fontSize: '13px', color: '#64748B', fontWeight: '700' }}>यूज़र्स</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                            Android APK / App
                        </div>
                    </div>
                </div>

                {/* 3. Web Users */}
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '16px 18px', borderRadius: '18px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', flexShrink: 0 }}>
                        <Laptop size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            💻 वेबसाइट / ब्राउज़र
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', marginTop: '1px' }}>
                            {data?.stats?.totalWebUsers ?? 0} <span style={{ fontSize: '13px', color: '#64748B', fontWeight: '700' }}>यूज़र्स</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                            Chrome / Safari / Edge
                        </div>
                    </div>
                </div>

                {/* 4. Active Teams */}
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '16px 18px', borderRadius: '18px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#FAF5FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9333EA', flexShrink: 0 }}>
                        <Users size={24} />
                    </div>
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#9333EA', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                            🏛️ सक्रिय टीमें (आज)
                        </div>
                        <div style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', marginTop: '1px' }}>
                            {data?.stats?.activeCandidateTeamsToday ?? 0} <span style={{ fontSize: '13px', color: '#64748B', fontWeight: '700' }}>/ {data?.stats?.totalCandidateTeams ?? 0}</span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>
                            कुल {data?.stats?.totalRegisteredUsers ?? 0} पंजीकृत खाते
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Search & Filter Bar ── */}
            <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '16px 20px', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', marginBottom: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    {/* Search Input */}
                    <div style={{ flex: '1 1 240px', position: 'relative' }}>
                        <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                        <input
                            type="text"
                            placeholder="प्रत्याशी, सदस्य नाम, मोबाइल, विधानसभा खोजें..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '9px 12px 9px 36px',
                                borderRadius: '10px',
                                border: '1.5px solid #CBD5E1',
                                fontSize: '13px',
                                outline: 'none',
                                fontWeight: '600',
                                color: '#0F172A',
                                background: '#F8FAFC'
                            }}
                        />
                    </div>

                    {/* Platform Filter */}
                    <div style={{ display: 'flex', gap: '4px', background: '#F1F5F9', padding: '3px', borderRadius: '10px' }}>
                        <button
                            onClick={() => setPlatformFilter('ALL')}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                background: platformFilter === 'ALL' ? '#FFFFFF' : 'transparent',
                                color: platformFilter === 'ALL' ? '#0F172A' : '#64748B',
                                fontWeight: '800',
                                fontSize: '12px',
                                cursor: 'pointer',
                                boxShadow: platformFilter === 'ALL' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                            }}
                        >
                            सभी प्लेटफॉर्म
                        </button>
                        <button
                            onClick={() => setPlatformFilter('APP')}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                background: platformFilter === 'APP' ? '#2563EB' : 'transparent',
                                color: platformFilter === 'APP' ? '#FFFFFF' : '#64748B',
                                fontWeight: '800',
                                fontSize: '12px',
                                cursor: 'pointer'
                            }}
                        >
                            <Smartphone size={13} /> 📱 केवल App
                        </button>
                        <button
                            onClick={() => setPlatformFilter('WEB')}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: 'none',
                                background: platformFilter === 'WEB' ? '#0F172A' : 'transparent',
                                color: platformFilter === 'WEB' ? '#FFFFFF' : '#64748B',
                                fontWeight: '800',
                                fontSize: '12px',
                                cursor: 'pointer'
                            }}
                        >
                            <Globe size={13} /> 💻 केवल Web
                        </button>
                    </div>

                    {/* Status Filter */}
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as any)}
                        style={{
                            padding: '8px 12px',
                            borderRadius: '10px',
                            border: '1.5px solid #CBD5E1',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#0F172A',
                            background: '#F8FAFC',
                            cursor: 'pointer'
                        }}
                    >
                        <option value="ALL">सभी स्थिति</option>
                        <option value="ONLINE">🟢 केवल ऑनलाइन</option>
                        <option value="AWAY">🟡 हाल ही में सक्रिय (&lt; 30 min)</option>
                    </select>

                    {/* Role Filter */}
                    <select
                        value={roleFilter}
                        onChange={(e) => setRoleFilter(e.target.value)}
                        style={{
                            padding: '8px 12px',
                            borderRadius: '10px',
                            border: '1.5px solid #CBD5E1',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#0F172A',
                            background: '#F8FAFC',
                            cursor: 'pointer'
                        }}
                    >
                        <option value="ALL">सभी रोल्स (Roles)</option>
                        <option value="CANDIDATE">👑 केवल प्रत्याशी</option>
                        <option value="MANAGER">🎯 चुनाव प्रबंधक</option>
                        <option value="WORKER">🚩 बूथ कार्यकर्ता / पन्ना प्रमुख</option>
                        <option value="DESIGNER">🎨 सोशल मीडिया डिज़ाइनर</option>
                    </select>

                    {/* Expand/Collapse All Buttons */}
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
                        <button
                            onClick={expandAll}
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: 'white', fontSize: '11px', fontWeight: '800', color: '#475569', cursor: 'pointer' }}
                        >
                            सभी खोलें
                        </button>
                        <button
                            onClick={collapseAll}
                            style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', background: 'white', fontSize: '11px', fontWeight: '800', color: '#475569', cursor: 'pointer' }}
                        >
                            सभी बंद करें
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Loading Skeleton ── */}
            {loading && (
                <div style={{ textAlign: 'center', padding: '50px 20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)' }}>
                    <RefreshCw size={28} className="animate-spin" color="#2563EB" style={{ margin: '0 auto 12px' }} />
                    <div style={{ fontSize: '15px', fontWeight: '800', color: '#0F172A' }}>लॉगइन डेटा लोड हो रहा है...</div>
                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>कृपया प्रतीक्षा करें</div>
                </div>
            )}

            {/* ── Candidate Groups List (Sorted by Most Recent Activity Descending) ── */}
            {!loading && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {filteredGroups.map((group) => {
                        const isOpen = !!openGroups[group.candidateId];
                        const membersToShow = group.visibleMembers || group.members;
                        const hasOnline = group.onlineCount > 0;

                        return (
                            <div 
                                key={group.candidateId} 
                                style={{ 
                                    background: 'rgba(255, 255, 255, 0.88)', 
                                    backdropFilter: 'blur(12px)',
                                    borderRadius: '16px', 
                                    border: hasOnline ? '1.5px solid #86EFAC' : '1px solid rgba(255, 255, 255, 0.9)', 
                                    boxShadow: hasOnline ? '0 4px 12px rgba(34,197,94,0.08)' : '0 2px 6px rgba(0,0,0,0.02)',
                                    overflow: 'hidden',
                                    transition: 'all 0.2s ease'
                                }}
                            >
                                {/* Accordion Header */}
                                <div 
                                    onClick={() => toggleGroup(group.candidateId)}
                                    style={{ 
                                        padding: '16px 20px', 
                                        cursor: 'pointer', 
                                        background: isOpen ? (hasOnline ? '#F0FDF4' : '#F8FAFC') : '#FFFFFF',
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'space-between',
                                        flexWrap: 'wrap',
                                        gap: '12px',
                                        borderBottom: isOpen ? '1px solid #E2E8F0' : 'none'
                                    }}
                                >
                                    {/* Left: Candidate & Assembly Info */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                        {/* Candidate Avatar / Photo */}
                                        <div style={{ position: 'relative' }}>
                                            <div style={{ 
                                                width: '46px', 
                                                height: '46px', 
                                                borderRadius: '14px', 
                                                background: group.themeColor || '#1E3A8A', 
                                                color: 'white', 
                                                display: 'flex', 
                                                alignItems: 'center', 
                                                justifyContent: 'center',
                                                fontWeight: '900',
                                                fontSize: '18px',
                                                overflow: 'hidden',
                                                border: '2px solid white',
                                                boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                                            }}>
                                                {group.candidateImageUrl ? (
                                                    <img src={group.candidateImageUrl} alt={group.candidateName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    group.candidateName.charAt(0)
                                                )}
                                            </div>
                                            {/* Party Logo Overlay */}
                                            {group.partyLogoUrl && (
                                                <div style={{ position: 'absolute', bottom: '-4px', right: '-4px', width: '20px', height: '20px', borderRadius: '50%', background: 'white', border: '1px solid #CBD5E1', padding: '2px', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                                                    <img src={group.partyLogoUrl} alt={group.party} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                                </div>
                                            )}
                                        </div>

                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <span style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A' }}>
                                                    {group.candidateName}
                                                </span>
                                                <span style={{ fontSize: '11px', fontWeight: '800', background: '#EFF6FF', color: '#2563EB', padding: '2px 8px', borderRadius: '6px', border: '1px solid #DBEAFE' }}>
                                                    {group.assemblyNumber} {group.assemblyName}
                                                </span>
                                                <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748B' }}>
                                                    ({group.party})
                                                </span>
                                            </div>

                                            {/* Subtitle with Latest Active Member */}
                                            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                {group.latestActiveAt ? (
                                                    <span>
                                                        ⚡ अंतिम सक्रियता: <strong style={{ color: '#0F172A' }}>{formatTimeAgo(group.latestActiveAt, Math.floor((Date.now() - group.latestActiveTimestamp) / 60000))}</strong>
                                                        {group.latestActiveUserName && ` (${group.latestActiveUserName})`}
                                                    </span>
                                                ) : (
                                                    <span>कोई हालिया सक्रियता नहीं</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Badges & Accordion Toggle */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {/* Live Online Badge */}
                                        {hasOnline ? (
                                            <div style={{ background: '#DCFCE7', color: '#15803D', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: '900', border: '1px solid #86EFAC', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#22C55E', display: 'inline-block' }} />
                                                {group.onlineCount} ऑनलाइन
                                            </div>
                                        ) : (
                                            <div style={{ background: '#F1F5F9', color: '#64748B', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: '800' }}>
                                                ⚪ {group.totalMembers} सदस्य
                                            </div>
                                        )}

                                        {/* Platform Split Badge */}
                                        <div style={{ display: 'flex', gap: '4px', fontSize: '11px', fontWeight: '800' }}>
                                            {group.appCount > 0 && (
                                                <span style={{ background: '#EFF6FF', color: '#2563EB', padding: '3px 7px', borderRadius: '6px', border: '1px solid #DBEAFE' }}>
                                                    📱 {group.appCount} App
                                                </span>
                                            )}
                                            {group.webCount > 0 && (
                                                <span style={{ background: '#F8FAFC', color: '#475569', padding: '3px 7px', borderRadius: '6px', border: '1px solid #E2E8F0' }}>
                                                    💻 {group.webCount} Web
                                                </span>
                                            )}
                                        </div>

                                        {/* Chevron Toggle */}
                                        <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'white', border: '1px solid #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
                                            {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                        </div>
                                    </div>
                                </div>

                                {/* Accordion Body: Team Members List */}
                                {isOpen && (
                                    <div style={{ padding: '16px 20px', background: '#FAFAFA' }}>
                                        {membersToShow.length === 0 ? (
                                            <div style={{ textAlign: 'center', padding: '20px', color: '#64748B', fontSize: '13px', fontWeight: '600' }}>
                                                इस फिल्टर में कोई टीम सदस्य नहीं मिला।
                                            </div>
                                        ) : (
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
                                                {membersToShow.map((m) => {
                                                    const roleInfo = getRoleBadge(m.role, m.workerType);
                                                    const isOnline = m.isOnline;

                                                    return (
                                                        <div 
                                                            key={m.id}
                                                            style={{ 
                                                                background: isOnline ? '#F0FDF4' : '#FFFFFF', 
                                                                borderRadius: '12px', 
                                                                padding: '12px 14px', 
                                                                border: isOnline ? '1.5px solid #86EFAC' : '1px solid #E2E8F0',
                                                                boxShadow: isOnline ? '0 2px 6px rgba(34,197,94,0.06)' : 'none',
                                                                display: 'flex',
                                                                flexDirection: 'column',
                                                                justifyContent: 'space-between',
                                                                gap: '10px'
                                                            }}
                                                        >
                                                            {/* User Top Row: Avatar, Name, Role */}
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                    {/* User Avatar with Status Indicator Dot */}
                                                                    <div style={{ position: 'relative' }}>
                                                                        <div style={{ 
                                                                            width: '38px', 
                                                                            height: '38px', 
                                                                            borderRadius: '10px', 
                                                                            background: '#E2E8F0', 
                                                                            color: '#334155', 
                                                                            display: 'flex', 
                                                                            alignItems: 'center', 
                                                                            justifyContent: 'center',
                                                                            fontWeight: '900',
                                                                            fontSize: '14px',
                                                                            overflow: 'hidden'
                                                                        }}>
                                                                            {m.image ? (
                                                                                <img src={m.image} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                                            ) : (
                                                                                m.name.charAt(0)
                                                                            )}
                                                                        </div>
                                                                        {/* Status Dot */}
                                                                        <div style={{ 
                                                                            position: 'absolute', 
                                                                            bottom: '-2px', 
                                                                            right: '-2px', 
                                                                            width: '10px', 
                                                                            height: '10px', 
                                                                            borderRadius: '50%', 
                                                                            background: isOnline ? '#22C55E' : (m.activeState === 'AWAY' ? '#F59E0B' : '#94A3B8'),
                                                                            border: '2px solid white'
                                                                        }} />
                                                                    </div>

                                                                    <div>
                                                                        <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#0F172A' }}>
                                                                            {m.name}
                                                                        </div>
                                                                        {m.mobile && (
                                                                            <a href={`tel:${m.mobile}`} style={{ fontSize: '11.5px', color: '#2563EB', fontWeight: '700', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                                                                <Phone size={11} /> {m.mobile}
                                                                            </a>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                {/* Role Badge */}
                                                                <span style={{ 
                                                                    fontSize: '10.5px', 
                                                                    fontWeight: '800', 
                                                                    background: roleInfo.bg, 
                                                                    color: roleInfo.color, 
                                                                    padding: '2px 7px', 
                                                                    borderRadius: '6px',
                                                                    border: `1px solid ${roleInfo.border}`,
                                                                    whiteSpace: 'nowrap'
                                                                }}>
                                                                    {roleInfo.label}
                                                                </span>
                                                            </div>

                                                            {/* Middle Row: Device & Platform Info */}
                                                            <div style={{ background: isOnline ? '#DCFCE740' : '#F8FAFC', padding: '6px 10px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#475569', fontWeight: '700' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                                    {m.lastPlatform === 'APP' ? (
                                                                        <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#2563EB', fontWeight: '800' }}>
                                                                            <Smartphone size={13} /> 📱 Android App {m.lastAppVersion ? `(${m.lastAppVersion})` : ''}
                                                                        </span>
                                                                    ) : (
                                                                        <span style={{ display: 'flex', alignItems: 'center', gap: '3px', color: '#334155', fontWeight: '800' }}>
                                                                            <Globe size={13} /> 💻 Web ({m.lastDevice?.split(' ')[0] || 'Browser'})
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {m.lastRoute && (
                                                                    <div style={{ fontSize: '10.5px', color: '#64748B', fontFamily: 'monospace' }}>
                                                                        {m.lastRoute}
                                                                    </div>
                                                                )}
                                                            </div>

                                                            {/* Bottom Row: Active Status & Time */}
                                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' }}>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: '800' }}>
                                                                    {isOnline ? (
                                                                        <span style={{ color: '#15803D', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22C55E' }} />
                                                                            🟢 ऑनलाइन
                                                                        </span>
                                                                    ) : m.activeState === 'AWAY' ? (
                                                                        <span style={{ color: '#B45309', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#F59E0B' }} />
                                                                            🟡 {formatTimeAgo(m.lastActiveAt, m.minutesAgo)}
                                                                        </span>
                                                                    ) : (
                                                                        <span style={{ color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                            ⚪ {formatTimeAgo(m.lastActiveAt, m.minutesAgo)}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {m.lastIpAddress && (
                                                                    <span style={{ fontSize: '10px', color: '#94A3B8', fontWeight: '600' }}>
                                                                        IP: {m.lastIpAddress}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}

                    {/* Unassigned / Central Admin Group */}
                    {data?.unassignedGroup && data.unassignedGroup.members.length > 0 && (
                        <div style={{ background: 'rgba(255, 255, 255, 0.88)', backdropFilter: 'blur(12px)', borderRadius: '16px', border: '1px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 2px 6px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
                            <div 
                                onClick={() => setUnassignedOpen(!unassignedOpen)}
                                style={{ padding: '16px 20px', cursor: 'pointer', background: unassignedOpen ? '#F8FAFC' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569' }}>
                                        <Shield size={20} />
                                    </div>
                                    <div>
                                        <div style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A' }}>
                                            {data.unassignedGroup.title}
                                        </div>
                                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>
                                            सुपरएडमिन व केंद्रीय टीम सदस्य ({data.unassignedGroup.totalMembers} सदस्य)
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    {data.unassignedGroup.onlineCount > 0 && (
                                        <span style={{ background: '#DCFCE7', color: '#15803D', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                                            🟢 {data.unassignedGroup.onlineCount} ऑनलाइन
                                        </span>
                                    )}
                                    <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'white', border: '1px solid #CBD5E1', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
                                        {unassignedOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                </div>
                            </div>

                            {unassignedOpen && (
                                <div style={{ padding: '16px 20px', background: '#FAFAFA' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
                                        {data.unassignedGroup.members.map(m => {
                                            const roleInfo = getRoleBadge(m.role);
                                            return (
                                                <div key={m.id} style={{ background: 'white', padding: '12px 14px', borderRadius: '12px', border: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                    <div>
                                                        <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#0F172A' }}>{m.name}</div>
                                                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '600' }}>{m.mobile || m.username}</div>
                                                        <div style={{ fontSize: '11px', color: m.isOnline ? '#15803D' : '#64748B', fontWeight: '800', marginTop: '2px' }}>
                                                            {m.isOnline ? '🟢 ऑनलाइन' : `⚪ ${formatTimeAgo(m.lastActiveAt, m.minutesAgo)}`}
                                                        </div>
                                                    </div>
                                                    <span style={{ fontSize: '10.5px', fontWeight: '800', background: roleInfo.bg, color: roleInfo.color, padding: '2px 7px', borderRadius: '6px', border: `1px solid ${roleInfo.border}` }}>
                                                        {roleInfo.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {filteredGroups.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)' }}>
                            <Search size={36} color="#CBD5E1" style={{ margin: '0 auto 12px' }} />
                            <div style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A' }}>कोई प्रत्याशी या लॉगइन डेटा नहीं मिला</div>
                            <div style={{ fontSize: '13px', color: '#64748B', marginTop: '4px' }}>कृपया अपना सर्च या फिल्टर बदलकर देखें।</div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
