'use client';

import React, { useState, useEffect } from 'react';
import { getHouseholds, getHouseholdDetails, recordHouseholdVisit } from '@/app/actions/households';
import { 
    Home, Users, MapPin, CheckCircle2, AlertCircle, Clock, 
    ChevronRight, X, Loader2
} from 'lucide-react';
import { getSupportBadgeInfo, DEFAULT_OPPOSITION_PARTIES } from '@/components/voters/SupportStatusModal';

interface HouseholdsTabViewProps {
    assemblyId: number;
    filters: any;
    isMobile: boolean;
    onTotalCountChange?: (count: number) => void;
    onOpenVoterDetails?: (voter: any) => void;
}

export default function HouseholdsTabView({
    assemblyId,
    filters,
    isMobile,
    onTotalCountChange,
    onOpenVoterDetails
}: HouseholdsTabViewProps) {
    const [households, setHouseholds] = useState<any[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    // Modal state for household details & visit logging
    const [selectedHouseholdId, setSelectedHouseholdId] = useState<number | null>(null);
    const [householdDetails, setHouseholdDetails] = useState<any>(null);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [showVisitModal, setShowVisitModal] = useState(false);
    const [visitStatus, setVisitStatus] = useState('Visited');
    const [visitMood, setVisitMood] = useState<'Support' | 'Neutral' | 'Oppose'>('Support');
    const [visitSubLayer, setVisitSubLayer] = useState<'BOTH' | 'PARTY' | 'CANDIDATE'>('BOTH');
    const [visitPartyId, setVisitPartyId] = useState<number | null>(null);
    const [visitNotes, setVisitNotes] = useState('');
    const [submittingVisit, setSubmittingVisit] = useState(false);

    const fetchHouseholdsData = async () => {
        setLoading(true);
        try {
            const boothParam = filters.booth && filters.booth !== 'सभी बूथ' ? filters.booth : 'ALL';
            const villageParam = filters.village && filters.village !== 'सभी गांव / वार्ड' && filters.village !== 'सभी गांव' ? filters.village : 'ALL';
            const casteCatParam = filters.casteCategory && filters.casteCategory !== 'सभी वर्ग' ? filters.casteCategory : 'ALL';
            const familySizeParam = filters.familySize && filters.familySize !== 'सभी परिवार' ? filters.familySize : 'ALL';
            const visitStatusParam = filters.contactStatus && filters.contactStatus !== 'सभी'
                ? (filters.contactStatus === 'संपर्क हो गया' ? 'Visited' : 'Pending')
                : 'ALL';

            const res = await getHouseholds({
                search: filters.search || '',
                boothNumber: boothParam,
                village: villageParam,
                casteCategory: casteCatParam,
                caste: filters.caste && filters.caste !== 'सभी जाति' ? filters.caste : undefined,
                familySize: familySizeParam,
                visitStatus: visitStatusParam,
                sortBy: 'number_asc',
                page,
                pageSize: 24,
                assemblyId
            });

            setHouseholds(res.households || []);
            setTotalCount(res.totalCount || 0);
            setTotalPages(res.totalPages || 1);
            setStats(res.stats || null);
            if (onTotalCountChange) {
                onTotalCountChange(res.totalCount || 0);
            }
        } catch (e) {
            console.error("Error fetching households in tab:", e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        setPage(1);
    }, [
        filters.search, filters.booth, filters.village, filters.casteCategory,
        filters.caste, filters.familySize, filters.contactStatus, filters.status
    ]);

    useEffect(() => {
        if (assemblyId) {
            fetchHouseholdsData();
        }
    }, [
        assemblyId, page, filters.search, filters.booth, filters.village,
        filters.casteCategory, filters.caste, filters.familySize, filters.contactStatus, filters.status
    ]);

    const handleOpenDetails = async (id: number) => {
        setSelectedHouseholdId(id);
        setLoadingDetails(true);
        try {
            const details = await getHouseholdDetails(id);
            setHouseholdDetails(details);
        } catch (e) {
            console.error(e);
        } finally {
            setLoadingDetails(false);
        }
    };

    const handleOpenVisitModal = (id: number, e: React.MouseEvent, currentSupport?: string) => {
        e.stopPropagation();
        setSelectedHouseholdId(id);
        const st = currentSupport || 'Support';
        if (st.startsWith('Support')) {
            setVisitMood('Support');
            if (st === 'Support_Party') setVisitSubLayer('PARTY');
            else if (st === 'Support_Candidate') setVisitSubLayer('CANDIDATE');
            else setVisitSubLayer('BOTH');
        } else if (st.startsWith('Oppose')) {
            setVisitMood('Oppose');
            if (st === 'Oppose_Party') setVisitSubLayer('PARTY');
            else if (st === 'Oppose_Candidate') setVisitSubLayer('CANDIDATE');
            else setVisitSubLayer('BOTH');
        } else {
            setVisitMood('Neutral');
            setVisitSubLayer('BOTH');
        }
        setVisitPartyId(null);
        setShowVisitModal(true);
    };

    const handleSaveVisit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedHouseholdId) return;
        setSubmittingVisit(true);
        try {
            let finalStatus = 'Neutral';
            if (visitMood === 'Support') {
                if (visitSubLayer === 'PARTY') finalStatus = 'Support_Party';
                else if (visitSubLayer === 'CANDIDATE') finalStatus = 'Support_Candidate';
                else finalStatus = 'Support';
            } else if (visitMood === 'Oppose') {
                if (visitSubLayer === 'PARTY') finalStatus = 'Oppose_Party';
                else if (visitSubLayer === 'CANDIDATE') finalStatus = 'Oppose_Candidate';
                else finalStatus = 'Oppose';
            }

            await recordHouseholdVisit(selectedHouseholdId, {
                visitStatus,
                supportStatus: finalStatus,
                votedPartyId: visitMood === 'Oppose' ? visitPartyId : null,
                notes: visitNotes
            });
            setShowVisitModal(false);
            setVisitNotes('');
            fetchHouseholdsData();
            if (householdDetails && householdDetails.id === selectedHouseholdId) {
                handleOpenDetails(selectedHouseholdId);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setSubmittingVisit(false);
        }
    };

    return (
        <div style={{ width: '100%' }}>
            {/* Quick Stats Strip */}
            {stats && (
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
                    gap: isMobile ? '8px' : '12px',
                    marginBottom: '16px'
                }}>
                    <div style={{ background: 'white', padding: isMobile ? '10px 12px' : '14px 16px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#64748B' }}>कुल परिवार / घर</div>
                        <div style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: 900, color: '#0F172A' }}>{(stats?.totalHouseholds ?? totalCount ?? 0).toLocaleString()}</div>
                    </div>
                    <div style={{ background: 'white', padding: isMobile ? '10px 12px' : '14px 16px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#16A34A' }}>फील्ड सत्यापित</div>
                        <div style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: 900, color: '#16A34A' }}>{(stats?.verifiedLocations ?? 0).toLocaleString()}</div>
                    </div>
                    <div style={{ background: 'white', padding: isMobile ? '10px 12px' : '14px 16px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#2563EB' }}>संपर्कित घर (Visited)</div>
                        <div style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: 900, color: '#2563EB' }}>{(stats?.visitedCount ?? 0).toLocaleString()}</div>
                    </div>
                    <div style={{ background: 'white', padding: isMobile ? '10px 12px' : '14px 16px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: '11px', fontWeight: 800, color: '#D97706' }}>संपर्क बाकी (Pending)</div>
                        <div style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: 900, color: '#D97706' }}>{(stats?.pendingCount ?? 0).toLocaleString()}</div>
                    </div>
                </div>
            )}

            {/* Households Grid */}
            {loading ? (
                <div style={{ background: 'white', borderRadius: '20px', padding: '60px 20px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                    <Loader2 className="animate-spin" size={36} style={{ margin: '0 auto 12px auto', color: '#0D9488' }} />
                    <p style={{ fontWeight: 800, color: '#475569' }}>हाउसहोल्ड्स लोड हो रहे हैं...</p>
                </div>
            ) : households.length === 0 ? (
                <div style={{ background: 'white', padding: '60px 20px', borderRadius: '20px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                    <Home size={48} color="#94A3B8" style={{ margin: '0 auto 16px auto' }} />
                    <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A' }}>कोई हाउसहोल्ड नहीं मिला</h3>
                    <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '400px', margin: '6px auto 0 auto', fontWeight: 600 }}>
                        दिए गए फ़िल्टर या खोज के अनुसार कोई मकान उपलब्ध नहीं है। कृपया फ़िल्टर बदलें।
                    </p>
                </div>
            ) : (
                <>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(320px, 1fr))',
                        gap: isMobile ? '12px' : '16px'
                    }}>
                        {households.map((h) => {
                            const isVerified = h.locationStatus === 'Field_Verified';
                            const hasVisit = !!h.lastVisit;

                            return (
                                <div
                                    key={h.id}
                                    onClick={() => handleOpenDetails(h.id)}
                                    style={{
                                        background: 'white',
                                        borderRadius: '20px',
                                        border: '1px solid #E2E8F0',
                                        padding: isMobile ? '14px' : '18px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease',
                                        boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        justifyContent: 'space-between',
                                        position: 'relative'
                                    }}
                                >
                                    <div>
                                        {/* Card Header: Code, Booth & Status */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ background: '#F0FDFA', color: '#0F766E', fontSize: '12px', fontWeight: 900, padding: '3px 8px', borderRadius: '6px', border: '1px solid #CCFBF1' }}>
                                                    {h.householdCode}
                                                </span>
                                                <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700 }}>
                                                    बूथ #{h.boothNumber}
                                                </span>
                                            </div>

                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: 800,
                                                padding: '3px 8px',
                                                borderRadius: '20px',
                                                background: isVerified ? '#DCFCE7' : '#FEF3C7',
                                                color: isVerified ? '#16A34A' : '#D97706',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}>
                                                {isVerified ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
                                                {isVerified ? 'सत्यापित' : 'अनुमानित'}
                                            </span>
                                        </div>

                                        {/* House Info */}
                                        <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#0F172A', marginBottom: '4px' }}>
                                            मकान नं. {(h.houseNumber || '').replace(/[०-९]/g, (d: string) => '०१२३४५६७८९'.indexOf(d).toString())} • {h.village}
                                        </h3>
                                        <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '12px' }}>
                                            <MapPin size={13} color="#EF4444" /> मकान संख्या: {(h.houseNumber || '').replace(/[०-९]/g, (d: string) => '०१२३४५६७८९'.indexOf(d).toString())}, {h.village}
                                        </div>

                                        {/* Head & Voters Info */}
                                        <div style={{ background: '#F8FAFC', padding: '10px 12px', borderRadius: '12px', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div 
                                                onClick={(e) => {
                                                    if (h.headVoter && onOpenVoterDetails) {
                                                        e.stopPropagation();
                                                        onOpenVoterDetails(h.headVoter);
                                                    }
                                                }}
                                                style={{ cursor: h.headVoter ? 'pointer' : 'default' }}
                                            >
                                                <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    मुखिया {h.headVoter && <span style={{ color: '#0D9488' }}>↗</span>}
                                                </div>
                                                <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <Users size={14} color="#0D9488" /> {h.headVoter?.name || 'अज्ञात'}
                                                </div>
                                            </div>

                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>कुल मतदाता</div>
                                                <div style={{ fontSize: '13px', fontWeight: 900, color: '#0D9488' }}>
                                                    {h.voterCount} वोटर्स {h.youthCount > 0 ? `(${h.youthCount} युवा)` : ''}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                                        <button
                                            onClick={(e) => handleOpenVisitModal(h.id, e, h.headVoter?.supportStatus)}
                                            style={{
                                                flex: 1,
                                                background: hasVisit ? '#F0FDF4' : '#F0FDFA',
                                                color: hasVisit ? '#16A34A' : '#0F766E',
                                                border: `1px solid ${hasVisit ? '#BBF7D0' : '#CCFBF1'}`,
                                                padding: '8px',
                                                borderRadius: '10px',
                                                fontSize: '12px',
                                                fontWeight: 800,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            <Clock size={14} />
                                            {hasVisit ? 'विजिट अपडेट' : 'विजिट दर्ज करें'}
                                        </button>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); handleOpenDetails(h.id); }}
                                            style={{
                                                background: '#F1F5F9',
                                                color: '#334155',
                                                border: 'none',
                                                padding: '8px 12px',
                                                borderRadius: '10px',
                                                fontSize: '12px',
                                                fontWeight: 800,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                cursor: 'pointer'
                                            }}
                                        >
                                            विवरण <ChevronRight size={14} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', marginTop: '24px' }}>
                            <button
                                disabled={page === 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                style={{
                                    padding: '10px 18px',
                                    borderRadius: '12px',
                                    border: '1px solid #E2E8F0',
                                    background: page === 1 ? '#F1F5F9' : 'white',
                                    color: page === 1 ? '#94A3B8' : '#1E293B',
                                    fontWeight: 800,
                                    cursor: page === 1 ? 'not-allowed' : 'pointer'
                                }}
                            >
                                पिछला
                            </button>
                            <span style={{ fontSize: '13px', fontWeight: 800, color: '#475569' }}>
                                पेज {page} / {totalPages} (कुल {totalCount.toLocaleString()})
                            </span>
                            <button
                                disabled={page === totalPages}
                                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                style={{
                                    padding: '10px 18px',
                                    borderRadius: '12px',
                                    border: '1px solid #E2E8F0',
                                    background: page === totalPages ? '#F1F5F9' : 'white',
                                    color: page === totalPages ? '#94A3B8' : '#1E293B',
                                    fontWeight: 800,
                                    cursor: page === totalPages ? 'not-allowed' : 'pointer'
                                }}
                            >
                                अगला
                            </button>
                        </div>
                    )}
                </>
            )}

            {/* Household Details Modal */}
            {selectedHouseholdId && !showVisitModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    backdropFilter: 'blur(4px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: isMobile ? '12px' : '20px'
                }}>
                    <div style={{
                        background: 'white',
                        width: '100%',
                        maxWidth: '650px',
                        borderRadius: '24px',
                        maxHeight: '90vh',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
                    }}>
                        {/* Modal Header */}
                        <div style={{ padding: isMobile ? '16px' : '20px 24px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ fontSize: '11px', fontWeight: 800, color: '#0D9488', textTransform: 'uppercase' }}>हाउसहोल्ड व परिवार विवरण</div>
                                <h2 style={{ fontSize: isMobile ? '16px' : '18px', fontWeight: 900, color: '#0F172A', margin: 0 }}>
                                    {householdDetails?.householdCode ? `${householdDetails.householdCode} — मकान नं. ${householdDetails.houseNumber}` : 'लोड हो रहा है...'}
                                </h2>
                            </div>
                            <button onClick={() => setSelectedHouseholdId(null)} style={{ background: '#E2E8F0', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}>
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div style={{ padding: isMobile ? '16px' : '24px', overflowY: 'auto', flex: 1 }}>
                            {loadingDetails ? (
                                <div style={{ padding: '40px', textAlign: 'center' }}>
                                    <Loader2 className="animate-spin" size={32} style={{ margin: '0 auto 12px auto', color: '#0D9488' }} />
                                    <p style={{ fontWeight: 700, color: '#64748B' }}>डिटेल्स लोड हो रही हैं...</p>
                                </div>
                            ) : householdDetails ? (
                                <div>
                                    {/* Overview strip */}
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', marginBottom: '20px' }}>
                                        <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 800 }}>बूथ</div>
                                            <div style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A' }}>#{householdDetails.boothNumber}</div>
                                        </div>
                                        <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 800 }}>गांव / वार्ड</div>
                                            <div style={{ fontSize: '13px', fontWeight: 900, color: '#0F172A' }}>{householdDetails.village}</div>
                                        </div>
                                        <div style={{ background: '#F8FAFC', padding: '10px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                            <div style={{ fontSize: '10px', color: '#64748B', fontWeight: 800 }}>कुल सदस्य</div>
                                            <div style={{ fontSize: '13px', fontWeight: 900, color: '#0D9488' }}>{householdDetails.voters?.length || 0} मतदाता</div>
                                        </div>
                                    </div>

                                    {/* Members List */}
                                    <h4 style={{ fontSize: '14px', fontWeight: 900, color: '#1E293B', marginBottom: '12px' }}>परिवार के सदस्य</h4>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {householdDetails.voters?.map((v: any) => {
                                            const isHead = v.id === householdDetails.headVoterId;
                                            const badge = getSupportBadgeInfo(v);

                                            return (
                                                <div
                                                    key={v.id}
                                                    onClick={() => {
                                                        if (onOpenVoterDetails) {
                                                            setSelectedHouseholdId(null);
                                                            onOpenVoterDetails(v);
                                                        }
                                                    }}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                        padding: '12px 14px',
                                                        borderRadius: '14px',
                                                        background: isHead ? '#F0FDFA' : '#F8FAFC',
                                                        border: isHead ? '1.5px solid #99F6E4' : '1px solid #E2E8F0',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                        <div style={{
                                                            width: '32px', height: '32px', borderRadius: '10px',
                                                            background: isHead ? '#0D9488' : '#E2E8F0',
                                                            color: isHead ? 'white' : '#475569',
                                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                            fontWeight: 900, fontSize: '12px'
                                                        }}>
                                                            {v.name[0]}
                                                        </div>
                                                        <div>
                                                            <div style={{ fontWeight: 800, fontSize: '14px', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                {v.name}
                                                                {isHead && <span style={{ fontSize: '10px', padding: '1px 6px', background: '#0D9488', color: 'white', borderRadius: '4px', fontWeight: 800 }}>मुखिया</span>}
                                                                <span style={{ fontSize: '11px', color: '#0D9488' }}>↗</span>
                                                            </div>
                                                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                                                                {v.relativeName ? `${v.relationshipType || 'पिता'}: ${v.relativeName} • ` : ''}आयु: {v.age || '-'} • लिंग: {v.gender === 'F' ? 'महिला' : 'पुरुष'}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <span style={{
                                                            fontSize: '11px',
                                                            fontWeight: 800,
                                                            padding: '2px 8px',
                                                            borderRadius: '6px',
                                                            background: badge.bg,
                                                            color: badge.color
                                                        }}>
                                                            {badge.text}
                                                        </span>
                                                        <span style={{
                                                            background: 'white',
                                                            border: '1px solid #E2E8F0',
                                                            borderRadius: '8px',
                                                            padding: '4px 8px',
                                                            fontSize: '11px',
                                                            fontWeight: 800,
                                                            color: '#0D9488'
                                                        }}>
                                                            विवरण
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            )}

            {/* Record Visit Modal */}
            {showVisitModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    backdropFilter: 'blur(4px)',
                    zIndex: 10000,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '20px'
                }}>
                    <div style={{
                        background: 'white',
                        width: '100%',
                        maxWidth: '460px',
                        borderRadius: '24px',
                        padding: '24px',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#0F172A', margin: 0 }}>विजिट रिपोर्ट दर्ज करें</h3>
                            <button onClick={() => setShowVisitModal(false)} style={{ background: '#E2E8F0', border: 'none', borderRadius: '50%', padding: '6px', cursor: 'pointer' }}>
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSaveVisit}>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>स्थिति (Visit Status)</label>
                                <select
                                    value={visitStatus}
                                    onChange={e => setVisitStatus(e.target.value)}
                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '14px', fontWeight: 700, background: 'white' }}
                                >
                                    <option value="Visited">✅ संपर्क हो गया (Visited)</option>
                                    <option value="Locked">🔒 घर बंद था (Locked)</option>
                                    <option value="Refused">❌ मिलने से मना किया (Refused)</option>
                                    <option value="Shifted">📦 परिवार शिफ्ट हो गया (Shifted)</option>
                                    <option value="Pending">⏳ संपर्क बाकी (Pending)</option>
                                </select>
                            </div>

                            {/* 🌟 Layered Support Status in Visit Modal */}
                            <div style={{ marginBottom: '16px', background: '#F8FAFC', padding: '12px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#475569', marginBottom: '8px' }}>
                                    1. समर्थन मूड (Primary Mood)
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px', marginBottom: '10px' }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setVisitMood('Support');
                                            setVisitPartyId(null);
                                        }}
                                        style={{
                                            padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                                            border: visitMood === 'Support' ? '2px solid #16A34A' : '1px solid #CBD5E1',
                                            background: visitMood === 'Support' ? '#DCFCE7' : 'white',
                                            color: visitMood === 'Support' ? '#166534' : '#475569'
                                        }}
                                    >
                                        ✅ पक्ष
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setVisitMood('Neutral');
                                            setVisitPartyId(null);
                                        }}
                                        style={{
                                            padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                                            border: visitMood === 'Neutral' ? '2px solid #64748B' : '1px solid #CBD5E1',
                                            background: visitMood === 'Neutral' ? '#F1F5F9' : 'white',
                                            color: visitMood === 'Neutral' ? '#1E293B' : '#64748B'
                                        }}
                                    >
                                        ⚪ न्यूट्रल
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setVisitMood('Oppose')}
                                        style={{
                                            padding: '8px 4px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                                            border: visitMood === 'Oppose' ? '2px solid #DC2626' : '1px solid #CBD5E1',
                                            background: visitMood === 'Oppose' ? '#FEE2E2' : 'white',
                                            color: visitMood === 'Oppose' ? '#991B1B' : '#475569'
                                        }}
                                    >
                                        ❌ विपक्ष
                                    </button>
                                </div>

                                {/* Level 2: If Support */}
                                {visitMood === 'Support' && (
                                    <div>
                                        <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#166534', marginBottom: '6px' }}>
                                            2. किसके पक्ष में हैं?
                                        </label>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                                            {[
                                                { label: '👥 दोनों', val: 'BOTH' as const },
                                                { label: '🚩 केवल पार्टी', val: 'PARTY' as const },
                                                { label: '👤 केवल प्रत्याशी', val: 'CANDIDATE' as const }
                                            ].map(opt => (
                                                <button
                                                    key={opt.val}
                                                    type="button"
                                                    onClick={() => setVisitSubLayer(opt.val)}
                                                    style={{
                                                        padding: '6px 2px', borderRadius: '8px', fontSize: '11px', fontWeight: 800, cursor: 'pointer',
                                                        border: visitSubLayer === opt.val ? '2px solid #16A34A' : '1px solid #CBD5E1',
                                                        background: visitSubLayer === opt.val ? '#F0FDF4' : 'white',
                                                        color: visitSubLayer === opt.val ? '#166534' : '#475569'
                                                    }}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Level 2 & 3: If Oppose */}
                                {visitMood === 'Oppose' && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#991B1B', marginBottom: '6px' }}>
                                                2. किसके विपक्ष में हैं?
                                            </label>
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' }}>
                                                {[
                                                    { label: '👥 दोनों विरोधी', val: 'BOTH' as const },
                                                    { label: '🚩 केवल पार्टी', val: 'PARTY' as const },
                                                    { label: '👤 केवल प्रत्याशी', val: 'CANDIDATE' as const }
                                                ].map(opt => (
                                                    <button
                                                        key={opt.val}
                                                        type="button"
                                                        onClick={() => setVisitSubLayer(opt.val)}
                                                        style={{
                                                            padding: '6px 2px', borderRadius: '8px', fontSize: '11px', fontWeight: 800, cursor: 'pointer',
                                                            border: visitSubLayer === opt.val ? '2px solid #DC2626' : '1px solid #CBD5E1',
                                                            background: visitSubLayer === opt.val ? '#FEF2F2' : 'white',
                                                            color: visitSubLayer === opt.val ? '#991B1B' : '#475569'
                                                        }}
                                                    >
                                                        {opt.label}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#991B1B', marginBottom: '4px' }}>
                                                3. किस विपक्षी पार्टी का समर्थक है? (पार्टी चुनें)
                                            </label>
                                            <select
                                                value={visitPartyId || ''}
                                                onChange={(e) => setVisitPartyId(e.target.value ? Number(e.target.value) : null)}
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 12px',
                                                    borderRadius: '10px',
                                                    border: '1.5px solid #FCA5A5',
                                                    background: '#FEF2F2',
                                                    fontSize: '12px',
                                                    fontWeight: 800,
                                                    color: '#7F1D1D'
                                                }}
                                            >
                                                <option value="">-- पार्टी सेलेक्ट करें --</option>
                                                {DEFAULT_OPPOSITION_PARTIES.map(p => (
                                                    <option key={p.id} value={p.id}>{p.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#475569', marginBottom: '6px' }}>टिप्पणी / नोट्स</label>
                                <textarea
                                    rows={3}
                                    placeholder="बातचीत का सार या मुख्य मुद्दा लिखें..."
                                    value={visitNotes}
                                    onChange={e => setVisitNotes(e.target.value)}
                                    style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '14px', fontFamily: 'inherit' }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '10px' }}>
                                <button type="button" onClick={() => setShowVisitModal(false)} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', background: 'white', fontWeight: 800 }}>रद्द करें</button>
                                <button type="submit" disabled={submittingVisit} style={{ flex: 1, padding: '12px', borderRadius: '12px', border: 'none', background: '#0D9488', color: 'white', fontWeight: 900 }}>
                                    {submittingVisit ? 'सेव हो रहा है...' : 'सेव करें'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export { HouseholdsTabView };
