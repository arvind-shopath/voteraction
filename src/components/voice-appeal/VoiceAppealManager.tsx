'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getVoiceAppealSettings, saveVoiceAppealSettings } from '@/app/actions/voice-appeal';
import { Mic, Square, Play, Pause, Upload, Check, Save, RefreshCw, AlertCircle, Share2, Sparkles, Volume2, FileAudio, ExternalLink } from 'lucide-react';
import { generateWhatsAppVoterSlipText, getWhatsAppShareUrl } from '@/lib/whatsapp-slip';

interface VoiceAppealManagerProps {
    assemblyId: number;
    isSuperAdmin?: boolean;
}

export default function VoiceAppealManager({ assemblyId, isSuperAdmin }: VoiceAppealManagerProps) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState<any>(null);

    // Form states
    const [title, setTitle] = useState('प्रत्याशी का विशेष संदेश');
    const [symbolName, setSymbolName] = useState('');
    const [templateText, setTemplateText] = useState('');
    const [voiceUrl, setVoiceUrl] = useState<string | null>(null);

    // Recording states
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
    const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
    const [isUploadingAudio, setIsUploadingAudio] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);

    // Audio preview playback
    const [isPlayingPreview, setIsPlayingPreview] = useState(false);
    const previewAudioRef = useRef<HTMLAudioElement | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const timerIntervalRef = useRef<any>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        if (!assemblyId) return;
        setLoading(true);
        getVoiceAppealSettings(assemblyId).then((res) => {
            if (res) {
                setSettings(res);
                setTitle(res.voiceMessageTitle || 'प्रत्याशी का विशेष संदेश');
                setSymbolName(res.symbolName || '');
                setTemplateText(res.whatsappTemplateText || '');
                setVoiceUrl(res.candidateVoiceUrl || null);
            }
            setLoading(false);
        }).catch(() => setLoading(false));
    }, [assemblyId]);

    // MediaRecorder logic
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioChunksRef.current = [];
            
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                setRecordedBlob(audioBlob);
                const localUrl = URL.createObjectURL(audioBlob);
                setRecordedAudioUrl(localUrl);
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);

            timerIntervalRef.current = setInterval(() => {
                setRecordingTime(prev => prev + 1);
            }, 1000);
        } catch (err: any) {
            console.error("Mic access error:", err);
            alert("माइक का एक्सेस नहीं मिला। कृपया ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        }
    };

    const handleUploadRecordedAudio = async () => {
        if (!recordedBlob) return;
        setIsUploadingAudio(true);
        try {
            const formData = new FormData();
            formData.append("file", recordedBlob, `recording-${Date.now()}.webm`);
            formData.append("assemblyId", String(assemblyId));

            const res = await fetch("/api/voice-appeal/upload", {
                method: "POST",
                body: formData
            });
            const data = await res.json();
            if (data.success && data.url) {
                setVoiceUrl(data.url);
                setRecordedBlob(null);
                setRecordedAudioUrl(null);
                setUploadSuccess(true);
                setTimeout(() => setUploadSuccess(false), 3000);
            } else {
                alert(data.error || "अपलोड विफल रहा");
            }
        } catch (error: any) {
            alert(error.message || "ऑडियो अपलोड में त्रुटि");
        } finally {
            setIsUploadingAudio(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploadingAudio(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("assemblyId", String(assemblyId));

            const res = await fetch("/api/voice-appeal/upload", {
                method: "POST",
                body: formData
            });
            const data = await res.json();
            if (data.success && data.url) {
                setVoiceUrl(data.url);
                setUploadSuccess(true);
                setTimeout(() => setUploadSuccess(false), 3000);
            } else {
                alert(data.error || "फाइल अपलोड विफल रहा");
            }
        } catch (error: any) {
            alert(error.message || "फाइल अपलोड में त्रुटि");
        } finally {
            setIsUploadingAudio(false);
        }
    };

    const handleSaveSettings = async () => {
        setSaving(true);
        try {
            const res = await saveVoiceAppealSettings({
                assemblyId,
                candidateVoiceUrl: voiceUrl,
                voiceMessageTitle: title,
                whatsappTemplateText: templateText,
                symbolName: symbolName,
            });

            if (res.success) {
                alert("वॉयस संदेश व व्हाट्सऐप पर्ची सेटिंग्स सफलतापूर्वक सुरक्षित कर दी गईं!");
            } else {
                alert(res.error || "सुरक्षित करने में त्रुटि");
            }
        } catch (error: any) {
            alert(error.message);
        } finally {
            setSaving(false);
        }
    };

    const togglePreviewAudio = () => {
        if (!previewAudioRef.current) return;
        if (isPlayingPreview) {
            previewAudioRef.current.pause();
            setIsPlayingPreview(false);
        } else {
            previewAudioRef.current.play().then(() => setIsPlayingPreview(true)).catch(() => {});
        }
    };

    const formatTimer = (s: number) => {
        const mins = Math.floor(s / 60);
        const secs = s % 60;
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    };

    // Sample preview text
    const sampleVoterSlip = generateWhatsAppVoterSlipText({
        voterName: 'राजेश कुमार',
        serialNo: 142,
        boothNumber: 15,
        boothName: 'प्राथमिक विद्यालय, कमरा नं 1',
        candidateName: settings?.candidateName || 'प्रत्याशी',
        partyName: settings?.party || 'निर्दलीय',
        symbolName: symbolName || 'चुनाव चिह्न',
        candidateVoiceUrl: voiceUrl,
        assemblyId: assemblyId,
        customTemplate: templateText
    });

    if (loading) {
        return (
            <div style={{ background: 'white', padding: '32px', borderRadius: '24px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                <RefreshCw className="animate-spin" size={24} style={{ margin: '0 auto 12px', color: '#0D9488' }} />
                <p style={{ color: '#64748B', fontSize: '14px', fontWeight: '700' }}>वॉयस अपील सेटिंग्स लोड हो रही हैं...</p>
            </div>
        );
    }

    const publicListenUrl = typeof window !== 'undefined' ? `${window.location.origin}/listen/${assemblyId}` : `https://voteraction.thefreelance.in/listen/${assemblyId}`;

    return (
        <div style={{ background: 'white', borderRadius: '24px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
            {/* Audio element for preview */}
            {(recordedAudioUrl || voiceUrl) && (
                <audio
                    ref={previewAudioRef}
                    src={recordedAudioUrl || voiceUrl || ''}
                    onEnded={() => setIsPlayingPreview(false)}
                />
            )}

            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Mic size={24} />
                    </div>
                    <div>
                        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: '#0F172A' }}>
                            🎙️ प्रत्याशी वॉयस संदेश व 1-क्लिक व्हाट्सऐप पर्ची
                        </h3>
                        <p style={{ margin: 0, fontSize: '13px', color: '#64748B', fontWeight: '600' }}>
                            कार्यकर्ता 1-क्लिक में मतदाता को उसकी वोटर पर्ची + आपका वॉयस संदेश व्हाट्सऐप पर भेज सकेंगे।
                        </p>
                    </div>
                </div>

                <button
                    onClick={handleSaveSettings}
                    disabled={saving}
                    style={{
                        background: '#0D9488',
                        color: 'white',
                        border: 'none',
                        padding: '10px 20px',
                        borderRadius: '12px',
                        fontWeight: '800',
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 4px 12px rgba(13,148,136,0.3)'
                    }}
                >
                    {saving ? <RefreshCw className="animate-spin" size={16} /> : <Save size={16} />}
                    <span>सेटिंग्स सुरक्षित करें</span>
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
                {/* 1. Voice Recording & Upload Card */}
                <div style={{ background: '#F8FAFC', borderRadius: '20px', border: '1px solid #E2E8F0', padding: '20px' }}>
                    <h4 style={{ margin: '0 0 16px', fontSize: '14px', fontWeight: '800', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>1. प्रत्याशी का वॉयस संदेश (Voice Message)</span>
                    </h4>

                    {/* Active URL Status */}
                    {voiceUrl ? (
                        <div style={{ background: '#F0FDF4', border: '1.5px solid #86EFAC', borderRadius: '14px', padding: '14px', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span style={{ fontSize: '12px', fontWeight: '800', color: '#166534', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Check size={16} /> सक्रिय वॉयस संदेश अपलोड है
                                </span>
                                <a
                                    href={publicListenUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{ fontSize: '11px', color: '#0284C7', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '3px', textDecoration: 'none' }}
                                >
                                    <span>वेब प्लेयर खोलें</span>
                                    <ExternalLink size={12} />
                                </a>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <button
                                    onClick={togglePreviewAudio}
                                    style={{
                                        background: isPlayingPreview ? '#DC2626' : '#16A34A',
                                        color: 'white',
                                        border: 'none',
                                        padding: '6px 14px',
                                        borderRadius: '8px',
                                        fontSize: '12px',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    {isPlayingPreview ? <Pause size={14} /> : <Play size={14} />}
                                    <span>{isPlayingPreview ? 'रोकें' : 'सुनें (Play)'}</span>
                                </button>
                                <span style={{ fontSize: '11px', color: '#64748B', wordBreak: 'break-all' }}>
                                    {voiceUrl}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div style={{ background: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: '14px', padding: '12px', marginBottom: '16px', fontSize: '12px', color: '#92400E', fontWeight: '700' }}>
                            ⚠️ अभी कोई वॉयस संदेश अपलोड नहीं है। नीचे माइक से रिकॉर्ड करें या MP3 फाइल चुनें।
                        </div>
                    )}

                    {/* Microphone Recorder Box */}
                    <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '16px', marginBottom: '16px', textAlign: 'center' }}>
                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', marginBottom: '12px' }}>
                            विकल्प A: माइक से 30-45 सेकंड का ऑडियो रिकॉर्ड करें
                        </div>

                        {!isRecording && !recordedBlob && (
                            <button
                                onClick={startRecording}
                                style={{
                                    background: '#EF4444',
                                    color: 'white',
                                    border: 'none',
                                    padding: '12px 24px',
                                    borderRadius: '50px',
                                    fontSize: '13px',
                                    fontWeight: '800',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: '0 4px 12px rgba(239,68,68,0.3)'
                                }}
                            >
                                <Mic size={18} />
                                <span>🔴 रिकॉर्डिंग शुरू करें</span>
                            </button>
                        )}

                        {isRecording && (
                            <div>
                                <div style={{ fontSize: '24px', fontWeight: '900', color: '#EF4444', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#EF4444', animation: 'blink 1s infinite' }} />
                                    <span>{formatTimer(recordingTime)}</span>
                                </div>
                                <button
                                    onClick={stopRecording}
                                    style={{
                                        background: '#0F172A',
                                        color: 'white',
                                        border: 'none',
                                        padding: '10px 20px',
                                        borderRadius: '12px',
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}
                                >
                                    <Square size={16} />
                                    <span>रिकॉर्डिंग रोकें (Stop)</span>
                                </button>
                            </div>
                        )}

                        {recordedBlob && (
                            <div style={{ marginTop: '8px' }}>
                                <div style={{ fontSize: '12px', color: '#16A34A', fontWeight: '800', marginBottom: '10px' }}>
                                    ✅ रिकॉर्डिंग तैयार है ({formatTimer(recordingTime)})
                                </div>
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                    <button
                                        onClick={togglePreviewAudio}
                                        style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', color: '#334155', padding: '8px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    >
                                        {isPlayingPreview ? <Pause size={14} /> : <Play size={14} />}
                                        <span>प्रीव्यू सुनें</span>
                                    </button>
                                    <button
                                        onClick={handleUploadRecordedAudio}
                                        disabled={isUploadingAudio}
                                        style={{ background: '#16A34A', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                    >
                                        {isUploadingAudio ? <RefreshCw className="animate-spin" size={14} /> : <Upload size={14} />}
                                        <span>सर्वर पर सेव करें</span>
                                    </button>
                                    <button
                                        onClick={() => { setRecordedBlob(null); setRecordedAudioUrl(null); }}
                                        style={{ background: '#FEE2E2', color: '#DC2626', border: 'none', padding: '8px 12px', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer' }}
                                    >
                                        रद्द करें
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* File Upload Option */}
                    <div style={{ background: 'white', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '16px' }}>
                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B', marginBottom: '8px' }}>
                            विकल्प B: तैयार MP3 / M4A / WAV ऑडियो फाइल अपलोड करें
                        </div>
                        <label style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '10px',
                            background: '#F8FAFC',
                            border: '1.5px dashed #CBD5E1',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#0284C7'
                        }}>
                            <FileAudio size={18} />
                            <span>{isUploadingAudio ? 'अपलोड हो रहा है...' : '📁 ऑडियो फाइल चुनें (MP3/M4A)'}</span>
                            <input type="file" accept="audio/*" onChange={handleFileUpload} style={{ display: 'none' }} disabled={isUploadingAudio} />
                        </label>
                    </div>

                    {/* Title and Symbol fields */}
                    <div style={{ marginTop: '16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div>
                            <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', display: 'block', marginBottom: '4px' }}>
                                संदेश का शीर्षक (TITLE)
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                                placeholder="प्रत्याशी का विशेष संदेश"
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748B', display: 'block', marginBottom: '4px' }}>
                                चुनाव चिन्ह (SYMBOL NAME)
                            </label>
                            <input
                                type="text"
                                value={symbolName}
                                onChange={(e) => setSymbolName(e.target.value)}
                                style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px', fontWeight: '700' }}
                                placeholder="उदा. साइकिल / कमल / हाथी / पंजा"
                            />
                        </div>
                    </div>
                </div>

                {/* 2. WhatsApp Message Template & Live Preview */}
                <div style={{ background: '#F8FAFC', borderRadius: '20px', border: '1px solid #E2E8F0', padding: '20px' }}>
                    <h4 style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: '800', color: '#334155', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>2. व्हाट्सऐप वोटर पर्ची टेम्पलेट व लाइव प्रीव्यू</span>
                    </h4>

                    {/* Placeholders helper pills */}
                    <div style={{ marginBottom: '10px' }}>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: '800', marginBottom: '4px' }}>
                            ऑटो-प्लेसहोल्डर (मैसेज में अपने आप भरेंगे):
                        </div>
                        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                            {['{voter_name}', '{serial_no}', '{part_no}', '{polling_station_name}', '{candidate_name}', '{party_name}', '{symbol_name}', '{candidate_voice_url}'].map(tag => (
                                <span
                                    key={tag}
                                    onClick={() => setTemplateText(prev => `${prev} ${tag}`)}
                                    style={{ background: '#E2E8F0', padding: '2px 6px', borderRadius: '6px', fontSize: '10px', fontWeight: '800', color: '#475569', cursor: 'pointer' }}
                                    title="क्लिक करके टेम्पलेट में जोड़ें"
                                >
                                    + {tag}
                                </span>
                            ))}
                        </div>
                    </div>

                    {/* Custom Template Textarea (Optional) */}
                    <div style={{ marginBottom: '16px' }}>
                        <textarea
                            rows={4}
                            value={templateText}
                            onChange={(e) => setTemplateText(e.target.value)}
                            placeholder="डिफ़ॉल्ट स्टैंडर्ड वोटर पर्ची टेम्पलेट उपयोग करने के लिए इसे खाली छोड़ें या अपना कस्टम संदेश लिखें..."
                            style={{ width: '100%', padding: '10px 12px', borderRadius: '12px', border: '1px solid #CBD5E1', fontSize: '12px', lineHeight: '1.5', fontFamily: 'monospace' }}
                        />
                    </div>

                    {/* WhatsApp Live Preview Simulation */}
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <Sparkles size={13} color="#16A34A" />
                            <span>व्हाट्सऐप में मतदाता को ऐसा संदेश दिखेगा (Live Preview):</span>
                        </div>
                        
                        <div style={{
                            background: '#ECE5DD',
                            backgroundImage: 'radial-gradient(#CBD5E1 1px, transparent 1px)',
                            backgroundSize: '12px 12px',
                            padding: '14px',
                            borderRadius: '16px',
                            border: '1px solid #CBD5E1',
                            maxHeight: '260px',
                            overflowY: 'auto'
                        }}>
                            <div style={{
                                background: '#DCF8C6',
                                borderRadius: '12px 12px 0 12px',
                                padding: '12px',
                                fontSize: '12px',
                                color: '#111827',
                                lineHeight: '1.5',
                                whiteSpace: 'pre-line',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.15)',
                                border: '1px solid #C4E8A8'
                            }}>
                                {sampleVoterSlip}
                            </div>
                        </div>
                    </div>

                    {/* Test Share on WhatsApp button */}
                    <div style={{ marginTop: '14px' }}>
                        <button
                            type="button"
                            onClick={() => {
                                const url = getWhatsAppShareUrl(null, sampleVoterSlip);
                                window.open(url, '_blank');
                            }}
                            style={{
                                width: '100%',
                                background: '#25D366',
                                color: 'white',
                                border: 'none',
                                padding: '10px',
                                borderRadius: '12px',
                                fontSize: '13px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                                boxShadow: '0 2px 8px rgba(37,211,102,0.3)'
                            }}
                        >
                            <Share2 size={15} />
                            <span>खुद के व्हाट्सऐप पर टेस्ट पर्ची भेजें (Test)</span>
                        </button>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes blink {
                    0% { opacity: 1; }
                    50% { opacity: 0.3; }
                    100% { opacity: 1; }
                }
            `}</style>
        </div>
    );
}
