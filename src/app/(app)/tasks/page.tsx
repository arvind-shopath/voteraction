'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { getWorkersInAssembly, createBulkTasks } from '@/app/actions/worker';
import { ListTodo, Plus, Search, CheckCircle2, Clock, AlertCircle, Image as ImageIcon, Loader2, X, Users, Filter, Trash2, ExternalLink } from 'lucide-react';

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
        targetType: 'All', // All, BoothManagers, PannaPramukhs, GroundWorkers, Selected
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
        if (!formData.title) return alert('कृपया टास्क का शीर्षक लिखें');

        let targetIds: number[] = [];
        if (formData.targetType === 'All') {
            targetIds = workers.map(w => w.id);
        } else if (formData.targetType === 'BoothManagers') {
            targetIds = workers.filter(w => w.type === 'BOOTH_MANAGER').map(w => w.id);
        } else if (formData.targetType === 'PannaPramukhs') {
            targetIds = workers.filter(w => w.type === 'PANNA_PRAMUKH').map(w => w.id);
        } else if (formData.targetType === 'GroundWorkers') {
            targetIds = workers.filter(w => w.type === 'FIELD' || w.type === 'SOCIAL_MEDIA').map(w => w.id);
        } else {
            targetIds = formData.selectedWorkerIds;
        }

        if (targetIds.length === 0) return alert('कृपया कम से कम एक वालंटियर चुनें');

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
                        title: formData.title,
                        description: formData.description,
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
            } catch (err) {
                alert('ऑफलाइन सुरक्षित करने में त्रुटि आई');
            } finally {
                setSubmitting(false);
            }
            return;
        }

        try {
            await createBulkTasks({
                title: formData.title,
                description: formData.description,
                priority: formData.priority,
                workerIds: targetIds,
                assemblyId,
                mediaUrls: formData.mediaUrls
            });
            alert('टास्क सफलतापूर्वक असाइन कर दिए गए हैं!');
            setIsModalOpen(false);
            setFormData({
                title: '',
                description: '',
                priority: 'Medium',
                mediaUrls: '',
                targetType: 'All',
                selectedWorkerIds: []
            });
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
        w.mobile?.includes(searchQuery)
    );

    return (
        <div style={{ paddingBottom: '60px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '24px', fontWeight: '800', color: '#1E293B' }}>टास्क मैनेजमेंट (Task Management)</h1>
                    <p style={{ color: '#64748B', marginTop: '4px' }}>वालंटियर्स को टास्क दें और उनकी प्रोग्रेस व प्वाइंट्स ट्रैक करें</p>
                </div>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        style={{ background: 'var(--primary-bg)', color: 'white', border: 'none', padding: '12px 22px', borderRadius: '14px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontSize: '14px' }}
                    >
                        <Plus size={18} /> + नया टास्क असाइन करें
                    </button>
                </div>
            </div>

            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '32px' }}>
                <div className="card" style={{ padding: '24px', borderRadius: '20px', background: 'white', border: '1px solid #E2E8F0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ padding: '12px', background: '#F1F5F9', borderRadius: '14px', color: '#64748B' }}><Users size={24} /></div>
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>कुल वालंटियर्स</div>
                            <div style={{ fontSize: '24px', fontWeight: '900', color: '#1E293B' }}>{workers.length}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal for Creating Task */}
            {isModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '10px', backdropFilter: 'blur(4px)' }}>
                    <div className="card w-full max-w-[800px] max-h-[92vh] overflow-y-auto p-4 sm:p-8 rounded-2xl sm:rounded-3xl relative bg-white shadow-2xl">
                        <button onClick={() => setIsModalOpen(false)} style={{ position: 'absolute', right: '16px', top: '16px', background: '#F1F5F9', border: 'none', width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#64748B' }}>
                            <X size={20} />
                        </button>

                        <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <ListTodo size={22} color="var(--primary-bg)" /> नया टास्क बनाएं
                        </h2>

                        <form onSubmit={handleSubmit}>
                            <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-5">
                                {/* Left Side: Details */}
                                <div>
                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>टास्क का नाम (Title)</label>
                                        <input
                                            type="text"
                                            placeholder="जैसे: मतदाता सूची का सत्यापन..."
                                            value={formData.title}
                                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                                            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '14px' }}
                                        />
                                    </div>

                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>टास्क की जानकारी (Description)</label>
                                        <textarea
                                            placeholder="काम का विवरण विस्तार से लिखें..."
                                            value={formData.description}
                                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                                            style={{ width: '100%', height: '100px', padding: '10px 12px', borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '14px', resize: 'none' }}
                                        />
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                                        <div>
                                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>प्राथमिकता (Priority)</label>
                                            <select
                                                value={formData.priority}
                                                onChange={e => setFormData({ ...formData, priority: e.target.value })}
                                                style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #E2E8F0', background: 'white', fontSize: '13px' }}
                                            >
                                                <option value="Low">Low</option>
                                                <option value="Medium">Medium</option>
                                                <option value="High">High</option>
                                                <option value="Urgent">Urgent</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>मीडिया (फोटो या वीडियो)</label>
                                            
                                            {!formData.mediaUrls ? (
                                                <div style={{ position: 'relative' }}>
                                                    <input
                                                        type="file"
                                                        accept="image/*,video/*"
                                                        onChange={handleFileUpload}
                                                        style={{ width: '100%', opacity: 0, position: 'absolute', top: 0, left: 0, bottom: 0, cursor: 'pointer', zIndex: 10 }}
                                                    />
                                                    <div style={{ padding: '12px 10px', background: '#F8FAFC', border: '1.5px dashed #CBD5E1', borderRadius: '10px', textAlign: 'center', fontSize: '12px', color: '#475569', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', cursor: 'pointer' }}>
                                                        {uploading ? (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2563EB', fontWeight: '700' }}>
                                                                <Loader2 size={16} className="animate-spin" /> अपलोड हो रहा है...
                                                            </div>
                                                        ) : (
                                                            <>
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#2563EB', fontWeight: '700' }}>
                                                                    <ImageIcon size={16} /> <span>+ फोटो या वीडियो जोड़ें</span>
                                                                </div>
                                                                <span style={{ fontSize: '10px', color: '#94A3B8' }}>(JPG, PNG, MP4, MOV)</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid #CBD5E1', background: '#0F172A' }}>
                                                    {/\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(formData.mediaUrls) ? (
                                                        <div style={{ position: 'relative' }}>
                                                            <video 
                                                                src={formData.mediaUrls} 
                                                                controls 
                                                                style={{ width: '100%', height: '110px', objectFit: 'contain', background: '#000', display: 'block' }} 
                                                            />
                                                            <div style={{ position: 'absolute', top: '6px', left: '6px', background: 'rgba(0,0,0,0.75)', color: '#38BDF8', padding: '2px 6px', borderRadius: '6px', fontSize: '10px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px', backdropFilter: 'blur(4px)' }}>
                                                                🎬 वीडियो प्रीव्यू
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div style={{ position: 'relative' }}>
                                                            <img 
                                                                src={formData.mediaUrls} 
                                                                alt="Upload preview" 
                                                                style={{ width: '100%', height: '110px', objectFit: 'cover', display: 'block' }} 
                                                            />
                                                            <div style={{ position: 'absolute', top: '6px', left: '6px', background: 'rgba(0,0,0,0.75)', color: '#34D399', padding: '2px 6px', borderRadius: '6px', fontSize: '10px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px', backdropFilter: 'blur(4px)' }}>
                                                                🖼️ फोटो प्रीव्यू
                                                            </div>
                                                        </div>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => setFormData(prev => ({ ...prev, mediaUrls: '' }))}
                                                        style={{ position: 'absolute', top: '6px', right: '6px', background: '#EF4444', color: 'white', border: 'none', borderRadius: '6px', padding: '3px 6px', fontSize: '10px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px', zIndex: 20 }}
                                                    >
                                                        <Trash2 size={11} /> हटाएं
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Right Side: Assignment */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '8px' }}>किसे असाइन करना है? (Assign To)</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-3.5">
                                        {['All', 'BoothManagers', 'PannaPramukhs', 'GroundWorkers', 'Selected'].map(type => (
                                            <button
                                                key={type}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, targetType: type })}
                                                style={{
                                                    padding: '8px 6px',
                                                    borderRadius: '8px',
                                                    border: '1px solid',
                                                    borderColor: formData.targetType === type ? 'var(--primary-bg)' : '#E2E8F0',
                                                    background: formData.targetType === type ? '#EFF6FF' : 'white',
                                                    color: formData.targetType === type ? 'var(--primary-bg)' : '#475569',
                                                    fontSize: '11px',
                                                    fontWeight: '700',
                                                    cursor: 'pointer',
                                                    textAlign: 'center',
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis'
                                                }}
                                            >
                                                {type === 'All' ? 'सभी को' : type === 'BoothManagers' ? 'बूथ मैनेजर्स' : type === 'PannaPramukhs' ? 'पन्ना प्रमुख' : type === 'GroundWorkers' ? 'ग्राउण्ड वालंटियर' : 'चयनित (Select)'}
                                            </button>
                                        ))}
                                    </div>

                                    {(formData.targetType === 'Selected' || formData.targetType !== 'Selected') && (
                                        <div style={{ border: '1px solid #E2E8F0', borderRadius: '14px', overflow: 'hidden' }}>
                                            <div style={{ padding: '8px 10px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Search size={15} color="#94A3B8" />
                                                <input
                                                    type="text"
                                                    placeholder="नाम से खोजें..."
                                                    value={searchQuery}
                                                    onChange={e => setSearchQuery(e.target.value)}
                                                    style={{ background: 'transparent', border: 'none', fontSize: '13px', width: '100%', outline: 'none' }}
                                                />
                                            </div>
                                            <div style={{ maxHeight: '160px', overflowY: 'auto', padding: '8px' }}>
                                                {filteredWorkers.map(w => {
                                                    const isSelected = formData.targetType === 'Selected'
                                                        ? formData.selectedWorkerIds.includes(w.id)
                                                        : (formData.targetType === 'All' ||
                                                            (formData.targetType === 'BoothManagers' && w.type === 'BOOTH_MANAGER') ||
                                                            (formData.targetType === 'FieldWorkers' && (w.type === 'FIELD' || w.type === 'SOCIAL_MEDIA')) ||
                                                            (formData.targetType === 'GroundWorkers' && (w.type === 'FIELD' || w.type === 'SOCIAL_MEDIA')) ||
                                                            (formData.targetType === 'PannaPramukhs' && w.type === 'PANNA_PRAMUKH'));

                                                    return (
                                                        <div
                                                            key={w.id}
                                                            onClick={() => formData.targetType === 'Selected' && toggleWorkerSelection(w.id)}
                                                            style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '10px',
                                                                padding: '6px 8px',
                                                                borderRadius: '8px',
                                                                cursor: formData.targetType === 'Selected' ? 'pointer' : 'default',
                                                                background: isSelected ? '#F0F9FF' : 'transparent',
                                                                marginBottom: '4px'
                                                            }}
                                                        >
                                                            <div style={{
                                                                width: '16px',
                                                                height: '16px',
                                                                borderRadius: '4px',
                                                                border: '2px solid',
                                                                borderColor: isSelected ? 'var(--primary-bg)' : '#CBD5E1',
                                                                background: isSelected ? 'var(--primary-bg)' : 'transparent',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center'
                                                            }}>
                                                                {isSelected && <CheckCircle2 size={12} color="white" />}
                                                            </div>
                                                            <div style={{ fontSize: '13px', fontWeight: '600', color: isSelected ? '#1E40AF' : '#1E293B' }}>{w.name}</div>
                                                            <div style={{ fontSize: '10.5px', color: '#64748B', marginLeft: 'auto', background: '#F1F5F9', padding: '2px 6px', borderRadius: '10px' }}>{w.type}</div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #E2E8F0', background: 'white', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}
                                >
                                    कैंसिल
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{ padding: '10px 28px', borderRadius: '10px', border: 'none', background: 'var(--primary-bg)', color: 'white', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}
                                >
                                    {submitting ? <Loader2 size={16} className="animate-spin" /> : <ListTodo size={16} />}
                                    टास्क असाइन करें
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
