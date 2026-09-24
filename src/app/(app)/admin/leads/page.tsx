'use client';

import React, { useState, useEffect } from 'react';
import { getLeads, updateLeadStatus, deleteLead } from '@/app/actions/lead';
import { 
    Users, Phone, MessageSquare, MapPin, Flag, 
    Calendar, CheckCircle, Clock, Trash2, Search, 
    Filter, RefreshCw, Mail, ArrowUpRight, ExternalLink, Shield
} from 'lucide-react';

export default function AdminLeadsPage() {
    const [leads, setLeads] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [actionLoading, setActionLoading] = useState<number | null>(null);

    const loadLeadsData = async () => {
        setLoading(true);
        try {
            const res = await getLeads();
            if (res.success && res.data) {
                setLeads(res.data);
            }
        } catch (e) {
            console.error('Failed to load leads:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLeadsData();
    }, []);

    const handleStatusChange = async (leadId: number, newStatus: string) => {
        setActionLoading(leadId);
        try {
            const res = await updateLeadStatus(leadId, newStatus);
            if (res.success) {
                setLeads(prev => prev.map(l => l.id === leadId ? { ...l, status: newStatus } : l));
            } else {
                alert('स्थिति अपडेट करने में विफल: ' + res.error);
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setActionLoading(null);
        }
    };

    const handleDelete = async (leadId: number) => {
        if (!confirm('क्या आप वाकई इस लीड को हटाना चाहते हैं?')) return;
        setActionLoading(leadId);
        try {
            const res = await deleteLead(leadId);
            if (res.success) {
                setLeads(prev => prev.filter(l => l.id !== leadId));
            } else {
                alert('डिलीट करने में विफल: ' + res.error);
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setActionLoading(null);
        }
    };

    const filteredLeads = leads.filter(l => {
        const matchesSearch = 
            (l.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (l.phone || '').includes(searchTerm) ||
            (l.assembly || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (l.party || '').toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const pendingCount = leads.filter(l => l.status === 'PENDING').length;
    const contactedCount = leads.filter(l => l.status === 'CONTACTED').length;
    const closedCount = leads.filter(l => l.status === 'CLOSED').length;

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 16px', minHeight: '85vh' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 8px 16px -4px rgba(37,99,235,0.4)' }}>
                        <Users size={26} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            वेबसाइट लीड्स व संपर्क अनुरोध
                            <span style={{ fontSize: '12px', background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A', padding: '3px 10px', borderRadius: '12px', fontWeight: '800' }}>
                                सुपर एडमिन
                            </span>
                        </h1>
                        <p style={{ color: '#64748B', margin: '4px 0 0 0', fontSize: '13.5px' }}>
                            लैंडिंग पेज व डेमो अनुरोध फॉर्म से प्राप्त सभी प्रत्याशियों और प्रबंधकों की पूछताछ
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                        onClick={loadLeadsData}
                        disabled={loading}
                        style={{
                            padding: '10px 16px',
                            background: 'white',
                            border: '1px solid #E2E8F0',
                            borderRadius: '12px',
                            fontWeight: '800',
                            fontSize: '13px',
                            color: '#334155',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: 'pointer'
                        }}
                    >
                        <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
                        रिफ्रेश करें
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '18px', borderRadius: '18px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase' }}>कुल पूछताछ (Total Leads)</div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#0F172A', marginTop: '4px' }}>{leads.length}</div>
                    <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>लैंडिंग पेज व वेबसाइट से</div>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '18px', borderRadius: '18px', border: '1.5px solid #FDE68A', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#D97706', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} /> नई पेंडिंग लीड्स (New)
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#B45309', marginTop: '4px' }}>{pendingCount}</div>
                    <div style={{ fontSize: '12px', color: '#D97706', marginTop: '4px' }}>तत्काल संपर्क आवश्यक</div>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '18px', borderRadius: '18px', border: '1.5px solid #BBF7D0', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#16A34A', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Phone size={14} /> संपर्क किया गया (Contacted)
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#15803D', marginTop: '4px' }}>{contactedCount}</div>
                    <div style={{ fontSize: '12px', color: '#16A34A', marginTop: '4px' }}>डेमो व बातचीत जारी</div>
                </div>

                <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '18px', borderRadius: '18px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)' }}>
                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <CheckCircle size={14} /> क्लोज्ड / कनवर्टेड
                    </div>
                    <div style={{ fontSize: '28px', fontWeight: '950', color: '#0F172A', marginTop: '4px' }}>{closedCount}</div>
                    <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>सफलतापूर्वक पूरा हुआ</div>
                </div>
            </div>

            {/* Filter Bar */}
            <div style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', padding: '16px', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', marginBottom: '20px', display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 300px' }}>
                    <div style={{ position: 'relative', width: '100%' }}>
                        <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                        <input
                            type="text"
                            placeholder="नाम, मोबाइल, विधानसभा या पार्टी से खोजें..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{
                                width: '100%',
                                padding: '10px 12px 10px 36px',
                                borderRadius: '10px',
                                border: '1px solid #CBD5E1',
                                fontSize: '13px',
                                outline: 'none'
                            }}
                        />
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {[
                        { label: 'सभी लीड्स', value: 'ALL' },
                        { label: '⏳ नई पेंडिंग', value: 'PENDING' },
                        { label: '📞 संपर्क किया गया', value: 'CONTACTED' },
                        { label: '✅ क्लोज्ड', value: 'CLOSED' }
                    ].map((tab) => (
                        <button
                            key={tab.value}
                            onClick={() => setStatusFilter(tab.value)}
                            style={{
                                padding: '8px 14px',
                                borderRadius: '10px',
                                border: statusFilter === tab.value ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                                background: statusFilter === tab.value ? '#EFF6FF' : 'white',
                                color: statusFilter === tab.value ? '#1D4ED8' : '#64748B',
                                fontWeight: statusFilter === tab.value ? '900' : '700',
                                fontSize: '12.5px',
                                cursor: 'pointer'
                            }}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Leads Table / Cards */}
            {loading ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)' }}>
                    <RefreshCw size={28} className="animate-spin" color="#2563EB" style={{ margin: '0 auto 12px' }} />
                    <div style={{ fontWeight: '800', color: '#475569' }}>लीड्स डेटा लोड हो रहा है...</div>
                </div>
            ) : filteredLeads.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '20px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.04)' }}>
                    <div style={{ width: '56px', height: '56px', borderRadius: '28px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px', color: '#94A3B8' }}>
                        <Users size={28} />
                    </div>
                    <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#1E293B', margin: '0 0 6px' }}>कोई लीड नहीं मिली</h3>
                    <p style={{ fontSize: '13px', color: '#64748B', margin: 0 }}>
                        {searchTerm ? 'दिए गए खोज फ़िल्टर के अनुसार कोई रिकॉर्ड नहीं है।' : 'लैंडिंग पेज फॉर्म से अभी तक कोई लीड प्राप्त नहीं हुई है।'}
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
                    {filteredLeads.map((lead) => {
                        const isPending = lead.status === 'PENDING';
                        const isContacted = lead.status === 'CONTACTED';
                        const isClosed = lead.status === 'CLOSED';

                        const whatsappMsg = `नमस्ते ${lead.name} जी,\n\nवोटरएक्शन (VoterAction) इलेक्शन मैनेजमेंट प्लेटफॉर्म से संपर्क करने के लिए धन्यवाद।\n\nआपकी विधानसभा: ${lead.assembly}\n\nहम आपके चुनाव प्रचार व बूथ प्रबंधन के लाइव डेमो के लिए कब बात कर सकते हैं?`;
                        const whatsappUrl = `https://wa.me/91${lead.phone}?text=${encodeURIComponent(whatsappMsg)}`;

                        return (
                            <div
                                key={lead.id}
                                style={{
                                    background: 'rgba(255, 255, 255, 0.85)',
                                    backdropFilter: 'blur(12px)',
                                    borderRadius: '20px',
                                    border: isPending ? '1.5px solid #FCD34D' : '1.5px solid rgba(255, 255, 255, 0.9)',
                                    padding: '20px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    boxShadow: isPending ? '0 4px 12px rgba(245, 158, 11, 0.1)' : '0 8px 24px -4px rgba(0, 0, 0, 0.04)',
                                    position: 'relative'
                                }}
                            >
                                <div>
                                    {/* Top status & date */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                                        <span style={{
                                            fontSize: '11px',
                                            fontWeight: '900',
                                            padding: '3px 10px',
                                            borderRadius: '20px',
                                            background: isPending ? '#FEF3C7' : (isContacted ? '#DBEAFE' : '#DCFCE7'),
                                            color: isPending ? '#92400E' : (isContacted ? '#1E40AF' : '#166534'),
                                            border: `1px solid ${isPending ? '#FDE68A' : (isContacted ? '#BFDBFE' : '#86EFAC')}`
                                        }}>
                                            {isPending ? '⏳ नई पेंडिंग लीड' : (isContacted ? '📞 संपर्क में' : '✅ क्लोज्ड')}
                                        </span>

                                        <span style={{ fontSize: '11.5px', color: '#94A3B8', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <Calendar size={12} />
                                            {new Date(lead.createdAt).toLocaleDateString('hi-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>

                                    {/* Person details */}
                                    <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#0F172A', margin: '0 0 6px' }}>
                                        {lead.name}
                                    </h3>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13.5px', color: '#334155', fontWeight: '700' }}>
                                            <Phone size={14} color="#2563EB" />
                                            <a href={`tel:+91${lead.phone}`} style={{ color: '#2563EB', textDecoration: 'none' }}>
                                                +91 {lead.phone}
                                            </a>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748B', fontWeight: '700' }}>
                                            <MapPin size={14} color="#7C3AED" />
                                            विधानसभा: <strong style={{ color: '#1E293B' }}>{lead.assembly}</strong>
                                        </div>

                                        {lead.party && (
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748B', fontWeight: '700' }}>
                                                <Flag size={14} color="#F59E0B" />
                                                पार्टी / संगठन: <strong style={{ color: '#1E293B' }}>{lead.party}</strong>
                                            </div>
                                        )}
                                    </div>

                                    {/* Message snippet */}
                                    {lead.message && (
                                        <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '10px', border: '1px solid #F1F5F9', fontSize: '12.5px', color: '#475569', lineHeight: '1.5', marginBottom: '16px' }}>
                                            <span style={{ fontWeight: '800', color: '#1E293B' }}>संदेश: </span>
                                            {lead.message}
                                        </div>
                                    )}
                                </div>

                                {/* Actions */}
                                <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    {/* Contact buttons */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                        <a
                                            href={`tel:+91${lead.phone}`}
                                            style={{
                                                padding: '9px',
                                                background: '#2563EB',
                                                color: 'white',
                                                borderRadius: '10px',
                                                textDecoration: 'none',
                                                fontWeight: '800',
                                                fontSize: '12.5px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            <Phone size={14} /> कॉल करें
                                        </a>

                                        <a
                                            href={whatsappUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{
                                                padding: '9px',
                                                background: '#16A34A',
                                                color: 'white',
                                                borderRadius: '10px',
                                                textDecoration: 'none',
                                                fontWeight: '800',
                                                fontSize: '12.5px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            <MessageSquare size={14} /> व्हाट्सएप
                                        </a>
                                    </div>

                                    {/* Status Switcher & Delete */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                        <div style={{ display: 'flex', gap: '4px' }}>
                                            <button
                                                onClick={() => handleStatusChange(lead.id, 'PENDING')}
                                                disabled={actionLoading === lead.id || isPending}
                                                style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '800', background: isPending ? '#FEF3C7' : 'white', color: isPending ? '#B45309' : '#64748B', cursor: 'pointer' }}
                                            >
                                                पेंडिंग
                                            </button>
                                            <button
                                                onClick={() => handleStatusChange(lead.id, 'CONTACTED')}
                                                disabled={actionLoading === lead.id || isContacted}
                                                style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '800', background: isContacted ? '#DBEAFE' : 'white', color: isContacted ? '#1E40AF' : '#64748B', cursor: 'pointer' }}
                                            >
                                                संपर्क हुआ
                                            </button>
                                            <button
                                                onClick={() => handleStatusChange(lead.id, 'CLOSED')}
                                                disabled={actionLoading === lead.id || isClosed}
                                                style={{ padding: '5px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '800', background: isClosed ? '#DCFCE7' : 'white', color: isClosed ? '#15803D' : '#64748B', cursor: 'pointer' }}
                                            >
                                                क्लोज्ड
                                            </button>
                                        </div>

                                        <button
                                            onClick={() => handleDelete(lead.id)}
                                            disabled={actionLoading === lead.id}
                                            style={{
                                                background: 'transparent',
                                                border: 'none',
                                                color: '#EF4444',
                                                cursor: 'pointer',
                                                padding: '6px',
                                                borderRadius: '6px'
                                            }}
                                            title="लीड हटाएं"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
