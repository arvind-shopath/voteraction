'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from '@/hooks/useSafeSession';
import {
    getSocialMediaApprovals,
    reviewSocialMediaContent,
    getSocialMediaTasksList,
    getSocialInchargeDashboardStats
} from '@/app/actions/social-media';
import {
    CheckCircle2, XCircle, Clock, Image as ImageIcon, Video,
    Share2, ExternalLink, RefreshCcw, AlertTriangle, Users,
    Heart, MessageSquare, Repeat, Trophy, ThumbsUp, ThumbsDown,
    Calendar, Plus, Filter, ChevronDown, Sparkles, X, Send
} from 'lucide-react';
import CreateSocialTaskModal from '@/components/CreateSocialTaskModal';

export default function SocialApprovalsPage() {
    const { data: session }: any = useSession();
    const [approvals, setApprovals] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'APPROVIAL_QUEUE' | 'TASKS_MONITOR'>('APPROVIAL_QUEUE');
    const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
    const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);

    // Date Filter State
    const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'YESTERDAY' | 'LAST_7_DAYS' | 'THIS_MONTH' | 'CUSTOM'>('ALL');
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [displayLimit, setDisplayLimit] = useState(12);

    // Reject Modal State
    const [rejectingItem, setRejectingItem] = useState<any>(null);
    const [rejectionReason, setRejectionReason] = useState('');
    const [actionLoading, setActionLoading] = useState(false);

    const userAsmId = session?.user?.assemblyId;
    const assemblyId = userAsmId ? parseInt(userAsmId.toString()) : 1;

    useEffect(() => {
        loadData();
    }, [filterStatus, userAsmId]);

    async function loadData() {
        setLoading(true);
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            if (isOffline) {
                const cached = localStorage.getItem('va_social_approvals_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    setApprovals(parsed.approvals || []);
                    setTasks(parsed.tasks || []);
                    setStats(parsed.stats || null);
                }
                setLoading(false);
                return;
            }

            const [approvalList, taskList, statData] = await Promise.all([
                getSocialMediaApprovals(assemblyId, filterStatus),
                getSocialMediaTasksList(assemblyId),
                getSocialInchargeDashboardStats(assemblyId)
            ]);
            setApprovals(approvalList || []);
            setTasks(taskList || []);
            setStats(statData || null);
            try {
                localStorage.setItem('va_social_approvals_cache', JSON.stringify({
                    approvals: approvalList || [],
                    tasks: taskList || [],
                    stats: statData || null
                }));
            } catch {}
        } catch (e) {
            console.error('Failed to load social approvals data:', e);
            try {
                const cached = localStorage.getItem('va_social_approvals_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    setApprovals(parsed.approvals || []);
                    setTasks(parsed.tasks || []);
                    setStats(parsed.stats || null);
                }
            } catch {}
        } finally {
            setLoading(false);
        }
    }

    async function handleApprove(id: number) {
        if (!confirm('क्या आप इस सामग्री को स्वीकृत करना चाहते हैं?')) return;
        setActionLoading(true);
        try {
            const res = await reviewSocialMediaContent({
                approvalId: id,
                status: 'APPROVED'
            });
            if (res.success) {
                alert('✅ सामग्री सफलतापूर्वक स्वीकृत कर दी गई!');
                loadData();
            }
        } catch (err: any) {
            alert('त्रुटि: ' + (err.message || 'अप्रूवल विफल'));
        } finally {
            setActionLoading(false);
        }
    }

    async function handleRejectSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!rejectionReason.trim()) {
            alert('कृपया अस्वीकृति का कारण अवश्य लिखें ताकि सोशल मीडिया टीम सुधार कर सके।');
            return;
        }

        setActionLoading(true);
        try {
            const res = await reviewSocialMediaContent({
                approvalId: rejectingItem.id,
                status: 'REJECTED',
                rejectionReason
            });
            if (res.success) {
                alert('सामग्री अस्वीकृत कर दी गई और सोशल मीडिया टीम को कारण प्रेषित किया गया।');
                setRejectingItem(null);
                setRejectionReason('');
                loadData();
            }
        } catch (err: any) {
            alert('त्रुटि: ' + (err.message || 'कार्रवाई विफल'));
        } finally {
            setActionLoading(false);
        }
    }

    const pendingApprovalsCount = approvals.filter(a => a.status === 'PENDING').length;

    // Date filtering logic
    const dateFilteredApprovals = approvals.filter(item => {
        if (dateFilter === 'ALL') return true;
        if (!item.createdAt) return true;
        const itemDate = new Date(item.createdAt);
        const now = new Date();

        if (dateFilter === 'TODAY') {
            const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            return itemDate >= startOfDay;
        }
        if (dateFilter === 'YESTERDAY') {
            const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
            const endOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            return itemDate >= startOfYesterday && itemDate < endOfYesterday;
        }
        if (dateFilter === 'LAST_7_DAYS') {
            const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return itemDate >= sevenDaysAgo;
        }
        if (dateFilter === 'THIS_MONTH') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            return itemDate >= startOfMonth;
        }
        if (dateFilter === 'CUSTOM') {
            const itemDateStr = itemDate.toISOString().split('T')[0];
            if (customStartDate && itemDateStr < customStartDate) return false;
            if (customEndDate && itemDateStr > customEndDate) return false;
            return true;
        }
        return true;
    });

    const visibleApprovals = dateFilteredApprovals.slice(0, displayLimit);

    return (
        <div className="container" style={{ padding: '20px', maxWidth: '1280px', margin: '0 auto', paddingBottom: '60px' }}>
            {/* Top Action Bar (Clean, no redundant bulky header) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                {/* Navigation Tabs - Modern 3D Tactile */}
                <div style={{
                    display: 'flex',
                    gap: '6px',
                    padding: '6px',
                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                    borderRadius: '16px',
                    border: '1.5px solid rgba(207, 214, 196, 0.7)',
                    boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
                    flexWrap: 'wrap'
                }}>
                    <button
                        onClick={() => setActiveTab('APPROVIAL_QUEUE')}
                        style={{
                            padding: '9px 18px',
                            borderRadius: '12px',
                            border: activeTab === 'APPROVIAL_QUEUE' ? '1.5px solid #DC2626' : '1px solid transparent',
                            background: activeTab === 'APPROVIAL_QUEUE'
                                ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                                : 'transparent',
                            color: activeTab === 'APPROVIAL_QUEUE' ? 'white' : '#475569',
                            fontWeight: '900',
                            fontSize: '13.5px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: activeTab === 'APPROVIAL_QUEUE' ? '0 3px 10px rgba(239, 68, 68, 0.3)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <span>🎨 पोस्टर व रील अप्रूवल</span>
                        {pendingApprovalsCount > 0 && (
                            <span style={{
                                padding: '2px 7px',
                                borderRadius: '10px',
                                background: activeTab === 'APPROVIAL_QUEUE' ? '#FFFFFF' : '#EF4444',
                                color: activeTab === 'APPROVIAL_QUEUE' ? '#DC2626' : '#FFFFFF',
                                fontSize: '11px',
                                fontWeight: '900'
                            }}>
                                {pendingApprovalsCount}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('TASKS_MONITOR')}
                        style={{
                            padding: '9px 18px',
                            borderRadius: '12px',
                            border: activeTab === 'TASKS_MONITOR' ? '1.5px solid #DC2626' : '1px solid transparent',
                            background: activeTab === 'TASKS_MONITOR'
                                ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                                : 'transparent',
                            color: activeTab === 'TASKS_MONITOR' ? 'white' : '#475569',
                            fontWeight: '900',
                            fontSize: '13.5px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            boxShadow: activeTab === 'TASKS_MONITOR' ? '0 3px 10px rgba(239, 68, 68, 0.3)' : 'none',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        <span>📢 सोशल टास्क मॉनिटर</span>
                        {tasks.length > 0 && (
                            <span style={{
                                padding: '2px 7px',
                                borderRadius: '10px',
                                background: activeTab === 'TASKS_MONITOR' ? '#FFFFFF' : '#2563EB',
                                color: activeTab === 'TASKS_MONITOR' ? '#2563EB' : '#FFFFFF',
                                fontSize: '11px',
                                fontWeight: '900'
                            }}>
                                {tasks.length}
                            </span>
                        )}
                    </button>
                </div>

                {/* Right Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {/* SOCIAL MEDIA TASK BUTTON (Opens Form Modal Directly) */}
                    <button
                        type="button"
                        onClick={() => setShowCreateTaskModal(true)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 20px',
                            borderRadius: '14px',
                            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                            color: 'white',
                            fontWeight: '900',
                            fontSize: '13.5px',
                            boxShadow: '0 4px 14px rgba(239, 68, 68, 0.35)',
                            border: 'none',
                            cursor: 'pointer',
                            letterSpacing: '-0.2px'
                        }}
                    >
                        <Plus size={18} strokeWidth={2.5} />
                        <span>सोशल मीडिया टास्क</span>
                    </button>

                    <button
                        onClick={loadData}
                        style={{
                            padding: '10px 16px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                            border: '1.5px solid rgba(207, 214, 196, 0.7)',
                            borderRadius: '14px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontWeight: '800',
                            color: '#475569',
                            boxShadow: '0 2px 6px rgba(90, 75, 60, 0.08)',
                            fontSize: '13px'
                        }}
                    >
                        <RefreshCcw size={15} />
                        <span>रीफ्रेश</span>
                    </button>
                </div>
            </div>

            {/* Quick Stat Highlights - 3D Tactile Clay Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div style={{
                    padding: '18px 20px',
                    borderRadius: '20px',
                    background: 'linear-gradient(145deg, #FFFBEB 0%, #FEF3C7 100%)',
                    border: '1.5px solid #FDE68A',
                    boxShadow: '0 4px 14px rgba(217, 119, 6, 0.08)'
                }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#B45309', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={16} /> समीक्षा हेतु लंबित
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#D97706', marginTop: '6px', letterSpacing: '-0.5px' }}>
                        {stats?.pendingApprovals || pendingApprovalsCount}
                    </div>
                    <div style={{ fontSize: '12px', color: '#92400E', marginTop: '4px', fontWeight: '700' }}>त्वरित निर्णय अपेक्षित</div>
                </div>

                <div style={{
                    padding: '18px 20px',
                    borderRadius: '20px',
                    background: 'linear-gradient(145deg, #F0FDF4 0%, #DCFCE7 100%)',
                    border: '1.5px solid #BBF7D0',
                    boxShadow: '0 4px 14px rgba(22, 163, 74, 0.08)'
                }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#15803D', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CheckCircle2 size={16} /> स्वीकृत पोस्टर व रील्स
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#16A34A', marginTop: '6px', letterSpacing: '-0.5px' }}>
                        {stats?.approvedApprovals || approvals.filter(a => a.status === 'APPROVED').length}
                    </div>
                    <div style={{ fontSize: '12px', color: '#166534', marginTop: '4px', fontWeight: '700' }}>सक्रिय प्रचार सामग्री</div>
                </div>

                <Link
                    href="/social/tasks"
                    style={{
                        textDecoration: 'none',
                        display: 'block',
                        padding: '18px 20px',
                        borderRadius: '20px',
                        background: 'linear-gradient(145deg, #EFF6FF 0%, #DBEAFE 100%)',
                        border: '1.5px solid #BFDBFE',
                        boxShadow: '0 4px 14px rgba(37, 99, 235, 0.08)',
                        transition: 'transform 0.15s ease'
                    }}
                >
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#1D4ED8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Share2 size={16} /> कुल सोशल टास्क
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#2563EB', marginTop: '6px', letterSpacing: '-0.5px' }}>
                        {tasks.length}
                    </div>
                    <div style={{ fontSize: '12px', color: '#1E40AF', marginTop: '4px', fontWeight: '700' }}>कार्यकर्ताओं को सौंपे गए →</div>
                </Link>

                <div style={{
                    padding: '18px 20px',
                    borderRadius: '20px',
                    background: 'linear-gradient(145deg, #FAF5FF 0%, #F3E8FF 100%)',
                    border: '1.5px solid #E9D5FF',
                    boxShadow: '0 4px 14px rgba(124, 58, 237, 0.08)'
                }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#7E22CE', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Trophy size={16} /> कुल एक्टिविटी (Like/Share)
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#7C3AED', marginTop: '6px', letterSpacing: '-0.5px' }}>
                        {tasks.reduce((acc, t) => acc + (t.likeCount || 0) + (t.commentCount || 0) + (t.shareCount || 0), 0)}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6B21A8', marginTop: '4px', fontWeight: '700' }}>कार्यकर्ताओं द्वारा अर्जित</div>
                </div>
            </div>

            {/* TAB 1: APPROVAL QUEUE */}
            {activeTab === 'APPROVIAL_QUEUE' && (
                <div>
                    {/* Filter Container: Status + Date Filters */}
                    <div style={{
                        background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                        padding: '16px 20px',
                        borderRadius: '20px',
                        border: '1.5px solid rgba(207, 214, 196, 0.6)',
                        boxShadow: '0 4px 14px rgba(90, 75, 60, 0.05)',
                        marginBottom: '22px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                        {/* Status Filter Pills */}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <span style={{ fontSize: '12px', fontWeight: '900', color: '#64748B', marginRight: '4px' }}>
                                स्थिति:
                            </span>
                            {[
                                { id: 'PENDING', label: '⏳ लंबित (Pending)', count: approvals.filter(a => a.status === 'PENDING').length },
                                { id: 'APPROVED', label: '✅ स्वीकृत (Approved)', count: approvals.filter(a => a.status === 'APPROVED').length },
                                { id: 'REJECTED', label: '❌ अस्वीकृत (Rejected)', count: approvals.filter(a => a.status === 'REJECTED').length },
                                { id: 'ALL', label: '📁 सभी सामग्री', count: approvals.length }
                            ].map(st => {
                                const isActive = filterStatus === st.id;
                                return (
                                    <button
                                        key={st.id}
                                        type="button"
                                        onClick={() => {
                                            setFilterStatus(st.id as any);
                                            setDisplayLimit(12);
                                        }}
                                        style={{
                                            padding: '8px 14px',
                                            borderRadius: '12px',
                                            border: isActive ? '1.5px solid #2563EB' : '1px solid rgba(207, 214, 196, 0.7)',
                                            background: isActive
                                                ? 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)'
                                                : 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                            color: isActive ? '#FFFFFF' : '#475569',
                                            fontWeight: '800',
                                            fontSize: '12px',
                                            cursor: 'pointer',
                                            boxShadow: isActive ? '0 3px 8px rgba(37, 99, 235, 0.28)' : '0 1px 3px rgba(0,0,0,0.04)',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            transition: 'all 0.15s ease'
                                        }}
                                    >
                                        <span>{st.label}</span>
                                        <span style={{
                                            padding: '1px 6px',
                                            borderRadius: '8px',
                                            fontSize: '10.5px',
                                            fontWeight: '900',
                                            background: isActive ? 'rgba(255,255,255,0.25)' : '#F1F5F9',
                                            color: isActive ? '#FFFFFF' : '#64748B'
                                        }}>
                                            {st.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Date Filter Pills */}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid rgba(207, 214, 196, 0.4)' }}>
                            <span style={{ fontSize: '12px', fontWeight: '900', color: '#64748B', marginRight: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Calendar size={13} /> तारीख:
                            </span>
                            {[
                                { id: 'ALL', label: 'सभी तारीखें' },
                                { id: 'TODAY', label: 'आज' },
                                { id: 'YESTERDAY', label: 'कल' },
                                { id: 'LAST_7_DAYS', label: 'पिछले 7 दिन' },
                                { id: 'THIS_MONTH', label: 'इस माह' },
                                { id: 'CUSTOM', label: '📅 कस्टम डेट' }
                            ].map(df => {
                                const isActive = dateFilter === df.id;
                                return (
                                    <button
                                        key={df.id}
                                        type="button"
                                        onClick={() => {
                                            setDateFilter(df.id as any);
                                            setDisplayLimit(12);
                                        }}
                                        style={{
                                            padding: '6px 12px',
                                            borderRadius: '10px',
                                            border: isActive ? '1.5px solid #059669' : '1px solid rgba(207, 214, 196, 0.7)',
                                            background: isActive
                                                ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                                                : 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                            color: isActive ? '#FFFFFF' : '#475569',
                                            fontWeight: '800',
                                            fontSize: '11.5px',
                                            cursor: 'pointer',
                                            boxShadow: isActive ? '0 2px 6px rgba(5, 150, 105, 0.25)' : '0 1px 2px rgba(0,0,0,0.04)',
                                            transition: 'all 0.15s ease'
                                        }}
                                    >
                                        {df.label}
                                    </button>
                                );
                            })}

                            {/* Custom Date Inputs when CUSTOM is active */}
                            {dateFilter === 'CUSTOM' && (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#FFFFFF', padding: '4px 8px', borderRadius: '10px', border: '1px solid #A7F3D0' }}>
                                    <input
                                        type="date"
                                        value={customStartDate}
                                        onChange={e => setCustomStartDate(e.target.value)}
                                        style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '3px 6px', fontSize: '11px', fontWeight: '700' }}
                                    />
                                    <span style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>से</span>
                                    <input
                                        type="date"
                                        value={customEndDate}
                                        onChange={e => setCustomEndDate(e.target.value)}
                                        style={{ border: '1px solid #CBD5E1', borderRadius: '6px', padding: '3px 6px', fontSize: '11px', fontWeight: '700' }}
                                    />
                                </div>
                            )}

                            {/* Showing Count Indicator */}
                            <span style={{ marginLeft: 'auto', fontSize: '11.5px', color: '#64748B', fontWeight: '700' }}>
                                कुल {dateFilteredApprovals.length} सामग्री
                            </span>
                        </div>
                    </div>

                    {/* Content Grid */}
                    {loading ? (
                        <div style={{ padding: '48px', textAlign: 'center', color: '#64748B', fontWeight: '700' }}>
                            सामग्री लोड हो रही है...
                        </div>
                    ) : visibleApprovals.length === 0 ? (
                        <div style={{
                            padding: '48px 24px',
                            textAlign: 'center',
                            borderRadius: '24px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            border: '1.5px dashed rgba(207, 214, 196, 0.9)',
                            boxShadow: '0 4px 14px rgba(90, 75, 60, 0.05)'
                        }}>
                            <div style={{ fontSize: '42px', marginBottom: '12px' }}>✅</div>
                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', margin: 0 }}>
                                कोई सामग्री नहीं मिली
                            </h3>
                            <p style={{ color: '#64748B', fontSize: '13px', marginTop: '6px', fontWeight: '600' }}>
                                चयनित स्थिति या तारीख के अनुसार कोई सामग्री उपलब्ध नहीं है।
                            </p>
                        </div>
                    ) : (
                        <>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                                {visibleApprovals.map((item: any) => {
                                    const isPending = item.status === 'PENDING';
                                    const isApproved = item.status === 'APPROVED';
                                    const isRejected = item.status === 'REJECTED';

                                    return (
                                        <div
                                            key={item.id}
                                            style={{
                                                borderRadius: '22px',
                                                border: isPending
                                                    ? '2px solid #F59E0B'
                                                    : isApproved
                                                        ? '1.5px solid #86EFAC'
                                                        : '1.5px solid #FECACA',
                                                background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                                                boxShadow: '0 8px 24px rgba(90, 75, 60, 0.08)',
                                                overflow: 'hidden',
                                                display: 'flex',
                                                flexDirection: 'column'
                                            }}
                                        >
                                            {/* Media Preview Box */}
                                            <div style={{ height: '200px', background: '#0F172A', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {item.contentType === 'POSTER' && (item.mediaUrls.startsWith('http') || item.mediaUrls.startsWith('/')) ? (
                                                    <img src={item.mediaUrls} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    <div style={{ textAlign: 'center', color: 'white', padding: '16px' }}>
                                                        {item.contentType === 'REEL' || item.contentType === 'VIDEO' ? (
                                                            <Video size={52} color="#F97316" style={{ margin: '0 auto 8px' }} />
                                                        ) : (
                                                            <ImageIcon size={52} color="#3B82F6" style={{ margin: '0 auto 8px' }} />
                                                        )}
                                                        <div style={{ fontSize: '13px', fontWeight: '800' }}>
                                                            {item.contentType === 'REEL' ? '🎬 सोशल मीडिया रील / वीडियो' : '🖼️ प्रचार पोस्टर'}
                                                        </div>
                                                    </div>
                                                )}

                                                <div style={{
                                                    position: 'absolute',
                                                    top: '12px',
                                                    right: '12px',
                                                    padding: '4px 10px',
                                                    borderRadius: '10px',
                                                    fontSize: '11px',
                                                    fontWeight: '900',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    background: isApproved ? '#22C55E' : isRejected ? '#EF4444' : '#F59E0B',
                                                    color: 'white',
                                                    boxShadow: '0 3px 8px rgba(0,0,0,0.3)'
                                                }}>
                                                    {isApproved && <><CheckCircle2 size={12} /> स्वीकृत</>}
                                                    {isPending && <><Clock size={12} /> निर्णय अपेक्षित</>}
                                                    {isRejected && <><XCircle size={12} /> अस्वीकृत</>}
                                                </div>

                                                {item.createdAt && (
                                                    <div style={{
                                                        position: 'absolute',
                                                        bottom: '8px',
                                                        left: '10px',
                                                        background: 'rgba(15, 23, 42, 0.75)',
                                                        color: 'white',
                                                        padding: '2px 8px',
                                                        borderRadius: '6px',
                                                        fontSize: '10.5px',
                                                        fontWeight: '700',
                                                        backdropFilter: 'blur(4px)'
                                                    }}>
                                                        📅 {new Date(item.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </div>
                                                )}
                                            </div>

                                            {/* Content Information */}
                                            <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                                <h3 style={{ fontSize: '16.5px', fontWeight: '900', color: '#0F172A', margin: '0 0 6px 0', lineHeight: 1.3 }}>
                                                    {item.title}
                                                </h3>

                                                {item.notes && (
                                                    <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px', lineHeight: 1.5, fontWeight: '500' }}>
                                                        {item.notes}
                                                    </p>
                                                )}

                                                {/* Creator Info */}
                                                <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '14px', fontWeight: '600' }}>
                                                    👤 अपलोड कर्ता: <span style={{ fontWeight: '800', color: '#1E293B' }}>{item.creator?.name || 'सोशल मीडिया इंचार्ज'}</span>
                                                </div>

                                                {/* Rejection Note Display */}
                                                {isRejected && item.rejectionReason && (
                                                    <div style={{
                                                        padding: '12px',
                                                        borderRadius: '12px',
                                                        background: '#FEF2F2',
                                                        border: '1px solid #FCA5A5',
                                                        marginBottom: '16px'
                                                    }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '800', color: '#B91C1C' }}>
                                                            <AlertTriangle size={14} /> अस्वीकृति का कारण:
                                                        </div>
                                                        <p style={{ fontSize: '12px', color: '#991B1B', marginTop: '4px', fontWeight: '600' }}>
                                                            {item.rejectionReason}
                                                        </p>
                                                    </div>
                                                )}

                                                {/* Action Buttons for Candidate/Manager */}
                                                {isPending ? (
                                                    <div style={{ marginTop: 'auto', display: 'flex', gap: '10px', paddingTop: '14px', borderTop: '1px solid rgba(207, 214, 196, 0.4)' }}>
                                                        <button
                                                            onClick={() => setRejectingItem(item)}
                                                            disabled={actionLoading}
                                                            style={{
                                                                flex: 1,
                                                                padding: '10px',
                                                                borderRadius: '12px',
                                                                border: '1.5px solid #FECACA',
                                                                background: 'linear-gradient(145deg, #FFFFFF 0%, #FEF2F2 100%)',
                                                                color: '#DC2626',
                                                                fontWeight: '800',
                                                                fontSize: '13px',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                gap: '6px',
                                                                boxShadow: '0 2px 6px rgba(220, 38, 38, 0.1)'
                                                            }}
                                                        >
                                                            <ThumbsDown size={14} /> अस्वीकृत
                                                        </button>
                                                        <button
                                                            onClick={() => handleApprove(item.id)}
                                                            disabled={actionLoading}
                                                            style={{
                                                                flex: 2,
                                                                padding: '10px',
                                                                borderRadius: '12px',
                                                                border: 'none',
                                                                background: 'linear-gradient(135deg, #16A34A 0%, #15803D 100%)',
                                                                color: 'white',
                                                                fontWeight: '900',
                                                                fontSize: '13px',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                gap: '6px',
                                                                boxShadow: '0 4px 14px rgba(22, 163, 74, 0.35)'
                                                            }}
                                                        >
                                                            <ThumbsUp size={14} /> स्वीकृत करें
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid rgba(207, 214, 196, 0.4)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>
                                                            समीक्षक: {item.approver?.name || 'कैंडिडेट'}
                                                        </div>
                                                        {item.mediaUrls && (
                                                            <a
                                                                href={item.mediaUrls}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                style={{ fontSize: '12px', color: '#2563EB', fontWeight: '800', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                            >
                                                                <ExternalLink size={12} /> मीडिया देखें
                                                            </a>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Load More Button for Clean Pagination (Avoids cluttering page) */}
                            {dateFilteredApprovals.length > displayLimit && (
                                <div style={{ textAlign: 'center', marginTop: '28px' }}>
                                    <button
                                        type="button"
                                        onClick={() => setDisplayLimit(prev => prev + 12)}
                                        style={{
                                            padding: '12px 28px',
                                            borderRadius: '14px',
                                            border: '1.5px solid rgba(207, 214, 196, 0.8)',
                                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                                            color: '#1E293B',
                                            fontWeight: '900',
                                            fontSize: '13.5px',
                                            cursor: 'pointer',
                                            boxShadow: '0 4px 14px rgba(90, 75, 60, 0.08)'
                                        }}
                                    >
                                        + और पुरानी सामग्री देखें (कुल {dateFilteredApprovals.length - displayLimit} और उपलब्ध)
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}

            {/* TAB 2: TASKS MONITOR */}
            {activeTab === 'TASKS_MONITOR' && (
                <div>
                    {tasks.length === 0 ? (
                        <div style={{
                            padding: '48px 24px',
                            textAlign: 'center',
                            borderRadius: '24px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            border: '1.5px dashed rgba(207, 214, 196, 0.9)',
                            boxShadow: '0 4px 14px rgba(90, 75, 60, 0.05)'
                        }}>
                            <div style={{ fontSize: '42px', marginBottom: '12px' }}>📢</div>
                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', margin: 0 }}>
                                कोई सक्रिय सोशल मीडिया टास्क नहीं
                            </h3>
                            <p style={{ color: '#64748B', fontSize: '13px', marginTop: '6px', fontWeight: '600' }}>
                                सोशल मीडिया इंचार्ज द्वारा बनाए गए टास्क यहां मॉनिटर किए जा सकेंगे।
                            </p>
                            <Link
                                href="/social/tasks"
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    marginTop: '16px',
                                    padding: '10px 20px',
                                    borderRadius: '12px',
                                    background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                                    color: 'white',
                                    fontWeight: '900',
                                    fontSize: '13px',
                                    textDecoration: 'none'
                                }}
                            >
                                <Plus size={16} /> नया सोशल टास्क बनाएं
                            </Link>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {tasks.map((task: any, idx: number) => (
                                <div
                                    key={idx}
                                    style={{
                                        borderRadius: '22px',
                                        border: '1.5px solid rgba(207, 214, 196, 0.6)',
                                        background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                                        padding: '22px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '16px',
                                        boxShadow: '0 4px 14px rgba(90, 75, 60, 0.06)'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontSize: '11px', fontWeight: '900', background: '#EFF6FF', color: '#2563EB', padding: '3px 8px', borderRadius: '8px', border: '1px solid #BFDBFE' }}>
                                                    {task.targetAudience}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '700' }}>
                                                    {new Date(task.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </span>
                                            </div>
                                            <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', marginTop: '6px', margin: '6px 0 0 0' }}>
                                                {task.title}
                                            </h3>
                                        </div>

                                        <div style={{ fontSize: '13px', fontWeight: '800', color: '#64748B' }}>
                                            👥 कुल वालंटियर: <span style={{ color: '#0F172A', fontWeight: '950' }}>{task.totalAssigned}</span>
                                        </div>
                                    </div>

                                    {/* Metrics Pill Grid */}
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                                        gap: '12px',
                                        background: 'linear-gradient(150deg, #F8FAFC 0%, #F1F5F9 100%)',
                                        padding: '14px 18px',
                                        borderRadius: '16px',
                                        border: '1px solid rgba(207, 214, 196, 0.5)'
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '11.5px', color: '#EA580C', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Heart size={13} /> लाइक किए गए
                                            </div>
                                            <div style={{ fontSize: '19px', fontWeight: '950', color: '#EA580C', marginTop: '2px' }}>{task.likeCount}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11.5px', color: '#2563EB', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <MessageSquare size={13} /> कमेंट किए गए
                                            </div>
                                            <div style={{ fontSize: '19px', fontWeight: '950', color: '#2563EB', marginTop: '2px' }}>{task.commentCount}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11.5px', color: '#16A34A', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Repeat size={13} /> शेयर किए गए
                                            </div>
                                            <div style={{ fontSize: '19px', fontWeight: '950', color: '#16A34A', marginTop: '2px' }}>{task.shareCount}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Rejection Modal with 3D Tactile Design */}
            {rejectingItem && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.65)',
                        backdropFilter: 'blur(8px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '16px'
                    }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setRejectingItem(null);
                    }}
                >
                    <div
                        style={{
                            width: '100%',
                            maxWidth: '500px',
                            borderRadius: '26px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            border: '2px solid rgba(255, 255, 255, 0.95)',
                            boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35)',
                            overflow: 'hidden'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div style={{
                            padding: '18px 24px',
                            borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)'
                        }}>
                            <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                                <AlertTriangle size={20} /> सामग्री अस्वीकृति का कारण
                            </h3>
                            <button
                                onClick={() => setRejectingItem(null)}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    border: '1px solid rgba(207, 214, 196, 0.6)',
                                    background: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748B'
                                }}
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={handleRejectSubmit} style={{ padding: '22px 24px' }}>
                            <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px', fontWeight: '600' }}>
                                कृपया सोशल मीडिया इंचार्ज के लिए संशोधन निर्देश या अस्वीकृति का स्पष्ट कारण लिखें:
                            </p>

                            <textarea
                                required
                                rows={4}
                                placeholder="उदा. फोटो में पार्टी का चुनाव चिन्ह स्पष्ट नहीं है, कृपया बदलकर दोबारा अपलोड करें..."
                                value={rejectionReason}
                                onChange={e => setRejectionReason(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '12px 14px',
                                    borderRadius: '14px',
                                    border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                    boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
                                    fontWeight: '700',
                                    fontSize: '13px',
                                    color: '#1E293B',
                                    outline: 'none',
                                    resize: 'vertical',
                                    marginBottom: '20px'
                                }}
                            />

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setRejectingItem(null)}
                                    style={{
                                        flex: 1,
                                        padding: '12px',
                                        background: 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                        border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                        borderRadius: '14px',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        color: '#475569',
                                        fontSize: '13px'
                                    }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    style={{
                                        flex: 2,
                                        padding: '12px',
                                        background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '14px',
                                        fontWeight: '900',
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 14px rgba(220, 38, 38, 0.35)',
                                        fontSize: '13px'
                                    }}
                                >
                                    {actionLoading ? 'प्रक्रियाधीन...' : '❌ अस्वीकृति दर्ज करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Direct Create Social Task Modal */}
            <CreateSocialTaskModal
                isOpen={showCreateTaskModal}
                onClose={() => setShowCreateTaskModal(false)}
                onSuccess={() => {
                    loadData();
                }}
            />
        </div>
    );
}
