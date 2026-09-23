'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import {
    getAllSurveys,
    getSurveyDetails,
    createSurvey,
    updateSurvey,
    deleteSurvey,
    toggleSurveyStatus,
    getSurveyLeaderboard,
    superAdminGetSurveyControlData,
    superAdminUpdateSurveyAndVotes,
    SurveyOptionItem
} from '@/app/actions/survey';
import { SurveyOptionTile } from '@/components/survey/SurveyOptionTile';
import { SurveyResultView, getOptionColor } from '@/components/survey/SurveyResultView';
import {
    BarChart3,
    Plus,
    Eye,
    ListFilter,
    Shield,
    Crown,
    Share2,
    Copy,
    Check,
    Trash2,
    Edit3,
    Upload,
    Calendar,
    Award,
    Sparkles,
    AlertCircle,
    CheckCircle2,
    X,
    Loader2,
    Palette,
    TrendingUp,
    Users,
    ExternalLink
} from 'lucide-react';

const PRESET_COLORS = [
    { label: 'सपा लाल', hex: '#EF4444' },
    { label: 'भाजपा भगवा', hex: '#F97316' },
    { label: 'बसपा नीला', hex: '#3B82F6' },
    { label: 'कांग्रेस आसमानी', hex: '#06B6D4' },
    { label: 'आप हरा', hex: '#10B981' },
    { label: 'बैंगनी', hex: '#8B5CF6' },
    { label: 'गुलाबी', hex: '#EC4899' },
    { label: 'पीला', hex: '#EAB308' }
];

export default function SurveysHubPage() {
    const { data: session } = useSession();
    const { effectiveRole } = useView();
    const userRole = (session?.user as any)?.role || null;
    const activeRole = effectiveRole || userRole;
    const userId = (session?.user as any)?.id;
    const userAssemblyId = (session?.user as any)?.assemblyId || 14;
    const isSuperAdmin = activeRole === 'SUPERADMIN' || activeRole === 'ADMIN';
    const canCreateSurvey = ['CANDIDATE', 'ELECTION_MANAGER', 'ADMIN', 'SUPERADMIN'].includes(activeRole);

    // Tabs: 'PREVIEW' | 'CREATE' | 'LIST' | 'ADMIN_CONTROL'
    const [activeTab, setActiveTab] = useState<'PREVIEW' | 'CREATE' | 'LIST' | 'ADMIN_CONTROL'>('LIST');

    useEffect(() => {
        if (!canCreateSurvey && activeTab === 'CREATE') {
            setActiveTab('LIST');
        }
    }, [canCreateSurvey, activeTab]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [copiedId, setCopiedId] = useState<any>(null);

    // Data states
    const [surveysList, setSurveysList] = useState<any[]>([]);
    const [previewSurvey, setPreviewSurvey] = useState<any>(null);
    const [previewResults, setPreviewResults] = useState<any>(null);
    const [adminControlData, setAdminControlData] = useState<any[]>([]);
    const [selectedCandidateIndex, setSelectedCandidateIndex] = useState<number>(0);

    // Modals
    const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
    const [activeLeaderboardSurveyId, setActiveLeaderboardSurveyId] = useState<number | null>(null);
    const [leaderboardData, setLeaderboardData] = useState<any>(null);

    // New Survey Form State (Completely blank defaults)
    const [newForm, setNewForm] = useState<{
        title: string;
        question: string;
        durationDays: number | null;
        options: SurveyOptionItem[];
        voteCounts: number[];
    }>({
        title: '',
        question: '',
        durationDays: null,
        options: [
            { id: 0, name: '', headline2: '', photoUrl: '', partyLogoUrl: '', color: '#EF4444' },
            { id: 1, name: '', headline2: '', photoUrl: '', partyLogoUrl: '', color: '#F97316' },
            { id: 2, name: '', headline2: '', photoUrl: '', partyLogoUrl: '', color: '#3B82F6' },
            { id: 3, name: '', headline2: '', photoUrl: '', partyLogoUrl: '', color: '#06B6D4' }
        ],
        voteCounts: [0, 0, 0, 0]
    });

    const [uploadingOpt, setUploadingOpt] = useState<{ idx: number; type: 'photo' | 'logo'; form: 'new' | 'admin' } | null>(null);

    const loadAllData = async () => {
        setLoading(true);
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

            if (isOffline) {
                const cached = localStorage.getItem('va_surveys_cache');
                if (cached) {
                    try {
                        const parsed = JSON.parse(cached);
                        setSurveysList(parsed.surveys || []);
                        setPreviewSurvey(parsed.previewSurvey || null);
                        setPreviewResults(parsed.previewResults || null);
                        setLoading(false);
                        return;
                    } catch {}
                }
                // Fallback default preview
                setPreviewSurvey({
                    id: 1,
                    title: 'जनमत सर्वे 2026',
                    question: 'विधानसभा क्षेत्र के विकास के लिए आपकी पहली पसंद कौन है?',
                    isActive: true,
                    totalVotes: 1240,
                    options: [
                        { id: 0, name: 'कैंडिडेट (आपका नाम)', partyName: 'पार्टी', color: '#EF4444', percent: 62 },
                        { id: 1, name: 'उम्मीदवार 2', party: 'दल B', color: '#F97316', percent: 24 },
                        { id: 2, name: 'उम्मीदवार 3', party: 'दल C', color: '#3B82F6', percent: 14 }
                    ]
                });
                setLoading(false);
                return;
            }

            // 1. Load surveys list
            const listRes = await getAllSurveys().catch(() => ({ success: false, surveys: [] }));
            if (listRes.success) {
                setSurveysList(listRes.surveys || []);
            }

            // 2. Load latest survey preview
            const previewRes = await getSurveyDetails().catch(() => ({ success: false, survey: null, results: null }));
            if (previewRes.success && previewRes.survey) {
                setPreviewSurvey(previewRes.survey);
                setPreviewResults(previewRes.results);
                try {
                    localStorage.setItem('va_surveys_cache', JSON.stringify({
                        surveys: listRes.surveys || [],
                        previewSurvey: previewRes.survey,
                        previewResults: previewRes.results
                    }));
                } catch {}
            }

            // 3. Load Super Admin Control Data if authorized
            if (isSuperAdmin) {
                const saRes = await superAdminGetSurveyControlData().catch(() => ({ success: false, candidates: [] }));
                if (saRes.success) {
                    setAdminControlData(saRes.candidates || []);
                }
            }
        } catch (e) {
            console.error('Error loading survey hub data:', e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAllData();
    }, [isSuperAdmin]);

    const getShareUrl = (surveyId?: number, refId?: number | string | null, asmId?: number) => {
        if (!surveyId || surveyId === 0 || previewSurvey?.isDummy) {
            return '';
        }
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        const id = surveyId || previewSurvey?.id;
        const targetAsm = asmId || userAssemblyId;
        const targetRef = refId !== undefined ? refId : (userId || null);

        let url = `${origin}/survey/${id}?c=${targetAsm}`;
        if (targetRef) {
            url += `&ref=${targetRef}`;
        }
        return url;
    };

    const handleCopyShareUrl = (surveyId?: number, customRefId?: number | string | null, asmId?: number) => {
        const url = getShareUrl(surveyId, customRefId, asmId);
        if (!url) return;
        navigator.clipboard.writeText(url);
        const copyKey = customRefId ? `ref_${customRefId}` : (surveyId || 999999);
        setCopiedId(copyKey);
        setTimeout(() => setCopiedId(null), 2500);
    };

    const handleWhatsAppShare = (survey: any) => {
        const url = getShareUrl(survey?.id, userId, survey?.assemblyId);
        const text = `📊 *जनमत सर्वे 2026*\n\n❓ *सवाल:* ${survey?.question || 'आपका पसंदीदा प्रत्याशी कौन है?'}\n\n👉 अपनी राय देने और लाइव परिणाम देखने के लिए नीचे दिए गए लिंक पर क्लिक करें:\n${url}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, optIdx: number, type: 'photo' | 'logo', formType: 'new' | 'admin', sIdx?: number) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingOpt({ idx: optIdx, type, form: formType });
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await res.json();
            if (data.success && data.url) {
                if (formType === 'new') {
                    const updated = [...newForm.options];
                    if (type === 'photo') updated[optIdx].photoUrl = data.url;
                    else updated[optIdx].partyLogoUrl = data.url;
                    setNewForm({ ...newForm, options: updated });
                } else if (formType === 'admin' && typeof sIdx === 'number') {
                    const updated = [...adminControlData];
                    if (type === 'photo') updated[selectedCandidateIndex].surveys[sIdx].options[optIdx].photoUrl = data.url;
                    else updated[selectedCandidateIndex].surveys[sIdx].options[optIdx].partyLogoUrl = data.url;
                    setAdminControlData(updated);
                }
            }
        } catch (err) {
            console.error('Upload failed:', err);
        } finally {
            setUploadingOpt(null);
        }
    };

    const handleCreateSurveySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canCreateSurvey) {
            alert('सर्वे बनाने का अधिकार केवल प्रत्याशी और इलेक्शन मैनेजर के पास है।');
            return;
        }
        if (!newForm.question.trim()) {
            alert('कृपया सर्वे का प्रश्न दर्ज करें।');
            return;
        }

        const validOpts = newForm.options.filter(o => o.name.trim().length > 0);
        if (validOpts.length < 2) {
            alert('कम से कम 2 प्रत्याशियों/विकल्पों के नाम दर्ज करना आवश्यक है।');
            return;
        }

        setActionLoading(true);
        try {
            const res = await createSurvey({
                assemblyId: userAssemblyId || 14,
                title: newForm.title,
                question: newForm.question,
                options: validOpts,
                voteCounts: isSuperAdmin ? newForm.voteCounts : undefined,
                durationDays: newForm.durationDays
            });

            if (res.success) {
                alert('नया जनमत सर्वे सफलतापूर्वक बन गया!');
                setActiveTab('LIST');
                await loadAllData();
            } else {
                alert(res.error || 'सर्वे बनाने में समस्या आई।');
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleToggleStatus = async (surveyId: number) => {
        setActionLoading(true);
        try {
            const res = await toggleSurveyStatus(surveyId);
            if (res.success) {
                await loadAllData();
            } else {
                alert(res.error || 'स्थिति बदलने में समस्या आई।');
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleDeleteSurvey = async (surveyId: number) => {
        if (!confirm('क्या आप वाकई इस सर्वे को हटाना चाहते हैं? इसके सभी वोट भी डिलीट हो जाएंगे।')) return;
        setActionLoading(true);
        try {
            const res = await deleteSurvey(surveyId);
            if (res.success) {
                await loadAllData();
            } else {
                alert(res.error || 'सर्वे हटाने में समस्या आई।');
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setActionLoading(false);
        }
    };

    const handleOpenLeaderboard = async (surveyId: number) => {
        setActiveLeaderboardSurveyId(surveyId);
        setShowLeaderboardModal(true);
        try {
            const res = await getSurveyLeaderboard(surveyId);
            if (res.success) {
                setLeaderboardData(res);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleSaveSuperAdminSurvey = async (surveyItem: any) => {
        setActionLoading(true);
        try {
            const res = await superAdminUpdateSurveyAndVotes({
                surveyId: surveyItem.id,
                title: surveyItem.title,
                question: surveyItem.question,
                options: surveyItem.options,
                voteCounts: surveyItem.options.map((o: any) => o.voteCount || 0),
                durationDays: surveyItem.durationDays
            });

            if (res.success) {
                alert('सुपर एडमिन: सर्वे और लाइव वोट संख्या अपडेट हो गई!');
                await loadAllData();
            } else {
                alert(res.error || 'अपडेट करने में समस्या आई।');
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '16px 20px 60px' }}>
            {/* 🌟 MAIN HEADER */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#EFF6FF', border: '1px solid #BFDBFE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
                        <BarChart3 size={24} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '22px', fontWeight: '950', color: '#0F172A', margin: 0 }}>
                            जनमत सर्वे (Opinion Poll Hub)
                        </h1>
                        <p style={{ fontSize: '13px', color: '#64748B', margin: '2px 0 0' }}>
                            जनता का चुनावी मूड जानें, लिंक शेयर करें और कार्यकर्ताओं की परफ़ॉर्मेंस ट्रैक करें
                        </p>
                    </div>
                </div>

                {/* 📑 NAVIGATION TABS */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                        onClick={() => setActiveTab('LIST')}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '10px',
                            fontWeight: '800',
                            fontSize: '13px',
                            cursor: 'pointer',
                            border: '1px solid',
                            background: activeTab === 'LIST' ? '#2563EB' : '#FFFFFF',
                            color: activeTab === 'LIST' ? '#FFFFFF' : '#475569',
                            borderColor: activeTab === 'LIST' ? '#2563EB' : '#E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}
                    >
                        <ListFilter size={15} />
                        सभी सर्वे ({surveysList.length})
                    </button>

                    <button
                        onClick={() => setActiveTab('PREVIEW')}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '10px',
                            fontWeight: '800',
                            fontSize: '13px',
                            cursor: 'pointer',
                            border: '1px solid',
                            background: activeTab === 'PREVIEW' ? '#2563EB' : '#FFFFFF',
                            color: activeTab === 'PREVIEW' ? '#FFFFFF' : '#475569',
                            borderColor: activeTab === 'PREVIEW' ? '#2563EB' : '#E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                        }}
                    >
                        <Eye size={15} />
                        सर्वे प्रीव्यू
                    </button>

                    {canCreateSurvey && (
                        <button
                            onClick={() => setActiveTab('CREATE')}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                fontWeight: '800',
                                fontSize: '13px',
                                cursor: 'pointer',
                                border: '1px solid',
                                background: activeTab === 'CREATE' ? '#2563EB' : '#FFFFFF',
                                color: activeTab === 'CREATE' ? '#FFFFFF' : '#475569',
                                borderColor: activeTab === 'CREATE' ? '#2563EB' : '#E2E8F0',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            <Plus size={15} />
                            + नया सर्वे
                        </button>
                    )}

                    {isSuperAdmin && (
                        <button
                            onClick={() => setActiveTab('ADMIN_CONTROL')}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                fontWeight: '900',
                                fontSize: '13px',
                                cursor: 'pointer',
                                border: '1px solid #F59E0B',
                                background: activeTab === 'ADMIN_CONTROL' ? 'linear-gradient(135deg, #D97706 0%, #B45309 100%)' : '#FEF3C7',
                                color: activeTab === 'ADMIN_CONTROL' ? '#FFFFFF' : '#92400E',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: '0 2px 8px rgba(245, 158, 11, 0.25)'
                            }}
                        >
                            👑 प्रत्याशी सर्वे व वोट कंट्रोल
                        </button>
                    )}
                </div>
            </div>

            {/* TAB: 📋 ALL SURVEYS LIST (DEFAULT) */}
            {activeTab === 'LIST' && (
                <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <div>
                            <h2 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: 0 }}>
                                {isSuperAdmin ? `सुपर एडमिन जनमत सर्वे (${surveysList.length})` : `सभी जनमत सर्वे (${surveysList.length})`}
                            </h2>
                            <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>
                                {isSuperAdmin ? 'सुपर एडमिन के अपने सर्वे (प्रत्याशियों के सर्वे देखने व नियंत्रित करने के लिए "प्रत्याशी सर्वे व वोट कंट्रोल" टैब का उपयोग करें)' : 'सभी सर्वे के लाइव परिणाम, विकल्प और कार्यकर्ता ट्रैकिंग लिंक'}
                            </p>
                        </div>
                        {canCreateSurvey && (
                            <button
                                onClick={() => setActiveTab('CREATE')}
                                style={{ background: '#2563EB', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '10px', fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                <Plus size={15} /> नया सर्वे बनाएं
                            </button>
                        )}
                    </div>

                    {surveysList.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748B' }}>
                            <p style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px' }}>
                                {isSuperAdmin ? 'अभी तक कोई सुपर एडमिन सर्वे नहीं बनाया गया है।' : 'अभी तक कोई सर्वे नहीं बनाया गया है।'}
                            </p>
                            {isSuperAdmin && (
                                <p style={{ fontSize: '12.5px', color: '#94A3B8', marginBottom: '16px' }}>
                                    प्रत्याशियों के विधानसभा सर्वे देखने और लाइव वोट कंट्रोल करने के लिए ऊपर <strong>"👑 प्रत्याशी सर्वे व वोट कंट्रोल"</strong> टैब खोलें।
                                </p>
                            )}
                            {canCreateSurvey ? (
                                <button
                                    onClick={() => setActiveTab(isSuperAdmin ? 'ADMIN_CONTROL' : 'CREATE')}
                                    style={{ background: isSuperAdmin ? '#D97706' : '#2563EB', color: 'white', border: 'none', padding: '8px 18px', borderRadius: '10px', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}
                                >
                                    {isSuperAdmin ? '👑 प्रत्याशी सर्वे व वोट कंट्रोल देखें' : '+ नया सर्वे बनाएं'}
                                </button>
                            ) : (
                                <p style={{ fontSize: '12.5px', color: '#94A3B8' }}>
                                    प्रत्याशी अथवा चुनाव प्रबंधन द्वारा सर्वे जारी किए जाने पर यहाँ दिखाई देगा।
                                </p>
                            )}
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            {surveysList.map((s) => (
                                <div key={s.id} style={{ border: '1.5px solid #E2E8F0', borderRadius: '18px', padding: '20px', background: '#FAFAFA' }}>
                                    {/* TOP BAR: BADGES + ACTIONS */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                                <span style={{ fontSize: '11px', fontWeight: '900', background: s.isActive ? '#DCFCE7' : '#FEE2E2', color: s.isActive ? '#166534' : '#991B1B', padding: '3px 10px', borderRadius: '20px', border: s.isActive ? '1px solid #86EFAC' : '1px solid #FCA5A5' }}>
                                                    {s.isActive ? '🟢 सक्रिय' : '🔴 बंद'}
                                                </span>
                                                <span style={{ fontSize: '12px', color: '#1E293B', fontWeight: '900', background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '3px 10px', borderRadius: '20px' }}>
                                                    कुल वोट: {s.totalVotes || 0}
                                                </span>
                                                {s.isExpired && (
                                                    <span style={{ fontSize: '11px', fontWeight: '800', background: '#FEF2F2', color: '#DC2626', padding: '2px 8px', borderRadius: '12px' }}>
                                                        समय समाप्त
                                                    </span>
                                                )}
                                            </div>
                                            <h3 style={{ fontSize: '17px', fontWeight: '950', color: '#0F172A', margin: '4px 0 0', lineHeight: 1.4 }}>
                                                {s.question}
                                            </h3>
                                        </div>

                                        {/* ACTION BUTTONS */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                            <button
                                                onClick={() => handleCopyShareUrl(s.id, userId, s.assemblyId)}
                                                style={{ background: copiedId === s.id ? '#16A34A' : '#FFFFFF', color: copiedId === s.id ? '#FFFFFF' : '#2563EB', border: '1.5px solid #BFDBFE', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', boxShadow: '0 2px 6px rgba(0,0,0,0.05)' }}
                                            >
                                                {copiedId === s.id ? <Check size={14} /> : <Copy size={14} />}
                                                {copiedId === s.id ? 'लिंक कॉपी हो गया' : 'लिंक कॉपी करें'}
                                            </button>

                                            <button
                                                onClick={() => handleWhatsAppShare(s)}
                                                style={{ background: '#25D366', color: '#FFFFFF', border: 'none', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px', boxShadow: '0 2px 6px rgba(37, 211, 102, 0.3)' }}
                                            >
                                                <Share2 size={14} />
                                                व्हाट्सऐप शेयर
                                            </button>

                                            <button
                                                onClick={() => handleOpenLeaderboard(s.id)}
                                                style={{ background: '#FEF3C7', color: '#92400E', border: '1.5px solid #FDE68A', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                                            >
                                                <Award size={14} />
                                                लीडरबोर्ड
                                            </button>

                                            {canCreateSurvey && (
                                                <button
                                                    onClick={() => handleToggleStatus(s.id)}
                                                    style={{ background: s.isActive ? '#FEE2E2' : '#DCFCE7', color: s.isActive ? '#991B1B' : '#166534', border: '1px solid #CBD5E1', padding: '8px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer' }}
                                                >
                                                    {s.isActive ? 'रोकें' : 'चालू करें'}
                                                </button>
                                            )}

                                            {isSuperAdmin && (
                                                <button
                                                    onClick={() => handleDeleteSurvey(s.id)}
                                                    style={{ background: '#FFF1F2', color: '#E11D48', border: '1px solid #FECDD3', padding: '8px 10px', borderRadius: '10px', cursor: 'pointer' }}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* 📊 LIVE OPTIONS & RESULTS BREAKDOWN CARDS */}
                                    <div style={{ marginTop: '14px', background: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '14px' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '900', color: '#64748B', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                            विकल्प व वर्तमान रुझान (Live Votes Breakdown):
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                                            {s.breakdown?.map((opt: any, oIdx: number) => {
                                                const optColor = getOptionColor(opt.name, opt.headline2, oIdx, opt.color);
                                                return (
                                                    <div key={oIdx} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '10px 12px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                {opt.photoUrl ? (
                                                                    <img src={opt.photoUrl} alt="Photo" style={{ width: '28px', height: '28px', borderRadius: '6px', objectFit: 'cover', border: '1px solid #CBD5E1' }} />
                                                                ) : (
                                                                    <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: '#E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px' }}>👤</div>
                                                                )}
                                                                <div>
                                                                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#0F172A', lineHeight: 1.2 }}>
                                                                        {opt.name}
                                                                    </div>
                                                                    <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: '700' }}>
                                                                        {opt.headline2 || ''}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            {opt.partyLogoUrl && (
                                                                <img src={opt.partyLogoUrl} alt="Logo" style={{ width: '22px', height: '22px', objectFit: 'contain' }} />
                                                            )}
                                                        </div>

                                                        {/* PROGRESS BAR */}
                                                        <div style={{ background: '#E2E8F0', height: '8px', borderRadius: '6px', overflow: 'hidden', margin: '8px 0 6px' }}>
                                                            <div style={{ width: `${opt.percentage || 0}%`, background: optColor, height: '100%', borderRadius: '6px', transition: 'width 0.5s ease' }} />
                                                        </div>

                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontWeight: '900' }}>
                                                            <span style={{ color: optColor }}>{opt.percentage || 0}%</span>
                                                            <span style={{ color: '#64748B' }}>{opt.votes || 0} वोट</span>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* TAB: 👁️ PREVIEW TAB */}
            {activeTab === 'PREVIEW' && (
                <div>
                    {!previewSurvey ? (
                        <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '40px 20px', textAlign: 'center' }}>
                            <BarChart3 size={40} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
                            <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#1E293B', marginBottom: '6px' }}>
                                {isSuperAdmin ? 'कोई सुपर एडमिन सर्वे उपलब्ध नहीं है' : 'कोई सक्रिय सर्वे उपलब्ध नहीं है'}
                            </h3>
                            <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '500px', margin: '0 auto 16px', lineHeight: 1.4 }}>
                                {isSuperAdmin
                                    ? 'सुपर एडमिन का अपना सर्वे बनाने के लिए नया सर्वे बनाएं या प्रत्याशियों के सर्वे देखने व एडिट करने के लिए "प्रत्याशी सर्वे व वोट कंट्रोल" टैब का उपयोग करें।'
                                    : 'नया सर्वे बनाकर मतदाताओं तक शेयर करें।'}
                            </p>
                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <button
                                    onClick={() => setActiveTab('CREATE')}
                                    style={{ background: '#2563EB', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}
                                >
                                    + नया सर्वे बनाएं
                                </button>
                                {isSuperAdmin && (
                                    <button
                                        onClick={() => setActiveTab('ADMIN_CONTROL')}
                                        style={{ background: '#D97706', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}
                                    >
                                        👑 प्रत्याशी सर्वे व वोट कंट्रोल देखें
                                    </button>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 480px) 1fr', gap: '24px', alignItems: 'start' }}>
                            {/* LIVE PREVIEW FRAME */}
                            <div style={{
                                background: 'radial-gradient(ellipse at top, #1E293B 0%, #0F172A 100%)',
                                borderRadius: '24px',
                                padding: '20px 16px',
                                border: '2px solid rgba(255, 255, 255, 0.1)',
                                color: 'white',
                                boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
                            }}>
                                <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                                    <span style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        background: previewSurvey.isDummy ? 'rgba(245, 158, 11, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                                        border: `1px solid ${previewSurvey.isDummy ? '#F59E0B' : '#3B82F6'}`,
                                        color: previewSurvey.isDummy ? '#FCD34D' : '#93C5FD',
                                        padding: '4px 14px',
                                        borderRadius: '20px',
                                        fontSize: '11px',
                                        fontWeight: '800',
                                        marginBottom: '6px'
                                    }}>
                                        <BarChart3 size={13} /> {previewSurvey.assemblyName} • {previewSurvey.isDummy ? 'डमी / नमूना पूर्वावलोकन (Sample Demo)' : 'लाइव प्रीव्यू'}
                                    </span>
                                </div>

                                <SurveyResultView
                                    question={previewSurvey.question}
                                    results={previewResults}
                                    votedOptionIndex={null}
                                    shareUrl={previewSurvey.isDummy ? '' : getShareUrl(previewSurvey.id, userId, previewSurvey.assemblyId)}
                                    isAlreadyVoted={false}
                                />
                            </div>

                            {/* PREVIEW CONTROLS & STATS */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                {previewSurvey.isDummy ? (
                                    <div style={{ background: '#FFFBEB', border: '1.5px solid #FDE68A', borderRadius: '18px', padding: '24px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                                            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706', flexShrink: 0 }}>
                                                <AlertCircle size={20} />
                                            </div>
                                            <div>
                                                <h3 style={{ fontSize: '16px', fontWeight: '950', color: '#92400E', margin: 0 }}>
                                                    यह केवल एक डमी / नमूना सर्वे है
                                                </h3>
                                                <span style={{ fontSize: '11.5px', color: '#B45309', fontWeight: '700' }}>
                                                    {previewSurvey.assemblyName} विधानसभा
                                                </span>
                                            </div>
                                        </div>
                                        <p style={{ fontSize: '13.5px', color: '#78350F', lineHeight: '1.6', margin: '0 0 18px 0' }}>
                                            आपकी विधानसभा <strong>({previewSurvey.assemblyName})</strong> के लिए अभी तक कोई वास्तविक जनमत सर्वे प्रकाशित नहीं किया गया है।
                                            <br /><br />
                                            जनता से राय लेने, सटीक जनमत रुझान जानने और कार्यकर्ताओं को अपना प्रचार/रेफरल लिंक शेयर करने के लिए नीचे दिए गए बटन से अपना <strong>नया सर्वे</strong> बनाएं।
                                        </p>
                                        {canCreateSurvey ? (
                                            <button
                                                onClick={() => setActiveTab('CREATE')}
                                                style={{
                                                    background: '#2563EB',
                                                    color: 'white',
                                                    border: 'none',
                                                    padding: '12px 22px',
                                                    borderRadius: '12px',
                                                    fontWeight: '900',
                                                    fontSize: '14px',
                                                    cursor: 'pointer',
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                                }}
                                            >
                                                <Plus size={18} /> + नया जनमत सर्वे बनाएं
                                            </button>
                                        ) : (
                                            <div style={{ fontSize: '13px', color: '#92400E', fontWeight: '700', background: '#FEF3C7', padding: '10px 14px', borderRadius: '10px', display: 'inline-block' }}>
                                                ℹ️ प्रत्याशी अथवा चुनाव प्रबंधन द्वारा सर्वे जारी किए जाने पर यहाँ दिखाई देगा।
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '20px' }}>
                                        <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', margin: '0 0 12px' }}>
                                            सर्वे शेयर व प्रचार लिंक (रेफरल ट्रैक्ड)
                                        </h3>
                                        <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 16px' }}>
                                            इस लिंक से जो भी वोट पड़ेंगे, वह आपके कार्यकर्ता खाते में स्वतः गिने जाएंगे:
                                        </p>

                                        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                            <input
                                                type="text"
                                                readOnly
                                                value={getShareUrl(previewSurvey.id, userId, previewSurvey.assemblyId)}
                                                style={{ flex: 1, padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '12px', background: '#F8FAFC', fontWeight: '700', color: '#1E293B' }}
                                            />
                                            <button
                                                onClick={() => handleCopyShareUrl(previewSurvey.id, userId, previewSurvey.assemblyId)}
                                                style={{ background: copiedId === previewSurvey.id ? '#16A34A' : '#2563EB', color: 'white', border: 'none', padding: '0 16px', borderRadius: '10px', fontWeight: '800', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                            >
                                                {copiedId === previewSurvey.id ? <Check size={16} /> : <Copy size={16} />}
                                                {copiedId === previewSurvey.id ? 'कॉपी हो गया' : 'कॉपी लिंक'}
                                            </button>
                                        </div>

                                        <div style={{ display: 'flex', gap: '10px' }}>
                                            <button
                                                onClick={() => handleOpenLeaderboard(previewSurvey.id)}
                                                style={{ flex: 1, padding: '10px', background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A', borderRadius: '10px', fontWeight: '800', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                                            >
                                                <Award size={16} /> कार्यकर्ता लीडरबोर्ड
                                            </button>
                                            <button
                                                onClick={() => handleToggleStatus(previewSurvey.id)}
                                                style={{ padding: '10px 16px', background: previewSurvey.isActive ? '#FEE2E2' : '#DCFCE7', color: previewSurvey.isActive ? '#991B1B' : '#166534', border: '1px solid', borderColor: previewSurvey.isActive ? '#FCA5A5' : '#86EFAC', borderRadius: '10px', fontWeight: '800', fontSize: '12px', cursor: 'pointer' }}
                                            >
                                                {previewSurvey.isActive ? '🔴 सर्वे बंद करें' : '🟢 सर्वे चालू करें'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* TAB: ➕ CREATE SURVEY TAB */}
            {activeTab === 'CREATE' && canCreateSurvey && (
                <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '20px', padding: '24px', maxWidth: '760px', margin: '0 auto' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: '0 0 16px' }}>
                        + नया जनमत सर्वे प्रकाशित करें
                    </h2>

                    <form onSubmit={handleCreateSurveySubmit}>
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                सर्वे का मुख्य सवाल (Question):
                            </label>
                            <textarea
                                value={newForm.question}
                                onChange={(e) => setNewForm({ ...newForm, question: e.target.value })}
                                rows={2}
                                placeholder="जैसे: आगामी विधानसभा चुनाव 2026 में आपका पसंदीदा विधायक प्रत्याशी कौन है?"
                                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                                required
                            />
                        </div>

                        <div style={{ marginBottom: '18px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                समय-सीमा (Duration):
                            </label>
                            <select
                                value={newForm.durationDays || ''}
                                onChange={(e) => setNewForm({ ...newForm, durationDays: e.target.value ? parseInt(e.target.value) : null })}
                                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                            >
                                <option value="">हमेशा सक्रिय (No Expiry)</option>
                                <option value="1">1 दिन (24 घंटे)</option>
                                <option value="3">3 दिन</option>
                                <option value="7">7 दिन (1 सप्ताह)</option>
                                <option value="15">15 दिन</option>
                                <option value="30">30 दिन (1 माह)</option>
                            </select>
                        </div>

                        {/* OPTIONS */}
                        <div style={{ marginBottom: '20px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                <label style={{ fontSize: '14px', fontWeight: '900', color: '#1E293B' }}>
                                    प्रत्याशी / विकल्प (2 से 4):
                                </label>
                                {newForm.options.length < 4 && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const nextColor = PRESET_COLORS[newForm.options.length % PRESET_COLORS.length].hex;
                                            setNewForm({
                                                ...newForm,
                                                options: [...newForm.options, { id: newForm.options.length, name: '', headline2: '', photoUrl: '', partyLogoUrl: '', color: nextColor }],
                                                voteCounts: [...newForm.voteCounts, 0]
                                            });
                                        }}
                                        style={{ background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '4px 10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer' }}
                                    >
                                        + विकल्प जोड़ें
                                    </button>
                                )}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {newForm.options.map((opt, idx) => (
                                    <div key={idx} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '14px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: opt.color || '#2563EB' }} />
                                                <span style={{ fontSize: '13px', fontWeight: '900', color: '#2563EB' }}>विकल्प #{idx + 1}</span>
                                            </div>
                                            {newForm.options.length > 2 && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const updatedOpts = newForm.options.filter((_, i) => i !== idx);
                                                        const updatedCounts = newForm.voteCounts.filter((_, i) => i !== idx);
                                                        setNewForm({ ...newForm, options: updatedOpts, voteCounts: updatedCounts });
                                                    }}
                                                    style={{ border: 'none', background: 'none', color: '#EF4444', fontSize: '12px', cursor: 'pointer', fontWeight: '800' }}
                                                >
                                                    हटाएं
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
                                            <input
                                                 type="text"
                                                 value={opt.name}
                                                 onChange={(e) => {
                                                     const updated = [...newForm.options];
                                                     updated[idx].name = e.target.value;
                                                     setNewForm({ ...newForm, options: updated });
                                                 }}
                                                 placeholder="नाम या मुद्दा"
                                                 style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '800' }}
                                                 required
                                             />
                                             <input
                                                 type="text"
                                                 value={opt.headline2 || ''}
                                                 onChange={(e) => {
                                                     const updated = [...newForm.options];
                                                     updated[idx].headline2 = e.target.value;
                                                     setNewForm({ ...newForm, options: updated });
                                                 }}
                                                 placeholder="पार्टी या सब-हेडर"
                                                 style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                                             />
                                        </div>

                                        {/* PHOTO & LOGO UPLOAD + PREVIEW BOXES */}
                                        <div className="flex flex-wrap items-center gap-3 mb-3 bg-white p-2.5 rounded-xl border border-slate-200">
                                            {/* PHOTO: COMPACT BUTTON + LARGE PREVIEW BOX */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <label style={{ padding: '7px 12px', background: '#F8FAFC', border: '1.5px solid #CBD5E1', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                                                    <Upload size={13} />
                                                    {uploadingOpt?.idx === idx && uploadingOpt?.type === 'photo' && uploadingOpt?.form === 'new' ? 'अपलोडिंग...' : (opt.photoUrl ? 'फोटो बदलें' : 'फोटो')}
                                                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, idx, 'photo', 'new')} style={{ display: 'none' }} />
                                                </label>

                                                {opt.photoUrl ? (
                                                    <div style={{ position: 'relative', width: '42px', height: '42px', flexShrink: 0 }}>
                                                        <img src={opt.photoUrl} alt="Photo" style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'cover', border: '2px solid #3B82F6' }} />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const updated = [...newForm.options];
                                                                updated[idx].photoUrl = '';
                                                                setNewForm({ ...newForm, options: updated });
                                                            }}
                                                            style={{ position: 'absolute', top: '-6px', right: '-6px', width: '16px', height: '16px', borderRadius: '50%', background: '#EF4444', color: 'white', border: 'none', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div style={{ width: '42px', height: '42px', borderRadius: '8px', border: '1.5px dashed #CBD5E1', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', color: '#94A3B8', flexShrink: 0 }} title="कोई फोटो नहीं">
                                                        👤
                                                    </div>
                                                )}
                                            </div>

                                            {/* LOGO: COMPACT BUTTON + LARGE PREVIEW BOX */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <label style={{ padding: '7px 12px', background: '#F8FAFC', border: '1.5px solid #CBD5E1', borderRadius: '8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                                                    <Upload size={13} />
                                                    {uploadingOpt?.idx === idx && uploadingOpt?.type === 'logo' && uploadingOpt?.form === 'new' ? 'अपलोडिंग...' : (opt.partyLogoUrl ? 'लोगो बदलें' : 'लोगो')}
                                                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, idx, 'logo', 'new')} style={{ display: 'none' }} />
                                                </label>

                                                {opt.partyLogoUrl ? (
                                                    <div style={{ position: 'relative', width: '42px', height: '42px', flexShrink: 0 }}>
                                                        <img src={opt.partyLogoUrl} alt="Logo" style={{ width: '42px', height: '42px', borderRadius: '8px', objectFit: 'contain', border: '2px solid #3B82F6', background: '#FFFFFF' }} />
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const updated = [...newForm.options];
                                                                updated[idx].partyLogoUrl = '';
                                                                setNewForm({ ...newForm, options: updated });
                                                            }}
                                                            style={{ position: 'absolute', top: '-6px', right: '-6px', width: '16px', height: '16px', borderRadius: '50%', background: '#EF4444', color: 'white', border: 'none', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div style={{ width: '42px', height: '42px', borderRadius: '8px', border: '1.5px dashed #CBD5E1', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', color: '#94A3B8', flexShrink: 0 }} title="कोई लोगो नहीं">
                                                        🏷️
                                                    </div>
                                                )}
                                            </div>

                                            {/* SUPER ADMIN BASE VOTES */}
                                            {isSuperAdmin && (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: '120px' }}>
                                                    <span style={{ fontSize: '10px', fontWeight: '900', color: '#D97706' }}>👑 बेस वोट:</span>
                                                    <input
                                                        type="number"
                                                        value={newForm.voteCounts[idx] || 0}
                                                        onChange={(e) => {
                                                            const updated = [...newForm.voteCounts];
                                                            updated[idx] = Math.max(0, parseInt(e.target.value) || 0);
                                                            setNewForm({ ...newForm, voteCounts: updated });
                                                        }}
                                                        placeholder="वोट संख्या"
                                                        style={{ padding: '6px 8px', borderRadius: '8px', border: '1.5px solid #F59E0B', fontSize: '12px', fontWeight: '900', color: '#92400E' }}
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        {/* 🎨 COLOR SELECTOR CHIPS */}
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', background: '#FFFFFF', border: '1px solid #E2E8F0', padding: '6px 10px', borderRadius: '8px' }}>
                                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Palette size={12} /> रंग (Chart Color):
                                            </span>
                                            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                                                {PRESET_COLORS.map((pc, pcIdx) => (
                                                    <button
                                                        key={pcIdx}
                                                        type="button"
                                                        title={pc.label}
                                                        onClick={() => {
                                                            const updated = [...newForm.options];
                                                            updated[idx].color = pc.hex;
                                                            setNewForm({ ...newForm, options: updated });
                                                        }}
                                                        style={{
                                                            width: '18px',
                                                            height: '18px',
                                                            borderRadius: '50%',
                                                            background: pc.hex,
                                                            border: opt.color === pc.hex ? '2.5px solid #0F172A' : '1px solid rgba(0,0,0,0.2)',
                                                            cursor: 'pointer',
                                                            transform: opt.color === pc.hex ? 'scale(1.2)' : 'none',
                                                            transition: 'all 0.15s'
                                                        }}
                                                    />
                                                ))}
                                                <input
                                                    type="color"
                                                    value={opt.color || '#2563EB'}
                                                    onChange={(e) => {
                                                        const updated = [...newForm.options];
                                                        updated[idx].color = e.target.value;
                                                        setNewForm({ ...newForm, options: updated });
                                                    }}
                                                    style={{ width: '24px', height: '22px', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={actionLoading}
                            style={{
                                width: '100%',
                                padding: '14px',
                                background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '12px',
                                fontWeight: '900',
                                fontSize: '15px',
                                cursor: actionLoading ? 'not-allowed' : 'pointer'
                            }}
                        >
                            {actionLoading ? 'प्रकाशित हो रहा है...' : '🚀 सर्वे प्रकाशित करें (Publish Survey)'}
                        </button>
                    </form>
                </div>
            )}

            {/* TAB: 👑 SUPER ADMIN EXCLUSIVE CONTROL PANEL */}
            {isSuperAdmin && activeTab === 'ADMIN_CONTROL' && (
                <div style={{
                    background: '#FFFFFF',
                    border: '2px solid #F59E0B',
                    borderRadius: '20px',
                    padding: '24px',
                    boxShadow: '0 8px 24px rgba(245, 158, 11, 0.15)'
                }}>
                    {/* SUPER ADMIN BANNER */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        background: '#FEF3C7',
                        border: '1px solid #FDE68A',
                        borderRadius: '14px',
                        padding: '14px 16px',
                        marginBottom: '20px'
                    }}>
                        <div style={{ color: '#D97706', marginTop: '2px' }}>
                            <Shield size={24} />
                        </div>
                        <div>
                            <h3 style={{ fontSize: '16px', fontWeight: '950', color: '#92400E', margin: '0 0 2px' }}>
                                👑 सर्वेसर्वा (SUPER ADMIN) विशेष कंट्रोल पैनल
                            </h3>
                            <p style={{ fontSize: '13px', color: '#B45309', margin: 0, lineHeight: 1.4 }}>
                                यहाँ से आप किसी भी कैंडिडेट का सर्वे चुनकर सवाल, विकल्प, फोटो, लोगो, रंग और <strong>लाइव वोटों की संख्या सीधे बदल सकते हैं।</strong>
                            </p>
                        </div>
                    </div>

                    {/* CANDIDATE SELECTOR / SURVEYS */}
                    {adminControlData.length === 0 ? (
                        <p style={{ textAlign: 'center', color: '#94A3B8', padding: '30px' }}>कोई प्रत्याशी या सर्वे डेटा उपलब्ध नहीं है।</p>
                    ) : (
                        <div>
                            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '20px' }}>
                                {adminControlData.map((cand, cIdx) => (
                                    <button
                                        key={cIdx}
                                        onClick={() => setSelectedCandidateIndex(cIdx)}
                                        style={{
                                            padding: '8px 14px',
                                            borderRadius: '10px',
                                            fontWeight: '800',
                                            fontSize: '12px',
                                            cursor: 'pointer',
                                            border: '1px solid',
                                            whiteSpace: 'nowrap',
                                            background: selectedCandidateIndex === cIdx ? '#D97706' : '#F8FAFC',
                                            color: selectedCandidateIndex === cIdx ? '#FFFFFF' : '#475569',
                                            borderColor: selectedCandidateIndex === cIdx ? '#D97706' : '#CBD5E1'
                                        }}
                                    >
                                        {cand.name} ({cand.surveys?.length || 0})
                                    </button>
                                ))}
                            </div>

                            {/* SELECTED CANDIDATE SURVEYS LIST */}
                            {(!adminControlData[selectedCandidateIndex]?.surveys || adminControlData[selectedCandidateIndex]?.surveys?.length === 0) ? (
                                <p style={{ textAlign: 'center', color: '#94A3B8', padding: '20px' }}>इस विधानसभा में अभी कोई सर्वे नहीं है।</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    {adminControlData[selectedCandidateIndex].surveys.map((srv: any, sIdx: number) => (
                                        <div key={srv.id} style={{ border: '1px solid #E2E8F0', borderRadius: '16px', padding: '16px', background: '#FAFAFA' }}>
                                            <div style={{ marginBottom: '12px' }}>
                                                <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748B' }}>सर्वे प्रश्न:</label>
                                                <input
                                                    type="text"
                                                    value={srv.question}
                                                    onChange={(e) => {
                                                        const updated = [...adminControlData];
                                                        updated[selectedCandidateIndex].surveys[sIdx].question = e.target.value;
                                                        setAdminControlData(updated);
                                                    }}
                                                    style={{ width: '100%', padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '800', marginTop: '4px' }}
                                                />
                                            </div>

                                            {/* OPTIONS & VOTE OVERRIDES */}
                                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px', marginBottom: '14px' }}>
                                                {srv.options?.map((opt: any, oIdx: number) => (
                                                    <div key={oIdx} style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '12px' }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: opt.color || '#2563EB' }} />
                                                                <span style={{ fontSize: '12px', fontWeight: '900', color: '#2563EB' }}>विकल्प #{oIdx + 1}</span>
                                                            </div>
                                                        </div>

                                                        <input
                                                            type="text"
                                                            value={opt.name}
                                                            onChange={(e) => {
                                                                const updated = [...adminControlData];
                                                                updated[selectedCandidateIndex].surveys[sIdx].options[oIdx].name = e.target.value;
                                                                setAdminControlData(updated);
                                                            }}
                                                            placeholder="प्रत्याशी का नाम"
                                                            style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: '800', marginBottom: '6px' }}
                                                        />

                                                        <input
                                                            type="text"
                                                            value={opt.headline2 || ''}
                                                            onChange={(e) => {
                                                                const updated = [...adminControlData];
                                                                updated[selectedCandidateIndex].surveys[sIdx].options[oIdx].headline2 = e.target.value;
                                                                setAdminControlData(updated);
                                                            }}
                                                            placeholder="पार्टी / उपनाम"
                                                            style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '700', marginBottom: '8px' }}
                                                        />

                                                        {/* PHOTO & LOGO BUTTONS */}
                                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '8px' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                <label style={{ flex: 1, padding: '5px', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '10px', fontWeight: '700', cursor: 'pointer', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                                                    <Upload size={10} />
                                                                    {uploadingOpt?.idx === oIdx && uploadingOpt?.type === 'photo' && uploadingOpt?.form === 'admin' ? '...' : (opt.photoUrl ? 'फोटो' : 'फोटो')}
                                                                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, oIdx, 'photo', 'admin', sIdx)} style={{ display: 'none' }} />
                                                                </label>
                                                                {opt.photoUrl && (
                                                                    <img src={opt.photoUrl} alt="Photo" style={{ width: '22px', height: '22px', borderRadius: '3px', objectFit: 'cover' }} />
                                                                )}
                                                            </div>

                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                                <label style={{ flex: 1, padding: '5px', background: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '10px', fontWeight: '700', cursor: 'pointer', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '2px' }}>
                                                                    <Upload size={10} />
                                                                    {uploadingOpt?.idx === oIdx && uploadingOpt?.type === 'logo' && uploadingOpt?.form === 'admin' ? '...' : (opt.partyLogoUrl ? 'लोगो' : 'लोगो')}
                                                                    <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, oIdx, 'logo', 'admin', sIdx)} style={{ display: 'none' }} />
                                                                </label>
                                                                {opt.partyLogoUrl && (
                                                                    <img src={opt.partyLogoUrl} alt="Logo" style={{ width: '22px', height: '22px', objectFit: 'contain' }} />
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* COLOR SELECTOR */}
                                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', background: '#F8FAFC', padding: '4px 6px', borderRadius: '6px', marginBottom: '8px' }}>
                                                            <span style={{ fontSize: '10px', fontWeight: '800', color: '#64748B' }}>कलर:</span>
                                                            <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' }}>
                                                                {PRESET_COLORS.slice(0, 5).map((pc, pcIdx) => (
                                                                    <button
                                                                        key={pcIdx}
                                                                        type="button"
                                                                        title={pc.label}
                                                                        onClick={() => {
                                                                            const updated = [...adminControlData];
                                                                            updated[selectedCandidateIndex].surveys[sIdx].options[oIdx].color = pc.hex;
                                                                            setAdminControlData(updated);
                                                                        }}
                                                                        style={{
                                                                            width: '14px',
                                                                            height: '14px',
                                                                            borderRadius: '50%',
                                                                            background: pc.hex,
                                                                            border: opt.color === pc.hex ? '2px solid #0F172A' : 'none',
                                                                            cursor: 'pointer'
                                                                        }}
                                                                    />
                                                                ))}
                                                                <input
                                                                    type="color"
                                                                    value={opt.color || '#2563EB'}
                                                                    onChange={(e) => {
                                                                        const updated = [...adminControlData];
                                                                        updated[selectedCandidateIndex].surveys[sIdx].options[oIdx].color = e.target.value;
                                                                        setAdminControlData(updated);
                                                                    }}
                                                                    style={{ width: '18px', height: '18px', border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                                                                />
                                                            </div>
                                                        </div>

                                                        <label style={{ fontSize: '10px', fontWeight: '900', color: '#D97706', display: 'block', marginBottom: '2px' }}>
                                                            👑 वोट संख्या:
                                                        </label>
                                                        <input
                                                            type="number"
                                                            value={opt.voteCount || 0}
                                                            onChange={(e) => {
                                                                const updated = [...adminControlData];
                                                                updated[selectedCandidateIndex].surveys[sIdx].options[oIdx].voteCount = Math.max(0, parseInt(e.target.value) || 0);
                                                                setAdminControlData(updated);
                                                            }}
                                                            style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #F59E0B', fontSize: '12px', fontWeight: '900', color: '#92400E' }}
                                                        />
                                                    </div>
                                                ))}
                                            </div>

                                            <button
                                                onClick={() => handleSaveSuperAdminSurvey(srv)}
                                                disabled={actionLoading}
                                                style={{ background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)', color: 'white', border: 'none', padding: '10px 18px', borderRadius: '10px', fontWeight: '900', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                            >
                                                💾 सुरक्षित करें (Save Changes)
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* 🏆 WORKER LEADERBOARD & TRACKING LINKS MODAL */}
            {showLeaderboardModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
                    <div style={{ background: '#FFFFFF', color: '#0F172A', width: '100%', maxWidth: '640px', borderRadius: '20px', padding: '24px', maxHeight: '88vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: '#FEF3C7', border: '1px solid #FDE68A', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706' }}>
                                    <Award size={22} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '950', margin: 0, color: '#0F172A' }}>
                                        कार्यकर्ता रेफरल व वोट ट्रैकिंग लीडरबोर्ड
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>
                                        प्रत्येक कार्यकर्ता की लिंक से दर्ज हुए वोटों की लाइव ट्रैकिंग
                                    </p>
                                </div>
                            </div>
                            <button onClick={() => setShowLeaderboardModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}><X size={20} /></button>
                        </div>

                        {/* STATS OVERVIEW */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                            <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '14px', border: '1px solid #E2E8F0', textAlign: 'center' }}>
                                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800' }}>कुल पब्लिक वोट (Total Votes)</div>
                                <div style={{ fontSize: '26px', fontWeight: '950', color: '#0F172A' }}>{leaderboardData?.totalVotes || 0}</div>
                            </div>
                            <div style={{ background: '#EFF6FF', padding: '14px', borderRadius: '14px', border: '1px solid #BFDBFE', textAlign: 'center' }}>
                                <div style={{ fontSize: '11px', color: '#1E40AF', fontWeight: '800' }}>सक्रिय कार्यकर्ता (Active Workers)</div>
                                <div style={{ fontSize: '26px', fontWeight: '950', color: '#2563EB' }}>{leaderboardData?.workerLeaderboard?.length || 0}</div>
                            </div>
                        </div>

                        {/* WORKER TABLE */}
                        <h4 style={{ fontSize: '13px', fontWeight: '900', color: '#475569', margin: '0 0 10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Users size={15} /> कार्यकर्ता वार वोट रिपोर्ट और उनकी यूनिक शेयर लिंक:
                        </h4>

                        {(!leaderboardData?.workerLeaderboard || leaderboardData.workerLeaderboard.length === 0) ? (
                            <p style={{ textAlign: 'center', color: '#94A3B8', fontSize: '13px', padding: '30px' }}>
                                अभी तक किसी कार्यकर्ता का रिकॉर्ड उपलब्ध नहीं है।
                            </p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {leaderboardData.workerLeaderboard.map((w: any, idx: number) => {
                                    const isTop = idx === 0 && w.totalVotes > 0;
                                    const workerRefKey = `ref_${w.userId}`;
                                    const isCopied = copiedId === workerRefKey;

                                    return (
                                        <div key={w.userId || idx} style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            flexWrap: 'wrap',
                                            gap: '10px',
                                            padding: '12px 14px',
                                            borderRadius: '12px',
                                            border: isTop ? '1.5px solid #F59E0B' : '1px solid #E2E8F0',
                                            background: isTop ? '#FEF3C7' : '#FFFFFF',
                                            boxShadow: isTop ? '0 4px 12px rgba(245, 158, 11, 0.15)' : 'none'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <div style={{ width: '28px', height: '28px', borderRadius: '50%', background: isTop ? '#D97706' : '#F1F5F9', color: isTop ? '#FFFFFF' : '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '950', fontSize: '12px' }}>
                                                    #{idx + 1}
                                                </div>
                                                <div>
                                                    <div style={{ fontSize: '14px', fontWeight: '950', color: '#0F172A' }}>
                                                        {w.userName}
                                                    </div>
                                                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '700' }}>
                                                        {w.boothNumber ? `बूथ #${w.boothNumber}` : (w.role === 'CANDIDATE' ? 'प्रत्याशी' : (w.role === 'BOOTH_MANAGER' ? 'बूथ अध्यक्ष' : 'कार्यकर्ता'))} {w.mobile ? `• 📞 ${w.mobile}` : ''}
                                                    </div>
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{ fontSize: '16px', fontWeight: '950', color: w.totalVotes > 0 ? '#16A34A' : '#64748B' }}>
                                                        {w.totalVotes} वोट
                                                    </div>
                                                    <div style={{ fontSize: '10px', color: '#94A3B8', fontWeight: '700' }}>
                                                        दर्ज करवाए
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => handleCopyShareUrl(activeLeaderboardSurveyId || undefined, w.userId, leaderboardData?.assemblyId)}
                                                    style={{
                                                        background: isCopied ? '#16A34A' : '#EFF6FF',
                                                        color: isCopied ? '#FFFFFF' : '#2563EB',
                                                        border: '1px solid #BFDBFE',
                                                        borderRadius: '8px',
                                                        padding: '7px 12px',
                                                        fontSize: '11px',
                                                        fontWeight: '900',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '4px'
                                                    }}
                                                >
                                                    {isCopied ? <Check size={13} /> : <Copy size={13} />}
                                                    {isCopied ? 'कॉपी हुआ' : 'लिंक'}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
