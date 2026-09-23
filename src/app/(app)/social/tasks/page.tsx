'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import {
    getSocialMediaTasksList,
    createSocialMediaVolunteerTask
} from '@/app/actions/social-media';
import { getWorkersInAssembly } from '@/app/actions/worker';
import {
    Plus, Share2, Users, Heart, MessageSquare, Repeat,
    CheckCircle2, Clock, Search, X, RefreshCcw, ExternalLink,
    Send, Sparkles, Trophy, ChevronRight, UserCheck
} from 'lucide-react';

export default function SocialMediaTasksPage() {
    const { data: session }: any = useSession();
    const [tasks, setTasks] = useState<any[]>([]);
    const [workers, setWorkers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [selectedTaskView, setSelectedTaskView] = useState<any>(null);

    // Form state matching user screenshot
    const [title, setTitle] = useState('सोशल मीडिया पोस्ट लाइक, कमेंट व शेयर करें');
    const [links, setLinks] = useState<string[]>(['']);
    const [instructions, setInstructions] = useState(
        'कृपया दिए गए सोशल मीडिया लिंक्स पर जाएं, पोस्ट को लाइक करें, सकारात्मक कमेंट करें और अपनी टाइमलाइन/ग्रुप्स में शेयर करें। तीनों के अलग-अलग स्क्रीनशॉट अपलोड करें।'
    );
    const [targetAudience, setTargetAudience] = useState<'ALL' | 'BOOTH_MANAGERS' | 'PANNA_PRAMUKH' | 'GROUND' | 'SELECT'>('ALL');
    const [workerSearch, setWorkerSearch] = useState('');
    const [selectedWorkerIds, setSelectedWorkerIds] = useState<number[]>([]);

    const userAsmId = session?.user?.assemblyId;
    const assemblyId = userAsmId ? parseInt(userAsmId.toString()) : 1;

    useEffect(() => {
        loadData();
    }, [userAsmId]);

    async function loadData() {
        setLoading(true);
        try {
            const [taskList, workerList] = await Promise.all([
                getSocialMediaTasksList(assemblyId),
                getWorkersInAssembly(assemblyId)
            ]);
            setTasks(taskList || []);
            setWorkers(workerList || []);
        } catch (e) {
            console.error('Failed to load social tasks:', e);
        } finally {
            setLoading(false);
        }
    }

    function addLinkField() {
        setLinks([...links, '']);
    }

    function removeLinkField(index: number) {
        if (links.length > 1) {
            setLinks(links.filter((_, i) => i !== index));
        }
    }

    function updateLinkField(index: number, val: string) {
        const next = [...links];
        next[index] = val;
        setLinks(next);
    }

    function toggleWorkerSelection(id: number) {
        if (selectedWorkerIds.includes(id)) {
            setSelectedWorkerIds(selectedWorkerIds.filter(wId => wId !== id));
        } else {
            setSelectedWorkerIds([...selectedWorkerIds, id]);
        }
    }

    async function handleCreateTask(e: React.FormEvent) {
        e.preventDefault();
        const validLinks = links.filter(l => Boolean(l && l.trim()));
        if (!title.trim() || validLinks.length === 0) {
            alert('कृपया टास्क शीर्षक और कम से कम एक सोशल मीडिया लिंक अवश्य दर्ज करें।');
            return;
        }

        if (targetAudience === 'SELECT' && selectedWorkerIds.length === 0) {
            alert('कृपया कम से कम एक वालंटियर चुनें।');
            return;
        }

        setSubmitting(true);
        try {
            const res = await createSocialMediaVolunteerTask({
                title,
                links: validLinks,
                instructions,
                targetAudience,
                selectedWorkerIds,
                assemblyIdRaw: assemblyId
            });

            if (res.success) {
                alert(res.message);
                setShowCreateModal(false);
                setLinks(['']);
                setSelectedWorkerIds([]);
                loadData();
            }
        } catch (err: any) {
            alert('त्रुटि: ' + (err.message || 'टास्क नहीं बन सका'));
        } finally {
            setSubmitting(false);
        }
    }

    function generateWhatsAppShareText(task: any) {
        const lines = [
            `📢 *${task.title}*`,
            ``,
            `📝 *निर्देश:* ${task.instructions}`,
            ``,
            `🔗 *पोस्ट लिंक्स:*`,
            ...task.links.map((l: string, i: number) => `${i + 1}. ${l}`),
            ``,
            `🏆 *रिवॉर्ड पॉइंट्स:* लाइक: +1 अंक | कमेंट: +2 अंक | शेयर: +3 अंक`,
            `📲 *VoterAction ऐप में जाकर स्क्रीनशॉट अपलोड करें और पॉइंट्स अर्जित करें!*`
        ];
        return encodeURIComponent(lines.join('\n'));
    }

    const filteredWorkers = workers.filter((w: any) =>
        w.name.toLowerCase().includes(workerSearch.toLowerCase()) ||
        (w.mobile && w.mobile.includes(workerSearch))
    );

    return (
        <div className="container" style={{ padding: '24px', maxWidth: '1280px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>📢 सोशल मीडिया टास्क प्रबंधन</span>
                    </h1>
                    <p style={{ color: '#64748B', fontSize: '14px', marginTop: '4px', fontWeight: '600' }}>
                        कार्यकर्ताओं और वालंटियर्स को सोशल मीडिया पोस्ट्स लाइक, कमेंट व शेयर करने का कार्य सौंपें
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
                        onClick={() => setShowCreateModal(true)}
                        style={{ padding: '10px 20px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '800', boxShadow: '0 4px 12px rgba(194, 65, 12, 0.25)' }}
                    >
                        <Plus size={18} /> नया टास्क बनाएं
                    </button>
                </div>
            </div>

            {/* Reward Points Banner */}
            <div style={{
                background: 'linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%)',
                borderRadius: '18px',
                padding: '16px 20px',
                border: '1px solid #FED7AA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '24px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ padding: '8px', background: '#F97316', borderRadius: '10px', color: 'white' }}>
                        <Trophy size={20} />
                    </div>
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: '900', color: '#9A3412' }}>
                            प्रति वालंटियर रिवॉर्ड पॉइंट्स सिस्टम
                        </div>
                        <div style={{ fontSize: '12px', color: '#C2410C', fontWeight: '600' }}>
                            कार्यकर्ता पोस्ट पर गतिविधि करके रिवॉर्ड अंक जीतते हैं
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ background: 'white', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#EA580C', border: '1px solid #FDBA74' }}>
                        🔥 लाइक: +1 अंक
                    </span>
                    <span style={{ background: 'white', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#2563EB', border: '1px solid #BFDBFE' }}>
                        💬 कमेंट: +2 अंक
                    </span>
                    <span style={{ background: 'white', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '800', color: '#16A34A', border: '1px solid #BBF7D0' }}>
                        📢 शेयर: +3 अंक
                    </span>
                </div>
            </div>

            {/* Task List */}
            {loading ? (
                <div style={{ padding: '48px', textAlign: 'center', color: '#64748B', fontWeight: '700' }}>
                    टास्क लोड हो रहे हैं...
                </div>
            ) : tasks.length === 0 ? (
                <div className="card" style={{ padding: '48px', textAlign: 'center', borderRadius: '24px', background: 'white', border: '1px dashed #CBD5E1' }}>
                    <div style={{ fontSize: '48px', marginBottom: '12px' }}>📢</div>
                    <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#1E293B' }}>कोई सक्रिय सोशल मीडिया टास्क नहीं है</h3>
                    <p style={{ color: '#64748B', fontSize: '13px', marginTop: '6px' }}>
                        कार्यकर्ताओं को सोशल मीडिया पर शेयर करने हेतु 'नया टास्क बनाएं' पर क्लिक करें।
                    </p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {tasks.map((task: any, idx: number) => {
                        const whatsappUrl = `https://api.whatsapp.com/send?text=${generateWhatsAppShareText(task)}`;

                        return (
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
                                        <p style={{ fontSize: '13px', color: '#64748B', marginTop: '4px', lineHeight: 1.5 }}>
                                            {task.instructions}
                                        </p>
                                    </div>

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <a
                                            href={whatsappUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{
                                                padding: '8px 14px',
                                                background: '#25D366',
                                                color: 'white',
                                                borderRadius: '10px',
                                                fontSize: '12px',
                                                fontWeight: '800',
                                                textDecoration: 'none',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                boxShadow: '0 2px 6px rgba(37, 211, 102, 0.3)'
                                            }}
                                        >
                                            <Send size={14} /> WhatsApp पर भेजें
                                        </a>
                                        <button
                                            onClick={() => setSelectedTaskView(task)}
                                            style={{
                                                padding: '8px 14px',
                                                background: '#F1F5F9',
                                                border: '1px solid #CBD5E1',
                                                borderRadius: '10px',
                                                fontSize: '12px',
                                                fontWeight: '800',
                                                color: '#334155',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            <Users size={14} /> वालंटियर रिपोर्ट ({task.totalAssigned})
                                        </button>
                                    </div>
                                </div>

                                {/* Links Pill Row */}
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    {task.links.map((link: string, lIdx: number) => (
                                        <a
                                            key={lIdx}
                                            href={link}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{
                                                fontSize: '12px',
                                                padding: '6px 12px',
                                                background: '#F8FAFC',
                                                border: '1px solid #E2E8F0',
                                                borderRadius: '8px',
                                                color: '#2563EB',
                                                fontWeight: '700',
                                                textDecoration: 'none',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            <ExternalLink size={12} /> लिंक #{lIdx + 1}: {link.length > 35 ? link.substring(0, 35) + '...' : link}
                                        </a>
                                    ))}
                                </div>

                                {/* Live Metrics Grid */}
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
                                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800' }}>कुल असाइंड वालंटियर</div>
                                        <div style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', marginTop: '2px' }}>{task.totalAssigned}</div>
                                    </div>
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
                        );
                    })}
                </div>
            )}

            {/* Create Task Modal Matching User Screenshot */}
            {showCreateModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '640px', borderRadius: '24px', background: 'white', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                        {/* Modal Header & Points Pill */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '12px', fontWeight: '900', color: '#B45309' }}>🎁 प्रति वालंटियर रिवॉर्ड पॉइंट्स:</span>
                                <span style={{ background: '#EFF6FF', color: '#2563EB', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>🔥 लाइक: +1 अंक</span>
                                <span style={{ background: '#EFF6FF', color: '#7C3AED', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>💬 कमेंट: +2 अंक</span>
                                <span style={{ background: '#F0FDF4', color: '#16A34A', padding: '2px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>📢 शेयर: +3 अंक</span>
                            </div>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleCreateTask}>
                            {/* Title */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    टास्क का शीर्षक (Title)
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                    style={{ width: '100%', padding: '12px 16px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '14px', fontWeight: '700' }}
                                />
                            </div>

                            {/* Links */}
                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B' }}>
                                        सोशल मीडिया पोस्ट लिंक्स ({links.length})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addLinkField}
                                        style={{ fontSize: '12px', color: '#2563EB', fontWeight: '800', background: '#EFF6FF', border: 'none', borderRadius: '6px', padding: '4px 10px', cursor: 'pointer' }}
                                    >
                                        + और लिंक जोड़ें
                                    </button>
                                </div>

                                {links.map((l, idx) => (
                                    <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                        <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: '800', color: '#64748B' }}>
                                            {idx + 1}
                                        </div>
                                        <input
                                            type="text"
                                            required
                                            placeholder="https://facebook.com/... या instagram.com/..."
                                            value={l}
                                            onChange={e => updateLinkField(idx, e.target.value)}
                                            style={{ flex: 1, padding: '12px 16px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '13px' }}
                                        />
                                        {links.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeLinkField(idx)}
                                                style={{ background: '#FEF2F2', border: 'none', borderRadius: '8px', padding: '8px', color: '#EF4444', cursor: 'pointer' }}
                                            >
                                                ✕
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {/* Instructions */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    वालंटियर्स के लिए निर्देश (Instructions)
                                </label>
                                <textarea
                                    rows={3}
                                    value={instructions}
                                    onChange={e => setInstructions(e.target.value)}
                                    style={{ width: '100%', padding: '12px 16px', border: '1px solid #E2E8F0', borderRadius: '12px', fontSize: '13px', lineHeight: 1.5, resize: 'vertical' }}
                                />
                            </div>

                            {/* Target Audience Pill Selector */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '8px' }}>
                                    किन वालंटियर्स को भेजना है? (Target Audience)
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                                    <button
                                        type="button"
                                        onClick={() => setTargetAudience('ALL')}
                                        style={{
                                            padding: '10px',
                                            borderRadius: '10px',
                                            border: targetAudience === 'ALL' ? '2px solid #E11D48' : '1px solid #E2E8F0',
                                            background: targetAudience === 'ALL' ? '#FFF1F2' : 'white',
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: targetAudience === 'ALL' ? '#E11D48' : '#475569',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        🌐 सभी वालंटियर्स
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setTargetAudience('BOOTH_MANAGERS')}
                                        style={{
                                            padding: '10px',
                                            borderRadius: '10px',
                                            border: targetAudience === 'BOOTH_MANAGERS' ? '2px solid #2563EB' : '1px solid #E2E8F0',
                                            background: targetAudience === 'BOOTH_MANAGERS' ? '#EFF6FF' : 'white',
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: targetAudience === 'BOOTH_MANAGERS' ? '#2563EB' : '#475569',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        🏢 बूथ मैनेजर्स
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setTargetAudience('PANNA_PRAMUKH')}
                                        style={{
                                            padding: '10px',
                                            borderRadius: '10px',
                                            border: targetAudience === 'PANNA_PRAMUKH' ? '2px solid #7C3AED' : '1px solid #E2E8F0',
                                            background: targetAudience === 'PANNA_PRAMUKH' ? '#F5F3FF' : 'white',
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: targetAudience === 'PANNA_PRAMUKH' ? '#7C3AED' : '#475569',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        📄 पन्ना प्रमुख
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setTargetAudience('GROUND')}
                                        style={{
                                            padding: '10px',
                                            borderRadius: '10px',
                                            border: targetAudience === 'GROUND' ? '2px solid #EA580C' : '1px solid #E2E8F0',
                                            background: targetAudience === 'GROUND' ? '#FFF7ED' : 'white',
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: targetAudience === 'GROUND' ? '#EA580C' : '#475569',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        🏃 ग्राउण्ड वालंटियर
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setTargetAudience('SELECT')}
                                        style={{
                                            padding: '10px',
                                            borderRadius: '10px',
                                            border: targetAudience === 'SELECT' ? '2px solid #059669' : '1px solid #E2E8F0',
                                            background: targetAudience === 'SELECT' ? '#ECFDF5' : 'white',
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: targetAudience === 'SELECT' ? '#059669' : '#475569',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        🗳️ चयनित ({selectedWorkerIds.length})
                                    </button>
                                </div>
                            </div>

                            {/* Selectable Volunteer List if SELECT */}
                            {targetAudience === 'SELECT' && (
                                <div style={{ marginBottom: '16px', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px', background: '#FAFAFA' }}>
                                    <div style={{ position: 'relative', marginBottom: '8px' }}>
                                        <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#94A3B8' }} />
                                        <input
                                            type="text"
                                            placeholder="नाम या मोबाइल से खोजें..."
                                            value={workerSearch}
                                            onChange={e => setWorkerSearch(e.target.value)}
                                            style={{ width: '100%', padding: '10px 12px 10px 36px', border: '1px solid #CBD5E1', borderRadius: '10px', fontSize: '13px', background: 'white' }}
                                        />
                                    </div>

                                    <div style={{ maxHeight: '160px', overflowY: 'auto' }}>
                                        {filteredWorkers.map((w: any) => {
                                            const isSelected = selectedWorkerIds.includes(w.id);
                                            return (
                                                <label
                                                    key={w.id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '10px',
                                                        padding: '8px 12px',
                                                        borderRadius: '8px',
                                                        cursor: 'pointer',
                                                        background: isSelected ? '#EFF6FF' : 'transparent',
                                                        marginBottom: '4px'
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => toggleWorkerSelection(w.id)}
                                                        style={{ width: '16px', height: '16px', accentColor: '#2563EB' }}
                                                    />
                                                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#1E293B' }}>
                                                        {w.name} {w.mobile ? `(${w.mobile})` : ''}
                                                    </div>
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Submit Button */}
                            <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    style={{ flex: 1, padding: '12px', background: '#F1F5F9', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer', color: '#475569' }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    style={{ flex: 2, padding: '12px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '800', cursor: 'pointer' }}
                                >
                                    {submitting ? 'भेजा जा रहा है...' : '🚀 वालंटियर्स को भेजें (Publish Task)'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Volunteer Performance Drawer / Modal */}
            {selectedTaskView && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
                    <div className="card" style={{ width: '100%', maxWidth: '600px', borderRadius: '24px', background: 'white', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <div>
                                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A' }}>
                                    👥 वालंटियर परफॉर्मेंस रिपोर्ट
                                </h3>
                                <p style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>
                                    {selectedTaskView.title}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedTaskView(null)}
                                style={{ background: '#F1F5F9', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}
                            >
                                ✕
                            </button>
                        </div>

                        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            {selectedTaskView.assignedWorkers.map((aw: any, aIdx: number) => {
                                const hasLiked = aw.proofs?.like;
                                const hasCommented = aw.proofs?.comment;
                                const hasShared = aw.proofs?.share;

                                return (
                                    <div
                                        key={aIdx}
                                        style={{
                                            padding: '12px 16px',
                                            borderBottom: '1px solid #F1F5F9',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center'
                                        }}
                                    >
                                        <div>
                                            <div style={{ fontSize: '14px', fontWeight: '800', color: '#1E293B' }}>{aw.name}</div>
                                            <div style={{ fontSize: '12px', color: '#64748B' }}>{aw.mobile || 'मोबाइल उपलब्ध नहीं'}</div>
                                        </div>

                                        <div style={{ display: 'flex', gap: '6px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '6px', background: hasLiked ? '#FEE2E2' : '#F1F5F9', color: hasLiked ? '#DC2626' : '#94A3B8' }}>
                                                {hasLiked ? '🔥 Like Done' : 'Like Pending'}
                                            </span>
                                            <span style={{ fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '6px', background: hasCommented ? '#DBEAFE' : '#F1F5F9', color: hasCommented ? '#2563EB' : '#94A3B8' }}>
                                                {hasCommented ? '💬 Comment Done' : 'Comment Pending'}
                                            </span>
                                            <span style={{ fontSize: '11px', fontWeight: '800', padding: '2px 8px', borderRadius: '6px', background: hasShared ? '#DCFCE7' : '#F1F5F9', color: hasShared ? '#16A34A' : '#94A3B8' }}>
                                                {hasShared ? '📢 Share Done' : 'Share Pending'}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
