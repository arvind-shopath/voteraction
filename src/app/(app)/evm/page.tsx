'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from '@/hooks/useSafeSession';
import { useRouter } from 'next/navigation';
import {
    getEvmConfig,
    getSuperAdminMasterEvm,
    saveSuperAdminMasterEvm,
    saveEvmConfig,
    toggleEvmStatus,
    getEvmLeaderboard,
    recordDemoVote,
    DummyCandidate
} from '@/app/actions/evm';
import { EvmBallotUnit } from '@/components/evm/EvmBallotUnit';
import { VvpatSimulator } from '@/components/evm/VvpatSimulator';
import { Award, Home, Settings2, Copy, Check, Share2, Upload, X, Shield, Sparkles } from 'lucide-react';

export default function EvmHubPage() {
    const { data: session, status: sessionStatus } = useSession();
    const router = useRouter();
    const userRole = (session?.user as any)?.role || null;
    const userId = (session?.user as any)?.id;
    const initialAssemblyId = (session?.user as any)?.assemblyId || 14;

    const isSuperAdmin = userRole === 'SUPERADMIN';
    const isManagerOrCandidate = userRole === 'CANDIDATE' || userRole === 'ELECTION_MANAGER' || isSuperAdmin;

    // 🔐 REDIRECT UNAUTHENTICATED USERS TO HOME
    useEffect(() => {
        if (sessionStatus === 'unauthenticated') {
            router.replace('/');
        }
    }, [sessionStatus, router]);

    // View mode for Super Admin: 'MASTER' (Super Admin's own EVM) or 'CANDIDATE' (Preview a specific candidate)
    const [saViewMode, setSaViewMode] = useState<'MASTER' | 'CANDIDATE'>(isSuperAdmin ? 'MASTER' : 'CANDIDATE');
    const [selectedAssemblyId, setSelectedAssemblyId] = useState<number>(initialAssemblyId);
    const [assembliesList, setAssembliesList] = useState<any[]>([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);

    const [config, setConfig] = useState<any>(null);
    const [leaderboard, setLeaderboard] = useState<any>(null);

    // Modal state
    const [showSetupModal, setShowSetupModal] = useState(false);
    const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);

    // Form state for Candidate EVM Setup
    const [setupForm, setSetupForm] = useState({
        candidateNumber: 2,
        candidateName: '',
        partyName: '',
        partySymbol: '🪷'
    });

    // 👑 Form state for Super Admin 16-Candidate Universal Setup
    const [masterSlots, setMasterSlots] = useState<DummyCandidate[]>(
        Array.from({ length: 16 }, (_, i) => ({
            number: i + 1,
            name: '',
            party: '',
            symbol: '',
            isTarget: false
        }))
    );
    const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);

    // EVM Simulation state
    const [stage, setStage] = useState<'BALLOT' | 'VVPAT'>('BALLOT');
    const [votedCandidate, setVotedCandidate] = useState<any>(null);

    // Sync selectedAssemblyId when session loads
    useEffect(() => {
        if (sessionStatus === 'authenticated' && session?.user) {
            const userAsm = (session.user as any).assemblyId;
            if (userAsm && !isSuperAdmin) {
                const parsed = parseInt(String(userAsm), 10);
                if (parsed && parsed !== selectedAssemblyId) {
                    setSelectedAssemblyId(parsed);
                }
            }
        }
    }, [session, sessionStatus, isSuperAdmin, selectedAssemblyId]);

    // 🚀 Instant cache-first hydration (0ms EVM render from localStorage)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const cachedCfg = localStorage.getItem('va_evm_config');
            if (cachedCfg) {
                try {
                    const parsed = JSON.parse(cachedCfg);
                    if (parsed && (parsed.candidatesList || parsed.candidateName)) {
                        setConfig(parsed);
                        setSetupForm({
                            candidateNumber: parsed.candidateNumber || 2,
                            candidateName: parsed.candidateName || '',
                            partyName: parsed.partyName || '',
                            partySymbol: parsed.partySymbol || '🪷'
                        });
                        setLoading(false);
                    }
                } catch {}
            }
        }
    }, []);

    const loadData = async () => {
        // Only show spinner if no config is displayed yet
        if (!config) {
            setLoading(true);
        }
        try {
            const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

            if (isOffline) {
                const cachedCfg = localStorage.getItem('va_evm_config');
                if (cachedCfg) {
                    try {
                        const parsed = JSON.parse(cachedCfg);
                        setConfig({ ...parsed, isActive: true });
                        setLoading(false);
                        return;
                    } catch {}
                }
                // Fallback default offline simulation
                setConfig({
                    id: 1,
                    assemblyName: 'विधानसभा क्षेत्र (ऑफलाइन डेमो)',
                    candidateNumber: 2,
                    candidateName: 'कैंडिडेट',
                    partyName: 'पार्टी',
                    partySymbol: '🪷',
                    isActive: true,
                    candidatesList: [
                        { number: 1, name: 'उम्मीदवार 1', party: 'दल A', symbol: '🚩' },
                        { number: 2, name: 'कैंडिडेट (आपका नाम)', party: 'आपकी पार्टी', symbol: '🪷' },
                        { number: 3, name: 'उम्मीदवार 3', party: 'दल B', symbol: '🚜' },
                        { number: 4, name: 'उम्मीदवार 4', party: 'दल C', symbol: '🖐️' },
                        { number: 5, name: 'नोटा (NOTA)', party: 'इनमें से कोई नहीं', symbol: '❌' }
                    ]
                });
                setLoading(false);
                return;
            }

            if (isSuperAdmin && saViewMode === 'MASTER') {
                // 👑 LOAD SUPER ADMIN'S OWN ISOLATED MASTER EVM
                const masterRes = await getSuperAdminMasterEvm().catch(() => ({ success: false })) as any;
                if (masterRes.success) {
                    setConfig({
                        id: 0,
                        assemblyName: 'सुपर एडमिन मास्टर ईवीएम (डेमो हब)',
                        candidateNumber: 0,
                        candidateName: 'मास्टर डेमो',
                        partyName: 'डेमो',
                        partySymbol: '🗳️',
                        candidatesList: masterRes.candidatesList,
                        isActive: masterRes.isActive
                    });
                    setMasterSlots(masterRes.rawSlots || []);
                }
                const cfgRes = await getEvmConfig(initialAssemblyId).catch(() => ({})) as any;
                if (cfgRes?.assemblies) setAssembliesList(cfgRes.assemblies);
            } else {
                // 🗳️ LOAD CANDIDATE'S SPECIFIC ISOLATED EVM
                const targetAsmId = !isSuperAdmin ? ((session?.user as any)?.assemblyId || selectedAssemblyId) : selectedAssemblyId;
                const [cfgRes, lbRes] = await Promise.all([
                    getEvmConfig(targetAsmId).catch(() => ({ success: false, config: null })),
                    !isSuperAdmin ? getEvmLeaderboard(targetAsmId).catch(() => ({ success: false, stats: null })) : Promise.resolve({ success: true, stats: null })
                ]);

                if (cfgRes.success && cfgRes.config) {
                    setConfig(cfgRes.config);
                    try {
                        localStorage.setItem('va_evm_config', JSON.stringify(cfgRes.config));
                    } catch {}
                    setSetupForm({
                        candidateNumber: cfgRes.config.candidateNumber || 2,
                        candidateName: cfgRes.config.candidateName || '',
                        partyName: cfgRes.config.partyName || '',
                        partySymbol: cfgRes.config.partySymbol || '🪷'
                    });
                    if (cfgRes.config.rawSlots && Array.isArray(cfgRes.config.rawSlots) && cfgRes.config.rawSlots.length > 0) {
                        setMasterSlots(cfgRes.config.rawSlots);
                    }
                }
                if (lbRes.success && lbRes.stats) {
                    setLeaderboard(lbRes.stats);
                }
                if ((cfgRes as any)?.assemblies) {
                    setAssembliesList((cfgRes as any).assemblies);
                }
            }
        } catch (err) {
            console.error('[EVM Hub] loadData error:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (sessionStatus !== 'loading') {
            loadData();
        }
    }, [selectedAssemblyId, saViewMode, isSuperAdmin, sessionStatus]);

    const publicShareUrl = typeof window !== 'undefined'
        ? (isSuperAdmin && saViewMode === 'MASTER'
            ? `${window.location.origin}/evm/vote?mode=master`
            : `${window.location.origin}/evm/vote?c=${selectedAssemblyId}${userId && !isSuperAdmin ? `&ref=${userId}` : ''}`)
        : '';

    const handleCopyLink = () => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(publicShareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        }
    };

    const handleWhatsAppShare = () => {
        const symbolText = (config?.partySymbol && !config.partySymbol.startsWith('/') && !config.partySymbol.startsWith('http'))
            ? `*${config.partySymbol}* `
            : '';
        const text = isSuperAdmin && saViewMode === 'MASTER'
            ? `🗳️ *EVM और VVPAT लाइव डेमो*\n\n👉 इस लिंक पर क्लिक करके अभी EVM और VVPAT पर वोट देने का अभ्यास करें:\n${publicShareUrl}`
            : `🗳️ *EVM डेमो मतदान अभ्यास*\n\nनमस्ते! आगामी चुनाव में *${config?.candidateName || 'प्रत्याशी'}* (${config?.partyName || 'पार्टी'}) को क्रमांक *#${config?.candidateNumber || 2}* पर ${symbolText}बटन दबाकर विजयी बनाएं।\n\n👉 इस लिंक पर क्लिक करके अभी EVM पर वोट देने का अभ्यास करें:\n${publicShareUrl}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    };

    const handleVoteCast = async (candidateNumber: number) => {
        if (!config) return;

        const candidatesList: DummyCandidate[] = config.candidatesList || [];
        const cand = candidatesList.find(c => c.number === candidateNumber) || {
            number: candidateNumber,
            name: config.candidateName,
            party: config.partyName,
            symbol: config.partySymbol || '🚲'
        };

        setVotedCandidate(cand);
        setStage('VVPAT');

        if (!isSuperAdmin || saViewMode === 'CANDIDATE') {
            try {
                await recordDemoVote({
                    assemblyId: selectedAssemblyId,
                    votedCandidateNumber: candidateNumber,
                    voterIdentifier: 'TEAM_MEMBER_' + (userId || 'ADMIN')
                });
            } catch (e) {
                console.error(e);
            }
        }
    };

    const handleSaveSetup = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (isSuperAdmin && saViewMode === 'MASTER') {
                // 👑 Super Admin saves Master EVM
                const res = await saveSuperAdminMasterEvm(masterSlots);
                if (res.success) {
                    alert('👑 सुपर एडमिन: आपकी 16-स्लॉट मास्टर ईवीएम सुरक्षित हो गई!');
                    loadData();
                    setShowSetupModal(false);
                } else {
                    alert('त्रुटि: ' + res.error);
                }
            } else if (config?.isSuperAdminEvmEnabled) {
                // 👑 Candidate with Super Admin EVM permission saves their customized 16 slots!
                const targetSlot = masterSlots.find(s => s.isTarget) || masterSlots.find(s => s.number === setupForm.candidateNumber) || masterSlots[0];
                const res = await saveEvmConfig({
                    assemblyId: selectedAssemblyId,
                    candidateNumber: targetSlot?.number || setupForm.candidateNumber,
                    candidateName: targetSlot?.name || setupForm.candidateName,
                    partyName: targetSlot?.party || setupForm.partyName,
                    partySymbol: targetSlot?.symbol || setupForm.partySymbol,
                    dummyCandidates: masterSlots
                });

                if (res.success) {
                    alert('✓ कस्टमाइजेबल 16-स्लॉट EVM सेटअप सफलतापूर्वक सुरक्षित हो गया!');
                    loadData();
                    setShowSetupModal(false);
                } else {
                    alert('त्रुटि: ' + res.error);
                }
            } else {
                // 🗳️ Candidate saves single candidate configuration
                const res = await saveEvmConfig({
                    assemblyId: selectedAssemblyId,
                    candidateNumber: setupForm.candidateNumber,
                    candidateName: setupForm.candidateName,
                    partyName: setupForm.partyName,
                    partySymbol: setupForm.partySymbol
                });

                if (res.success) {
                    alert('✓ प्रत्याशी EVM सेटअप सुरक्षित हो गया!');
                    loadData();
                    setShowSetupModal(false);
                } else {
                    alert('त्रुटि: ' + res.error);
                }
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    const [uploadingPhotoSlot, setUploadingPhotoSlot] = useState<number | null>(null);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, slotNum: number) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingPhotoSlot(slotNum);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();

            if (data.success && data.url) {
                const updated = [...masterSlots];
                const target = updated.find(s => s.number === slotNum);
                if (target) {
                    target.photoUrl = data.url;
                    setMasterSlots(updated);
                }
            } else {
                alert('फोटो अपलोड विफल: ' + (data.error || 'अज्ञात त्रुटि'));
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setUploadingPhotoSlot(null);
        }
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, slotNum: number) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadingSlot(slotNum);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();

            if (data.success && data.url) {
                const updated = [...masterSlots];
                const target = updated.find(s => s.number === slotNum);
                if (target) {
                    target.symbol = data.url;
                    setMasterSlots(updated);
                }
            } else {
                alert('अपलोड विफल: ' + (data.error || 'अज्ञात त्रुटि'));
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setUploadingSlot(null);
        }
    };

    // 🔐 SESSION GUARD: Don't render EVM if session is still loading or user is not authenticated
    if (sessionStatus === 'loading' || sessionStatus === 'unauthenticated') {
        return (
            <div style={{ position: 'fixed', inset: 0, background: '#0F172A', zIndex: 9999 }} />
        );
    }

    if (loading) {
        return (
            <div style={{ position: 'fixed', inset: 0, background: '#0F172A', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'system-ui' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '44px', height: '44px', border: '4px solid #3B82F6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 14px' }} />
                    <p style={{ fontWeight: '800', fontSize: '15px' }}>EVM डेमो मशीन तैयार हो रही है...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9990,
            overflowY: 'auto',
            background: 'radial-gradient(ellipse at top, #1E293B 0%, #0F172A 100%)',
            color: 'white',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            padding: '12px 10px 60px'
        }}>
            {/* TOP TOOLBAR */}
            <div style={{ maxWidth: '540px', margin: '0 auto 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {isSuperAdmin ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <div style={{
                            background: saViewMode === 'MASTER' ? '#FEF3C7' : 'rgba(255,255,255,0.1)',
                            color: saViewMode === 'MASTER' ? '#92400E' : '#FFFFFF',
                            border: saViewMode === 'MASTER' ? '1px solid #F59E0B' : '1px solid rgba(255,255,255,0.2)',
                            borderRadius: '20px',
                            padding: '4px 12px',
                            fontSize: '12px',
                            fontWeight: '900',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                        }}>
                            👑 सुपर एडमिन मास्टर ईवीएम
                        </div>

                        {assembliesList.length > 0 && (
                            <select
                                value={saViewMode === 'MASTER' ? 'MASTER' : selectedAssemblyId}
                                onChange={(e) => {
                                    if (e.target.value === 'MASTER') {
                                        setSaViewMode('MASTER');
                                    } else {
                                        setSaViewMode('CANDIDATE');
                                        setSelectedAssemblyId(parseInt(e.target.value));
                                    }
                                }}
                                style={{
                                    background: 'rgba(255,255,255,0.12)',
                                    color: 'white',
                                    border: '1px solid rgba(255,255,255,0.2)',
                                    borderRadius: '20px',
                                    padding: '5px 10px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    outline: 'none'
                                }}
                            >
                                <option value="MASTER" style={{ background: '#1E293B', color: '#FCD34D' }}>👑 मेरी मास्टर 16-स्लॉट ईवीएम</option>
                                {assembliesList.map(a => (
                                    <option key={a.id} value={a.id} style={{ background: '#1E293B', color: 'white' }}>
                                        🏛️ {a.number} - {a.nameHindi || a.name} ({a.candidateName || 'प्रत्याशी'})
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                ) : (
                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#94A3B8' }}>
                        🏛️ {config?.assemblyName}
                    </div>
                )}

                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {isManagerOrCandidate && (
                        <button
                            onClick={async () => {
                                const res = await toggleEvmStatus(selectedAssemblyId, isSuperAdmin && saViewMode === 'MASTER');
                                if (res.success) {
                                    setConfig((prev: any) => ({ ...prev, isActive: res.isActive }));
                                }
                            }}
                            style={{
                                background: config?.isActive ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.25)',
                                border: config?.isActive ? '1px solid #22C55E' : '1px solid #EF4444',
                                color: config?.isActive ? '#4ADE80' : '#FCA5A5',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            {config?.isActive ? '🟢 ईवीएम चालू' : '🔴 ईवीएम बंद'}
                        </button>
                    )}

                    {/* ONLY CANDIDATE/MANAGER SEES LEADERBOARD, NEVER SUPERADMIN */}
                    {!isSuperAdmin && (
                        <button
                            onClick={() => setShowLeaderboardModal(true)}
                            style={{
                                background: 'rgba(245, 158, 11, 0.2)',
                                border: '1px solid #F59E0B',
                                color: '#FCD34D',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <Award size={14} /> लीडरबोर्ड ({leaderboard?.totalVotes || 0})
                        </button>
                    )}

                    {isManagerOrCandidate && (
                        <button
                            onClick={() => setShowSetupModal(true)}
                            style={{
                                background: isSuperAdmin && saViewMode === 'MASTER' ? 'rgba(245, 158, 11, 0.25)' : 'rgba(59, 130, 246, 0.2)',
                                border: isSuperAdmin && saViewMode === 'MASTER' ? '1px solid #F59E0B' : '1px solid #3B82F6',
                                color: isSuperAdmin && saViewMode === 'MASTER' ? '#FCD34D' : '#93C5FD',
                                padding: '6px 12px',
                                borderRadius: '20px',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            <Settings2 size={14} /> {isSuperAdmin && saViewMode === 'MASTER' ? '👑 16-स्लॉट मास्टर सेटअप' : (config?.isSuperAdminEvmEnabled ? '👑 16-स्लॉट कस्टमाइजेबल ईवीएम सेटअप' : 'ईवीएम सेटअप')}
                        </button>
                    )}
                </div>
            </div>

            {/* EVM DISABLED WARNING BANNER */}
            {isManagerOrCandidate && !config?.isActive && (
                <div style={{ maxWidth: '540px', margin: '0 auto 14px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', borderRadius: '12px', padding: '10px 14px', textAlign: 'center', color: '#FCA5A5', fontSize: '13px', fontWeight: '800' }}>
                    ⚠️ <strong>ईवीएम अभी बंद (OFF) है:</strong> कार्यकर्ताओं के साइडबार से डेमो ऑप्शन छुपा दिया गया है और पब्लिक वोटिंग रोक दी गई है।
                </div>
            )}

            {/* MAIN EVM & VVPAT VIEW */}
            <div style={{ maxWidth: '540px', margin: '0 auto' }}>
                {stage === 'BALLOT' && config && (
                    <div>
                        <EvmBallotUnit
                            candidates={config.candidatesList || []}
                            targetNumber={config.candidateNumber}
                            assemblyName={config.assemblyName}
                            onVoteCast={handleVoteCast}
                        />

                        {/* BOTTOM ACTION BUTTONS */}
                        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                            <Link
                                href="/dashboard"
                                style={{
                                    flex: 1,
                                    padding: '14px',
                                    background: 'rgba(255, 255, 255, 0.1)',
                                    color: '#FFFFFF',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    borderRadius: '14px',
                                    fontWeight: '900',
                                    fontSize: '14px',
                                    textDecoration: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px'
                                }}
                            >
                                <Home size={18} />
                                🏠 होम पर जाएँ
                            </Link>

                            <button
                                onClick={handleWhatsAppShare}
                                style={{
                                    flex: 1.3,
                                    padding: '14px',
                                    background: '#25D366',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '14px',
                                    fontWeight: '900',
                                    fontSize: '14px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '6px',
                                    boxShadow: '0 8px 16px rgba(37, 211, 102, 0.3)'
                                }}
                            >
                                <Share2 size={18} />
                                📲 शेयर करें
                            </button>
                        </div>
                    </div>
                )}

                {stage === 'VVPAT' && votedCandidate && config && (
                    <VvpatSimulator
                        candidateNumber={votedCandidate.number}
                        candidateName={votedCandidate.name}
                        partyName={votedCandidate.party}
                        partySymbol={votedCandidate.symbol}
                        photoUrl={votedCandidate.photoUrl}
                        remainingVotes={999}
                        isTeamMember={true}
                        shareUrl={publicShareUrl}
                        onReset={() => setStage('BALLOT')}
                    />
                )}
            </div>

            {/* LEADERBOARD MODAL (CANDIDATE ONLY) */}
            {showLeaderboardModal && !isSuperAdmin && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
                    <div style={{ background: '#FFFFFF', color: '#0F172A', width: '100%', maxWidth: '520px', borderRadius: '20px', padding: '20px', maxHeight: '85vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Award size={22} color="#F59E0B" />
                                <h3 style={{ fontSize: '17px', fontWeight: '900', margin: 0 }}>
                                    कार्यकर्ता लीडरबोर्ड (वोट ट्रैकर)
                                </h3>
                            </div>
                            <button onClick={() => setShowLeaderboardModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>

                        {/* STATS OVERVIEW */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
                            <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
                                <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800' }}>कुल पब्लिक वोट</div>
                                <div style={{ fontSize: '24px', fontWeight: '950', color: '#0F172A' }}>{leaderboard?.totalVotes || 0}</div>
                            </div>
                            <div style={{ background: '#F0FDF4', padding: '12px', borderRadius: '12px', border: '1px solid #BBF7D0' }}>
                                <div style={{ fontSize: '11px', color: '#166534', fontWeight: '800' }}>पक्ष में वोट</div>
                                <div style={{ fontSize: '24px', fontWeight: '950', color: '#16A34A' }}>{leaderboard?.targetVotes || 0}</div>
                            </div>
                        </div>

                        {/* WORKER TABLE */}
                        <h4 style={{ fontSize: '13px', fontWeight: '900', color: '#475569', margin: '0 0 8px' }}>
                            कार्यकर्ताओं द्वारा डलवाए गए वोट:
                        </h4>
                        {(!leaderboard?.workerLeaderboard || leaderboard.workerLeaderboard.length === 0) ? (
                            <p style={{ textAlign: 'center', color: '#94A3B8', fontSize: '13px', padding: '20px' }}>
                                अभी तक किसी कार्यकर्ता की लिंक से वोट दर्ज नहीं हुआ है।
                            </p>
                        ) : (
                            <div style={{ border: '1px solid #E2E8F0', borderRadius: '12px', overflow: 'hidden' }}>
                                {leaderboard.workerLeaderboard.map((w: any, idx: number) => (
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

            {/* SETUP MODAL */}
            {showSetupModal && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
                    <div style={{ background: '#FFFFFF', color: '#0F172A', width: '100%', maxWidth: (isSuperAdmin && saViewMode === 'MASTER') || config?.isSuperAdminEvmEnabled ? '740px' : '480px', borderRadius: '20px', padding: '24px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Settings2 size={22} color="#2563EB" />
                                <h3 style={{ fontSize: '17px', fontWeight: '900', margin: 0 }}>
                                    {isSuperAdmin && saViewMode === 'MASTER'
                                        ? '👑 सुपर एडमिन: 1 से 16 स्लॉट मास्टर ईवीएम सेटअप'
                                        : (config?.isSuperAdminEvmEnabled
                                            ? '👑 सुपर एडमिन ईवीएम: 1 से 16 स्लॉट कस्टमाइजेबल सेटअप'
                                            : 'प्रत्याशी EVM व पार्टी सेटअप')}
                                </h3>
                            </div>
                            <button onClick={() => setShowSetupModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                        </div>

                        {/* 👑 16 SLOTS MASTER / CUSTOMIZABLE SETUP */}
                        {(isSuperAdmin && saViewMode === 'MASTER') || config?.isSuperAdminEvmEnabled ? (
                            <form onSubmit={handleSaveSetup}>
                                <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', padding: '10px 14px', borderRadius: '10px', fontSize: '12px', color: '#92400E', marginBottom: '14px', lineHeight: 1.4 }}>
                                    💡 <strong>16-स्लॉट कस्टमाइजेबल ईवीएम:</strong> इसमें आप सभी 16 स्लॉट में प्रत्याशियों के नाम, दल, फोटो और चुनाव चिन्ह भर सकते हैं। <strong>★ बटन दबाकर अपना मुख्य प्रत्याशी (Target Candidate) चुनें।</strong>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '55vh', overflowY: 'auto', paddingRight: '4px', marginBottom: '16px' }}>
                                    {masterSlots.map((slot, sIdx) => (
                                        <div key={slot.number} style={{ background: slot.isTarget ? '#ECFDF5' : (slot.name ? '#EFF6FF' : '#F8FAFC'), border: slot.isTarget ? '1.5px solid #22C55E' : (slot.name ? '1px solid #93C5FD' : '1px solid #E2E8F0'), borderRadius: '12px', padding: '8px 10px', display: 'grid', gridTemplateColumns: '32px 34px 1.1fr 0.9fr 85px 85px 24px', gap: '6px', alignItems: 'center' }}>
                                            <div style={{ fontSize: '13px', fontWeight: '900', color: slot.isTarget ? '#16A34A' : (slot.name ? '#1D4ED8' : '#64748B'), textAlign: 'center' }}>
                                                #{slot.number}
                                            </div>

                                            {/* TARGET CANDIDATE TOGGLE */}
                                            <div>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const updated = masterSlots.map((s, idx) => ({
                                                            ...s,
                                                            isTarget: idx === sIdx
                                                        }));
                                                        setMasterSlots(updated);
                                                        setSetupForm(prev => ({
                                                            ...prev,
                                                            candidateNumber: slot.number,
                                                            candidateName: slot.name || prev.candidateName,
                                                            partyName: slot.party || prev.partyName,
                                                            partySymbol: slot.symbol || prev.partySymbol
                                                        }));
                                                    }}
                                                    title={slot.isTarget ? 'मुख्य प्रत्याशी (चयनित)' : 'इसे मुख्य प्रत्याशी बनाएं'}
                                                    style={{
                                                        border: 'none',
                                                        background: slot.isTarget ? '#22C55E' : '#E2E8F0',
                                                        color: slot.isTarget ? 'white' : '#64748B',
                                                        borderRadius: '6px',
                                                        padding: '3px',
                                                        fontSize: '11px',
                                                        fontWeight: '900',
                                                        cursor: 'pointer',
                                                        width: '28px',
                                                        height: '24px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}
                                                >
                                                    {slot.isTarget ? '★' : '☆'}
                                                </button>
                                            </div>

                                            <div>
                                                <input
                                                    type="text"
                                                    value={slot.name}
                                                    onChange={(e) => {
                                                        const updated = [...masterSlots];
                                                        updated[sIdx].name = e.target.value;
                                                        setMasterSlots(updated);
                                                    }}
                                                    placeholder="प्रत्याशी का नाम"
                                                    style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '800' }}
                                                />
                                            </div>

                                            <div>
                                                <input
                                                    type="text"
                                                    value={slot.party}
                                                    onChange={(e) => {
                                                        const updated = [...masterSlots];
                                                        updated[sIdx].party = e.target.value;
                                                        setMasterSlots(updated);
                                                    }}
                                                    placeholder="पार्टी का नाम"
                                                    style={{ width: '100%', padding: '6px 8px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '700' }}
                                                />
                                            </div>

                                            {/* PHOTO UPLOAD */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <label style={{
                                                    padding: '5px 7px',
                                                    background: '#FFFFFF',
                                                    border: '1px solid #CBD5E1',
                                                    borderRadius: '6px',
                                                    fontSize: '10px',
                                                    fontWeight: '700',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '3px',
                                                    whiteSpace: 'nowrap'
                                                }}>
                                                    <Upload size={11} />
                                                    {uploadingPhotoSlot === slot.number ? '...' : (slot.photoUrl ? 'फोटो' : 'फोटो')}
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) => handlePhotoUpload(e, slot.number)}
                                                        style={{ display: 'none' }}
                                                    />
                                                </label>
                                                {slot.photoUrl && (
                                                    <img src={slot.photoUrl} alt="Photo" style={{ width: '22px', height: '22px', borderRadius: '3px', objectFit: 'cover', border: '1px solid #94A3B8' }} />
                                                )}
                                            </div>

                                            {/* LOGO UPLOAD */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <label style={{
                                                    padding: '5px 7px',
                                                    background: '#FFFFFF',
                                                    border: '1px solid #CBD5E1',
                                                    borderRadius: '6px',
                                                    fontSize: '10px',
                                                    fontWeight: '700',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '3px',
                                                    whiteSpace: 'nowrap'
                                                }}>
                                                    <Upload size={11} />
                                                    {uploadingSlot === slot.number ? '...' : (slot.symbol ? 'लोगो' : 'लोगो')}
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) => handleLogoUpload(e, slot.number)}
                                                        style={{ display: 'none' }}
                                                    />
                                                </label>

                                                {slot.symbol && (
                                                    slot.symbol.startsWith('http') || slot.symbol.startsWith('/') ? (
                                                        <img src={slot.symbol} alt="Logo" style={{ width: '22px', height: '22px', objectFit: 'contain' }} />
                                                    ) : (
                                                        <span style={{ fontSize: '16px' }}>{slot.symbol}</span>
                                                    )
                                                )}
                                            </div>

                                            {/* CLEAR BUTTON */}
                                            <div>
                                                {slot.name && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const updated = [...masterSlots];
                                                            updated[sIdx] = { number: slot.number, name: '', party: '', photoUrl: '', symbol: '', isTarget: false };
                                                            setMasterSlots(updated);
                                                        }}
                                                        style={{ border: 'none', background: 'none', color: '#EF4444', fontSize: '14px', cursor: 'pointer', padding: 0 }}
                                                    >
                                                        ✕
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '15px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(217, 119, 6, 0.3)' }}
                                >
                                    {saving ? 'सुरक्षित हो रहा है...' : (isSuperAdmin && saViewMode === 'MASTER' ? '💾 सुपर एडमिन मास्टर ईवीएम सुरक्षित करें' : '💾 16-स्लॉट ईवीएम कस्टमाइजेशन सुरक्षित करें')}
                                </button>
                            </form>
                        ) : (
                            /* 🗳️ CANDIDATE SINGLE-CANDIDATE SETUP (AUTO-SYNCED FROM DASHBOARD) */
                            <form onSubmit={handleSaveSetup}>
                                <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '12px 14px', borderRadius: '12px', fontSize: '12px', color: '#1E40AF', marginBottom: '16px', lineHeight: 1.5 }}>
                                    💡 <strong>ऑटो-सिंक प्रोफाइल:</strong> प्रत्याशी का नाम, पार्टी, फोटो और चुनाव चिन्ह आपके विधानसभा डैशबोर्ड से स्वतः लिंक हैं। आपको केवल EVM पर अपना <strong>क्रमांक संख्या (1-16)</strong> चुनना है।
                                </div>

                                {/* AUTO-SYNCED PROFILE PREVIEW CARD */}
                                <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '14px', padding: '14px', marginBottom: '18px' }}>
                                    <div style={{ fontSize: '11px', fontWeight: '900', color: '#64748B', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '0.5px' }}>
                                        डैशबोर्ड से लिंक प्रत्याशी विवरण (Auto-Synced):
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                            <div style={{ width: '48px', height: '48px', borderRadius: '8px', overflow: 'hidden', border: '1.5px solid #CBD5E1', background: '#E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                {config?.candidatesList?.find((c: any) => c.isTarget)?.photoUrl ? (
                                                    <img src={config.candidatesList.find((c: any) => c.isTarget).photoUrl} alt="Photo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                ) : (
                                                    <span style={{ fontSize: '20px' }}>👤</span>
                                                )}
                                            </div>
                                            <div>
                                                <div style={{ fontSize: '15px', fontWeight: '950', color: '#0F172A' }}>
                                                    {config?.candidateName || 'अखिलेश यादव'}
                                                </div>
                                                <div style={{ fontSize: '12px', fontWeight: '800', color: '#475569' }}>
                                                    {config?.partyName || 'समाजवादी पार्टी'}
                                                </div>
                                            </div>
                                        </div>

                                        {/* OFFICIAL PARTY LOGO */}
                                        <div style={{ width: '48px', height: '48px', borderRadius: '8px', border: '1.5px solid #CBD5E1', background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px' }}>
                                            {config?.partySymbol?.startsWith('/') || config?.partySymbol?.startsWith('http') ? (
                                                <img src={config.partySymbol} alt="Party Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                            ) : (
                                                <img src="/uploads/1769944379318_sp.png" alt="Party Logo" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '900', color: '#1E293B', marginBottom: '6px' }}>
                                        EVM पर प्रत्याशी का क्रमांक (Slot Number 1-16):
                                    </label>
                                    <select
                                        value={setupForm.candidateNumber}
                                        onChange={(e) => setSetupForm({ ...setupForm, candidateNumber: parseInt(e.target.value) })}
                                        style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #3B82F6', fontWeight: '900', fontSize: '14px', background: '#FFFFFF', color: '#1E40AF' }}
                                    >
                                        {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
                                            <option key={n} value={n}>क्रमांक #{n}</option>
                                        ))}
                                    </select>
                                </div>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    style={{
                                        width: '100%',
                                        padding: '14px',
                                        background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '12px',
                                        fontWeight: '900',
                                        fontSize: '15px',
                                        cursor: saving ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 4px 14px rgba(37, 99, 235, 0.3)'
                                    }}
                                >
                                    {saving ? 'सुरक्षित हो रहा है...' : '💾 ईवीएम क्रमांक सुरक्षित करें (Save Slot Number)'}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
