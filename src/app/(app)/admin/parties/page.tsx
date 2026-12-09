'use client';

import React, { useState, useEffect } from 'react';
import { getParties, createParty, deleteParty } from '@/app/actions/admin';
import { Flag, Plus, Trash2, Palette, CheckCircle2, Edit2, Upload, Loader2 } from 'lucide-react';
import { UP_PARTIES } from '@/constants/parties';

export default function PartiesPage() {
    const [parties, setParties] = useState<any[]>(() => {
        if (typeof window === 'undefined') return [];
        try {
            const cached = localStorage.getItem('va_cached_parties');
            if (cached) return JSON.parse(cached);
        } catch {}
        return [];
    });
    const [loading, setLoading] = useState(false);
    const [showAdd, setShowAdd] = useState(false);
    const [formData, setFormData] = useState({ name: '', color: '#1E3A8A', logo: '', state: 'National', sortOrder: 0 });
    const [saving, setSaving] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editData, setEditData] = useState<any>({ name: '', color: '#1E3A8A', logo: '', state: 'National', sortOrder: 0 });
    const [uploadingLogo, setUploadingLogo] = useState(false);

    useEffect(() => {
        fetchParties();
    }, []);

    async function fetchParties() {
        try {
            const data = await getParties('All');
            if (data && Array.isArray(data)) {
                setParties(data);
                try { localStorage.setItem('va_cached_parties', JSON.stringify(data)); } catch {}
            }
        } catch (e) {
            console.error('Error fetching parties:', e);
        } finally {
            setLoading(false);
        }
    }

    const handleSeed = async () => {
        setSaving(true);
        for (const p of UP_PARTIES) {
            await createParty({
                name: p.name,
                color: p.color,
                logo: p.logo
            });
        }
        fetchParties();
        setSaving(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        const payload: any = {
            name: formData.name,
            color: formData.color,
            logo: formData.logo,
            state: formData.state,
            sortOrder: parseInt(formData.sortOrder.toString()) || 0
        };
        await createParty(payload);
        setFormData({ name: '', color: '#1E3A8A', logo: '', state: 'National', sortOrder: 0 });
        setShowAdd(false);
        fetchParties();
        setSaving(false);
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, forEdit: boolean = false) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingLogo(true);
        const data = new FormData();
        data.append('file', file);

        try {
            const res = await fetch('/api/upload', { method: 'POST', body: data });
            const json = await res.json();
            if (json.success) {
                if (forEdit && editingId !== null) {
                    setEditData({ ...editData, logo: json.url });
                } else {
                    setFormData({ ...formData, logo: json.url });
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setUploadingLogo(false);
        }
    };

    const handleEdit = (party: any) => {
        setEditingId(party.id);
        setEditData({
            name: party.name,
            color: party.color,
            logo: party.logo,
            state: party.state || 'National',
            sortOrder: party.sortOrder || 0
        });
    };

    const handleSaveEdit = async (id: number) => {
        setSaving(true);
        // Update party via API (you'll need to create an updateParty action)
        await fetch('/api/parties/' + id, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(editData)
        });
        setEditingId(null);
        fetchParties();
        setSaving(false);
    };

    const handleDelete = async (id: number) => {
        if (confirm('क्या आप वाकई इस पार्टी को हटाना चाहते हैं?')) {
            await deleteParty(id);
            fetchParties();
        }
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px 12px', width: '100%', overflowX: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ fontSize: 'clamp(22px, 6vw, 32px)', fontWeight: '900', color: '#111827', letterSpacing: '-0.5px', margin: 0 }}>पार्टी मैनेजमेंट</h1>
                    <p style={{ color: '#64748B', marginTop: '4px', fontSize: '14px' }}>एप्लीकेशन में उपलब्ध राजनीतिक दल और उनका क्रम</p>
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button
                        onClick={() => setShowAdd(true)}
                        style={{ padding: '10px 20px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', transition: 'transform 0.2s' }}
                    >
                        <Plus size={18} /> नई पार्टी जोड़ें
                    </button>
                </div>
            </div>

            {showAdd && (
                <div className="card" style={{ marginBottom: '24px', padding: '16px', border: '2px solid var(--primary-bg)', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>नई पार्टी का विवरण</h3>
                    <form onSubmit={handleSubmit}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px', marginBottom: '16px' }}>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px' }}>पार्टी का नाम</label>
                                <input required type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '14px' }} placeholder="उदा. भाजपा (BJP)" />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px' }}>थीम कलर</label>
                                <input type="color" value={formData.color} onChange={e => setFormData({ ...formData, color: e.target.value })}
                                    style={{ width: '100%', height: '42px', padding: '2px', border: '1px solid #D1D5DB', borderRadius: '8px', cursor: 'pointer' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px' }}>राज्य/स्कोप (State/Scope)</label>
                                <select
                                    value={formData.state}
                                    onChange={e => setFormData({ ...formData, state: e.target.value })}
                                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '8px', background: 'white', fontSize: '14px' }}
                                >
                                    <option value="National">National (सभी जगह दिखेगी)</option>
                                    <option value="Uttar Pradesh">Uttar Pradesh (सिर्फ UP)</option>
                                    <option value="Bihar">Bihar (सिर्फ बिहार)</option>
                                </select>
                            </div>
                            <div>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px' }}>क्रम (Sort Order)</label>
                                <input type="number" value={formData.sortOrder} onChange={e => setFormData({ ...formData, sortOrder: parseInt(e.target.value) || 0 })}
                                    style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '14px' }} placeholder="उदा. 12" />
                            </div>
                        </div>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', marginBottom: '6px' }}>लोगो/चिन्ह</label>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <input type="text" value={formData.logo} onChange={e => setFormData({ ...formData, logo: e.target.value })}
                                    style={{ flex: 1, minWidth: '180px', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }} placeholder="https://..." />
                                <label style={{ padding: '10px 16px', background: '#F3F4F6', color: '#374151', border: '1px solid #D1D5DB', borderRadius: '8px', fontWeight: '700', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {uploadingLogo ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                                    अपलोड करें
                                    <input type="file" accept="image/*" onChange={(e) => handleLogoUpload(e)} style={{ display: 'none' }} />
                                </label>
                            </div>
                            {formData.logo && (
                                <div style={{ marginTop: '10px', padding: '8px 12px', background: '#F8FAFC', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <img src={formData.logo} alt="Logo Preview" style={{ width: '36px', height: '36px', objectFit: 'contain', borderRadius: '6px', background: 'white', padding: '4px' }} />
                                    <span style={{ fontSize: '12px', color: '#64748B' }}>Logo Preview</span>
                                </div>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button type="button" onClick={() => setShowAdd(false)} style={{ padding: '10px 16px', color: '#666', fontWeight: '700', background: 'none', border: 'none', cursor: 'pointer' }}>कैंसिल</button>
                            <button type="submit" disabled={saving} style={{ padding: '10px 20px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700' }}>सेव करें</button>
                        </div>
                    </form>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px' }}>
                {parties.map((party) => (
                    <div key={party.id} className="card" style={{
                        background: 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        padding: '16px',
                        border: '1.5px solid rgba(255, 255, 255, 0.9)',
                        borderLeft: `5px solid ${editingId === party.id ? editData.color : party.color}`,
                        boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
                        borderRadius: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        minHeight: editingId === party.id ? '380px' : 'auto',
                        justifyContent: 'center'
                    }}>
                        {editingId === party.id ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 120px), 1fr))', gap: '10px' }}>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px', color: '#64748B' }}>नाम</label>
                                        <input type="text" value={editData.name} onChange={e => setEditData({ ...editData, name: e.target.value })}
                                            style={{ width: '100%', padding: '8px 10px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '13px' }} />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px', color: '#64748B' }}>कलर</label>
                                        <input type="color" value={editData.color} onChange={e => setEditData({ ...editData, color: e.target.value })}
                                            style={{ width: '100%', height: '36px', padding: '2px', border: '1px solid #D1D5DB', borderRadius: '6px', cursor: 'pointer' }} />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px', color: '#64748B' }}>राज्य</label>
                                        <select value={editData.state} onChange={e => setEditData({ ...editData, state: e.target.value })} style={{ width: '100%', padding: '8px 10px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '13px' }}>
                                            <option value="National">National</option>
                                            <option value="Uttar Pradesh">Uttar Pradesh</option>
                                            <option value="Bihar">Bihar</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px', color: '#64748B' }}>क्रम</label>
                                        <input type="number" value={editData.sortOrder} onChange={e => setEditData({ ...editData, sortOrder: parseInt(e.target.value) || 0 })}
                                            style={{ width: '100%', padding: '8px 10px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '13px' }} />
                                    </div>
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '11px', fontWeight: '700', marginBottom: '4px', color: '#64748B' }}>लोगो (URL/Upload)</label>
                                    <div style={{ display: 'flex', gap: '6px' }}>
                                        <input type="text" value={editData.logo} onChange={e => setEditData({ ...editData, logo: e.target.value })}
                                            style={{ flex: 1, padding: '8px 10px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '12px' }} placeholder="URL" />
                                        <label style={{ padding: '8px 12px', background: '#F3F4F6', border: '1px solid #D1D5DB', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                                            {uploadingLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                                            <input type="file" accept="image/*" onChange={(e) => handleLogoUpload(e, true)} style={{ display: 'none' }} />
                                        </label>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button onClick={() => setEditingId(null)} style={{ flex: 1, padding: '10px', background: '#F3F4F6', color: '#374151', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>कैंसिल</button>
                                    <button onClick={() => handleSaveEdit(party.id)} disabled={saving} style={{ flex: 1, padding: '10px', background: '#10B981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>सेव</button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                                <div style={{ position: 'relative' }}>
                                    <div style={{ width: '60px', height: '60px', borderRadius: '16px', background: 'white', border: '2px solid #F1F5F9', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
                                        {party.logo ? (
                                            <img
                                                src={party.logo}
                                                alt={party.name}
                                                style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '6px' }}
                                                onError={(e) => {
                                                    // If image fails to load, fallback to flag icon
                                                    (e.target as HTMLElement).style.display = 'none';
                                                }}
                                            />
                                        ) : (
                                            <Flag size={26} color={party.color} />
                                        )}
                                    </div>
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: '800', fontSize: '16px', color: '#1E293B' }}>{party.name}</div>
                                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '6px' }}>
                                        <div style={{ fontSize: '11px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px', background: '#F1F5F9', padding: '2px 8px', borderRadius: '4px' }}>
                                            <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: party.color }}></div>
                                            {party.color}
                                        </div>
                                        <div style={{ fontSize: '10px', fontWeight: '900', padding: '2px 8px', background: party.state === 'National' ? '#EFF6FF' : '#F8FAFC', color: party.state === 'National' ? '#2563EB' : '#475569', borderRadius: '4px', textTransform: 'uppercase' }}>
                                            {party.state || 'National'}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                    <button onClick={() => handleEdit(party)} style={{ color: '#2563EB', padding: '10px', background: '#F0F9FF', border: 'none', cursor: 'pointer', borderRadius: '10px', transition: 'all 0.2s' }}>
                                        <Edit2 size={18} />
                                    </button>
                                    <button onClick={() => handleDelete(party.id)} style={{ color: '#EF4444', padding: '10px', background: '#FEF2F2', border: 'none', cursor: 'pointer', borderRadius: '10px', transition: 'all 0.2s' }}>
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {parties.length === 0 && !loading && (
                <div style={{ textAlign: 'center', padding: '80px', background: 'rgba(255, 255, 255, 0.75)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px dashed rgba(203, 213, 225, 0.8)' }}>
                    <Flag size={48} color="#9CA3AF" style={{ marginBottom: '16px' }} />
                    <div style={{ fontWeight: '700', color: '#4B5563', fontSize: '18px' }}>कोई पार्टी नहीं मिली</div>
                    <p style={{ color: '#9CA3AF', marginBottom: '24px' }}>कृपया नई पार्टी जोड़ें या डिफ़ॉल्ट पार्टियाँ लोड करें।</p>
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
