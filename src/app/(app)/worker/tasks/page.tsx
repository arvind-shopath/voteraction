'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { getWorkerTasks, updateTaskStatus, submitSocialTaskActionProof } from '@/app/actions/worker';
import {
    CheckCircle2,
    Clock,
    Image as ImageIcon,
    Upload,
    MessageSquare,
    Loader2,
    CheckCircle,
    X,
    ExternalLink,
    ThumbsUp,
    MessageCircle,
    Share2,
    Sparkles,
    Check
} from 'lucide-react';

export default function WorkerTasksPage() {
    const { data: session }: any = useSession();
    const workerId = session?.user?.workerId;
    const userName = session?.user?.name || 'वालंटियर';

    const [tasks, setTasks] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
    const [showReportModal, setShowReportModal] = useState<number | null>(null);
    const [reportText, setReportText] = useState('');
    const [uploadingAction, setUploadingAction] = useState<string | null>(null); // e.g. "12-LIKE"

    useEffect(() => {
        if (workerId) {
            fetchTasks();
        } else {
            setLoading(false);
        }
    }, [workerId]);

    const fetchTasks = async () => {
        setLoading(true);
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            if (isOffline) {
                try {
                    const { openDB } = await import('@/components/offline/OfflineManager');
                    const db = await openDB();
                    const tx = db.transaction('tasks', 'readonly');
                    const req = tx.objectStore('tasks').getAll();
                    req.onsuccess = () => {
                        const localTasks = req.result || [];
                        setTasks(localTasks);
                        setLoading(false);
                    };
                    req.onerror = () => setLoading(false);
                    return;
                } catch {
                    const cached = localStorage.getItem('va_worker_tasks_cache');
                    if (cached) setTasks(JSON.parse(cached));
                    setLoading(false);
                    return;
                }
            }

            const data = await getWorkerTasks(workerId);
            setTasks(data || []);
            try {
                localStorage.setItem('va_worker_tasks_cache', JSON.stringify(data || []));
            } catch {}
        } catch (error) {
            console.error("Failed to fetch tasks", error);
            try {
                const { openDB } = await import('@/components/offline/OfflineManager');
                const db = await openDB();
                const tx = db.transaction('tasks', 'readonly');
                const req = tx.objectStore('tasks').getAll();
                req.onsuccess = () => setTasks(req.result || []);
            } catch {
                const cached = localStorage.getItem('va_worker_tasks_cache');
                if (cached) setTasks(JSON.parse(cached));
            }
        } finally {
            setLoading(false);
        }
    };

    const handleComplete = async (taskId: number) => {
        setUpdatingTaskId(taskId);
        try {
            await updateTaskStatus(taskId, 'Completed');
            await fetchTasks();
        } catch (error) {
            alert("टास्क अपडेट करने में विफल");
        } finally {
            setUpdatingTaskId(null);
        }
    };

    const handleReportSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!showReportModal) return;

        setUpdatingTaskId(showReportModal);
        try {
            await updateTaskStatus(showReportModal, 'InProgress', reportText);
            setShowReportModal(null);
            setReportText('');
            await fetchTasks();
        } catch (error) {
            alert("रिपोर्ट सेव करने में विफल");
        } finally {
            setUpdatingTaskId(null);
        }
    };

    // Standard task file upload
    const handleGeneralUpload = async (e: React.ChangeEvent<HTMLInputElement>, taskId: number) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingAction(`${taskId}-GENERAL`);
        const formData = new FormData();
        formData.append('file', file);
        formData.append('candidateName', userName);

        try {
            const res = await fetch('/api/cloud/upload', {
                method: 'POST',
                body: formData
            });
            const json = await res.json();
            if (json.success) {
                await updateTaskStatus(taskId, 'InProgress', undefined);
                await fetchTasks();
                alert("फोटो सफलतापूर्वक अपलोड हो गई (7 दिन बाद स्वतः डिलीट हो जाएगी)");
            } else {
                alert("अपलोड विफल रहा");
            }
        } catch (error) {
            alert("अपलोड विफल रहा");
        } finally {
            setUploadingAction(null);
        }
    };

    // Social task granular screenshot upload
    const handleSocialActionUpload = async (
        e: React.ChangeEvent<HTMLInputElement>,
        taskId: number,
        actionType: 'LIKE' | 'COMMENT' | 'SHARE'
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const actionKey = `${taskId}-${actionType}`;
        setUploadingAction(actionKey);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('candidateName', userName);

        try {
            const res = await fetch('/api/cloud/upload', {
                method: 'POST',
                body: formData
            });
            const json = await res.json();
            if (json.success && json.url) {
                const proofRes = await submitSocialTaskActionProof({
                    taskId,
                    workerId,
                    actionType,
                    screenshotUrl: json.url
                });

                if (proofRes.success) {
                    const pts = actionType === 'LIKE' ? 1 : actionType === 'COMMENT' ? 2 : 3;
                    alert(`बधाई! ${actionType === 'LIKE' ? 'लाइक' : actionType === 'COMMENT' ? 'कमेंट' : 'शेयर'} का स्क्रीनशॉट सबमिट हो गया। आपको +${pts} अंक मिले!`);
                    await fetchTasks();
                }
            } else {
                alert("स्क्रीनशॉट अपलोड करने में विफल");
            }
        } catch (error) {
            console.error("Social Proof Upload Error:", error);
            alert("स्क्रीनशॉट अपलोड विफल रहा");
        } finally {
            setUploadingAction(null);
        }
    };

    const parseSocialMeta = (mediaUrls?: string | null) => {
        if (!mediaUrls) return null;
        try {
            const parsed = JSON.parse(mediaUrls);
            if (parsed && (parsed.isSocialTask || (Array.isArray(parsed.links) && parsed.links.length > 0))) {
                return parsed;
            }
        } catch {
            return null;
        }
        return null;
    };

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', paddingBottom: '100px' }}>
            {/* Notice Banner */}
            <div style={{ textAlign: 'center', marginBottom: '28px', padding: '14px 20px', background: '#FEF2F2', borderRadius: '16px', border: '1px solid #FECACA', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span style={{ fontSize: '16px' }}>📢</span>
                <p style={{ color: '#DC2626', fontSize: '13px', fontWeight: '800', margin: 0 }}>
                    ये जगह फाइल स्टोर करने के लिए नहीं है.. यहां से आप फोटो सिर्फ भेज सकते हैं.. ये फाइलें 7 दिन में अपने आप डिलीट हो जाएंगी।
                </p>
            </div>

            <div style={{ marginBottom: '28px' }}>
                <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    मेरे चुनावी कार्य (My Tasks)
                </h1>
                <p style={{ color: '#64748B', fontSize: '15px', marginTop: '4px', fontWeight: '600' }}>
                    आपको सौंपे गए ग्राउंड और सोशल मीडिया कार्यों की प्रगति यहाँ पूरी करें और अंक (Points) अर्जित करें।
                </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {loading && tasks.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px', background: 'rgba(255, 255, 255, 0.85)', borderRadius: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)' }}>
                        <Loader2 className="animate-spin" size={36} color="var(--primary-bg)" style={{ margin: '0 auto 12px' }} />
                        <p style={{ color: '#64748B', fontWeight: '700' }}>कार्य लोड हो रहे हैं...</p>
                    </div>
                ) : tasks.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '60px', background: 'white', borderRadius: '24px', border: '2px dashed #E2E8F0' }}>
                        <Clock size={48} color="#94A3B8" style={{ marginBottom: '16px' }} />
                        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#475569' }}>कोई कार्य आवंटित नहीं है</h3>
                        <p style={{ color: '#64748B' }}>जब आपको कार्य सौंपे जाएंगे, वे यहाँ दिखाई देंगे।</p>
                    </div>
                ) : tasks.map((task: any) => {
                    const socialMeta = parseSocialMeta(task.mediaUrls);
                    const isSocial = Boolean(socialMeta);
                    const proofs = socialMeta?.proofs || {};
                    const pointsAwarded = socialMeta?.pointsAwarded || {};

                    const earnedPoints = (pointsAwarded.like ? 1 : 0) + (pointsAwarded.comment ? 2 : 0) + (pointsAwarded.share ? 3 : 0);

                    return (
                        <div key={task.id} className="card" style={{
                            padding: '26px',
                            borderLeft: `6px solid ${isSocial ? '#EC4899' : task.priority === 'High' ? '#DC2626' : task.priority === 'Medium' ? '#F59E0B' : '#2563EB'}`,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                            background: 'white',
                            borderRadius: '24px',
                            borderTop: isSocial ? '1px solid #FCE7F3' : undefined,
                            borderRight: isSocial ? '1px solid #FCE7F3' : undefined,
                            borderBottom: isSocial ? '1px solid #FCE7F3' : undefined
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                                <div style={{ flex: 1, minWidth: '280px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                                        {isSocial ? (
                                            <span style={{
                                                background: 'linear-gradient(135deg, #FDF2F8 0%, #EDE9FE 100%)',
                                                color: '#BE185D',
                                                fontSize: '11px',
                                                fontWeight: '900',
                                                padding: '3px 10px',
                                                borderRadius: '8px',
                                                border: '1px solid #FCE7F3',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}>
                                                <Share2 size={12} /> 📱 सोशल मीडिया टास्क (6 अंक)
                                            </span>
                                        ) : (
                                            <span style={{
                                                background: task.priority === 'High' ? '#FEF2F2' : task.priority === 'Medium' ? '#FFFBEB' : '#EFF6FF',
                                                color: task.priority === 'High' ? '#DC2626' : task.priority === 'Medium' ? '#D97706' : '#1D4ED8',
                                                fontSize: '11px',
                                                fontWeight: '800',
                                                padding: '2px 8px',
                                                borderRadius: '6px',
                                                textTransform: 'uppercase'
                                            }}>
                                                {task.priority || 'Normal'} Priority
                                            </span>
                                        )}
                                        <span style={{ fontSize: '12px', color: '#9CA3AF', fontWeight: '600' }}>ID: #{task.id}</span>
                                    </div>

                                    <h3 style={{ fontSize: '19px', fontWeight: '900', marginBottom: '8px', color: '#0F172A' }}>{task.title}</h3>
                                    <p style={{ color: '#475569', fontSize: '14px', marginBottom: '16px', lineHeight: '1.6' }}>{task.description}</p>

                                    {/* Attached Task Media (Image or Video) */}
                                    {task.mediaUrls && (
                                        <div style={{ marginBottom: '20px', borderRadius: '16px', overflow: 'hidden', border: '1px solid #E2E8F0', background: '#F8FAFC', padding: '12px' }}>
                                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                {/\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(task.mediaUrls) ? '🎬 टास्क से जुड़ा वीडियो:' : '🖼️ टास्क से जुड़ा पोस्टर / फोटो:'}
                                            </div>
                                            {/\.(mp4|mov|webm|m4v|avi|mkv)$/i.test(task.mediaUrls) ? (
                                                <video 
                                                    src={task.mediaUrls} 
                                                    controls 
                                                    style={{ width: '100%', maxHeight: '320px', borderRadius: '12px', background: '#000', objectFit: 'contain', display: 'block' }} 
                                                />
                                            ) : (
                                                <a href={task.mediaUrls} target="_blank" rel="noopener noreferrer" style={{ display: 'block' }}>
                                                    <img 
                                                        src={task.mediaUrls} 
                                                        alt="Task Attachment" 
                                                        style={{ width: '100%', maxHeight: '320px', borderRadius: '12px', objectFit: 'contain', background: '#FFFFFF', display: 'block' }} 
                                                    />
                                                </a>
                                            )}
                                        </div>
                                    )}

                                    {/* Social Media Links Section */}
                                    {isSocial && Array.isArray(socialMeta.links) && socialMeta.links.length > 0 && (
                                        <div style={{ marginBottom: '20px', padding: '14px 16px', background: '#F8FAFC', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                🔗 पोस्ट लिंक्स (क्लिक करके खोलें और लाइक/कमेंट/शेयर करें):
                                            </div>
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {socialMeta.links.map((link: string, lIdx: number) => (
                                                    <a
                                                        key={lIdx}
                                                        href={link}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'space-between',
                                                            padding: '10px 14px',
                                                            background: 'white',
                                                            borderRadius: '12px',
                                                            border: '1px solid #CBD5E1',
                                                            textDecoration: 'none',
                                                            color: '#2563EB',
                                                            fontSize: '13px',
                                                            fontWeight: '700',
                                                            transition: 'all 0.2s ease',
                                                            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                                                        }}
                                                    >
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            <span style={{ width: '22px', height: '22px', borderRadius: '6px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: '#1D4ED8', fontWeight: '900', flexShrink: 0 }}>
                                                                {lIdx + 1}
                                                            </span>
                                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{link}</span>
                                                        </div>
                                                        <ExternalLink size={15} style={{ flexShrink: 0, marginLeft: '8px' }} />
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: '#64748B', flexWrap: 'wrap', alignItems: 'center' }}>
                                        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <Clock size={15} /> असाइन: {new Date(task.createdAt).toLocaleDateString('hi-IN')}
                                        </span>
                                        {task.dueDate && (
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Calendar size={15} /> अंतिम तिथि: {new Date(task.dueDate).toLocaleDateString('hi-IN')}
                                            </span>
                                        )}
                                        <span style={{
                                            padding: '3px 10px',
                                            borderRadius: '20px',
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            background: task.status === 'Completed' ? '#D1FAE5' : task.status === 'InProgress' ? '#DBEAFE' : '#FEF3C7',
                                            color: task.status === 'Completed' ? '#065F46' : task.status === 'InProgress' ? '#1E40AF' : '#92400E'
                                        }}>
                                            • {task.status === 'Pending' ? 'लंबित (Pending)' : task.status === 'InProgress' ? 'जारी है (In Progress)' : 'पूर्ण हुआ (Completed)'}
                                        </span>
                                        {isSocial && (
                                            <span style={{ background: '#FDF2F8', color: '#BE185D', fontWeight: '800', padding: '3px 10px', borderRadius: '12px', border: '1px solid #FCE7F3', fontSize: '12px' }}>
                                                🏆 {earnedPoints} / 6 अंक प्राप्त
                                            </span>
                                        )}
                                    </div>

                                    {/* ── SOCIAL TASK 3-ACTION PROOFS ── */}
                                    {isSocial && (
                                        <div style={{ marginTop: '20px', padding: '16px', background: '#FAF5FF', borderRadius: '18px', border: '1px solid #E9D5FF' }}>
                                            <div style={{ fontSize: '13px', fontWeight: '900', color: '#6B21A8', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Sparkles size={16} color="#9333EA" /> तीनों एक्शन पूरे करके स्क्रीनशॉट अपलोड करें (Google Drive सुरक्षित):
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
                                                {/* 1. LIKE (+1 PT) */}
                                                <div style={{ background: 'white', padding: '14px', borderRadius: '14px', border: proofs.like ? '1.5px solid #10B981' : '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: '800', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <ThumbsUp size={15} color="#0284C7" /> 1. लाइक (Like)
                                                        </span>
                                                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#0284C7', background: '#F0F9FF', padding: '2px 6px', borderRadius: '6px' }}>+1 अंक</span>
                                                    </div>

                                                    {proofs.like ? (
                                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#059669', background: '#ECFDF5', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <Check size={14} /> स्क्रीनशॉट सत्यापित ✓
                                                        </div>
                                                    ) : (
                                                        <div style={{ position: 'relative' }}>
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={(e) => handleSocialActionUpload(e, task.id, 'LIKE')}
                                                                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', zIndex: 2 }}
                                                            />
                                                            <button style={{ width: '100%', padding: '8px 12px', background: '#F0F9FF', border: '1px dashed #38BDF8', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '800', color: '#0369A1', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                                                {uploadingAction === `${task.id}-LIKE` ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                                                लाइक फोटो अपलोड
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* 2. COMMENT (+2 PTS) */}
                                                <div style={{ background: 'white', padding: '14px', borderRadius: '14px', border: proofs.comment ? '1.5px solid #10B981' : '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: '800', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <MessageCircle size={15} color="#7C3AED" /> 2. कमेंट (Comment)
                                                        </span>
                                                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#7C3AED', background: '#F5F3FF', padding: '2px 6px', borderRadius: '6px' }}>+2 अंक</span>
                                                    </div>

                                                    {proofs.comment ? (
                                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#059669', background: '#ECFDF5', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <Check size={14} /> स्क्रीनशॉट सत्यापित ✓
                                                        </div>
                                                    ) : (
                                                        <div style={{ position: 'relative' }}>
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={(e) => handleSocialActionUpload(e, task.id, 'COMMENT')}
                                                                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', zIndex: 2 }}
                                                            />
                                                            <button style={{ width: '100%', padding: '8px 12px', background: '#F5F3FF', border: '1px dashed #A78BFA', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '800', color: '#6D28D9', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                                                {uploadingAction === `${task.id}-COMMENT` ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                                                कमेंट फोटो अपलोड
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* 3. SHARE (+3 PTS) */}
                                                <div style={{ background: 'white', padding: '14px', borderRadius: '14px', border: proofs.share ? '1.5px solid #10B981' : '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <span style={{ fontSize: '13px', fontWeight: '800', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <Share2 size={15} color="#059669" /> 3. शेयर (Share)
                                                        </span>
                                                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#059669', background: '#ECFDF5', padding: '2px 6px', borderRadius: '6px' }}>+3 अंक</span>
                                                    </div>

                                                    {proofs.share ? (
                                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#059669', background: '#ECFDF5', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                            <Check size={14} /> स्क्रीनशॉट सत्यापित ✓
                                                        </div>
                                                    ) : (
                                                        <div style={{ position: 'relative' }}>
                                                            <input
                                                                type="file"
                                                                accept="image/*"
                                                                onChange={(e) => handleSocialActionUpload(e, task.id, 'SHARE')}
                                                                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', zIndex: 2 }}
                                                            />
                                                            <button style={{ width: '100%', padding: '8px 12px', background: '#ECFDF5', border: '1px dashed #34D399', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '800', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                                                                {uploadingAction === `${task.id}-SHARE` ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                                                शेयर फोटो अपलोड
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Standard General Photo Upload Section (for non-social tasks) */}
                                    {!isSocial && task.status !== 'Completed' && (
                                        <div style={{ marginTop: '20px', padding: '16px', background: '#F8FAFC', borderRadius: '14px', border: '2px dashed #CBD5E1' }}>
                                            <div style={{ fontWeight: '800', fontSize: '13px', marginBottom: '12px', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <Upload size={15} /> सबूत के लिए फोटो अपलोड करें (Google Drive सुरक्षित):
                                            </div>
                                            <div style={{ position: 'relative' }}>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    onChange={(e) => handleGeneralUpload(e, task.id)}
                                                    style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                                                />
                                                <button style={{ width: '100%', padding: '10px', background: 'white', border: '1px solid #CBD5E1', borderRadius: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', fontSize: '13px', fontWeight: '700' }}>
                                                    {uploadingAction === `${task.id}-GENERAL` ? <Loader2 className="animate-spin" size={16} /> : <ImageIcon size={16} color="#2563EB" />}
                                                    फोटो अपलोड करें
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div style={{ minWidth: '160px', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '10px', alignSelf: 'flex-start' }}>
                                    {task.status !== 'Completed' ? (
                                        <>
                                            <button
                                                disabled={updatingTaskId === task.id}
                                                onClick={() => handleComplete(task.id)}
                                                style={{
                                                    padding: '12px 20px',
                                                    background: '#059669',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '12px',
                                                    fontSize: '13px',
                                                    fontWeight: '900',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    gap: '8px',
                                                    boxShadow: '0 4px 12px rgba(5, 150, 105, 0.2)',
                                                    opacity: updatingTaskId === task.id ? 0.7 : 1
                                                }}
                                            >
                                                {updatingTaskId === task.id ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                                                कार्य पूर्ण मार्क करें
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setShowReportModal(task.id);
                                                    setReportText(task.report || '');
                                                }}
                                                style={{
                                                    padding: '10px 16px',
                                                    background: 'white',
                                                    color: '#475569',
                                                    border: '1px solid #E2E8F0',
                                                    borderRadius: '12px',
                                                    fontSize: '13px',
                                                    fontWeight: '700',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                विवरण / प्रोग्रेस लिखें
                                            </button>
                                        </>
                                    ) : (
                                        <div style={{ color: '#059669', background: '#ECFDF5', border: '1px solid #A7F3D0', padding: '12px 18px', borderRadius: '14px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                                            <CheckCircle size={28} />
                                            <span style={{ fontSize: '13px', fontWeight: '900' }}>कार्य पूर्ण ✓</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {task.report && (
                                <div style={{ marginTop: '18px', padding: '14px', background: '#F1F5F9', borderRadius: '12px', fontSize: '13px', borderLeft: '4px solid #94A3B8' }}>
                                    <div style={{ fontWeight: '800', marginBottom: '4px', fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <MessageSquare size={12} /> आपकी प्रोग्रेस रिपोर्ट:
                                    </div>
                                    <div style={{ color: '#1E293B', fontWeight: '600' }}>{task.report}</div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Report Modal */}
            {showReportModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: '16px', backdropFilter: 'blur(4px)' }}>
                    <div style={{ background: 'white', borderRadius: '24px', padding: '32px', width: '100%', maxWidth: '500px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ fontSize: '19px', fontWeight: '900', color: '#0F172A' }}>कार्य की प्रगति लिखें</h3>
                            <button onClick={() => setShowReportModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleReportSubmit}>
                            <textarea
                                value={reportText}
                                onChange={(e) => setReportText(e.target.value)}
                                placeholder="आपने क्या काम किया? कोई समस्या या अपडेट?"
                                style={{ width: '100%', height: '140px', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0', marginBottom: '20px', resize: 'none', fontSize: '14px', outline: 'none' }}
                                required
                            />
                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button type="button" onClick={() => setShowReportModal(null)} style={{ flex: 1, padding: '12px', background: '#F1F5F9', borderRadius: '12px', fontWeight: '700', border: 'none', cursor: 'pointer', color: '#64748B' }}>कैंसिल</button>
                                <button type="submit" disabled={updatingTaskId !== null} style={{ flex: 1, padding: '12px', background: 'var(--primary-bg)', color: 'white', borderRadius: '12px', fontWeight: '800', border: 'none', cursor: 'pointer' }}>
                                    {updatingTaskId !== null ? 'Saving...' : 'अपडेट सेव करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <style jsx>{`
                .animate-spin { animation: spin 1s linear infinite; }
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}

function Calendar(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
            <line x1="16" x2="16" y1="2" y2="6" />
            <line x1="8" x2="8" y1="2" y2="6" />
            <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
    );
}
