'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { getPublicVoiceAppeal } from '@/app/actions/voice-appeal';
import { Play, Pause, Volume2, VolumeX, Share2, Vote, CheckCircle, Calendar, AlertCircle, Sparkles } from 'lucide-react';

export default function ListenVoiceAppealPage() {
    const params = useParams();
    const idParam = params?.id as string;
    
    const [loading, setLoading] = useState(true);
    const [assembly, setAssembly] = useState<any>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [isMuted, setIsMuted] = useState(false);
    const [audioError, setAudioError] = useState(false);
    const [copied, setCopied] = useState(false);

    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (!idParam) return;
        const targetId = parseInt(idParam);
        if (isNaN(targetId)) {
            setLoading(false);
            return;
        }

        getPublicVoiceAppeal(targetId).then((res) => {
            if (res) setAssembly(res);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [idParam]);

    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) {
            audioRef.current.pause();
            setIsPlaying(false);
        } else {
            audioRef.current.play().then(() => {
                setIsPlaying(true);
                setAudioError(false);
            }).catch((err) => {
                console.error("Audio playback error:", err);
                setAudioError(true);
            });
        }
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
        }
    };

    const handleLoadedMetadata = () => {
        if (audioRef.current) {
            setDuration(audioRef.current.duration);
        }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const seekTime = parseFloat(e.target.value);
        if (audioRef.current) {
            audioRef.current.currentTime = seekTime;
            setCurrentTime(seekTime);
        }
    };

    const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
    };

    const formatTime = (secs: number) => {
        if (isNaN(secs)) return '0:00';
        const mins = Math.floor(secs / 60);
        const remSecs = Math.floor(secs % 60);
        return `${mins}:${remSecs < 10 ? '0' : ''}${remSecs}`;
    };

    const handleShare = () => {
        const url = typeof window !== 'undefined' ? window.location.href : '';
        const candidateName = assembly?.candidateName || 'प्रत्याशी';
        const partyName = assembly?.party || '';
        const text = `🎙️ *${candidateName} (${partyName})* का विशेष वॉयस संदेश एवं चुनावी अपील सुनने के लिए नीचे दिए गए लिंक पर क्लिक करें:\n👉 ${url}`;

        if (navigator.share) {
            navigator.share({
                title: `${candidateName} - विशेष संदेश`,
                text: text,
                url: url
            }).catch(() => {});
        } else {
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        }
    };

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', color: 'white', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '48px', height: '48px', border: '4px solid rgba(255,255,255,0.2)', borderTopColor: '#38BDF8', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 16px' }} />
                    <p style={{ fontSize: '15px', color: '#94A3B8' }}>संदेश लोड हो रहा है...</p>
                </div>
                <style jsx>{`
                    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                `}</style>
            </div>
        );
    }

    if (!assembly) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0F172A', color: 'white', padding: '20px', textAlign: 'center', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                <div style={{ maxWidth: '400px', background: 'rgba(255,255,255,0.05)', padding: '32px', borderRadius: '24px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <AlertCircle size={48} color="#F87171" style={{ margin: '0 auto 16px' }} />
                    <h2 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>संदेश उपलब्ध नहीं है</h2>
                    <p style={{ color: '#94A3B8', fontSize: '14px' }}>कृपया लिंक की जांच करें या अपने प्रत्याशी से संपर्क करें।</p>
                </div>
            </div>
        );
    }

    const themeColor = assembly.themeColor || '#2563EB';
    const candidateName = assembly.candidateName || 'आपके प्रत्याशी';
    const partyName = assembly.party || 'स्वतंत्र';
    const voiceUrl = assembly.candidateVoiceUrl;

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at top, #1E293B 0%, #0F172A 100%)',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 16px',
            fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
            {/* Hidden native audio element */}
            {voiceUrl && (
                <audio
                    ref={audioRef}
                    src={voiceUrl}
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={handleEnded}
                    preload="metadata"
                />
            )}

            <div style={{
                width: '100%',
                maxWidth: '440px',
                background: 'rgba(30, 41, 59, 0.85)',
                backdropFilter: 'blur(20px)',
                borderRadius: '32px',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                padding: '32px 24px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}>
                {/* Decorative glow */}
                <div style={{
                    position: 'absolute',
                    top: '-60px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '200px',
                    height: '200px',
                    background: `radial-gradient(circle, ${themeColor} 0%, transparent 70%)`,
                    opacity: 0.35,
                    filter: 'blur(30px)',
                    pointerEvents: 'none'
                }} />

                {/* Assembly Badge */}
                <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'rgba(255,255,255,0.08)',
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: '700',
                    color: '#94A3B8',
                    border: '1px solid rgba(255,255,255,0.08)',
                    marginBottom: '20px'
                }}>
                    <span>🏛️ विधानसभा:</span>
                    <span style={{ color: '#F8FAFC' }}>{assembly.name} ({assembly.number})</span>
                </div>

                {/* Candidate Photo */}
                <div style={{ position: 'relative', width: '130px', height: '130px', margin: '0 auto 20px' }}>
                    <div style={{
                        position: 'absolute',
                        inset: '-6px',
                        borderRadius: '50%',
                        background: `linear-gradient(135deg, ${themeColor}, #F59E0B)`,
                        opacity: isPlaying ? 1 : 0.6,
                        animation: isPlaying ? 'pulseRing 2s infinite' : 'none'
                    }} />
                    <div style={{
                        position: 'relative',
                        width: '100%',
                        height: '100%',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background: '#334155',
                        border: '4px solid #0F172A'
                    }}>
                        {assembly.candidateImageUrl ? (
                            <img
                                src={assembly.candidateImageUrl}
                                alt={candidateName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                        ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '48px' }}>
                                👤
                            </div>
                        )}
                    </div>

                    {/* Party Logo / Symbol Mini badge */}
                    {assembly.logoUrl && (
                        <div style={{
                            position: 'absolute',
                            bottom: '0',
                            right: '0',
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            background: 'white',
                            border: '3px solid #0F172A',
                            overflow: 'hidden',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <img src={assembly.logoUrl} alt={partyName} style={{ width: '80%', height: '80%', objectFit: 'contain' }} />
                        </div>
                    )}
                </div>

                {/* Candidate Name & Title */}
                <h1 style={{ fontSize: '24px', fontWeight: '900', color: '#F8FAFC', margin: '0 0 6px', letterSpacing: '-0.5px' }}>
                    {candidateName}
                </h1>
                
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '24px' }}>
                    <span style={{ fontSize: '13px', fontWeight: '700', color: '#38BDF8' }}>
                        {partyName}
                    </span>
                    {assembly.symbolName && (
                        <span style={{ fontSize: '12px', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '6px', color: '#FEF08A', fontWeight: '700' }}>
                            चिन्ह: {assembly.symbolName}
                        </span>
                    )}
                </div>

                {/* Audio Player Card */}
                <div style={{
                    background: 'rgba(15, 23, 42, 0.65)',
                    borderRadius: '24px',
                    padding: '20px',
                    border: '1px solid rgba(255,255,255,0.08)',
                    marginBottom: '24px'
                }}>
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#E2E8F0', marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                        <Sparkles size={16} color="#F59E0B" />
                        <span>{assembly.voiceMessageTitle || 'प्रत्याशी का विशेष संदेश'}</span>
                    </div>

                    {voiceUrl ? (
                        <>
                            {/* Big Play / Pause Circular Button */}
                            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', margin: '14px 0' }}>
                                <button
                                    onClick={togglePlay}
                                    style={{
                                        width: '74px',
                                        height: '74px',
                                        borderRadius: '50%',
                                        background: `linear-gradient(135deg, ${themeColor} 0%, #0284C7 100%)`,
                                        border: 'none',
                                        color: 'white',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        boxShadow: isPlaying ? `0 0 30px ${themeColor}` : '0 10px 25px rgba(0,0,0,0.4)',
                                        transition: 'all 0.2s transform',
                                        transform: isPlaying ? 'scale(1.05)' : 'scale(1)'
                                    }}
                                >
                                    {isPlaying ? <Pause size={32} /> : <Play size={32} style={{ marginLeft: '4px' }} />}
                                </button>
                            </div>

                            {/* Timeline Slider */}
                            <div style={{ margin: '14px 0 6px' }}>
                                <input
                                    type="range"
                                    min="0"
                                    max={duration || 100}
                                    value={currentTime}
                                    onChange={handleSeek}
                                    style={{
                                        width: '100%',
                                        height: '6px',
                                        borderRadius: '4px',
                                        accentColor: '#38BDF8',
                                        cursor: 'pointer'
                                    }}
                                />
                            </div>

                            {/* Timestamps */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#94A3B8', fontWeight: '700' }}>
                                <span>{formatTime(currentTime)}</span>
                                <span>{formatTime(duration)}</span>
                            </div>
                        </>
                    ) : (
                        <div style={{ padding: '20px 10px', color: '#94A3B8', fontSize: '13px' }}>
                            <p>ऑडियो संदेश शीघ्र ही उपलब्ध कराया जाएगा।</p>
                        </div>
                    )}

                    {audioError && (
                        <div style={{ color: '#F87171', fontSize: '11px', marginTop: '10px', fontWeight: '700' }}>
                            ⚠️ ऑडियो चलाने में समस्या हुई। कृपया पुनः प्रयास करें।
                        </div>
                    )}
                </div>

                {/* Appeal Note & Date */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.04)',
                    borderRadius: '16px',
                    padding: '14px',
                    marginBottom: '20px',
                    border: '1px dashed rgba(255,255,255,0.15)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '13px', fontWeight: '800', color: '#FEF08A', marginBottom: '4px' }}>
                        <Vote size={16} />
                        <span>मतदान की अपील</span>
                    </div>
                    <p style={{ fontSize: '12px', color: '#CBD5E1', margin: 0, lineHeight: '1.5' }}>
                        लोकतंत्र के महापर्व में अपना बहुमूल्य वोट देकर अपने क्षेत्र के विकास में सहभागी बनें।
                    </p>
                </div>

                {/* WhatsApp Share Button */}
                <button
                    onClick={handleShare}
                    style={{
                        width: '100%',
                        background: '#25D366',
                        color: 'white',
                        border: 'none',
                        padding: '14px 20px',
                        borderRadius: '16px',
                        fontSize: '15px',
                        fontWeight: '900',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 15px rgba(37, 211, 102, 0.35)',
                        transition: 'all 0.2s'
                    }}
                >
                    <Share2 size={18} />
                    <span>व्हाट्सऐप पर दोस्तों को भेजें</span>
                </button>

                {/* Footer Brand */}
                <div style={{ marginTop: '20px', fontSize: '10px', color: '#64748B', fontWeight: '700', letterSpacing: '0.5px' }}>
                    POWERED BY VOTERACTION • ई-प्रचार एवं डिजिटल वोटर कनेक्ट
                </div>
            </div>

            <style jsx>{`
                @keyframes pulseRing {
                    0% { transform: scale(1); opacity: 0.6; }
                    50% { transform: scale(1.08); opacity: 0.2; }
                    100% { transform: scale(1); opacity: 0.6; }
                }
            `}</style>
        </div>
    );
}
