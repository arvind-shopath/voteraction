'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import {
    getSocialMediaApprovals,
    uploadSocialMediaForApproval
} from '@/app/actions/social-media';
import {
    Plus, UploadCloud, CheckCircle2, Clock, XCircle,
    Image as ImageIcon, Video, Share2, Eye, Download,
    Filter, RefreshCcw, AlertTriangle, Sparkles, MessageSquare, ExternalLink
} from 'lucide-react';

export default function PostersAndReelsPage() {
    const { data: session }: any = useSession();
    const [approvals, setApprovals] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [form, setForm] = useState({
        title: '',
        contentType: 'POSTER' as 'POSTER' | 'REEL' | 'VIDEO' | 'POST',
        mediaUrls: '',
        notes: '',
        platform: 'ALL'
    });

    const userAsmId = session?.user?.assemblyId;
    const assemblyId = userAsmId ? parseInt(userAsmId.toString()) : 1;

    useEffect(() => {
        loadData();
    }, [filterStatus, userAsmId]);

    async function loadData() {
        setLoading(true);
        try {
            const data = await getSocialMediaApprovals(assemblyId, filterStatus);
            setApprovals(data || []);
        } catch (e) {
            console.error('Failed to load approvals:', e);
        } finally {
            setLoading(false);
        }
    }

    async function handleUpload(e: React.FormEvent) {
        e.preventDefault();
        if (!form.title.trim() || !form.mediaUrls.trim()) {
            alert('कृपया शीर्षक और मीडिया लिंक अवश्य भरें।');
            return;
        }

        setUploading(true);
        try {
            const res = await uploadSocialMediaForApproval({
                title: form.title,
                contentType: form.contentType,
                mediaUrls: form.mediaUrls,
                notes: form.notes,
                platform: form.platform,
                assemblyIdRaw: assemblyId
            });

            if (res.success) {
                alert('✅ सामग्री सफलतापूर्वक समीक्षा हेतु प्रत्याशी को भेज दी गई है!');
                setShowUploadModal(false);
                setForm({
                    title: '',
                    contentType: 'POSTER',
                    mediaUrls: '',
                    notes: '',
                    platform: 'ALL'
                });
                loadData();
            }
        } catch (err: any) {
            alert('त्रुटि: ' + (err.message || 'अपलोड विफल रहा'));
        } finally {
            setUploading(false);
        }
    }

    const pendingCount = approvals.filter(a => a.status === 'PENDING').length;
    const approvedCount = approvals.filter(a => a.status === 'APPROVED').length;
    const rejectedCount = approvals.filter(a => a.status === 'REJECTED').length;

    return (
        <div className="container" style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>🎨 पोस्टर और रील प्रबंधन</span>
                    </h1>
                    <p style={{ color: '#64748B', fontSize: '14px', marginTop: '4px', fontWeight: '600' }}>
                        प्रत्याशी एवं इलेक्शन मैनेजर के अप्रूवल हेतु नए पोस्टर व रील्स अपलोड करें
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        onClick={loadData}
                        style={{ padding: '10px 16px', background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#475569' }}
                    >
                        <RefreshCcw size={16} /> रीफ्रेश
                    </button>
                    <button
                        onClick={() => setShowUploadModal(true)}
                        style={{ padding: '10px 20px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', boxShadow: '0 4px 12px rgba(194, 65, 12, 0.25)' }}
                    >
                        <Plus size={18} /> नया अपलोड करें
                    </button>
                </div>
            </div>

            {/* Quick Status Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div
                    onClick={() => setFilterStatus('ALL')}
                    className="card"
                    style={{ padding: '20px', borderRadius: '18px', border: filterStatus === 'ALL' ? '2px solid var(--primary-bg)' : '1px solid #E2E8F0', background: 'white', cursor: 'pointer' }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>कुल सामग्री</div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#0F172A', marginTop: '6px' }}>{approvals.length}</div>
                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>पोस्टर व रील्स</div>
                </div>

                <div
                    onClick={() => setFilterStatus('PENDING')}
                    className="card"
                    style={{ padding: '20px', borderRadius: '18px', border: filterStatus === 'PENDING' ? '2px solid #D97706' : '1px solid #E2E8F0', background: '#FFFBEB', cursor: 'pointer' }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#B45309', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={16} /> समीक्षा हेतु लंबित
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#D97706', marginTop: '6px' }}>{pendingCount}</div>
                    <div style={{ fontSize: '12px', color: '#92400E', marginTop: '4px' }}>कैंडिडेट की मंजूरी प्रतीक्षित</div>
                </div>

                <div
                    onClick={() => setFilterStatus('APPROVED')}
                    className="card"
                    style={{ padding: '20px', borderRadius: '18px', border: filterStatus === 'APPROVED' ? '2px solid #16A34A' : '1px solid #E2E8F0', background: '#F0FDF4', cursor: 'pointer' }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#15803D', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CheckCircle2 size={16} /> स्वीकृत (Approved)
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#16A34A', marginTop: '6px' }}>{approvedCount}</div>
                    <div style={{ fontSize: '12px', color: '#166534', marginTop: '4px' }}>पब्लिश व शेयर हेतु तैयार</div>
                </div>

                <div
                    onClick={() => setFilterStatus('REJECTED')}
                    className="card"
                    style={{ padding: '20px', borderRadius: '18px', border: filterStatus === 'REJECTED' ? '2px solid #DC2626' : '1px solid #E2E8F0', background: '#FEF2F2', cursor: 'pointer' }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '800', color: '#B91C1C', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <XCircle size={16} /> अस्वीकृत (संशोधन)
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#DC2626', marginTop: '6px' }}>{rejectedCount}</div>
                    <div style={{ fontSize: '12px', color: '#991B1B', marginTop: '4px' }}>कारण सहित संशोधन अपेक्षित</div>
                </div>
            </div>

            {/* List / Grid of Approvals */}
            {loading ? (
                <div style={{ padding: '48px', textAlign: 'center', color: '#64748B', fontWeight: '700' }}>
                    सामग्री लोड हो रही है...
                </div>
            ) : approvals.length === 0 ? (
                <div className="card" style={{ padding: '48px', textAlign: 'center', borderRadius: '24px', background: 'white', border: '1px dashed #CBD5E1' }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>🎨</div>
                    <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#1E293B' }}>कोई सामग्री नहीं मिली</h3>
                    <p style={{ color: '#64748B', fontSize: '13px', marginTop: '6px' }}>
                        नया पोस्टर या रील अपलोड करने के लिए ऊपर दिए गए 'नया अपलोड करें' बटन पर क्लिक करें।
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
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
                                    border: isApproved ? '1px solid #86EFAC' : isRejected ? '1px solid #FECACA' : '1px solid #E2E8F0',
                                    background: 'white',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    flexDirection: 'column'
                                }}
                            >
                                <div style={{ height: '180px', background: '#0F172A', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {item.contentType === 'POSTER' && (item.mediaUrls.startsWith('http') || item.mediaUrls.startsWith('/')) ? (
                                        <img src={item.mediaUrls} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <div style={{ textAlign: 'center', color: 'white', padding: '16px' }}>
                                            {item.contentType === 'REEL' || item.contentType === 'VIDEO' ? (
                                                <Video size={48} color="#F97316" style={{ margin: '0 auto 8px' }} />
                                            ) : (
                                                <ImageIcon size={48} color="#3B82F6" style={{ margin: '0 auto 8px' }} />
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
                                        {isPending && <><Clock size={12} /> समीक्षाधीन</>}
                                        {isRejected && <><XCircle size={12} /> अस्वीकृत</>}
                                    </div>
                                </div>

                                <div style={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                    <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0F172A', marginBottom: '8px' }}>
                                        {item.title}
                                    </h3>

                                    {item.notes && (
                                        <p style={{ fontSize: '13px', color: '#475569', marginBottom: '12px', lineHeight: 1.5 }}>
                                            {item.notes}
                                        </p>
                                    )}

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

                                    <div style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>
                                            {new Date(item.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </div>

                                        {item.mediaUrls && (
                                            <a
                                                href={item.mediaUrls}
                                                target="_blank"
                                                rel="noreferrer"
                                                style={{
                                                    fontSize: '12px',
                                                    color: '#2563EB',
                                                    fontWeight: '800',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '4px',
                                                    textDecoration: 'none'
                                                }}
                                            >
                                                <ExternalLink size={14} /> लिंक खोलें
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Upload Modal */}
            {showUploadModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '520px', borderRadius: '24px', background: 'white', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A' }}>
                                🎨 नई सामग्री समीक्षा हेतु भेजें
                            </h2>
                            <button
                                onClick={() => setShowUploadModal(false)}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleUpload}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    सामग्री का प्रकार (Content Type) *
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, contentType: 'POSTER' })}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '12px',
                                            border: form.contentType === 'POSTER' ? '2px solid var(--primary-bg)' : '1px solid #E2E8F0',
                                            background: form.contentType === 'POSTER' ? '#FFF7ED' : 'white',
                                            fontWeight: '800',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            color: form.contentType === 'POSTER' ? 'var(--primary-bg)' : '#475569'
                                        }}
                                    >
                                        🖼️ पोस्टर (Image)
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setForm({ ...form, contentType: 'REEL' })}
                                        style={{
                                            padding: '12px',
                                            borderRadius: '12px',
                                            border: form.contentType === 'REEL' ? '2px solid var(--primary-bg)' : '1px solid #E2E8F0',
                                            background: form.contentType === 'REEL' ? '#FFF7ED' : 'white',
                                            fontWeight: '800',
                                            fontSize: '13px',
                                            cursor: 'pointer',
                                            color: form.contentType === 'REEL' ? 'var(--primary-bg)' : '#475569'
                                        }}
                                    >
                                        🎬 रील / वीडियो (Reel)
                                    </button>
                                </div>
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    शीर्षक (Title) *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="उदा. युवा सम्मेलन आमंत्रण पोस्टर"
                                    value={form.title}
                                    onChange={e => setForm({ ...form, title: e.target.value })}
                                    style={{ width: '100%', padding: '12px 16px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '14px' }}
                                />
                            </div>

                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    मीडिया यूआरएल / ड्राइव लिंक / इमेज लिंक *
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="https://drive.google.com/... या https://..."
                                    value={form.mediaUrls}
                                    onChange={e => setForm({ ...form, mediaUrls: e.target.value })}
                                    style={{ width: '100%', padding: '12px 16px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '14px' }}
                                />
                            </div>

                            <div style={{ marginBottom: '24px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    कैप्शन या विशेष निर्देश (Optional)
                                </label>
                                <textarea
                                    rows={3}
                                    placeholder="प्रत्याशी के लिए कोई संदेश या सोशल मीडिया कैप्शन सुझाव..."
                                    value={form.notes}
                                    onChange={e => setForm({ ...form, notes: e.target.value })}
                                    style={{ width: '100%', padding: '12px 16px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '14px', resize: 'vertical' }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowUploadModal(false)}
                                    style={{ flex: 1, padding: '12px', background: '#F1F5F9', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', color: '#475569' }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={uploading}
                                    style={{ flex: 2, padding: '12px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer' }}
                                >
                                    {uploading ? 'भेजा जा रहा है...' : '🚀 समीक्षा हेतु भेजें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
