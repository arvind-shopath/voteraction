'use client';

import React, { useState, useEffect } from 'react';
import { 
    Ticket, 
    CheckCircle2, 
    Clock, 
    AlertCircle, 
    Search, 
    Filter, 
    User, 
    Phone, 
    MapPin, 
    Image as ImageIcon, 
    Eye, 
    Check, 
    X, 
    ExternalLink, 
    Loader2, 
    Shield, 
    Star, 
    MessageSquare,
    RefreshCw,
    ChevronRight,
    Smartphone
} from 'lucide-react';
import { getAdminTickets, resolveTicket } from '@/app/actions/tickets';

export default function AdminTicketsPage() {
    const [tickets, setTickets] = useState<any[]>([]);
    const [counts, setCounts] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0 });
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('ALL');
    const [filterRole, setFilterRole] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');

    // Modal state for resolving / viewing ticket
    const [selectedTicket, setSelectedTicket] = useState<any>(null);
    const [resolutionText, setResolutionText] = useState('');
    const [isResolving, setIsResolving] = useState(false);
    const [activeImagePreview, setActiveImagePreview] = useState<string | null>(null);

    const loadTickets = async () => {
        setLoading(true);
        try {
            const res = await getAdminTickets({
                status: filterStatus,
                role: filterRole,
                search: searchQuery
            });
            if (res.success) {
                setTickets(res.tickets);
                setCounts(res.counts);
            }
        } catch (e) {
            console.error('Failed to load tickets:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTickets();
    }, [filterStatus, filterRole]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        loadTickets();
    };

    const handleOpenResolveModal = (ticket: any) => {
        setSelectedTicket(ticket);
        setResolutionText(ticket.resolutionNotes || '');
    };

    const handleConfirmResolve = async () => {
        if (!selectedTicket || !resolutionText.trim() || isResolving) return;
        setIsResolving(true);
        try {
            const res = await resolveTicket(selectedTicket.id, resolutionText.trim());
            if (res.success) {
                // Refresh list
                await loadTickets();
                setSelectedTicket(null);
                setResolutionText('');
            } else {
                alert(res.error || 'समाधान दर्ज करने में त्रुटि');
            }
        } catch (e: any) {
            alert(e.message || 'त्रुटि हुई');
        } finally {
            setIsResolving(false);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'Resolved':
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#DCFCE7', color: '#15803D', padding: '4px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '800' }}>
                        <CheckCircle2 size={12} /> सॉल्व्ड (Resolved)
                    </span>
                );
            case 'In-Progress':
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEF3C7', color: '#D97706', padding: '4px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '800' }}>
                        <Clock size={12} /> प्रगति पर (In-Progress)
                    </span>
                );
            default:
                return (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#FEE2E2', color: '#DC2626', padding: '4px 10px', borderRadius: '100px', fontSize: '11px', fontWeight: '800' }}>
                        <AlertCircle size={12} /> खुला (Open)
                    </span>
                );
        }
    };

    return (
        <div style={{ padding: '24px 32px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'inherit' }}>
            {/* Top Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                    <h1 style={{ fontSize: '26px', fontWeight: '900', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '12px', margin: 0 }}>
                        <Ticket size={28} color="#2563EB" />
                        <span>सपोर्ट टिकट प्रबंधन</span>
                    </h1>
                    <p style={{ color: '#64748B', fontSize: '14px', fontWeight: '600', marginTop: '6px' }}>
                        कार्यकर्ताओं और प्रत्याशियों द्वारा रिपोर्ट की गई समस्याएं, स्क्रीनशॉट एवं लाइव समाधान
                    </p>
                </div>

                <button
                    onClick={() => loadTickets()}
                    disabled={loading}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 18px',
                        borderRadius: '12px',
                        background: '#FFFFFF',
                        border: '1.5px solid #E2E8F0',
                        color: '#334155',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                    }}
                >
                    <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    <span>रिफ्रेश करें</span>
                </button>
            </div>

            {/* KPI Counter Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
                <div 
                    onClick={() => setFilterStatus('ALL')}
                    style={{
                        background: filterStatus === 'ALL' ? '#EFF6FF' : 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        border: `1.5px solid ${filterStatus === 'ALL' ? '#3B82F6' : 'rgba(255, 255, 255, 0.9)'}`,
                        borderRadius: '18px',
                        padding: '18px 20px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                    }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#64748B' }}>कुल दर्ज टिकट्स</div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#1E3A8A', marginTop: '4px' }}>{counts.total}</div>
                </div>

                <div 
                    onClick={() => setFilterStatus('Open')}
                    style={{
                        background: filterStatus === 'Open' ? '#FEF2F2' : 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        border: `1.5px solid ${filterStatus === 'Open' ? '#EF4444' : 'rgba(255, 255, 255, 0.9)'}`,
                        borderRadius: '18px',
                        padding: '18px 20px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                    }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#DC2626' }}>अनसुलझे (Open)</div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#DC2626', marginTop: '4px' }}>{counts.open}</div>
                </div>

                <div 
                    onClick={() => setFilterStatus('In-Progress')}
                    style={{
                        background: filterStatus === 'In-Progress' ? '#FFFBEB' : 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        border: `1.5px solid ${filterStatus === 'In-Progress' ? '#F59E0B' : 'rgba(255, 255, 255, 0.9)'}`,
                        borderRadius: '18px',
                        padding: '18px 20px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                    }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#D97706' }}>प्रगति पर (In-Progress)</div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#D97706', marginTop: '4px' }}>{counts.inProgress}</div>
                </div>

                <div 
                    onClick={() => setFilterStatus('Resolved')}
                    style={{
                        background: filterStatus === 'Resolved' ? '#F0FDF4' : 'rgba(255, 255, 255, 0.85)',
                        backdropFilter: 'blur(12px)',
                        border: `1.5px solid ${filterStatus === 'Resolved' ? '#10B981' : 'rgba(255, 255, 255, 0.9)'}`,
                        borderRadius: '18px',
                        padding: '18px 20px',
                        cursor: 'pointer',
                        boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)'
                    }}
                >
                    <div style={{ fontSize: '13px', fontWeight: '700', color: '#15803D' }}>समाधान हो चुके (Resolved)</div>
                    <div style={{ fontSize: '28px', fontWeight: '900', color: '#16A34A', marginTop: '4px' }}>{counts.resolved}</div>
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div style={{
                background: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(12px)',
                borderRadius: '20px',
                padding: '16px 20px',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                flexWrap: 'wrap',
                marginBottom: '20px'
            }}>
                <form onSubmit={handleSearchSubmit} style={{ flex: 1, minWidth: '260px', display: 'flex', gap: '8px' }}>
                    <div style={{ position: 'relative', flex: 1 }}>
                        <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="टिकट #, यूजर, मोबाइल, कैंडिडेट या विषय खोजें..."
                            style={{
                                width: '100%',
                                padding: '10px 14px 10px 38px',
                                borderRadius: '10px',
                                border: '1.5px solid #E2E8F0',
                                fontSize: '13px',
                                fontWeight: '600',
                                outline: 'none',
                                background: '#F8FAFC'
                            }}
                        />
                    </div>
                    <button
                        type="submit"
                        style={{
                            padding: '10px 18px',
                            borderRadius: '10px',
                            background: '#2563EB',
                            color: 'white',
                            border: 'none',
                            fontSize: '13px',
                            fontWeight: '700',
                            cursor: 'pointer'
                        }}
                    >
                        खोजें
                    </button>
                </form>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: '1.5px solid #E2E8F0',
                            fontSize: '13px',
                            fontWeight: '700',
                            background: 'white',
                            color: '#334155'
                        }}
                    >
                        <option value="ALL">सभी स्थितियां</option>
                        <option value="Open">खुले हुए (Open)</option>
                        <option value="In-Progress">प्रगति पर (In-Progress)</option>
                        <option value="Resolved">सॉल्व्ड (Resolved)</option>
                    </select>

                    <select
                        value={filterRole}
                        onChange={(e) => setFilterRole(e.target.value)}
                        style={{
                            padding: '10px 14px',
                            borderRadius: '10px',
                            border: '1.5px solid #E2E8F0',
                            fontSize: '13px',
                            fontWeight: '700',
                            background: 'white',
                            color: '#334155'
                        }}
                    >
                        <option value="ALL">सभी रोल्स</option>
                        <option value="WORKER">कार्यकर्ता (Worker)</option>
                        <option value="CANDIDATE">प्रत्याशी (Candidate)</option>
                        <option value="ADMIN">एडमिन (Admin)</option>
                        <option value="BOOTH_MANAGER">बूथ अध्यक्ष</option>
                    </select>
                </div>
            </div>

            {/* Tickets Table / Card Feed */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)' }}>
                    <Loader2 size={32} className="animate-spin" color="#2563EB" style={{ margin: '0 auto 12px' }} />
                    <p style={{ color: '#64748B', fontWeight: '700', fontSize: '14px' }}>टिकट्स लोड हो रहे हैं...</p>
                </div>
            ) : tickets.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)' }}>
                    <CheckCircle2 size={48} color="#10B981" style={{ margin: '0 auto 12px' }} />
                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#1E293B', marginBottom: '6px' }}>कोई टिकट नहीं मिला</h3>
                    <p style={{ color: '#64748B', fontSize: '13px' }}>इस फ़िल्टर में वर्तमान में कोई सपोर्ट टिकट दर्ज नहीं है।</p>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {tickets.map((t) => (
                        <div
                            key={t.id}
                            style={{
                                background: 'rgba(255, 255, 255, 0.85)',
                                backdropFilter: 'blur(12px)',
                                borderRadius: '20px',
                                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                                padding: '20px 24px',
                                boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)',
                                transition: 'all 0.15s'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span style={{ fontSize: '16px', fontWeight: '900', color: '#1E3A8A', background: '#F1F5F9', padding: '4px 10px', borderRadius: '8px' }}>
                                        #{t.ticketNumber}
                                    </span>
                                    {getStatusBadge(t.status)}
                                    <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '700' }}>
                                        {t.category}
                                    </span>
                                    <span style={{ fontSize: '12px', color: '#94A3B8' }}>•</span>
                                    <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                                        {new Date(t.createdAt).toLocaleDateString('hi-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>

                                <button
                                    onClick={() => handleOpenResolveModal(t)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '8px 16px',
                                        borderRadius: '10px',
                                        background: t.status === 'Resolved' ? '#F8FAFC' : '#2563EB',
                                        color: t.status === 'Resolved' ? '#475569' : 'white',
                                        border: t.status === 'Resolved' ? '1px solid #CBD5E1' : 'none',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <span>{t.status === 'Resolved' ? 'समाधान देखें / एडिट करें' : 'सॉल्व करें व क्लोज करें'}</span>
                                    <ChevronRight size={14} />
                                </button>
                            </div>

                            {/* User & Candidate Team Info Badge */}
                            <div style={{
                                background: '#F8FAFC',
                                borderRadius: '12px',
                                padding: '10px 16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '20px',
                                flexWrap: 'wrap',
                                fontSize: '12px',
                                marginBottom: '14px',
                                border: '1px solid #F1F5F9'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#1E293B', fontWeight: '800' }}>
                                    <User size={14} color="#64748B" />
                                    <span>{t.userName}</span>
                                    <span style={{ background: '#E2E8F0', color: '#475569', padding: '1px 6px', borderRadius: '4px', fontSize: '10px' }}>
                                        {t.userRole}
                                    </span>
                                </div>

                                {t.userPhone && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#475569', fontWeight: '700' }}>
                                        <Phone size={13} color="#64748B" />
                                        <a href={`tel:${t.userPhone}`} style={{ color: '#2563EB', textDecoration: 'none' }}>{t.userPhone}</a>
                                    </div>
                                )}

                                {t.assemblyName && (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#475569', fontWeight: '700' }}>
                                        <MapPin size={13} color="#64748B" />
                                        <span>विधानसभा: <strong>{t.assemblyName}</strong></span>
                                    </div>
                                )}

                                {/* Candidate Team (किस कैंडिडेट की टीम का है) */}
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#7C3AED', fontWeight: '800' }}>
                                    <Star size={14} color="#7C3AED" />
                                    <span>कैंडिडेट टीम: <strong>{t.candidateName || 'केंद्रीय / अनिर्धारित'}</strong></span>
                                </div>
                            </div>

                            {/* Subject & Description */}
                            <div style={{ marginBottom: '12px' }}>
                                <h4 style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A', margin: '0 0 6px' }}>
                                    {t.subject}
                                </h4>
                                <p style={{ fontSize: '13px', color: '#334155', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>
                                    {t.description}
                                </p>
                            </div>

                            {/* Screenshots / Attachments */}
                            {t.mediaUrls && t.mediaUrls.length > 0 && (
                                <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <ImageIcon size={14} /> स्क्रीनशॉट:
                                    </span>
                                    {t.mediaUrls.map((url: string, idx: number) => (
                                        <div
                                            key={idx}
                                            onClick={() => setActiveImagePreview(url)}
                                            style={{
                                                position: 'relative',
                                                width: '72px',
                                                height: '72px',
                                                borderRadius: '8px',
                                                overflow: 'hidden',
                                                border: '1.5px solid #CBD5E1',
                                                cursor: 'pointer'
                                            }}
                                            title="बड़ा देखने के लिए क्लिक करें"
                                        >
                                            <img src={url} alt="Screenshot" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            <div style={{
                                                position: 'absolute',
                                                bottom: 0,
                                                left: 0,
                                                right: 0,
                                                background: 'rgba(0,0,0,0.5)',
                                                color: 'white',
                                                fontSize: '9px',
                                                fontWeight: '800',
                                                textAlign: 'center',
                                                padding: '2px 0'
                                            }}>
                                                देखें
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Resolution Notes Box if already resolved */}
                            {t.status === 'Resolved' && t.resolutionNotes && (
                                <div style={{
                                    marginTop: '14px',
                                    background: '#F0FDF4',
                                    border: '1px solid #BBF7D0',
                                    borderRadius: '10px',
                                    padding: '10px 14px',
                                    fontSize: '12px'
                                }}>
                                    <div style={{ fontWeight: '800', color: '#15803D', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <CheckCircle2 size={13} /> दिया गया समाधान:
                                    </div>
                                    <div style={{ color: '#166534', fontWeight: '600', lineHeight: '1.5' }}>
                                        {t.resolutionNotes}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* RESOLUTION MODAL */}
            {selectedTicket && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(15, 23, 42, 0.65)',
                    backdropFilter: 'blur(4px)',
                    zIndex: 99999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '20px',
                        maxWidth: '560px',
                        width: '100%',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.3)',
                        border: '1px solid #E2E8F0'
                    }}>
                        <div style={{
                            padding: '18px 24px',
                            borderBottom: '1px solid #E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                        }}>
                            <div>
                                <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                    टिकट #{selectedTicket.ticketNumber} का समाधान
                                </h3>
                                <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0' }}>
                                    यूजर: <strong>{selectedTicket.userName}</strong> ({selectedTicket.userRole}) • टीम: <strong>{selectedTicket.candidateName || 'केंद्रीय'}</strong>
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedTicket(null)}
                                style={{ background: '#F1F5F9', border: 'none', color: '#64748B', width: '32px', height: '32px', borderRadius: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ padding: '20px 24px' }}>
                            {/* Summary of issue */}
                            <div style={{ background: '#F8FAFC', borderRadius: '12px', padding: '12px 16px', marginBottom: '16px', border: '1px solid #E2E8F0' }}>
                                <div style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', marginBottom: '2px' }}>
                                    समस्या:
                                </div>
                                <div style={{ fontSize: '13px', fontWeight: '800', color: '#1E293B', marginBottom: '4px' }}>
                                    {selectedTicket.subject}
                                </div>
                                <div style={{ fontSize: '12px', color: '#475569', lineHeight: '1.5' }}>
                                    {selectedTicket.description}
                                </div>
                            </div>

                            {/* Resolution Input */}
                            <div style={{ marginBottom: '18px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    समाधान विवरण (यह यूजर को नोटिफिकेशन और फ्लोटिंग कार्ड में दिखेगा) *
                                </label>
                                <textarea
                                    rows={4}
                                    value={resolutionText}
                                    onChange={(e) => setResolutionText(e.target.value)}
                                    placeholder="उदा. सर्वर से डेटा रि-सिंक कर दिया गया है। कृपया एप्प को रिफ्रेश करके पुनः चेक करें।"
                                    style={{
                                        width: '100%',
                                        padding: '12px',
                                        borderRadius: '10px',
                                        border: '1.5px solid #CBD5E1',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        outline: 'none'
                                    }}
                                />
                            </div>

                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                                <button
                                    onClick={() => setSelectedTicket(null)}
                                    style={{
                                        padding: '10px 18px',
                                        borderRadius: '10px',
                                        background: '#F1F5F9',
                                        color: '#475569',
                                        border: 'none',
                                        fontSize: '13px',
                                        fontWeight: '700',
                                        cursor: 'pointer'
                                    }}
                                >
                                    रद्द करें
                                </button>
                                <button
                                    onClick={handleConfirmResolve}
                                    disabled={isResolving || !resolutionText.trim()}
                                    style={{
                                        padding: '10px 20px',
                                        borderRadius: '10px',
                                        background: '#10B981',
                                        color: 'white',
                                        border: 'none',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        cursor: isResolving || !resolutionText.trim() ? 'default' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    {isResolving ? (
                                        <>
                                            <Loader2 size={16} className="animate-spin" />
                                            <span>सॉल्व हो रहा है...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Check size={16} />
                                            <span>समाधान दर्ज करें और क्लोज करें</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* LIGHTBOX PREVIEW MODAL */}
            {activeImagePreview && (
                <div
                    onClick={() => setActiveImagePreview(null)}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0,0,0,0.85)',
                        backdropFilter: 'blur(5px)',
                        zIndex: 100000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '24px'
                    }}
                >
                    <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}>
                        <img
                            src={activeImagePreview}
                            alt="Screenshot Preview"
                            style={{ maxWidth: '100%', maxHeight: '90vh', objectFit: 'contain', borderRadius: '8px' }}
                        />
                        <button
                            onClick={() => setActiveImagePreview(null)}
                            style={{
                                position: 'absolute',
                                top: '-14px',
                                right: '-14px',
                                width: '36px',
                                height: '36px',
                                borderRadius: '18px',
                                background: '#DC2626',
                                color: 'white',
                                border: '2px solid white',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
