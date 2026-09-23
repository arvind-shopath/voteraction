'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getEvmConfig, getSuperAdminMasterEvm, recordDemoVote, checkVoteEligibility, DummyCandidate } from '@/app/actions/evm';
import { EvmBallotUnit } from '@/components/evm/EvmBallotUnit';
import { VvpatSimulator } from '@/components/evm/VvpatSimulator';
import { Vote, Share2, Home, Sparkles } from 'lucide-react';

function EvmPublicVoteContent() {
    const searchParams = useSearchParams();
    const assemblyIdParam = searchParams.get('c') || '14';
    const referrerIdParam = searchParams.get('ref') || null;

    const [loading, setLoading] = useState(true);
    const [config, setConfig] = useState<any>(null);
    const [voterFp, setVoterFp] = useState<string>('');
    const [eligibility, setEligibility] = useState<{ canVote: boolean; remainingVotes: number; totalVoted: number; isTeamMember?: boolean }>({
        canVote: true,
        remainingVotes: 2,
        totalVoted: 0,
        isTeamMember: false
    });

    const [stage, setStage] = useState<'BALLOT' | 'VVPAT'>('BALLOT');
    const [votedCandidate, setVotedCandidate] = useState<any>(null);

    const modeParam = searchParams.get('mode');
    const isMaster = modeParam === 'master' || assemblyIdParam === '0';

    // Initialize Device Fingerprint
    useEffect(() => {
        let fp = localStorage.getItem('evm_voter_device_id');
        if (!fp) {
            fp = 'DEV_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
            localStorage.setItem('evm_voter_device_id', fp);
        }
        setVoterFp(fp);
    }, []);

    // Load Config and Eligibility
    useEffect(() => {
        if (!voterFp) return;

        const load = async () => {
            setLoading(true);
            try {
                if (isMaster) {
                    const masterRes = await getSuperAdminMasterEvm();
                    if (masterRes.success) {
                        setConfig({
                            id: 0,
                            assemblyId: 0,
                            assemblyName: 'सुपर एडमिन मास्टर ईवीएम',
                            candidateNumber: 0,
                            candidateName: 'मास्टर डेमो',
                            partyName: 'डेमो',
                            partySymbol: '🗳️',
                            candidatesList: masterRes.candidatesList,
                            isActive: masterRes.isActive
                        });
                    }
                    setEligibility({ canVote: true, remainingVotes: 999, totalVoted: 0, isTeamMember: true });
                } else {
                    const assmId = parseInt(assemblyIdParam) || 14;
                    const [cfgRes, eligRes] = await Promise.all([
                        getEvmConfig(assmId),
                        checkVoteEligibility(voterFp, assmId)
                    ]);

                    if (cfgRes.success && cfgRes.config) {
                        setConfig(cfgRes.config);
                    }
                    setEligibility(eligRes);
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [assemblyIdParam, modeParam, isMaster, voterFp]);

    const handleVoteCast = async (candidateNumber: number) => {
        if (!config || (!eligibility.canVote && !eligibility.isTeamMember)) return;

        const candidatesList: DummyCandidate[] = config.candidatesList || [];
        const cand = candidatesList.find(c => c.number === candidateNumber) || {
            number: candidateNumber,
            name: config.candidateName,
            party: config.partyName,
            symbol: config.partySymbol || '🚲'
        };

        setVotedCandidate(cand);
        setStage('VVPAT');

        // Record in Database
        try {
            const res = await recordDemoVote({
                assemblyId: config.assemblyId,
                votedCandidateNumber: candidateNumber,
                referrerUserId: referrerIdParam ? parseInt(referrerIdParam) : null,
                voterIdentifier: voterFp
            });

            if (res.success) {
                setEligibility(prev => ({
                    ...prev,
                    canVote: res.remainingVotes > 0,
                    remainingVotes: res.remainingVotes,
                    totalVoted: 2 - res.remainingVotes
                }));
            }
        } catch (e) {
            console.error('Vote record error:', e);
        }
    };

    if (loading) {
        return (
            <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', color: 'white', fontFamily: 'system-ui' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '44px', height: '44px', border: '4px solid #3B82F6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 14px' }} />
                    <p style={{ fontWeight: '800', fontSize: '15px' }}>EVM डेमो मशीन लोड हो रही है...</p>
                </div>
            </div>
        );
    }

    if (config && !config.isActive && !eligibility.isTeamMember) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(ellipse at top, #1E293B 0%, #0F172A 100%)', color: 'white', padding: '20px', textAlign: 'center', fontFamily: 'system-ui' }}>
                <div style={{ background: '#1E293B', borderRadius: '24px', padding: '36px 24px', maxWidth: '420px', border: '1px solid #334155', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
                    <div style={{ fontSize: '48px', marginBottom: '14px' }}>🔒</div>
                    <h2 style={{ fontSize: '20px', fontWeight: '900', color: '#F87171', marginBottom: '8px' }}>
                        ईवीएम डेमो सत्र अभी बंद है
                    </h2>
                    <p style={{ fontSize: '14px', color: '#94A3B8', lineHeight: 1.5, marginBottom: '24px' }}>
                        यह डेमो मतदान सत्र प्रत्याशी / चुनाव प्रबंधन द्वारा वर्तमान में बंद किया गया है।
                    </p>
                    <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '12px 24px', background: '#2563EB', color: 'white', borderRadius: '12px', fontWeight: '800', textDecoration: 'none' }}>
                        <Home size={16} /> मुख्य पेज पर जाएँ
                    </Link>
                </div>
            </div>
        );
    }

    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

    const handleWhatsAppShare = () => {
        const symbolText = (config?.partySymbol && !config.partySymbol.startsWith('/') && !config.partySymbol.startsWith('http'))
            ? `*${config.partySymbol}* `
            : '';
        const text = `🗳️ *EVM डेमो मतदान अभ्यास*\n\nनमस्ते! आगामी चुनाव में *${config?.candidateName || 'प्रत्याशी'}* (${config?.partyName || 'पार्टी'}) को क्रमांक *#${config?.candidateNumber || 2}* पर ${symbolText}बटन दबाकर विजयी बनाएं।\n\n👉 इस लिंक पर क्लिक करके अभी EVM पर वोट देने का अभ्यास करें:\n${shareUrl}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(ellipse at top, #1E293B 0%, #0F172A 100%)',
            color: 'white',
            padding: '12px 10px 50px',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            {/* FULL SCREEN FOCUSED EVM */}
            <div style={{ maxWidth: '540px', margin: '0 auto' }}>
                {stage === 'BALLOT' && config && (
                    <div>
                        <EvmBallotUnit
                            candidates={config.candidatesList || []}
                            targetNumber={config.candidateNumber}
                            assemblyName={config.assemblyName}
                            onVoteCast={handleVoteCast}
                            disabled={!eligibility.canVote && !eligibility.isTeamMember}
                            disabledMessage="🔒 आपकी 2 बार की डेमो मतदान सीमा पूर्ण हो चुकी है। धन्यवाद!"
                        />

                        {/* BOTTOM ACTION BUTTONS (VISIBLE AFTER SCROLL) */}
                        <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                            <Link
                                href="/"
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
                        remainingVotes={eligibility.remainingVotes}
                        isTeamMember={eligibility.isTeamMember}
                        shareUrl={shareUrl}
                        onComplete={() => { }}
                    />
                )}
            </div>
        </div>
    );
}

export default function EvmPublicVotePage() {
    return (
        <Suspense fallback={<div style={{ minHeight: '100vh', background: '#0F172A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>EVM लोड हो रहा है...</div>}>
            <EvmPublicVoteContent />
        </Suspense>
    );
}
