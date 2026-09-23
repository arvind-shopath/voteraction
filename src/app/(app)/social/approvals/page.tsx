'use client';

import React, { useState, useEffect } from 'react';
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
    Heart, MessageSquare, Repeat, Trophy, ThumbsUp, ThumbsDown
} from 'lucide-react';

export default function SocialApprovalsPage() {
    const { data: session }: any = useSession();
    const [approvals, setApprovals] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'APPROVIAL_QUEUE' | 'TASKS_MONITOR'>('APPROVIAL_QUEUE');
    const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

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

    return (
        <div className="container" style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>📱 सोशल मीडिया प्रबंधन एवं अप्रूवल</span>
                    </h1>
                    <p style={{ color: '#64748B', fontSize: '14px', marginTop: '4px', fontWeight: '600' }}>
                        सोशल मीडिया इंचार्ज द्वारा अपलोड किए गए पोस्टर, रील्स व टास्क की समीक्षा व अप्रूवल
                    </p>
                </div>
                <button
                    onClick={loadData}
                    style={{ padding: '10px 16px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#475569' }}
                >
                    <RefreshCcw size={16} /> रीफ्रेश
                </button>
            </div>

            {/* Quick Stat Highlights */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div className="card" style={{ padding: '20px', borderRadius: '18px', background: '#FFFBEB', border: '1px solid #FDE68A' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#B45309', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={16} /> समीक्षा हेतु लंबित
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#D97706', marginTop: '6px' }}>
                        {stats?.pendingApprovals || pendingApprovalsCount}
                    </div>
                    <div style={{ fontSize: '12px', color: '#92400E', marginTop: '4px' }}>त्वरित निर्णय अपेक्षित</div>
                </div>

                <div className="card" style={{ padding: '20px', borderRadius: '18px', background: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#15803D', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CheckCircle2 size={16} /> स्वीकृत पोस्टर व रील्स
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#16A34A', marginTop: '6px' }}>
                        {stats?.approvedApprovals || approvals.filter(a => a.status === 'APPROVED').length}
                    </div>
                    <div style={{ fontSize: '12px', color: '#166534', marginTop: '4px' }}>सक्रिय प्रचार सामग्री</div>
                </div>

                <div className="card" style={{ padding: '20px', borderRadius: '18px', background: '#EFF6FF', border: '1px solid #BFDBFE' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#1D4ED8', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Share2 size={16} /> कुल सोशल टास्क
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#2563EB', marginTop: '6px' }}>
                        {tasks.length}
                    </div>
                    <div style={{ fontSize: '12px', color: '#1E40AF', marginTop: '4px' }}>कार्यकर्ताओं को सौंपे गए</div>
                </div>

                <div className="card" style={{ padding: '20px', borderRadius: '18px', background: '#FAF5FF', border: '1px solid #E9D5FF' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#7E22CE', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Trophy size={16} /> कुल एक्टिविटी (Like/Share)
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#7C3AED', marginTop: '6px' }}>
                        {tasks.reduce((acc, t) => acc + (t.likeCount || 0) + (t.commentCount || 0) + (t.shareCount || 0), 0)}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6B21A8', marginTop: '4px' }}>कार्यकर्ताओं द्वारा अर्जित</div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '8px', borderBottom: '2px solid #E2E8F0', marginBottom: '24px' }}>
                <button
                    onClick={() => setActiveTab('APPROVIAL_QUEUE')}
                    style={{
                        padding: '12px 20px',
                        border: 'none',
                        borderBottom: activeTab === 'APPROVIAL_QUEUE' ? '3px solid var(--primary-bg)' : '3px solid transparent',
                        background: 'transparent',
                        fontWeight: '800',
                        fontSize: '15px',
                        cursor: 'pointer',
                        color: activeTab === 'APPROVIAL_QUEUE' ? 'var(--primary-bg)' : '#64748B',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <span>🎨 पोस्टर व रील अप्रूवल</span>
                    {pendingApprovalsCount > 0 && (
                        <span style={{ padding: '2px 8px', borderRadius: '10px', background: '#EF4444', color: 'white', fontSize: '11px', fontWeight: '900' }}>
                            {pendingApprovalsCount}
                        </span>
                    )}
                </button>

                <button
                    onClick={() => setActiveTab('TASKS_MONITOR')}
                    style={{
                        padding: '12px 20px',
                        border: 'none',
                        borderBottom: activeTab === 'TASKS_MONITOR' ? '3px solid var(--primary-bg)' : '3px solid transparent',
                        background: 'transparent',
                        fontWeight: '800',
                        fontSize: '15px',
                        cursor: 'pointer',
                        color: activeTab === 'TASKS_MONITOR' ? 'var(--primary-bg)' : '#64748B',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <span>📢 सोशल टास्क मॉनिटर</span>
                </button>
            </div>

            {/* TAB 1: APPROVAL QUEUE */}
            {activeTab === 'APPROVIAL_QUEUE' && (
                <div>
                    {/* Filter Pills */}
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
                        {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map(st => (
                            <button
                                key={st}
                                onClick={() => setFilterStatus(st)}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '10px',
                                    border: filterStatus === st ? '2px solid var(--primary-bg)' : '1px solid #CBD5E1',
                                    background: filterStatus === st ? '#FFF7ED' : 'white',
                                    fontWeight: '800',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    color: filterStatus === st ? 'var(--primary-bg)' : '#475569'
                                }}
                            >
                                {st === 'PENDING' && '⏳ लंबित (Pending)'}
                                {st === 'APPROVED' && '✅ स्वीकृत (Approved)'}
                                {st === 'REJECTED' && '❌ अस्वीकृत (Rejected)'}
                                {st === 'ALL' && '📁 सभी सामग्री'}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div style={{ padding: '48px', textAlign: 'center', color: '#64748B', fontWeight: '700' }}>
                            सामग्री लोड हो रही है...
                        </div>
                    ) : approvals.length === 0 ? (
                        <div className="card" style={{ padding: '48px', textAlign: 'center', borderRadius: '24px', background: 'white', border: '1px dashed #CBD5E1' }}>
                            <div style={{ fontSize: '48px', marginBottom: '12px' }}>✅</div>
                            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#1E293B' }}>कोई लंबित सामग्री नहीं है</h3>
                            <p style={{ color: '#64748B', fontSize: '13px', marginTop: '6px' }}>
                                सोशल मीडिया इंचार्ज द्वारा अपलोड की गई नई सामग्री यहां दिखाई देगी।
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                            {approvals.map((item: any) => {
                                const isPending = item.status === 'PENDING';
                                const isApproved = item.status === 'APPROVED';
                                const isRejected = item.status === 'REJECTED';

                                return (
                                    <div
                                        key={item.id}
                                        className="card"
                                        style={{
                                            borderRadius: '20px',
                                            border: isPending ? '2px solid #F59E0B' : isApproved ? '1px solid #86EFAC' : '1px solid #FECACA',
                                            background: 'white',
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
                                                        <Video size={54} color="#F97316" style={{ margin: '0 auto 8px' }} />
                                                    ) : (
                                                        <ImageIcon size={54} color="#3B82F6" style={{ margin: '0 auto 8px' }} />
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
                                                borderRadius: '8px',
                                                fontSize: '11px',
                                                fontWeight: '900',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                background: isApproved ? '#22C55E' : isRejected ? '#EF4444' : '#F59E0B',
                                                color: 'white',
                                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                                            }}>
                                                {isApproved && <><CheckCircle2 size={12} /> स्वीकृत</>}
                                                {isPending && <><Clock size={12} /> निर्णय अपेक्षित</>}
                                                {isRejected && <><XCircle size={12} /> अस्वीकृत</>}
                                            </div>
                                        </div>

                                        {/* Content Information */}
                                        <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                <h3 style={{ fontSize: '17px', fontWeight: '800', color: '#0F172A' }}>
                                                    {item.title}
                                                </h3>
                                            </div>

                                            {item.notes && (
                                                <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px', lineHeight: 1.5 }}>
                                                    {item.notes}
                                                </p>
                                            )}

                                            {/* Creator Info */}
                                            <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '16px' }}>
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
                                                <div style={{ marginTop: 'auto', display: 'flex', gap: '10px', paddingTop: '16px', borderTop: '1px solid #F1F5F9' }}>
                                                    <button
                                                        onClick={() => setRejectingItem(item)}
                                                        disabled={actionLoading}
                                                        style={{
                                                            flex: 1,
                                                            padding: '10px',
                                                            borderRadius: '10px',
                                                            border: '1px solid #FECACA',
                                                            background: '#FEF2F2',
                                                            color: '#DC2626',
                                                            fontWeight: '800',
                                                            fontSize: '13px',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '6px'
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
                                                            borderRadius: '10px',
                                                            border: 'none',
                                                            background: '#16A34A',
                                                            color: 'white',
                                                            fontWeight: '800',
                                                            fontSize: '13px',
                                                            cursor: 'pointer',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '6px',
                                                            boxShadow: '0 2px 8px rgba(22, 163, 74, 0.3)'
                                                        }}
                                                    >
                                                        <ThumbsUp size={14} /> स्वीकृत करें
                                                    </button>
                                                </div>
                                            ) : (
                                                <div style={{ marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                    )}
                </div>
            )}

            {/* TAB 2: TASKS MONITOR */}
            {activeTab === 'TASKS_MONITOR' && (
                <div>
                    {tasks.length === 0 ? (
                        <div className="card" style={{ padding: '48px', textAlign: 'center', borderRadius: '24px', background: 'white', border: '1px dashed #CBD5E1' }}>
                            <div style={{ fontSize: '48px', marginBottom: '12px' }}>📢</div>
                            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#1E293B' }}>कोई सक्रिय सोशल मीडिया टास्क नहीं</h3>
                            <p style={{ color: '#64748B', fontSize: '13px', marginTop: '6px' }}>
                                सोशल मीडिया इंचार्ज द्वारा बनाए गए टास्क यहां मॉनिटर किए जा सकेंगे।
                            </p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {tasks.map((task: any, idx: number) => (
                                <div
                                    key={idx}
                                    className="card"
                                    style={{
                                        borderRadius: '20px',
                                        border: '1px solid #E2E8F0',
                                        background: 'white',
                                        padding: '24px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '16px'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontSize: '11px', fontWeight: '800', background: '#EFF6FF', color: '#2563EB', padding: '3px 8px', borderRadius: '6px' }}>
                                                    {task.targetAudience}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>
                                                    {new Date(task.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                                </span>
                                            </div>
                                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '6px' }}>
                                                {task.title}
                                            </h3>
                                        </div>

                                        <div style={{ fontSize: '13px', fontWeight: '800', color: '#64748B' }}>
                                            👥 कुल वालंटियर: <span style={{ color: '#0F172A' }}>{task.totalAssigned}</span>
                                        </div>
                                    </div>

                                    {/* Metrics Pill Grid */}
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                                        gap: '12px',
                                        background: '#F8FAFC',
                                        padding: '12px 16px',
                                        borderRadius: '14px',
                                        border: '1px solid #F1F5F9'
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '11px', color: '#EA580C', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Heart size={12} /> लाइक किए गए
                                            </div>
                                            <div style={{ fontSize: '18px', fontWeight: '900', color: '#EA580C', marginTop: '2px' }}>{task.likeCount}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11px', color: '#2563EB', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <MessageSquare size={12} /> कमेंट किए गए
                                            </div>
                                            <div style={{ fontSize: '18px', fontWeight: '900', color: '#2563EB', marginTop: '2px' }}>{task.commentCount}</div>
                                        </div>
                                        <div>
                                            <div style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Repeat size={12} /> शेयर किए गए
                                            </div>
                                            <div style={{ fontSize: '18px', fontWeight: '900', color: '#16A34A', marginTop: '2px' }}>{task.shareCount}</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Rejection Modal with Reason Input */}
            {rejectingItem && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '480px', borderRadius: '24px', background: 'white', padding: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <AlertTriangle size={20} /> सामग्री अस्वीकृति का कारण
                            </h3>
                            <button
                                onClick={() => setRejectingItem(null)}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleRejectSubmit}>
                            <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px' }}>
                                कृपया सोशल मीडिया इंचार्ज के लिए संशोधन निर्देश या अस्वीकृति का स्पष्ट कारण लिखें:
                            </p>

                            <textarea
                                required
                                rows={4}
                                placeholder="उदा. फोटो में पार्टी का चुनाव चिन्ह स्पष्ट नहीं है, कृपया बदलकर दोबारा भेजें..."
                                value={rejectionReason}
                                onChange={e => setRejectionReason(e.target.value)}
                                style={{ width: '100%', padding: '12px 16px', border: '1px solid #CBD5E1', borderRadius: '12px', fontSize: '13px', lineHeight: 1.5, resize: 'vertical', marginBottom: '20px' }}
                            />

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setRejectingItem(null)}
                                    style={{ flex: 1, padding: '12px', background: '#F1F5F9', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', color: '#475569' }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={actionLoading}
                                    style={{ flex: 2, padding: '12px', background: '#DC2626', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer' }}
                                >
                                    {actionLoading ? 'प्रक्रियाधीन...' : '❌ अस्वीकृति दर्ज करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

