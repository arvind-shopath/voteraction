'use client';

import React, { useState, useEffect } from 'react';
import { Search, Filter, Activity, Users, MapPin, ChevronRight, User, Vote, Tent, Sparkles, RefreshCw } from 'lucide-react';

interface CandidateItem {
    id: number;
    assemblyId: number;
    candidateName: string;
    candidateImage: string | null;
    mobile: string | null;
    party: string;
    themeColor: string;
    assemblyNumber: number;
    assemblyName: string;
    state: string;
    totalVoters: number;
    totalBooths: number;
    hasCandidate: boolean;
}

export default function CandidateSelector({
    onSelect,
    lang = 'hi'
}: {
    onSelect: (assemblyId: number) => void;
    lang?: string;
}) {
    const [candidates, setCandidates] = useState<CandidateItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [stateFilter, setStateFilter] = useState('');

    const loadCandidates = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/poll-day/candidates');
            const data = await res.json();
            if (data.candidates && Array.isArray(data.candidates)) {
                setCandidates(data.candidates);
            }
        } catch (e) {
            console.error("Failed to load war room candidates:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCandidates();
    }, []);

    const filtered = candidates.filter(item => {
        const query = searchTerm.toLowerCase().trim();
        const matchesSearch = !query ||
            item.candidateName.toLowerCase().includes(query) ||
            item.assemblyName.toLowerCase().includes(query) ||
            String(item.assemblyNumber).includes(query) ||
            item.party.toLowerCase().includes(query);
        const matchesState = !stateFilter || item.state === stateFilter;
        return matchesSearch && matchesState;
    });

    const states = Array.from(new Set(candidates.map(c => c.state))).filter(Boolean);
    const totalVotersSum = candidates.reduce((acc, c) => acc + (c.totalVoters || 0), 0);
    const totalBoothsSum = candidates.reduce((acc, c) => acc + (c.totalBooths || 0), 0);

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '16px 20px 80px' }}>
            {/* Header */}
            <div style={{
                background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                color: 'white',
                padding: '32px 28px',
                borderRadius: '28px',
                marginBottom: '32px',
                boxShadow: '0 20px 25px -5px rgba(15, 23, 42, 0.3)',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute',
                    top: '-40px',
                    right: '-40px',
                    width: '180px',
                    height: '180px',
                    background: 'radial-gradient(circle, rgba(239, 68, 68, 0.25) 0%, transparent 70%)',
                    borderRadius: '50%'
                }} />

                <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'rgba(239, 68, 68, 0.2)',
                            color: '#F87171',
                            padding: '6px 14px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '900',
                            letterSpacing: '0.5px'
                        }}>
                            <span style={{
                                width: '8px',
                                height: '8px',
                                background: '#EF4444',
                                borderRadius: '50%',
                                display: 'inline-block',
                                animation: 'pulse-live 1.5s infinite'
                            }} />
                            POLL DAY COMMAND CENTER
                        </span>
                        <span style={{
                            background: 'rgba(255, 255, 255, 0.1)',
                            color: '#E2E8F0',
                            padding: '6px 14px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '800'
                        }}>
                            एडमिन / सुपरएडमिन एक्सेस
                        </span>
                    </div>

                    <div>
                        <h1 style={{ fontSize: '32px', fontWeight: '950', margin: '0 0 8px 0', letterSpacing: '-0.5px' }}>
                            मतदान वॉर रूम — प्रत्याशी चयन
                        </h1>
                        <p style={{ margin: 0, color: '#94A3B8', fontSize: '15px', fontWeight: '600', maxWidth: '720px' }}>
                            लाइव मतदान नियंत्रण, बूथ-वार टर्नआउट, फ़ील्ड समस्याओं व वास्तविक समय के आंकड़ों की निगरानी के लिए संबंधित प्रत्याशी अथवा विधानसभा का चयन करें।
                        </p>
                    </div>

                    {/* Quick Stats Bar */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                        gap: '14px',
                        marginTop: '12px',
                        paddingTop: '20px',
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)'
                    }}>
                        <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px 18px', borderRadius: '18px' }}>
                            <div style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '800' }}>कुल प्रत्याशी / सीटें</div>
                            <div style={{ fontSize: '24px', fontWeight: '950', color: 'white', marginTop: '2px' }}>{candidates.length}</div>
                        </div>
                        <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px 18px', borderRadius: '18px' }}>
                            <div style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '800' }}>कुल पंजीकृत मतदाता</div>
                            <div style={{ fontSize: '24px', fontWeight: '950', color: '#10B981', marginTop: '2px' }}>{totalVotersSum.toLocaleString('en-IN')}</div>
                        </div>
                        <div style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '12px 18px', borderRadius: '18px' }}>
                            <div style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '800' }}>कुल पोलिंग बूथ</div>
                            <div style={{ fontSize: '24px', fontWeight: '950', color: '#38BDF8', marginTop: '2px' }}>{totalBoothsSum.toLocaleString('en-IN')}</div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div style={{
                display: 'flex',
                gap: '16px',
                marginBottom: '28px',
                flexWrap: 'wrap',
                alignItems: 'center'
            }}>
                <div style={{ flex: '1 1 320px', position: 'relative' }}>
                    <Search style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} size={20} />
                    <input
                        type="text"
                        placeholder="प्रत्याशी का नाम, विधानसभा (#166, #148), या पार्टी से खोजें..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '16px 16px 16px 48px',
                            borderRadius: '18px',
                            border: '1.5px solid #E2E8F0',
                            background: 'white',
                            outline: 'none',
                            fontSize: '15px',
                            fontWeight: '700',
                            color: '#0F172A',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                        }}
                    />
                </div>

                {states.length > 1 && (
                    <div style={{ position: 'relative' }}>
                        <Filter style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} size={18} />
                        <select
                            value={stateFilter}
                            onChange={(e) => setStateFilter(e.target.value)}
                            style={{
                                padding: '16px 28px 16px 44px',
                                borderRadius: '18px',
                                border: '1.5px solid #E2E8F0',
                                outline: 'none',
                                background: 'white',
                                fontSize: '15px',
                                fontWeight: '700',
                                color: '#1E293B',
                                cursor: 'pointer',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                            }}
                        >
                            <option value="">सभी राज्य ({candidates.length})</option>
                            {states.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                )}

                <button
                    onClick={loadCandidates}
                    title="रिफ्रेश करें"
                    style={{
                        padding: '16px 20px',
                        borderRadius: '18px',
                        border: '1.5px solid #E2E8F0',
                        background: 'white',
                        color: '#475569',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px'
                    }}
                >
                    <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
                    रीफ्रेश
                </button>
            </div>

            {/* Candidates Grid */}
            {loading ? (
                <div style={{ height: '40vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px' }}>
                    <div className="animate-spin" style={{ width: '40px', height: '40px', border: '4px solid #F1F5F9', borderTopColor: '#2563EB', borderRadius: '50%' }}></div>
                    <p style={{ color: '#64748B', fontWeight: '800', fontSize: '15px' }}>प्रत्याशी और विधानसभा विवरण लोड हो रहा है...</p>
                </div>
            ) : filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '80px 20px', background: 'white', borderRadius: '24px', border: '1px solid #E2E8F0' }}>
                    <User size={48} color="#94A3B8" style={{ margin: '0 auto 16px' }} />
                    <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#0F172A', margin: '0 0 8px 0' }}>कोई प्रत्याशी या विधानसभा नहीं मिली</h3>
                    <p style={{ color: '#64748B', fontWeight: '600', margin: 0 }}>कृपया अपना सर्च शब्द बदलें अथवा फ़िल्टर रीसेट करें।</p>
                </div>
            ) : (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
                    gap: '24px'
                }}>
                    {filtered.map(item => {
                        const hasRealVoters = item.totalVoters > 0;

                        return (
                            <div
                                key={`candidate-card-${item.assemblyId}`}
                                onClick={() => onSelect(item.assemblyId)}
                                className="candidate-warroom-tile"
                                style={{
                                    background: 'white',
                                    borderRadius: '26px',
                                    padding: '24px',
                                    border: '1.5px solid #E2E8F0',
                                    cursor: 'pointer',
                                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between',
                                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.04)',
                                    position: 'relative'
                                }}
                            >
                                {/* Top Candidate Profile Bar */}
                                <div>
                                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '18px' }}>
                                        <div style={{
                                            width: '68px',
                                            height: '68px',
                                            borderRadius: '20px',
                                            background: '#F8FAFC',
                                            border: `2.5px solid ${item.themeColor || '#2563EB'}`,
                                            overflow: 'hidden',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                            boxShadow: '0 4px 10px rgba(0,0,0,0.06)'
                                        }}>
                                            {item.candidateImage ? (
                                                <img
                                                    src={item.candidateImage}
                                                    alt={item.candidateName}
                                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <User size={36} color={item.themeColor || '#2563EB'} />
                                            )}
                                        </div>

                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                                <span style={{
                                                    fontSize: '11px',
                                                    padding: '2px 8px',
                                                    borderRadius: '6px',
                                                    background: '#FEF2F2',
                                                    color: '#EF4444',
                                                    fontWeight: '900',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '4px'
                                                }}>
                                                    <span style={{ width: '6px', height: '6px', background: '#EF4444', borderRadius: '50%' }} />
                                                    LIVE WAR ROOM
                                                </span>
                                            </div>

                                            <h3 style={{
                                                fontSize: '19px',
                                                fontWeight: '950',
                                                color: '#0F172A',
                                                margin: 0,
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis'
                                            }}>
                                                {item.candidateName}
                                            </h3>

                                            <p style={{
                                                fontSize: '13px',
                                                color: '#64748B',
                                                fontWeight: '700',
                                                margin: '3px 0 0',
                                                whiteSpace: 'nowrap',
                                                overflow: 'hidden',
                                                textOverflow: 'ellipsis'
                                            }}>
                                                {item.party}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Assembly Info Strip */}
                                    <div style={{
                                        background: '#F8FAFC',
                                        borderRadius: '16px',
                                        padding: '14px 16px',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        marginBottom: '16px',
                                        border: '1px solid #F1F5F9'
                                    }}>
                                        <div>
                                            <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                                विधानसभा क्षेत्र
                                            </div>
                                            <div style={{ fontSize: '16px', fontWeight: '900', color: '#1E293B', marginTop: '2px' }}>
                                                #{item.assemblyNumber} - {item.assemblyName}
                                            </div>
                                        </div>
                                        <div style={{
                                            fontSize: '12px',
                                            fontWeight: '800',
                                            color: '#64748B',
                                            background: '#E2E8F0',
                                            padding: '4px 10px',
                                            borderRadius: '8px'
                                        }}>
                                            {item.state}
                                        </div>
                                    </div>

                                    {/* Stats Strip */}
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '20px' }}>
                                        <div style={{ background: '#ECFDF5', padding: '10px 14px', borderRadius: '14px', border: '1px solid #A7F3D0' }}>
                                            <div style={{ fontSize: '11px', color: '#047857', fontWeight: '800' }}>पंजीकृत मतदाता</div>
                                            <div style={{ fontSize: '16px', fontWeight: '950', color: '#065F46', marginTop: '2px' }}>
                                                {item.totalVoters.toLocaleString('en-IN')}
                                            </div>
                                        </div>
                                        <div style={{ background: '#EFF6FF', padding: '10px 14px', borderRadius: '14px', border: '1px solid #BFDBFE' }}>
                                            <div style={{ fontSize: '11px', color: '#1D4ED8', fontWeight: '800' }}>कुल पोलिंग बूथ</div>
                                            <div style={{ fontSize: '16px', fontWeight: '950', color: '#1E40AF', marginTop: '2px' }}>
                                                {item.totalBooths.toLocaleString('en-IN')}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Button */}
                                <div style={{
                                    background: 'linear-gradient(135deg, #0F172A, #1E293B)',
                                    color: 'white',
                                    padding: '13px 20px',
                                    borderRadius: '16px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    fontWeight: '900',
                                    fontSize: '14px'
                                }}>
                                    <span>वॉर रूम में प्रवेश करें</span>
                                    <ChevronRight size={18} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            <style jsx global>{`
                .candidate-warroom-tile:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.08), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
                    border-color: #2563EB !important;
                }
                @keyframes pulse-live {
                    0% { transform: scale(1); opacity: 1; }
                    50% { transform: scale(1.3); opacity: 0.6; }
                    100% { transform: scale(1); opacity: 1; }
                }
            `}</style>
        </div>
    );
}
