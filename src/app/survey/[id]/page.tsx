'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { useSession } from '@/hooks/useSafeSession';
import {
    getSurveyDetails,
    submitSurveyVote,
    updateSurvey,
    superAdminUpdateSurveyAndVotes,
    getSurveyLeaderboard,
    toggleSurveyStatus,
    SurveyOptionItem
} from '@/app/actions/survey';
import { SurveyOptionTile } from '@/components/survey/SurveyOptionTile';
import { SurveyResultView } from '@/components/survey/SurveyResultView';
import {
    BarChart3,
    ShieldCheck,
    Sparkles,
    Home,
    Share2,
    Settings2,
    Award,
    X,
    Upload,
    Plus,
    Trash2,
    Loader2,
    Check,
    RotateCcw
} from 'lucide-react';
import Link from 'next/link';

function SurveyPublicContent() {
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const { data: session } = useSession();

    const userRole = (session?.user as any)?.role || null;
    const isSuperAdmin = userRole === 'SUPERADMIN' || userRole === 'ADMIN';
    const isManagerOrCandidate = userRole === 'CANDIDATE' || userRole === 'ELECTION_MANAGER' || isSuperAdmin;

    const surveyIdParam = params?.id ? parseInt(String(params.id)) : null;
    const assemblyIdParam = searchParams.get('c') ? parseInt(searchParams.get('c')!) : null;
    const referrerIdParam = searchParams.get('ref') ? parseInt(searchParams.get('ref')!) : null;

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [saving, setSaving] = useState(false);
    const [survey, setSurvey] = useState<any>(null);
    const [showResults, setShowResults] = useState(false);
    const [isAlreadyVotedNotice, setIsAlreadyVotedNotice] = useState(false);
    const [votedOptionIndex, setVotedOptionIndex] = useState<number | null>(null);
    const [results, setResults] = useState<any>(null);
    const [selectedOption, setSelectedOption] = useState<number | null>(null);
    const [voterFp, setVoterFp] = useState<string>('');

    // Admin & Edit Modals State
    const [showSetupModal, setShowSetupModal] = useState(false);
    const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
    const [leaderboardData, setLeaderboardData] = useState<any>(null);
    const [uploadingIndex, setUploadingIndex] = useState<{ idx: number; type: 'photo' | 'logo' } | null>(null);

    // Edit Form State
    const [editForm, setEditForm] = useState<{
        title: string;
        question: string;
        durationDays: number | null;
        options: SurveyOptionItem[];
        voteCounts: number[];
    }>({
        title: '',
        question: '',
        durationDays: null,
        options: [],
        voteCounts: []
    });

    // Initialize Device Fingerprint
    useEffect(() => {
        let fp = localStorage.getItem('survey_voter_device_id');
        if (!fp) {
            fp = 'SURV_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
            localStorage.setItem('survey_voter_device_id', fp);
        }
        setVoterFp(fp);
    }, []);

    const loadSurveyData = async () => {
        if (!voterFp) return;
        setLoading(true);
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
            if (isOffline) {
                const cached = localStorage.getItem('va_surveys_cache');
                if (cached) {
                    try {
                        const parsed = JSON.parse(cached);
                        const surv = parsed.previewSurvey || (parsed.surveys && parsed.surveys[0]);
                        if (surv) {
                            setSurvey(surv);
                            setResults(parsed.previewResults || null);
                            setLoading(false);
                            return;
                        }
                    } catch {}
                }
                // Default offline fallback survey
                setSurvey({
                    id: 1,
                    title: 'जनमत सर्वे 2026',
                    question: 'विधानसभा क्षेत्र के विकास के लिए आपकी पहली पसंद कौन है?',
                    isActive: true,
                    options: [
                        { id: 0, name: 'कैंडिडेट (आपका नाम)', partyName: 'पार्टी', color: '#EF4444' },
                        { id: 1, name: 'उम्मीदवार 2', party: 'दल B', color: '#F97316' },
                        { id: 2, name: 'उम्मीदवार 3', party: 'दल C', color: '#3B82F6' }
                    ]
                });
                setLoading(false);
                return;
            }

            const res = await getSurveyDetails(surveyIdParam, assemblyIdParam, voterFp);
            if (res.success && res.survey) {
                setSurvey(res.survey);
                setVotedOptionIndex(res.votedOptionIndex);
                setResults(res.results);

                // Populate Edit Form
                const currentOpts = res.survey.options || [];
                const counts = (res.results?.breakdown || []).map((b: any) => b.votes || 0);
                setEditForm({
                    title: res.survey.title || 'जनमत सर्वे 2026',
                    question: res.survey.question || '',
                    durationDays: res.survey.durationDays || null,
                    options: currentOpts.length > 0 ? currentOpts : [
                        { id: 0, name: '', headline2: '', photoUrl: '', partyLogoUrl: '' },
                        { id: 1, name: '', headline2: '', photoUrl: '', partyLogoUrl: '' }
                    ],
                    voteCounts: counts.length > 0 ? counts : currentOpts.map(() => 0)
                });

                if (res.survey.isExpired || !res.survey.isActive) {
                    setShowResults(true);
                }
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSurveyData();
    }, [surveyIdParam, assemblyIdParam, voterFp]);

    const handleSubmitVote = async () => {
        if (selectedOption === null || !survey || submitting) return;

        setSubmitting(true);
        try {
            const res = await submitSurveyVote({
                surveyId: survey.id,
                selectedOptionIndex: selectedOption,
                deviceFingerprint: voterFp,
                referrerUserId: referrerIdParam
            });

            if (res.success) {
                setVotedOptionIndex(selectedOption);
                if (res.results) setResults(res.results);
                setIsAlreadyVotedNotice(false);
                setShowResults(true);
            } else if (res.alreadyVoted) {
                setVotedOptionIndex(res.votedOptionIndex ?? selectedOption);
                if (res.results) setResults(res.results);
                setIsAlreadyVotedNotice(true);
                setShowResults(true);
            } else {
                alert(res.error || 'वोट दर्ज करने में समस्या आई।');
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggleStatus = async () => {
        if (!survey) return;
        try {
            const res = await toggleSurveyStatus(survey.id);
            if (res.success) {
                setSurvey({ ...survey, isActive: res.isActive });
            } else {
                alert(res.error || 'स्थिति बदलने में समस्या आई।');
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        }
    };

    const handleOpenLeaderboard = async () => {
        if (!survey) return;
        setShowLeaderboardModal(true);
        try {
            const res = await getSurveyLeaderboard(survey.id);
            if (res.success) {
                setLeaderboardData(res);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, optIdx: number, type: 'photo' | 'logo') => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingIndex({ idx: optIdx, type });
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/upload', { method: 'POST', body: formData });
            const data = await res.json();
            if (data.success && data.url) {
                const updatedOptions = [...editForm.options];
                if (type === 'photo') {
                    updatedOptions[optIdx].photoUrl = data.url;
                } else {
                    updatedOptions[optIdx].partyLogoUrl = data.url;
                }
                setEditForm({ ...editForm, options: updatedOptions });
            }
        } catch (err) {
            console.error('Upload failed:', err);
        } finally {
            setUploadingIndex(null);
        }
    };

    const handleSaveSetup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!survey) return;
        setSaving(true);
        try {
            let res: any;
            if (isSuperAdmin) {
                res = await superAdminUpdateSurveyAndVotes({
                    surveyId: survey.id,
                    title: editForm.title,
                    question: editForm.question,
                    options: editForm.options,
                    voteCounts: editForm.voteCounts,
                    durationDays: editForm.durationDays
                });
            } else {
                res = await updateSurvey(survey.id, {
                    title: editForm.title,
                    question: editForm.question,
                    options: editForm.options,
                    durationDays: editForm.durationDays
                });
            }

            if (res.success) {
                setShowSetupModal(false);
                await loadSurveyData();
                alert('जनमत सर्वे सफलतापूर्वक अपडेट हो गया!');
            } else {
                alert(res.error || 'सुरक्षित करने में समस्या आई।');
            }
        } catch (e: any) {
            alert('त्रुटि: ' + e.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', color: 'white', fontFamily: 'system-ui' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '40px', height: '40px', border: '3px solid #3B82F6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
                    <p style={{ fontWeight: '800' }}>जनमत सर्वे लोड हो रहा है...</p>
                </div>
            </div>
        );
    }

    if (!survey) {
        return (
            <div style={{ minHeight: '100vh', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', fontFamily: 'system-ui' }}>
                <div>
                    <h2 style={{ fontSize: '20px', fontWeight: '900' }}>कोई सक्रिय सर्वे उपलब्ध नहीं है</h2>
                    <p style={{ color: '#94A3B8', marginTop: '6px' }}>कृपया बाद में पुनः प्रयास करें।</p>
                </div>
            </div>
        );
    }

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(ellipse at top, #1E293B 0%, #0F172A 100%)',
            color: 'white',
            padding: '16px 12px 60px',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            <div style={{ maxWidth: '480px', margin: '0 auto' }}>

                {/* 👑 ADMIN & CANDIDATE CONTROL BAR */}
                {isManagerOrCandidate && (
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'rgba(255, 255, 255, 0.08)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        backdropFilter: 'blur(10px)',
                        borderRadius: '16px',
                        padding: '8px 12px',
                        marginBottom: '16px'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <button
                                onClick={handleToggleStatus}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    background: survey.isActive ? '#16A34A' : '#DC2626',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '20px',
                                    padding: '5px 12px',
                                    fontSize: '11px',
                                    fontWeight: '900',
                                    cursor: 'pointer'
                                }}
                            >
                                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'white' }} />
                                {survey.isActive ? 'सर्वे चालू' : 'सर्वे बंद'}
                            </button>

                            <button
                                onClick={handleOpenLeaderboard}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px',
                                    background: 'rgba(245, 158, 11, 0.2)',
                                    border: '1px solid #F59E0B',
                                    color: '#FCD34D',
                                    borderRadius: '20px',
                                    padding: '5px 12px',
                                    fontSize: '11px',
                                    fontWeight: '900',
                                    cursor: 'pointer'
                                }}
                            >
                                <Award size={13} />
                                लीडरबोर्ड ({results?.totalVotes || 0})
                            </button>
                        </div>

                        <button
                            onClick={() => setShowSetupModal(true)}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                background: '#2563EB',
                                color: 'white',
                                border: 'none',
                                borderRadius: '20px',
                                padding: '5px 14px',
                                fontSize: '12px',
                                fontWeight: '900',
                                cursor: 'pointer',
                                boxShadow: '0 4px 10px rgba(37, 99, 235, 0.4)'
                            }}
                        >
                            <Settings2 size={14} />
                            सर्वे सेटअप
                        </button>
                    </div>
                )}

                {/* SURVEY HEADER BADGE */}
                <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(59, 130, 246, 0.2)', border: '1px solid #3B82F6', color: '#93C5FD', padding: '6px 14px', borderRadius: '24px', fontSize: '12px', fontWeight: '800', marginBottom: '8px' }}>
                        <BarChart3 size={15} />
                        {survey.assemblyName} • जनमत सर्वे
                    </div>
                    <div style={{ fontSize: '12px', color: '#94A3B8', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                        <ShieldCheck size={14} color="#22C55E" />
                        100% सुरक्षित और निष्पक्ष मतदान (1 IP = 1 Vote)
                    </div>
                </div>

                {/* SHOW RESULTS ONLY AFTER VOTING (OR IF EXPIRED), ELSE ALWAYS SHOW CLEAN VOTING FORM FIRST */}
                {showResults && results ? (
                    <div>
                        {survey.isExpired && (
                            <div style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #EF4444', borderRadius: '14px', padding: '10px 14px', textAlign: 'center', color: '#FCA5A5', fontSize: '13px', fontWeight: '800', marginBottom: '14px' }}>
                                🔒 इस जनमत सर्वे की समय-सीमा पूर्ण हो चुकी है। नीचे अंतिम परिणाम देखें:
                            </div>
                        )}
                        <SurveyResultView
                            question={survey.question}
                            results={results}
                            votedOptionIndex={votedOptionIndex}
                            shareUrl={shareUrl}
                            isAlreadyVoted={isAlreadyVotedNotice}
                        />

                        {/* RESET / REVOTE BUTTON FOR ADMINS */}
                        {isManagerOrCandidate && (
                            <div style={{ textAlign: 'center', marginTop: '16px' }}>
                                <button
                                    onClick={() => setShowResults(false)}
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.1)',
                                        border: '1px solid rgba(255, 255, 255, 0.2)',
                                        color: '#CBD5E1',
                                        padding: '8px 16px',
                                        borderRadius: '12px',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <RotateCcw size={14} />
                                    वोटिंग फॉर्म दोबारा देखें
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div style={{
                        background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                        borderRadius: '24px',
                        padding: '24px 16px',
                        border: '2px solid rgba(255, 255, 255, 0.1)',
                        boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
                    }}>
                        <h1 style={{ fontSize: '18px', fontWeight: '900', color: '#FFFFFF', textAlign: 'center', margin: '0 0 18px', lineHeight: 1.4 }}>
                            {survey.question}
                        </h1>

                        {/* 4 CANDIDATE TILES */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '22px' }}>
                            {survey.options.map((opt: any, idx: number) => (
                                <SurveyOptionTile
                                    key={idx}
                                    option={opt}
                                    isSelected={selectedOption === idx}
                                    onSelect={() => setSelectedOption(idx)}
                                />
                            ))}
                        </div>

                        {/* SUBMIT BUTTON */}
                        <button
                            onClick={handleSubmitVote}
                            disabled={selectedOption === null || submitting}
                            style={{
                                width: '100%',
                                padding: '16px',
                                background: selectedOption === null
                                    ? '#334155'
                                    : 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '16px',
                                fontWeight: '900',
                                fontSize: '16px',
                                cursor: selectedOption === null || submitting ? 'not-allowed' : 'pointer',
                                boxShadow: selectedOption === null ? 'none' : '0 8px 20px rgba(37, 99, 235, 0.4)',
                                transition: 'all 0.2s',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            {submitting ? 'मत दर्ज हो रहा है...' : (selectedOption === null ? 'कृपया एक विकल्प चुनें' : 'अपना मत दर्ज करें (Vote Now)')}
                        </button>
                    </div>
                )}
            </div>

            {/* ⚙️ SETUP & EDIT SURVEY MODAL */}
            {showSetupModal && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.8)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: '#FFFFFF',
                        color: '#0F172A',
                        width: '100%',
                        maxWidth: '560px',
                        borderRadius: '20px',
                        padding: '24px',
                        maxHeight: '90vh',
                        overflowY: 'auto'
                    }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '16px',
                            borderBottom: '1px solid #E2E8F0',
                            paddingBottom: '12px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Settings2 size={22} color="#2563EB" />
                                <h3 style={{ fontSize: '18px', fontWeight: '900', margin: 0 }}>
                                    {isSuperAdmin ? '👑 सुपर एडमिन: जनमत सर्वे कंट्रोल & एडिट' : 'जनमत सर्वे सेटअप व संपादन'}
                                </h3>
                            </div>
                            <button onClick={() => setShowSetupModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>

                        <form onSubmit={handleSaveSetup}>
                            {/* SURVEY QUESTION */}
                            <div style={{ marginBottom: '14px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                    सर्वे का प्रश्न (Question):
                                </label>
                                <textarea
                                    value={editForm.question}
                                    onChange={(e) => setEditForm({ ...editForm, question: e.target.value })}
                                    rows={2}
                                    placeholder="जैसे: आगामी विधानसभा चुनाव 2026 में आपका पसंदीदा विधायक प्रत्याशी कौन है?"
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                                    required
                                />
                            </div>

                            {/* DURATION */}
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                    सर्वे की समय-सीमा (Duration):
                                </label>
                                <select
                                    value={editForm.durationDays || ''}
                                    onChange={(e) => setEditForm({ ...editForm, durationDays: e.target.value ? parseInt(e.target.value) : null })}
                                    style={{ width: '100%', padding: '10px', borderRadius: '10px', border: '1px solid #CBD5E1', fontWeight: '700', fontSize: '13px' }}
                                >
                                    <option value="">हमेशा सक्रिय (No Expiry)</option>
                                    <option value="1">1 दिन (24 घंटे)</option>
                                    <option value="3">3 दिन</option>
                                    <option value="7">7 दिन (1 सप्ताह)</option>
                                    <option value="15">15 दिन</option>
                                    <option value="30">30 दिन (1 माह)</option>
                                </select>
                            </div>

                            {/* CANDIDATE OPTIONS */}
                            <div style={{ marginBottom: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <label style={{ fontSize: '13px', fontWeight: '900', color: '#1E293B' }}>
                                        प्रत्याशी व विकल्प ({editForm.options.length}):
                                    </label>
                                    {editForm.options.length < 4 && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditForm({
                                                    ...editForm,
                                                    options: [...editForm.options, { id: editForm.options.length, name: '', headline2: '', photoUrl: '', partyLogoUrl: '' }],
                                                    voteCounts: [...editForm.voteCounts, 0]
                                                });
                                            }}
                                            style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '4px 8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer' }}
                                        >
                                            <Plus size={13} /> नया प्रत्याशी जोड़ें
                                        </button>
                                    )}
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '42vh', overflowY: 'auto', paddingRight: '4px' }}>
                                    {editForm.options.map((opt, optIdx) => (
                                        <div key={optIdx} style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '10px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                                <span style={{ fontSize: '12px', fontWeight: '900', color: '#2563EB' }}>
                                                    प्रत्याशी #{optIdx + 1}
                                                </span>
                                                {editForm.options.length > 2 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const updatedOpts = editForm.options.filter((_, i) => i !== optIdx);
                                                            const updatedCounts = editForm.voteCounts.filter((_, i) => i !== optIdx);
                                                            setEditForm({ ...editForm, options: updatedOpts, voteCounts: updatedCounts });
                                                        }}
                                                        style={{ border: 'none', background: 'none', color: '#EF4444', fontSize: '12px', cursor: 'pointer', fontWeight: '800' }}
                                                    >
                                                        हटाएं
                                                    </button>
                                                )}
                                            </div>

                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                                                <div>
                                                    <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#64748B', marginBottom: '2px' }}>प्रत्याशी का नाम</label>
                                                    <input
                                                        type="text"
                                                        value={opt.name}
                                                        onChange={(e) => {
                                                            const updated = [...editForm.options];
                                                            updated[optIdx].name = e.target.value;
                                                            setEditForm({ ...editForm, options: updated });
                                                        }}
                                                        placeholder="जैसे: अखिलेश यादव"
                                                        style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '800' }}
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <label style={{ display: 'block', fontSize: '10px', fontWeight: '800', color: '#64748B', marginBottom: '2px' }}>पार्टी / उपनाम</label>
                                                    <input
                                                        type="text"
                                                        value={opt.headline2 || opt.partyName || ''}
                                                        onChange={(e) => {
                                                            const updated = [...editForm.options];
                                                            updated[optIdx].headline2 = e.target.value;
                                                            setEditForm({ ...editForm, options: updated });
                                                        }}
                                                        placeholder="जैसे: सपा (SP)"
                                                        style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '700' }}
                                                    />
                                                </div>
                                            </div>

                                            {/* PHOTO & LOGO UPLOAD */}
                                            <div style={{ display: 'grid', gridTemplateColumns: isSuperAdmin ? '1fr 1fr 1fr' : '1fr 1fr', gap: '8px', alignItems: 'center' }}>
                                                {/* PHOTO */}
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <label style={{ flex: 1, padding: '5px', background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '10px', fontWeight: '700', cursor: 'pointer', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                                                        <Upload size={11} />
                                                        {uploadingIndex?.idx === optIdx && uploadingIndex?.type === 'photo' ? '...' : (opt.photoUrl ? 'फोटो बदलें' : 'फोटो')}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(e) => handlePhotoUpload(e, optIdx, 'photo')}
                                                            style={{ display: 'none' }}
                                                        />
                                                    </label>
                                                    {opt.photoUrl && (
                                                        <img src={opt.photoUrl} alt="Photo" style={{ width: '24px', height: '24px', borderRadius: '4px', objectFit: 'cover' }} />
                                                    )}
                                                </div>

                                                {/* LOGO */}
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                    <label style={{ flex: 1, padding: '5px', background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: '6px', fontSize: '10px', fontWeight: '700', cursor: 'pointer', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                                                        <Upload size={11} />
                                                        {uploadingIndex?.idx === optIdx && uploadingIndex?.type === 'logo' ? '...' : (opt.partyLogoUrl ? 'लोगो बदलें' : 'लोगो')}
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(e) => handlePhotoUpload(e, optIdx, 'logo')}
                                                            style={{ display: 'none' }}
                                                        />
                                                    </label>
                                                    {opt.partyLogoUrl && (
                                                        <img src={opt.partyLogoUrl} alt="Logo" style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
                                                    )}
                                                </div>

                                                {/* SUPER ADMIN VOTE NUMBER OVERRIDE */}
                                                {isSuperAdmin && (
                                                    <div>
                                                        <label style={{ display: 'block', fontSize: '9px', fontWeight: '800', color: '#D97706', marginBottom: '2px' }}>👑 वोट संख्या (Votes)</label>
                                                        <input
                                                            type="number"
                                                            value={editForm.voteCounts[optIdx] ?? 0}
                                                            onChange={(e) => {
                                                                const updatedCounts = [...editForm.voteCounts];
                                                                updatedCounts[optIdx] = Math.max(0, parseInt(e.target.value) || 0);
                                                                setEditForm({ ...editForm, voteCounts: updatedCounts });
                                                            }}
                                                            style={{ width: '100%', padding: '5px', borderRadius: '6px', border: '1px solid #F59E0B', fontSize: '11px', fontWeight: '900', color: '#92400E' }}
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={saving}
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    background: isSuperAdmin ? 'linear-gradient(135deg, #D97706 0%, #B45309 100%)' : 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    fontWeight: '900',
                                    fontSize: '15px',
                                    cursor: saving ? 'not-allowed' : 'pointer',
                                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                }}
                            >
                                {saving ? 'सुरक्षित हो रहा है...' : '💾 सर्वे सेटिंग्स सुरक्षित करें (Save Survey)'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* 🏆 LEADERBOARD MODAL */}
            {showLeaderboardModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
                    <div style={{ background: '#FFFFFF', color: '#0F172A', width: '100%', maxWidth: '520px', borderRadius: '20px', padding: '20px', maxHeight: '85vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Award size={22} color="#F59E0B" />
                                <h3 style={{ fontSize: '17px', fontWeight: '900', margin: 0 }}>
                                    जनमत सर्वे: कार्यकर्ता लीडरबोर्ड
                                </h3>
                            </div>
                            <button onClick={() => setShowLeaderboardModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>

                        {/* STATS OVERVIEW */}
                        <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0', marginBottom: '16px', textAlign: 'center' }}>
                            <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800' }}>कुल दर्ज मत (Total Votes)</div>
                            <div style={{ fontSize: '26px', fontWeight: '950', color: '#0F172A' }}>{results?.totalVotes || 0}</div>
                        </div>

                        {/* WORKER TABLE */}
                        <h4 style={{ fontSize: '13px', fontWeight: '900', color: '#475569', margin: '0 0 8px' }}>
                            कार्यकर्ताओं द्वारा डलवाए गए वोट:
                        </h4>
                        {(!leaderboardData?.workerLeaderboard || leaderboardData.workerLeaderboard.length === 0) ? (
                            <p style={{ textAlign: 'center', color: '#94A3B8', fontSize: '13px', padding: '20px' }}>
                                अभी तक किसी कार्यकर्ता की रेफरल लिंक से वोट दर्ज नहीं हुआ है।
                            </p>
                        ) : (
                            <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', overflow: 'hidden' }}>
                                {leaderboardData.workerLeaderboard.map((w: any, idx: number) => (
                                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid #F1F5F9', background: idx === 0 ? '#FEF3C7' : '#FFFFFF' }}>
                                        <div>
                                            <span style={{ fontWeight: '900', color: '#D97706', marginRight: '6px' }}>#{idx + 1}</span>
                                            <strong style={{ fontSize: '13px' }}>{w.userName}</strong>
                                            <div style={{ fontSize: '11px', color: '#64748B' }}>
                                                {w.boothNumber ? `बूथ #${w.boothNumber}` : 'कार्यकर्ता'}
                                            </div>
                                        </div>
                                        <div style={{ fontSize: '16px', fontWeight: '900', color: '#16A34A' }}>
                                            {w.totalVotes} वोट
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function SurveyPublicPage() {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>लोड हो रहा है...</div>}>
            <SurveyPublicContent />
        </Suspense>
    );
}
