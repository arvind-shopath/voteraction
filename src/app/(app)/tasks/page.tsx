'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { getWorkersInAssembly, createBulkTasks } from '@/app/actions/worker';
import {
    ListTodo, Plus, Search, CheckCircle2, Clock, AlertCircle,
    Image as ImageIcon, Loader2, X, Users, Filter, Trash2,
    ExternalLink, Check, UserCheck, Shield, ChevronRight
} from 'lucide-react';

const tactileInputStyle: React.CSSProperties = {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '14px',
    border: '1.5px solid rgba(207, 214, 196, 0.7)',
    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
    boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
    fontWeight: '700',
    fontSize: '13.5px',
    color: '#1E293B',
    outline: 'none',
};

const tactileLabelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '13px',
    fontWeight: '800',
    color: '#334155',
    marginBottom: '6px',
    letterSpacing: '-0.2px',
};

function getRoleBadge(type: string) {
    switch (type) {
        case 'ELECTION_MANAGER':
            return { label: 'इलेक्शन मैनेजर', bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' };
        case 'POLLING_STATION_INCHARGE':
            return { label: 'स्टेशन इंचार्ज', bg: '#EEF2FF', color: '#4338CA', border: '#C7D2FE' };
        case 'BOOTH_MANAGER':
            return { label: 'बूथ मैनेजर', bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' };
        case 'PANNA_PRAMUKH':
            return { label: 'पन्ना प्रमुख', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' };
        case 'SOCIAL_MEDIA_INCHARGE':
        case 'SOCIAL_MEDIA':
            return { label: 'सोशल मीडिया', bg: '#FDF4FF', color: '#A21CAF', border: '#F5D0FE' };
        default:
            return { label: 'ग्राउंड वालंटियर', bg: '#F8FAFC', color: '#475569', border: '#E2E8F0' };
    }
}

export default function TaskManagementPage() {
    const { data: session }: any = useSession();
    const assemblyId = session?.user?.assemblyId || 1;

    const [workers, setWorkers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: 'Medium',
        mediaUrls: '',
        targetType: 'All', // All, PollingStationIncharges, BoothManagers, PannaPramukhs, GroundWorkers, Selected
        selectedWorkerIds: [] as number[]
    });

    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchWorkers();
    }, []);

    async function fetchWorkers() {
        setLoading(true);
        try {
            if (typeof navigator !== 'undefined' && !navigator.onLine) {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                const tx = db.transaction('workers', 'readonly');
                const req = tx.objectStore('workers').getAll();
                req.onsuccess = () => {
                    let localWorkers = req.result || [];
                    if (localWorkers.length === 0) {
                        try {
                            const cached = localStorage.getItem('va_workers_cache');
                            if (cached) localWorkers = JSON.parse(cached);
                        } catch {}
                    }
                    const filtered = localWorkers.filter((w: any) => w.user?.role !== 'SOCIAL_MEDIA');
                    setWorkers(filtered);
                    setLoading(false);
                };
                req.onerror = () => {
                    try {
                        const cached = localStorage.getItem('va_workers_cache');
                        if (cached) {
                            const localWorkers = JSON.parse(cached);
                            setWorkers(localWorkers.filter((w: any) => w.user?.role !== 'SOCIAL_MEDIA'));
                        }
                    } catch {}
                    setLoading(false);
                };
                return;
            }

            const data = await getWorkersInAssembly(assemblyId).catch(async () => {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                const tx = db.transaction('workers', 'readonly');
                const req = tx.objectStore('workers').getAll();
                return new Promise((resolve) => {
                    req.onsuccess = () => resolve(req.result || []);
                    req.onerror = () => resolve([]);
                });
            });
            const filtered = (data as any[]).filter((w: any) => w.user?.role !== 'SOCIAL_MEDIA');
            setWorkers(filtered);
        } catch (e) {
            console.warn('[Tasks] Fetch workers error:', e);
        } finally {
            setLoading(false);
        }
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const data = new FormData();
        data.append('file', file);

        try {
            const res = await fetch('/api/upload', { method: 'POST', body: data });
            const json = await res.json();
            if (json.success) {
                setFormData(prev => ({ ...prev, mediaUrls: json.url }));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title.trim()) return alert('कृपया टास्क का शीर्षक लिखें');

        let targetIds: number[] = [];
        if (formData.targetType === 'All') {
            targetIds = workers.map(w => w.id);
        } else if (formData.targetType === 'PollingStationIncharges') {
            targetIds = workers.filter(w => w.type === 'POLLING_STATION_INCHARGE').map(w => w.id);
        } else if (formData.targetType === 'BoothManagers') {
            targetIds = workers.filter(w => w.type === 'BOOTH_MANAGER').map(w => w.id);
        } else if (formData.targetType === 'PannaPramukhs') {
            targetIds = workers.filter(w => w.type === 'PANNA_PRAMUKH').map(w => w.id);
        } else if (formData.targetType === 'GroundWorkers') {
            targetIds = workers.filter(w => w.type === 'FIELD' || w.type === 'SOCIAL_MEDIA').map(w => w.id);
        } else {
            targetIds = formData.selectedWorkerIds;
        }

        if (targetIds.length === 0) {
            return alert('कृपया कम से कम एक वालंटियर चुनें');
        }

        setSubmitting(true);
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

        if (isOffline) {
            try {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                const tx = db.transaction('write_queue', 'readwrite');
                tx.objectStore('write_queue').add({
                    url: '/api/tasks/create',
                    method: 'POST',
                    body: {
                        title: formData.title.trim(),
                        description: formData.description.trim(),
                        priority: formData.priority,
                        workerIds: targetIds,
                        assemblyId,
                        mediaUrls: formData.mediaUrls
                    },
                    createdAt: Date.now()
                });
                alert('✅ टास्क स्थानीय रूप से सुरक्षित हो गया है! जैसे ही इंटरनेट जुड़ेगा, यह तुरंत वालंटियर्स को असाइन हो जाएगा।');
                setIsModalOpen(false);
                setFormData({
                    title: '',
                    description: '',
                    priority: 'Medium',
                    mediaUrls: '',
                    targetType: 'All',
                    selectedWorkerIds: []
                });
                setSearchQuery('');
            } catch (err) {
                alert('ऑफलाइन सुरक्षित करने में त्रुटि आई');
            } finally {
                setSubmitting(false);
            }
            return;
        }

        try {
            await createBulkTasks({
                title: formData.title.trim(),
                description: formData.description.trim(),
                priority: formData.priority,
                workerIds: targetIds,
                assemblyId,
                mediaUrls: formData.mediaUrls
            });
            alert('✅ टास्क सफलतापूर्वक असाइन कर दिए गए हैं!');
            setIsModalOpen(false);
            setFormData({
                title: '',
                description: '',
                priority: 'Medium',
                mediaUrls: '',
                targetType: 'All',
                selectedWorkerIds: []
            });
            setSearchQuery('');
        } catch (err) {
            alert('टास्क असाइन करने में विफल');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleWorkerSelection = (id: number) => {
        setFormData(prev => ({
            ...prev,
            selectedWorkerIds: prev.selectedWorkerIds.includes(id)
                ? prev.selectedWorkerIds.filter(wid => wid !== id)
                : [...prev.selectedWorkerIds, id]
        }));
    };

    const filteredWorkers = workers.filter(w =>
        w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (w.mobile && w.mobile.includes(searchQuery))
    );

    // Compute bulk targets count
    const targetCount = formData.targetType === 'All'
        ? workers.length
        : formData.targetType === 'PollingStationIncharges'
            ? workers.filter(w => w.type === 'POLLING_STATION_INCHARGE').length
            : formData.targetType === 'BoothManagers'
                ? workers.filter(w => w.type === 'BOOTH_MANAGER').length
                : formData.targetType === 'PannaPramukhs'
                    ? workers.filter(w => w.type === 'PANNA_PRAMUKH').length
                    : formData.targetType === 'GroundWorkers'
                        ? workers.filter(w => w.type === 'FIELD' || w.type === 'SOCIAL_MEDIA').length
                        : formData.selectedWorkerIds.length;

    const targetTypeLabels: Record<string, string> = {
        All: 'सभी कार्यकर्ता',
        PollingStationIncharges: 'पोलिंग स्टेशन इंचार्ज',
        BoothManagers: 'बूथ मैनेजर्स',
        PannaPramukhs: 'पन्ना प्रमुख',
        GroundWorkers: 'ग्राउंड वालंटियर्स',
        Selected: 'चयनित कार्यकर्ता'
    };

    return (
        <div style={{ paddingBottom: '60px' }}>
            {/* Page Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '24px', fontWeight: '950', color: '#0F172A', letterSpacing: '-0.5px', margin: 0 }}>
                        टास्क मैनेजमेंट (Task Management)
                    </h1>
                    <p style={{ color: '#64748B', marginTop: '4px', fontSize: '13.5px', fontWeight: '600' }}>
                        कार्यकर्ताओं को टास्क दें और उनकी प्रोग्रेस व प्वाइंट्स ट्रैक करें
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                        onClick={() => {
                            setIsModalOpen(true);
                            setSearchQuery('');
                        }}
                        style={{
                            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                            color: 'white',
                            border: 'none',
                            padding: '12px 24px',
                            borderRadius: '16px',
                            fontWeight: '900',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            boxShadow: '0 6px 18px rgba(239, 68, 68, 0.35)',
                            fontSize: '14px',
                            letterSpacing: '-0.2px'
                        }}
                    >
                        <Plus size={18} strokeWidth={2.5} />
                        नया टास्क बनाएं
                    </button>
                </div>
            </div>

            {/* KPI Stat Card */}
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                <div style={{
                    padding: '20px 24px',
                    borderRadius: '22px',
                    background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                    border: '1.5px solid rgba(207, 214, 196, 0.6)',
                    boxShadow: '0 4px 14px rgba(90, 75, 60, 0.06)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px'
                }}>
                    <div style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '16px',
                        background: 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)',
                        border: '1.5px solid #BFDBFE',
                        color: '#2563EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                    }}>
                        <Users size={26} />
                    </div>
                    <div>
                        <div style={{ fontSize: '13px', fontWeight: '800', color: '#64748B' }}>कुल पंजीकृत वालंटियर्स</div>
                        <div style={{ fontSize: '26px', fontWeight: '950', color: '#0F172A', marginTop: '2px', letterSpacing: '-0.5px' }}>
                            {loading ? '...' : workers.length.toLocaleString('hi-IN')}
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal for Creating Task - 3D Tactile Theme with Pinned Header & Sticky Footer */}
            {isModalOpen && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        background: 'rgba(15, 23, 42, 0.65)',
                        backdropFilter: 'blur(8px)',
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '16px',
                        overflowY: 'auto'
                    }}
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setIsModalOpen(false);
                    }}
                >
                    <div
                        style={{
                            width: '100%',
                            maxWidth: '780px',
                            maxHeight: '90vh',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #FAF8F5 100%)',
                            borderRadius: '26px',
                            border: '2px solid rgba(255, 255, 255, 0.95)',
                            boxShadow: '0 25px 60px -15px rgba(15, 23, 42, 0.35), 0 0 0 1px rgba(0,0,0,0.06)',
                            overflow: 'hidden',
                            display: 'flex',
                            flexDirection: 'column',
                            margin: 'auto'
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* PINNED HEADER - Never scrolls away */}
                        <div
                            style={{
                                padding: '18px 24px',
                                borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                                flexShrink: 0
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div
                                    style={{
                                        width: '42px',
                                        height: '42px',
                                        borderRadius: '14px',
                                        background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.35)',
                                        flexShrink: 0
                                    }}
                                >
                                    <ListTodo size={22} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: 950, color: '#0F172A', margin: 0, letterSpacing: '-0.3px' }}>
                                        नया टास्क बनाएं
                                    </h3>
                                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748B', fontWeight: 700 }}>
                                        कार्यकर्ताओं को असाइन करने हेतु कार्य विवरण व निर्देश दर्ज करें
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                title="बंद करें (Close)"
                                style={{
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '50%',
                                    border: '1px solid rgba(207, 214, 196, 0.6)',
                                    background: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    color: '#64748B',
                                    boxShadow: '0 2px 6px rgba(90, 75, 60, 0.1)',
                                    transition: 'all 0.15s ease'
                                }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* SCROLLABLE FORM BODY - Stays inside viewport */}
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                            <div style={{ padding: '22px 26px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {/* Left Column: Task Details */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                        <div>
                                            <label style={tactileLabelStyle}>
                                                टास्क का नाम (Title) <span style={{ color: '#EF4444' }}>*</span>
                                            </label>
                                            <input
                                                required
                                                type="text"
                                                placeholder="जैसे: बूथ 45 पर मतदाता सूची का सत्यापन..."
                                                value={formData.title}
                                                onChange={e => setFormData({ ...formData, title: e.target.value })}
                                                style={tactileInputStyle}
                                            />
                                        </div>

                                        <div>
                                            <label style={tactileLabelStyle}>टास्क की जानकारी (Description)</label>
                                            <textarea
                                                rows={3}
                                                placeholder="काम का विवरण व निर्देश विस्तार से लिखें..."
                                                value={formData.description}
                                                onChange={e => setFormData({ ...formData, description: e.target.value })}
                                                style={{ ...tactileInputStyle, minHeight: '90px', resize: 'vertical' }}
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label style={tactileLabelStyle}>प्राथमिकता (Priority)</label>
                                                <select
                                                    value={formData.priority}
                                                    onChange={e => setFormData({ ...formData, priority: e.target.value })}
                                                    style={{ ...tactileInputStyle, background: '#FFFFFF' }}
                                                >
                                                    <option value="Low">🟢 सामान्य (Low)</option>
                                                    <option value="Medium">🟡 मध्यम (Medium)</option>
                                                    <option value="High">🟠 उच्च (High)</option>
                                                    <option value="Urgent">🔴 अति आवश्यक (Urgent)</option>
                                                </select>
                                            </div>

                                            <div>
                                                <label style={tactileLabelStyle}>मीडिया (फोटो/वीडियो)</label>
                                                {!formData.mediaUrls ? (
                                                    <div style={{ position: 'relative' }}>
                                                        <input
                                                            type="file"
                                                            accept="image/*,video/*"
                                                            onChange={handleFileUpload}
                                                            style={{ width: '100%', opacity: 0, position: 'absolute', top: 0, left: 0, bottom: 0, cursor: 'pointer', zIndex: 10 }}
                                                        />
                                                        <div style={{
                                                            padding: '10px',
                                                            background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                                            border: '1.5px dashed rgba(207, 214, 196, 0.9)',
                                                            borderRadius: '14px',
                                                            textAlign: 'center',
                                                            fontSize: '12px',
                                                            color: '#475569',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '6px',
                                                            cursor: 'pointer',
                                                            minHeight: '44px'
                                                        }}>
                                                            {uploading ? (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2563EB', fontWeight: '800' }}>
                                                                    <Loader2 size={16} className="animate-spin" /> अपलोड हो रहा है...
                                                                </div>
                                                            ) : (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2563EB', fontWeight: '800' }}>
                                                                    <ImageIcon size={16} /> <span>+ मीडिया जोड़ें</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', border: '1px solid #CBD5E1', background: '#0F172A', maxHeight: '56px' }}>
                                                        {/\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(formData.mediaUrls) ? (
                                                            <div style={{ padding: '8px 12px', color: '#38BDF8', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                🎬 वीडियो संलग्न है
                                                            </div>
                                                        ) : (
                                                            <img
                                                                src={formData.mediaUrls}
                                                                alt="Upload preview"
                                                                style={{ width: '100%', height: '56px', objectFit: 'cover', display: 'block' }}
                                                            />
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData(prev => ({ ...prev, mediaUrls: '' }))}
                                                            style={{
                                                                position: 'absolute',
                                                                top: '4px',
                                                                right: '4px',
                                                                background: '#EF4444',
                                                                color: 'white',
                                                                border: 'none',
                                                                borderRadius: '6px',
                                                                padding: '2px 6px',
                                                                fontSize: '10px',
                                                                fontWeight: '800',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '2px',
                                                                zIndex: 20
                                                            }}
                                                        >
                                                            <Trash2 size={10} /> हटाएं
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Worker Assignment */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                                <label style={{ ...tactileLabelStyle, marginBottom: 0 }}>
                                                    किसे असाइन करना है? (Assign To)
                                                </label>
                                                <span style={{ fontSize: '11px', fontWeight: '800', color: '#2563EB', background: '#EFF6FF', padding: '2px 8px', borderRadius: '8px', border: '1px solid #BFDBFE' }}>
                                                    लक्ष्य: {targetCount} कार्यकर्ता
                                                </span>
                                            </div>

                                            {/* Role Category Pills */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '12px' }}>
                                                {[
                                                    { id: 'All', label: '👥 सभी को' },
                                                    { id: 'PollingStationIncharges', label: '🏫 स्टेशन इंचार्ज' },
                                                    { id: 'BoothManagers', label: '🏢 बूथ मैनेजर्स' },
                                                    { id: 'PannaPramukhs', label: '📄 पन्ना प्रमुख' },
                                                    { id: 'GroundWorkers', label: '🚶‍♂️ ग्राउंड वालंटियर' },
                                                    { id: 'Selected', label: '🎯 चयनित (Select)' },
                                                ].map(pill => {
                                                    const isCurrent = formData.targetType === pill.id;
                                                    return (
                                                        <button
                                                            key={pill.id}
                                                            type="button"
                                                            onClick={() => {
                                                                setFormData({ ...formData, targetType: pill.id });
                                                                if (pill.id !== 'Selected') {
                                                                    setSearchQuery('');
                                                                }
                                                            }}
                                                            style={{
                                                                padding: '8px 4px',
                                                                borderRadius: '10px',
                                                                border: isCurrent ? '1.5px solid #DC2626' : '1px solid rgba(207, 214, 196, 0.7)',
                                                                background: isCurrent
                                                                    ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                                                                    : 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                                                color: isCurrent ? '#FFFFFF' : '#475569',
                                                                fontSize: '11.5px',
                                                                fontWeight: '800',
                                                                cursor: 'pointer',
                                                                boxShadow: isCurrent ? '0 3px 8px rgba(239, 68, 68, 0.28)' : '0 1px 3px rgba(0,0,0,0.04)',
                                                                textAlign: 'center',
                                                                whiteSpace: 'nowrap',
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                transition: 'all 0.15s ease'
                                                            }}
                                                        >
                                                            {pill.label}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Bulk Selection Summary (When not in 'Selected' mode) */}
                                        {formData.targetType !== 'Selected' && (
                                            <div style={{
                                                padding: '16px',
                                                background: 'linear-gradient(150deg, #F0FDF4 0%, #DCFCE7 100%)',
                                                borderRadius: '16px',
                                                border: '1.5px solid #BBF7D0',
                                                boxShadow: 'inset 0 1px 2px #FFFFFF',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px'
                                            }}>
                                                <div style={{
                                                    width: '40px',
                                                    height: '40px',
                                                    borderRadius: '12px',
                                                    background: '#16A34A',
                                                    color: 'white',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexShrink: 0,
                                                    boxShadow: '0 3px 8px rgba(22, 163, 74, 0.25)'
                                                }}>
                                                    <Check size={20} strokeWidth={3} />
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '13.5px', fontWeight: '900', color: '#166534' }}>
                                                        {targetTypeLabels[formData.targetType]} समूह चुना गया
                                                    </div>
                                                    <div style={{ fontSize: '12px', fontWeight: '700', color: '#15803D', marginTop: '2px' }}>
                                                        कुल {targetCount} कार्यकर्ताओं को यह टास्क एक साथ सीधे असाइन होगा
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Single / Custom Selection Mode: "सिर्फ सर्च पर दिखाई देंगे" */}
                                        {formData.targetType === 'Selected' && (
                                            <div style={{
                                                background: 'linear-gradient(150deg, #F8FAFC 0%, #F1F5F9 100%)',
                                                padding: '14px',
                                                borderRadius: '16px',
                                                border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                                boxShadow: 'inset 0 1px 2px #FFFFFF',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '10px'
                                            }}>
                                                {/* Search Input Box */}
                                                <div style={{ position: 'relative' }}>
                                                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                                    <input
                                                        type="text"
                                                        placeholder="🔍 नाम या मोबाइल नंबर लिखकर खोजें..."
                                                        value={searchQuery}
                                                        onChange={e => setSearchQuery(e.target.value)}
                                                        style={{
                                                            ...tactileInputStyle,
                                                            background: '#FFFFFF',
                                                            padding: '9px 34px 9px 36px',
                                                            fontSize: '12.5px'
                                                        }}
                                                    />
                                                    {searchQuery && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSearchQuery('')}
                                                            style={{
                                                                position: 'absolute',
                                                                right: '10px',
                                                                top: '50%',
                                                                transform: 'translateY(-50%)',
                                                                background: '#E2E8F0',
                                                                border: 'none',
                                                                borderRadius: '50%',
                                                                width: '18px',
                                                                height: '18px',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                color: '#475569',
                                                                cursor: 'pointer'
                                                            }}
                                                        >
                                                            <X size={12} />
                                                        </button>
                                                    )}
                                                </div>

                                                {/* Already Selected Worker Chips / Counter */}
                                                {formData.selectedWorkerIds.length > 0 && (
                                                    <div style={{ background: '#FFFFFF', padding: '8px 10px', borderRadius: '10px', border: '1px solid #BFDBFE' }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#1D4ED8' }}>
                                                                ✅ {formData.selectedWorkerIds.length} कार्यकर्ता चयनित
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => setFormData({ ...formData, selectedWorkerIds: [] })}
                                                                style={{ fontSize: '10.5px', color: '#EF4444', fontWeight: '800', background: 'none', border: 'none', cursor: 'pointer' }}
                                                            >
                                                                सभी हटाएं
                                                            </button>
                                                        </div>
                                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', maxHeight: '60px', overflowY: 'auto' }}>
                                                            {formData.selectedWorkerIds.map(id => {
                                                                const w = workers.find(item => item.id === id);
                                                                if (!w) return null;
                                                                return (
                                                                    <span
                                                                        key={id}
                                                                        style={{
                                                                            display: 'inline-flex',
                                                                            alignItems: 'center',
                                                                            gap: '4px',
                                                                            background: '#EFF6FF',
                                                                            border: '1px solid #BFDBFE',
                                                                            color: '#1E40AF',
                                                                            padding: '2px 8px',
                                                                            borderRadius: '6px',
                                                                            fontSize: '11px',
                                                                            fontWeight: '700'
                                                                        }}
                                                                    >
                                                                        {w.name}
                                                                        <X
                                                                            size={12}
                                                                            style={{ cursor: 'pointer', color: '#EF4444' }}
                                                                            onClick={() => toggleWorkerSelection(id)}
                                                                        />
                                                                    </span>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Search Results Area - ONLY APPEARS WHEN SEARCHING! */}
                                                {searchQuery.trim().length === 0 ? (
                                                    <div style={{
                                                        padding: '20px 14px',
                                                        textAlign: 'center',
                                                        background: '#FFFFFF',
                                                        borderRadius: '12px',
                                                        border: '1.5px dashed rgba(207, 214, 196, 0.8)',
                                                        color: '#64748B'
                                                    }}>
                                                        <Search size={22} style={{ margin: '0 auto 6px auto', opacity: 0.5, color: '#3B82F6' }} />
                                                        <div style={{ fontSize: '13px', fontWeight: '800', color: '#334155' }}>
                                                            कार्यकर्ता खोजने के लिए ऊपर टाइप करें
                                                        </div>
                                                        <div style={{ fontSize: '11.5px', color: '#94A3B8', marginTop: '2px' }}>
                                                            नाम या मोबाइल नंबर लिखते ही कार्यकर्ता यहाँ दिखाई देंगे
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div style={{
                                                        maxHeight: '180px',
                                                        overflowY: 'auto',
                                                        background: '#FFFFFF',
                                                        borderRadius: '12px',
                                                        border: '1px solid rgba(207, 214, 196, 0.6)',
                                                        padding: '6px'
                                                    }}>
                                                        {filteredWorkers.length === 0 ? (
                                                            <div style={{ padding: '16px', textAlign: 'center', color: '#94A3B8', fontSize: '12.5px', fontWeight: '700' }}>
                                                                "{searchQuery}" से कोई कार्यकर्ता नहीं मिला
                                                            </div>
                                                        ) : (
                                                            filteredWorkers.map(w => {
                                                                const isSelected = formData.selectedWorkerIds.includes(w.id);
                                                                const badge = getRoleBadge(w.type);
                                                                return (
                                                                    <div
                                                                        key={w.id}
                                                                        onClick={() => toggleWorkerSelection(w.id)}
                                                                        style={{
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            justifyContent: 'space-between',
                                                                            padding: '8px 10px',
                                                                            borderRadius: '8px',
                                                                            cursor: 'pointer',
                                                                            background: isSelected ? '#EFF6FF' : 'transparent',
                                                                            border: isSelected ? '1px solid #BFDBFE' : '1px solid transparent',
                                                                            marginBottom: '3px',
                                                                            transition: 'all 0.1s ease'
                                                                        }}
                                                                    >
                                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                            <input
                                                                                type="checkbox"
                                                                                checked={isSelected}
                                                                                onChange={() => {}}
                                                                                style={{ width: '15px', height: '15px', cursor: 'pointer', accentColor: '#2563EB' }}
                                                                            />
                                                                            <div>
                                                                                <div style={{ fontSize: '13px', fontWeight: '800', color: isSelected ? '#1D4ED8' : '#1E293B' }}>
                                                                                    {w.name}
                                                                                </div>
                                                                                {w.mobile && (
                                                                                    <div style={{ fontSize: '11px', color: '#64748B' }}>
                                                                                        📱 {w.mobile}
                                                                                    </div>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <span style={{
                                                                            fontSize: '10.5px',
                                                                            fontWeight: '800',
                                                                            color: badge.color,
                                                                            background: badge.bg,
                                                                            border: `1px solid ${badge.border}`,
                                                                            padding: '2px 7px',
                                                                            borderRadius: '6px'
                                                                        }}>
                                                                            {badge.label}
                                                                        </span>
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* PINNED STICKY FOOTER - Never scrolls away or gets cut off */}
                            <div
                                style={{
                                    padding: '16px 24px',
                                    borderTop: '1px solid rgba(207, 214, 196, 0.5)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: 'linear-gradient(150deg, #FAF8F5 0%, #F4F0E8 100%)',
                                    gap: '12px',
                                    flexShrink: 0
                                }}
                            >
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    style={{
                                        flex: 1,
                                        maxWidth: '140px',
                                        padding: '12px 18px',
                                        borderRadius: '14px',
                                        border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                        background: 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                        color: '#64748B',
                                        fontWeight: '800',
                                        fontSize: '13.5px',
                                        cursor: 'pointer',
                                        boxShadow: '0 2px 6px rgba(90, 75, 60, 0.08)'
                                    }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{
                                        flex: 2,
                                        padding: '12px 24px',
                                        borderRadius: '14px',
                                        border: 'none',
                                        background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                                        color: 'white',
                                        fontWeight: '900',
                                        fontSize: '14px',
                                        cursor: submitting ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 6px 18px rgba(239, 68, 68, 0.35)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        opacity: submitting ? 0.7 : 1
                                    }}
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 size={18} className="animate-spin" />
                                            <span>असाइन किया जा रहा है...</span>
                                        </>
                                    ) : (
                                        <>
                                            <ListTodo size={18} />
                                            <span>टास्क असाइन करें</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .animate-spin {
                    animation: spin 1s linear infinite;
                }
            `}</style>
        </div>
    );
}
