'use client';

import React, { useState, useEffect } from 'react';
import { Share2, Plus, Trash2, Search, CheckCircle2, Loader2, X } from 'lucide-react';
import { createSocialMediaVolunteerTask } from '@/app/actions/social-media';
import { getWorkersInAssembly } from '@/app/actions/worker';

interface CreateSocialTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
    assemblyId?: number;
}

export default function CreateSocialTaskModal({
    isOpen,
    onClose,
    onSuccess,
    assemblyId = 1
}: CreateSocialTaskModalProps) {
    const [title, setTitle] = useState('सोशल मीडिया पोस्ट लाइक, कमेंट व शेयर करें');
    const [links, setLinks] = useState<string[]>(['']);
    const [instructions, setInstructions] = useState(
        'कृपया दिए गए सोशल मीडिया लिंक्स पर जाएं, पोस्ट को लाइक करें, सकारात्मक कमेंट करें और अपनी टाइमलाइन/ग्रुप्स में शेयर करें। तीनों के अलग-अलग स्क्रीनशॉट अपलोड करें।'
    );
    const [targetAudience, setTargetAudience] = useState<'ALL' | 'BOOTH_MANAGERS' | 'PANNA_PRAMUKH' | 'GROUND' | 'SELECT'>('ALL');
    const [workerSearch, setWorkerSearch] = useState('');
    const [selectedWorkerIds, setSelectedWorkerIds] = useState<number[]>([]);
    const [workers, setWorkers] = useState<any[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [loadingWorkers, setLoadingWorkers] = useState(false);

    useEffect(() => {
        if (isOpen && workers.length === 0) {
            setLoadingWorkers(true);
            getWorkersInAssembly(assemblyId)
                .then(list => setWorkers(list || []))
                .catch(err => console.error('Failed to load workers:', err))
                .finally(() => setLoadingWorkers(false));
        }
    }, [isOpen, assemblyId, workers.length]);

    if (!isOpen) return null;

    function addLinkField() {
        setLinks(prev => [...prev, '']);
    }

    function removeLinkField(index: number) {
        if (links.length > 1) {
            setLinks(prev => prev.filter((_, i) => i !== index));
        }
    }

    function updateLinkField(index: number, val: string) {
        setLinks(prev => {
            const next = [...prev];
            next[index] = val;
            return next;
        });
    }

    function toggleWorkerSelection(id: number) {
        setSelectedWorkerIds(prev =>
            prev.includes(id) ? prev.filter(wId => wId !== id) : [...prev, id]
        );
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
                onClose();
                setLinks(['']);
                setSelectedWorkerIds([]);
                if (onSuccess) onSuccess();
            }
        } catch (err: any) {
            alert('त्रुटि: ' + (err.message || 'टास्क नहीं बन सका'));
        } finally {
            setSubmitting(false);
        }
    }

    const filteredWorkers = workers.filter((w: any) =>
        w.name.toLowerCase().includes(workerSearch.toLowerCase()) ||
        (w.mobile && w.mobile.includes(workerSearch))
    );

    return (
        <div
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(20, 16, 12, 0.65)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 99999,
                padding: '16px',
                backdropFilter: 'blur(28px) saturate(190%) contrast(92%)',
                WebkitBackdropFilter: 'blur(28px) saturate(190%) contrast(92%)'
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    width: '100%',
                    maxWidth: '850px',
                    maxHeight: '90vh',
                    background: 'linear-gradient(160deg, #FFFFFF 0%, #FAF8F5 100%)',
                    borderRadius: '28px',
                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                    boxShadow: '0 25px 60px -10px rgba(50, 40, 30, 0.35), inset 0 2.5px 2px #FFFFFF, inset 0 -2.5px 3.5px rgba(160, 145, 130, 0.18)',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                }}
            >
                {/* Modal Header */}
                <div style={{
                    padding: '16px 24px',
                    borderBottom: '1px solid rgba(207, 214, 196, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                    boxShadow: 'inset 0 -1.5px 2px rgba(255, 255, 255, 0.8)',
                    flexShrink: 0
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            boxShadow: '0 4px 10px rgba(236, 72, 153, 0.3), inset 0 1px 1px rgba(255, 255, 255, 0.4)',
                            flexShrink: 0
                        }}>
                            <Share2 size={20} />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', margin: 0, letterSpacing: '-0.02em' }}>
                                सोशल मीडिया टास्क असाइन करें
                            </h2>
                            <p style={{ margin: 0, fontSize: '11.5px', color: '#64748B', fontWeight: '700' }}>
                                वालंटियर्स को लिंक्स भेजें, लाइक/कमेंट/शेयर का स्क्रीनशॉट प्राप्त करें
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: '#FFFFFF',
                            border: '1px solid rgba(207, 214, 196, 0.6)',
                            width: '34px',
                            height: '34px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#475569',
                            boxShadow: '0 3px 8px rgba(90, 75, 60, 0.12), inset 0 1px 1px #FFFFFF'
                        }}
                        aria-label="Close"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Modal Scrollable Body */}
                <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, WebkitOverflowScrolling: 'touch' }}>
                    {/* Points Banner */}
                    <div style={{
                        margin: '0 0 18px 0',
                        padding: '12px 16px',
                        borderRadius: '16px',
                        background: 'linear-gradient(150deg, #FDF2F8 0%, #FCE7F3 100%)',
                        border: '1px solid #FBCFE8',
                        boxShadow: 'inset 0 1.5px 2px #FFFFFF, 0 3px 8px rgba(236, 72, 153, 0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px'
                    }}>
                        <div style={{ fontSize: '12.5px', fontWeight: '900', color: '#BE185D' }}>
                            🎁 प्रति वालंटियर रिवॉर्ड प्वाइंट्स:
                        </div>
                        <div style={{ display: 'flex', gap: '8px', fontSize: '11.5px', fontWeight: '800', flexWrap: 'wrap' }}>
                            <span style={{ color: '#0369A1', background: '#FFFFFF', padding: '4px 10px', borderRadius: '8px', border: '1px solid #BAE6FD', boxShadow: '0 2px 5px rgba(2, 132, 199, 0.1)' }}>
                                👍 लाइक: +1 अंक
                            </span>
                            <span style={{ color: '#6D28D9', background: '#FFFFFF', padding: '4px 10px', borderRadius: '8px', border: '1px solid #DDD6FE', boxShadow: '0 2px 5px rgba(124, 58, 237, 0.1)' }}>
                                💬 कमेंट: +2 अंक
                            </span>
                            <span style={{ color: '#047857', background: '#FFFFFF', padding: '4px 10px', borderRadius: '8px', border: '1px solid #A7F3D0', boxShadow: '0 2px 5px rgba(5, 150, 105, 0.1)' }}>
                                🔄 शेयर: +3 अंक
                            </span>
                        </div>
                    </div>

                    <form onSubmit={handleCreateTask}>
                        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-5">
                            {/* Left Side: Social Media Links & Instructions */}
                            <div>
                                <div style={{ marginBottom: '18px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#334155', marginBottom: '7px' }}>
                                        टास्क का शीर्षक (Title)
                                    </label>
                                    <input
                                        type="text"
                                        value={title}
                                        onChange={e => setTitle(e.target.value)}
                                        placeholder="जैसे: फेसबुक व इंस्टाग्राम पोस्ट को लाइक और शेयर करें..."
                                        style={{
                                            width: '100%',
                                            padding: '12px 14px',
                                            borderRadius: '14px',
                                            border: '1px solid rgba(207, 214, 196, 0.6)',
                                            fontSize: '13.5px',
                                            fontWeight: '700',
                                            outline: 'none',
                                            background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                            boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
                                            color: '#1E293B'
                                        }}
                                        required
                                    />
                                </div>

                                {/* Dynamic Multi-Link Input */}
                                <div style={{ marginBottom: '18px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                        <label style={{ fontSize: '13px', fontWeight: '900', color: '#334155' }}>
                                            सोशल मीडिया पोस्ट लिंक्स ({links.length})
                                        </label>
                                        <button
                                            type="button"
                                            onClick={addLinkField}
                                            style={{
                                                background: '#FFFFFF',
                                                color: '#2563EB',
                                                border: '1px solid rgba(191, 219, 254, 0.9)',
                                                padding: '5px 12px',
                                                borderRadius: '10px',
                                                fontSize: '12px',
                                                fontWeight: '800',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '5px',
                                                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.12), inset 0 1px 1px #FFFFFF'
                                            }}
                                        >
                                            <Plus size={14} /> + और लिंक जोड़ें
                                        </button>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                                        {links.map((link, idx) => (
                                            <div key={idx} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                                <div style={{
                                                    width: '28px',
                                                    height: '28px',
                                                    borderRadius: '8px',
                                                    background: '#FFFFFF',
                                                    border: '1px solid rgba(207, 214, 196, 0.6)',
                                                    boxShadow: '0 2px 4px rgba(90, 75, 60, 0.08), inset 0 1px 1px #FFFFFF',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '12px',
                                                    fontWeight: '900',
                                                    color: '#475569',
                                                    flexShrink: 0
                                                }}>
                                                    {idx + 1}
                                                </div>
                                                <input
                                                    type="url"
                                                    placeholder="https://facebook.com/... या instagram.com/..."
                                                    value={link}
                                                    onChange={e => updateLinkField(idx, e.target.value)}
                                                    required
                                                    style={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                        padding: '10px 12px',
                                                        borderRadius: '12px',
                                                        border: '1px solid rgba(207, 214, 196, 0.6)',
                                                        fontSize: '13px',
                                                        outline: 'none',
                                                        background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                                        boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
                                                        fontWeight: '600'
                                                    }}
                                                />
                                                {links.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeLinkField(idx)}
                                                        style={{
                                                            background: '#FFFFFF',
                                                            border: '1px solid #FECACA',
                                                            color: '#EF4444',
                                                            width: '34px',
                                                            height: '34px',
                                                            borderRadius: '10px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            cursor: 'pointer',
                                                            flexShrink: 0,
                                                            boxShadow: '0 2px 5px rgba(239, 68, 68, 0.15), inset 0 1px 1px #FFFFFF'
                                                        }}
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ marginBottom: '18px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#334155', marginBottom: '7px' }}>
                                        वालंटियर्स के लिए निर्देश (Instructions)
                                    </label>
                                    <textarea
                                        value={instructions}
                                        onChange={e => setInstructions(e.target.value)}
                                        placeholder="वालंटियर्स को क्या करना है विस्तार से लिखें..."
                                        style={{
                                            width: '100%',
                                            height: '80px',
                                            padding: '10px 12px',
                                            borderRadius: '12px',
                                            border: '1px solid rgba(207, 214, 196, 0.6)',
                                            fontSize: '13px',
                                            resize: 'none',
                                            outline: 'none',
                                            background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                            boxShadow: 'inset 1.5px 2px 4px rgba(110, 95, 80, 0.12), inset -1px -1px 2px #FFFFFF',
                                            fontWeight: '600'
                                        }}
                                    />
                                </div>
                            </div>

                            {/* Right Side: Target Volunteers */}
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#334155', marginBottom: '10px' }}>
                                    किन वालंटियर्स को भेजना है? (Target Audience)
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '16px' }}>
                                    {[
                                        { id: 'ALL', label: '🌐 सभी वालंटियर्स' },
                                        { id: 'BOOTH_MANAGERS', label: '🏢 बूथ मैनेजर्स' },
                                        { id: 'PANNA_PRAMUKH', label: '📄 पन्ना प्रमुख' },
                                        { id: 'GROUND', label: '🏃 ग्राउण्ड वालंटियर' },
                                        { id: 'SELECT', label: `🎯 चयनित (${selectedWorkerIds.length})` }
                                    ].map(type => (
                                        <button
                                            key={type.id}
                                            type="button"
                                            onClick={() => setTargetAudience(type.id as any)}
                                            style={{
                                                padding: '9px 8px',
                                                borderRadius: '12px',
                                                border: targetAudience === type.id ? '1.5px solid #EC4899' : '1px solid rgba(207, 214, 196, 0.6)',
                                                background: targetAudience === type.id ? 'linear-gradient(145deg, #FDF2F8, #FCE7F3)' : 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                                color: targetAudience === type.id ? '#BE185D' : '#475569',
                                                boxShadow: targetAudience === type.id ? '0 3px 8px rgba(236, 72, 153, 0.2), inset 0 1px 1px #FFFFFF' : 'inset 1px 1px 2px rgba(110, 95, 80, 0.08)',
                                                fontSize: '12px',
                                                fontWeight: '800',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            {type.label}
                                        </button>
                                    ))}
                                </div>

                                <div style={{
                                    border: '1px solid rgba(207, 214, 196, 0.5)',
                                    borderRadius: '16px',
                                    overflow: 'hidden',
                                    background: 'linear-gradient(150deg, #ECE8DF 0%, #F4F0E8 100%)',
                                    boxShadow: 'inset 2px 2.5px 5px rgba(110, 95, 80, 0.14), inset -1.5px -1.5px 3px #FFFFFF'
                                }}>
                                    <div style={{ padding: '8px 12px', background: '#FFFFFF', borderBottom: '1px solid rgba(207, 214, 196, 0.4)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <Search size={15} color="#94A3B8" />
                                        <input
                                            type="text"
                                            placeholder="नाम या मोबाइल से खोजें..."
                                            value={workerSearch}
                                            onChange={e => setWorkerSearch(e.target.value)}
                                            style={{ background: 'transparent', border: 'none', fontSize: '13px', width: '100%', outline: 'none', fontWeight: '600' }}
                                        />
                                    </div>
                                    <div style={{ maxHeight: '180px', overflowY: 'auto', padding: '8px' }}>
                                        {loadingWorkers ? (
                                            <div style={{ textAlign: 'center', padding: '20px', color: '#64748B', fontSize: '13px', fontWeight: '600' }}>
                                                कार्यकर्ता लोड हो रहे हैं...
                                            </div>
                                        ) : (() => {
                                            const query = workerSearch.trim().toLowerCase();
                                            const displayedWorkers = workers.filter((w: any) => {
                                                if (!query) {
                                                    return targetAudience === 'SELECT' && selectedWorkerIds.includes(w.id);
                                                }
                                                return (w.name || '').toLowerCase().includes(query) || (w.mobile && w.mobile.includes(query));
                                            });

                                            if (!query && displayedWorkers.length === 0) {
                                                return (
                                                    <div style={{ textAlign: 'center', padding: '24px 14px', color: '#64748B', fontSize: '12.5px', fontWeight: '700', lineHeight: 1.5 }}>
                                                        🔍 नाम या मोबाइल नंबर लिखकर खोजें<br />
                                                        <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '600' }}>
                                                            (सर्च करने पर ही कार्यकर्ता सूची दिखेगी)
                                                        </span>
                                                    </div>
                                                );
                                            }

                                            if (query && displayedWorkers.length === 0) {
                                                return (
                                                    <div style={{ textAlign: 'center', padding: '20px 14px', color: '#94A3B8', fontSize: '12.5px', fontWeight: '700' }}>
                                                        &ldquo;{workerSearch}&rdquo; के लिए कोई कार्यकर्ता नहीं मिला
                                                    </div>
                                                );
                                            }

                                            return displayedWorkers.map(w => {
                                                const isSelected = targetAudience === 'SELECT'
                                                    ? selectedWorkerIds.includes(w.id)
                                                    : (targetAudience === 'ALL' ||
                                                        (targetAudience === 'BOOTH_MANAGERS' && w.type === 'BOOTH_MANAGER') ||
                                                        (targetAudience === 'GROUND' && (w.type === 'FIELD' || w.type === 'SOCIAL_MEDIA' || w.type === 'GROUND')) ||
                                                        (targetAudience === 'PANNA_PRAMUKH' && w.type === 'PANNA_PRAMUKH'));

                                                return (
                                                    <div
                                                        key={w.id}
                                                        onClick={() => targetAudience === 'SELECT' && toggleWorkerSelection(w.id)}
                                                        style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '10px',
                                                            padding: '8px 10px',
                                                            borderRadius: '12px',
                                                            cursor: targetAudience === 'SELECT' ? 'pointer' : 'default',
                                                            background: isSelected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.55)',
                                                            border: isSelected ? '1.5px solid #EC4899' : '1px solid rgba(255, 255, 255, 0.8)',
                                                            boxShadow: isSelected ? '0 4px 10px rgba(236, 72, 153, 0.15), inset 0 1px 1px #FFFFFF' : 'none',
                                                            marginBottom: '4px'
                                                        }}
                                                    >
                                                        <div style={{
                                                            width: '18px',
                                                            height: '18px',
                                                            borderRadius: '6px',
                                                            border: '2px solid',
                                                            borderColor: isSelected ? '#EC4899' : '#CBD5E1',
                                                            background: isSelected ? '#EC4899' : 'transparent',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center'
                                                        }}>
                                                            {isSelected && <CheckCircle2 size={13} color="white" />}
                                                        </div>
                                                        <div style={{ fontSize: '13px', fontWeight: '700', color: isSelected ? '#9D174D' : '#334155' }}>
                                                            {w.name} {w.mobile ? `(${w.mobile})` : ''}
                                                        </div>
                                                        <div style={{ fontSize: '10.5px', color: '#64748B', marginLeft: 'auto', background: '#F1F5F9', padding: '2px 8px', borderRadius: '10px', fontWeight: '700' }}>
                                                            {w.type}
                                                        </div>
                                                    </div>
                                                 );
                                            });
                                        })()}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                onClick={onClose}
                                style={{
                                    padding: '12px 24px',
                                    borderRadius: '14px',
                                    border: '1px solid rgba(207, 214, 196, 0.6)',
                                    background: '#FFFFFF',
                                    fontWeight: '800',
                                    cursor: 'pointer',
                                    fontSize: '13.5px',
                                    color: '#475569',
                                    boxShadow: '0 4px 10px rgba(80, 65, 50, 0.1), inset 0 1.5px 1.5px #FFFFFF'
                                }}
                            >
                                रद्द करें
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                style={{
                                    padding: '12px 32px',
                                    borderRadius: '14px',
                                    border: 'none',
                                    background: 'linear-gradient(135deg, #EC4899 0%, #8B5CF6 100%)',
                                    color: 'white',
                                    fontWeight: '900',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    fontSize: '13.5px',
                                    boxShadow: '0 6px 18px rgba(236, 72, 153, 0.35), inset 0 1.5px 1.5px rgba(255, 255, 255, 0.3)'
                                }}
                            >
                                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />}
                                सोशल मीडिया टास्क भेजें
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
