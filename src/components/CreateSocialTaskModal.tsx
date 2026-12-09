'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { createSocialMediaVolunteerTask } from '@/app/actions/social-media';
import { getWorkersInAssembly } from '@/app/actions/worker';
import { Plus, X, Share2, Sparkles, Send, Users, Check, Search, Loader2 } from 'lucide-react';

interface CreateSocialTaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess?: () => void;
}

export default function CreateSocialTaskModal({ isOpen, onClose, onSuccess }: CreateSocialTaskModalProps) {
    const { data: session }: any = useSession();
    const [workers, setWorkers] = useState<any[]>([]);
    const [loadingWorkers, setLoadingWorkers] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form state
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
        if (isOpen && workers.length === 0) {
            setLoadingWorkers(true);
            getWorkersInAssembly(assemblyId)
                .then(w => setWorkers(w || []))
                .catch(err => console.error('Failed to load workers:', err))
                .finally(() => setLoadingWorkers(false));
        }
    }, [isOpen, assemblyId, workers.length]);

    if (!isOpen) return null;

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

    async function handleSubmit(e: React.FormEvent) {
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
                alert(`✅ सोशल मीडिया टास्क सफलतापूर्वक तैयार! ${res.assignedCount} वालंटियर्स को असाइन किया गया।`);
                onClose();
                if (onSuccess) onSuccess();
            }
        } catch (err: any) {
            alert('त्रुटि: ' + (err.message || 'टास्क बनाने में असमर्थ।'));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            onClick={onClose}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(8px)',
                zIndex: 99999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
        >
            <div
                onClick={e => e.stopPropagation()}
                style={{
                    background: '#FFFFFF',
                    width: '100%',
                    maxWidth: '680px',
                    borderRadius: '24px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    display: 'flex',
                    flexDirection: 'column',
                    maxHeight: '92vh',
                    overflow: 'hidden',
                    animation: 'fadeIn 0.2s ease-out'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: '20px 24px',
                    borderBottom: '1.5px solid #F1F5F9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '14px',
                            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            boxShadow: '0 4px 12px rgba(239, 68, 68, 0.35)'
                        }}>
                            <Share2 size={22} />
                        </div>
                        <div>
                            <h2 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: 0 }}>
                                नया सोशल मीडिया टास्क बनाएं
                            </h2>
                            <p style={{ fontSize: '12px', color: '#64748B', fontWeight: '700', margin: '2px 0 0 0' }}>
                                कार्यकर्ताओं को पोस्ट लाइक, कमेंट व शेयर करने हेतु निर्देशित करें
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        style={{
                            background: '#F1F5F9',
                            border: '1px solid #E2E8F0',
                            borderRadius: '50%',
                            width: '34px',
                            height: '34px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#475569',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                        }}
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Form Body */}
                <form onSubmit={handleSubmit} style={{ overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Title */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                            टास्क का शीर्षक (Title) <span style={{ color: '#EF4444' }}>*</span>
                        </label>
                        <input
                            type="text"
                            required
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '11px 14px',
                                border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                borderRadius: '12px',
                                fontSize: '13.5px',
                                fontWeight: '700',
                                outline: 'none',
                                background: '#FFFFFF',
                                boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.03)'
                            }}
                        />
                    </div>

                    {/* Links */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <label style={{ fontSize: '12.5px', fontWeight: '800', color: '#334155' }}>
                                सोशल मीडिया पोस्ट लिंक्स ({links.length}) <span style={{ color: '#EF4444' }}>*</span>
                            </label>
                            <button
                                type="button"
                                onClick={addLinkField}
                                style={{
                                    fontSize: '11.5px',
                                    color: '#1D4ED8',
                                    fontWeight: '800',
                                    background: '#EFF6FF',
                                    border: '1px solid #BFDBFE',
                                    borderRadius: '8px',
                                    padding: '4px 10px',
                                    cursor: 'pointer'
                                }}
                            >
                                + और लिंक जोड़ें
                            </button>
                        </div>

                        {links.map((l, idx) => (
                            <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px', alignItems: 'center' }}>
                                <div style={{
                                    width: '28px',
                                    height: '28px',
                                    borderRadius: '50%',
                                    background: '#F1F5F9',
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
                                    type="text"
                                    required
                                    placeholder="https://facebook.com/... या instagram.com/..."
                                    value={l}
                                    onChange={e => updateLinkField(idx, e.target.value)}
                                    style={{
                                        flex: 1,
                                        padding: '11px 14px',
                                        border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                        borderRadius: '12px',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        outline: 'none',
                                        background: '#FFFFFF'
                                    }}
                                />
                                {links.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeLinkField(idx)}
                                        style={{
                                            background: '#FEF2F2',
                                            border: '1px solid #FECACA',
                                            borderRadius: '10px',
                                            padding: '8px 10px',
                                            color: '#DC2626',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <X size={15} />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Instructions */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                            वालंटियर्स के लिए निर्देश (Instructions)
                        </label>
                        <textarea
                            rows={3}
                            value={instructions}
                            onChange={e => setInstructions(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '11px 14px',
                                border: '1.5px solid rgba(207, 214, 196, 0.7)',
                                borderRadius: '12px',
                                fontSize: '13px',
                                fontWeight: '600',
                                outline: 'none',
                                background: '#FFFFFF',
                                resize: 'vertical'
                            }}
                        />
                    </div>

                    {/* Target Audience */}
                    <div>
                        <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '800', color: '#334155', marginBottom: '8px' }}>
                            किसे असाइन करें? (Assign To)
                        </label>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                            {[
                                { id: 'ALL', label: '👥 सभी वालंटियर्स' },
                                { id: 'BOOTH_MANAGERS', label: '🏢 बूथ मैनेजर्स' },
                                { id: 'PANNA_PRAMUKH', label: '📄 पन्ना प्रमुख' },
                                { id: 'GROUND', label: '🚶‍♂️ ग्राउंड वालंटियर' },
                                { id: 'SELECT', label: '🎯 चयनित वालंटियर' }
                            ].map(item => {
                                const isCurrent = targetAudience === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setTargetAudience(item.id as any)}
                                        style={{
                                            padding: '10px 8px',
                                            borderRadius: '12px',
                                            border: isCurrent ? '1.5px solid #DC2626' : '1.5px solid rgba(207, 214, 196, 0.75)',
                                            background: isCurrent
                                                ? 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)'
                                                : 'linear-gradient(145deg, #FFFFFF 0%, #F8FAFC 100%)',
                                            color: isCurrent ? '#FFFFFF' : '#334155',
                                            fontSize: '11.5px',
                                            fontWeight: '900',
                                            cursor: 'pointer',
                                            boxShadow: isCurrent
                                                ? '0 4px 12px rgba(220, 38, 38, 0.35)'
                                                : '0 1px 3px rgba(0,0,0,0.04)',
                                            textAlign: 'center',
                                            whiteSpace: 'nowrap'
                                        }}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Volunteer Search (Only in SELECT mode) */}
                    {targetAudience === 'SELECT' && (
                        <div style={{
                            background: '#F8FAFC',
                            padding: '14px',
                            borderRadius: '14px',
                            border: '1.5px solid #E2E8F0'
                        }}>
                            <div style={{ position: 'relative', marginBottom: '8px' }}>
                                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
                                <input
                                    type="text"
                                    placeholder="🔍 नाम या मोबाइल नंबर से खोजें..."
                                    value={workerSearch}
                                    onChange={e => setWorkerSearch(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '9px 12px 9px 36px',
                                        border: '1px solid #CBD5E1',
                                        borderRadius: '10px',
                                        fontSize: '12.5px',
                                        fontWeight: '700'
                                    }}
                                />
                            </div>

                            {selectedWorkerIds.length > 0 && (
                                <div style={{ marginBottom: '8px', fontSize: '11.5px', fontWeight: '800', color: '#16A34A' }}>
                                    ✅ {selectedWorkerIds.length} वालंटियर चुने गए
                                </div>
                            )}

                            {workerSearch.trim() && (
                                <div style={{ maxHeight: '160px', overflowY: 'auto', background: '#FFFFFF', borderRadius: '10px', border: '1px solid #CBD5E1', padding: '6px' }}>
                                    {workers
                                        .filter(w =>
                                            w.name?.toLowerCase().includes(workerSearch.toLowerCase()) ||
                                            w.mobile?.includes(workerSearch)
                                        )
                                        .slice(0, 20)
                                        .map(w => {
                                            const isChecked = selectedWorkerIds.includes(w.id);
                                            return (
                                                <label key={w.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', background: isChecked ? '#EFF6FF' : 'transparent', marginBottom: '2px' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        onChange={() => toggleWorkerSelection(w.id)}
                                                        style={{ accentColor: '#2563EB' }}
                                                    />
                                                    <span style={{ fontSize: '12.5px', fontWeight: '750', color: '#1E293B' }}>{w.name} ({w.mobile || 'कोई मोबाइल नहीं'})</span>
                                                </label>
                                            );
                                        })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Reward Points Info Box */}
                    <div style={{
                        background: 'linear-gradient(145deg, #FFFBEB 0%, #FEF3C7 100%)',
                        border: '1.5px solid #FDE68A',
                        padding: '12px 14px',
                        borderRadius: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '800', color: '#92400E' }}>
                            <Sparkles size={16} color="#D97706" />
                            <span>वालंटियर रिवॉर्ड अंक स्वतः जुड़ेंगे:</span>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', fontSize: '11px', fontWeight: '900' }}>
                            <span style={{ background: '#FFFFFF', padding: '3px 8px', borderRadius: '6px', color: '#B45309' }}>👍 लाइक: +1</span>
                            <span style={{ background: '#FFFFFF', padding: '3px 8px', borderRadius: '6px', color: '#B45309' }}>💬 कमेंट: +2</span>
                            <span style={{ background: '#FFFFFF', padding: '3px 8px', borderRadius: '6px', color: '#B45309' }}>🔄 शेयर: +3</span>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <button
                        type="submit"
                        disabled={submitting}
                        style={{
                            marginTop: '8px',
                            padding: '14px',
                            background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '14px',
                            fontSize: '14px',
                            fontWeight: '900',
                            cursor: submitting ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            boxShadow: '0 6px 18px rgba(239, 68, 68, 0.4)',
                            transition: 'all 0.15s ease'
                        }}
                    >
                        {submitting ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>टास्क बनाया जा रहा है...</span>
                            </>
                        ) : (
                            <>
                                <Send size={18} />
                                <span>टास्क जारी करें व वालंटियर्स को भेजें</span>
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
