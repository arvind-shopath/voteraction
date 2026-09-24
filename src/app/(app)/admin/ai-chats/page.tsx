'use client';

import React, { useState, useEffect } from 'react';
import { getAdminAiSessions, getAdminSessionMessages, sendAdminInterventionMessage, getSystemGeminiKeys, saveSystemGeminiKeys, testGeminiKeyAction } from '@/app/actions/ai-helper';
import { Bot, User, Shield, Send, RefreshCw, MessageSquare, Search, ArrowLeft, Loader2, Clock, Sparkles, Key, CheckCircle, AlertCircle, X, Plus, Save } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminAiChatsPage() {
    const [sessions, setSessions] = useState<any[]>([]);
    const [selectedSession, setSelectedSession] = useState<any>(null);
    const [loadingSessions, setLoadingSessions] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [sendingReply, setSendingReply] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    // API Keys Modal State
    const [keysModalOpen, setKeysModalOpen] = useState(false);
    const [apiKeysInput, setApiKeysInput] = useState('');
    const [activeKeys, setActiveKeys] = useState<string[]>([]);
    const [savingKeys, setSavingKeys] = useState(false);
    const [testResult, setTestResult] = useState<any>(null);
    const [testingKey, setTestingKey] = useState<string | null>(null);

    const router = useRouter();

    useEffect(() => {
        fetchSessions();
        loadApiKeys();
    }, []);

    const loadApiKeys = async () => {
        try {
            const res = await getSystemGeminiKeys();
            if (res.success) {
                setActiveKeys(res.keys || []);
                setApiKeysInput((res.keys || []).join('\n'));
            }
        } catch (e) {
            console.error('Failed to load API keys:', e);
        }
    };

    const fetchSessions = async () => {
        setLoadingSessions(true);
        try {
            const res = await getAdminAiSessions();
            if (res.success && res.sessions) {
                setSessions(res.sessions);
            }
        } catch (e) {
            console.error('Failed to load admin AI sessions:', e);
        } finally {
            setLoadingSessions(false);
        }
    };

    const handleSelectSession = async (sessionItem: any) => {
        setLoadingMessages(true);
        setSelectedSession({ ...sessionItem, messages: [] });
        try {
            const res = await getAdminSessionMessages(sessionItem.id);
            if (res.success && res.session) {
                setSelectedSession(res.session);
            }
        } catch (e) {
            console.error('Failed to load session messages:', e);
        } finally {
            setLoadingMessages(false);
        }
    };

    const handleSendAdminReply = async () => {
        if (!selectedSession || !replyText.trim() || sendingReply) return;
        const text = replyText.trim();
        setReplyText('');
        setSendingReply(true);

        try {
            const res = await sendAdminInterventionMessage(selectedSession.id, text);
            if (res.success && res.message) {
                setSelectedSession((prev: any) => ({
                    ...prev,
                    messages: [...(prev?.messages || []), res.message]
                }));
                fetchSessions();
            } else {
                alert(res.error || 'उत्तर भेजने में त्रुटि हुई');
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setSendingReply(false);
        }
    };

    const filteredSessions = sessions.filter((s) => {
        const name = s.user?.name || '';
        const mobile = s.user?.mobile || '';
        const title = s.title || '';
        const term = searchTerm.toLowerCase();
        return name.toLowerCase().includes(term) || mobile.includes(term) || title.toLowerCase().includes(term);
    });

    const handleSaveKeys = async () => {
        setSavingKeys(true);
        try {
            const res = await saveSystemGeminiKeys(apiKeysInput);
            if (res.success) {
                alert(`✅ ${res.count} एपीआई कीज सफलतापूर्वक सुरक्षित हो गईं!`);
                await loadApiKeys();
                setKeysModalOpen(false);
            } else {
                alert('एरर: ' + res.error);
            }
        } catch (e: any) {
            alert('एरर: ' + e.message);
        } finally {
            setSavingKeys(false);
        }
    };

    const handleTestKey = async (key: string) => {
        setTestingKey(key);
        setTestResult(null);
        try {
            const res = await testGeminiKeyAction(key);
            setTestResult({ key, ...res });
        } catch (e: any) {
            setTestResult({ key, valid: false, error: e.message });
        } finally {
            setTestingKey(null);
        }
    };

    return (
        <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '24px 16px', minHeight: '85vh' }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '16px', background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', boxShadow: '0 8px 16px -4px rgba(37,99,235,0.4)' }}>
                        <Bot size={28} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '24px', fontWeight: '900', color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            एआई चैट मॉनिटरिंग व इंटरवेंशन
                            <span style={{ fontSize: '11px', background: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A', padding: '3px 8px', borderRadius: '8px', fontWeight: '800' }}>
                                सुपर एडमिन
                            </span>
                        </h1>
                        <p style={{ color: '#64748B', fontSize: '13px', margin: '2px 0 0', fontWeight: '600' }}>
                            सभी प्रत्याशियों व कार्यकर्ताओं द्वारा एआई से पूछे गए सवाल देखें और सीधे हस्तक्षेप (Intervene) करें।
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                        onClick={() => setKeysModalOpen(true)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 16px',
                            borderRadius: '12px',
                            background: '#EFF6FF',
                            border: '1.5px solid #BFDBFE',
                            color: '#2563EB',
                            fontWeight: '800',
                            fontSize: '13px',
                            cursor: 'pointer'
                        }}
                    >
                        <Key size={14} /> एपीआई कीज ({activeKeys.length})
                    </button>

                    <button
                        onClick={fetchSessions}
                        disabled={loadingSessions}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 16px',
                            borderRadius: '12px',
                            background: 'white',
                            border: '1px solid #CBD5E1',
                            color: '#475569',
                            fontWeight: '700',
                            fontSize: '13px',
                            cursor: 'pointer'
                        }}
                    >
                        <RefreshCw size={14} className={loadingSessions ? 'animate-spin' : ''} /> रिफ्रेश करें
                    </button>
                </div>
            </div>

            {/* Main Chat Layout: List & Active Chat Pane */}
            <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: '20px', background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '24px', border: '1.5px solid rgba(255, 255, 255, 0.9)', boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)', minHeight: '650px', overflow: 'hidden' }}>
                
                {/* Left: User Sessions List */}
                <div style={{ borderRight: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', background: '#F8FAFC' }}>
                    {/* Search bar */}
                    <div style={{ padding: '16px', borderBottom: '1px solid #E2E8F0', background: 'rgba(255, 255, 255, 0.95)' }}>
                        <div style={{ position: 'relative' }}>
                            <Search size={16} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '12px' }} />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="यूजर या टॉपिक खोजें..."
                                style={{
                                    width: '100%',
                                    padding: '10px 12px 10px 36px',
                                    borderRadius: '12px',
                                    border: '1px solid #CBD5E1',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    outline: 'none',
                                    background: '#F8FAFC'
                                }}
                            />
                        </div>
                    </div>

                    {/* Sessions Items */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
                        {loadingSessions && (
                            <div style={{ textAlign: 'center', padding: '40px 0', color: '#94A3B8' }}>
                                <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                                <p style={{ fontSize: '13px', fontWeight: '700' }}>चैट लिस्ट लोड हो रही है...</p>
                            </div>
                        )}

                        {!loadingSessions && filteredSessions.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#94A3B8' }}>
                                <MessageSquare size={32} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                                <p style={{ fontSize: '13px', fontWeight: '700' }}>कोई चैट सत्र नहीं मिला</p>
                            </div>
                        )}

                        {filteredSessions.map((s) => {
                            const isSelected = selectedSession?.id === s.id;
                            return (
                                <div
                                    key={s.id}
                                    onClick={() => handleSelectSession(s)}
                                    style={{
                                        padding: '14px',
                                        borderRadius: '16px',
                                        background: isSelected ? '#EFF6FF' : 'white',
                                        border: isSelected ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                                        marginBottom: '8px',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#DBEAFE', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '12px' }}>
                                                {s.user?.name ? s.user.name[0] : 'U'}
                                            </div>
                                            <div style={{ fontWeight: '800', fontSize: '13px', color: '#1E293B' }}>
                                                {s.user?.name || 'यूजर'}
                                            </div>
                                        </div>
                                        <span style={{ fontSize: '10px', background: '#F1F5F9', color: '#64748B', padding: '2px 6px', borderRadius: '6px', fontWeight: '700' }}>
                                            {s.user?.role || 'WORKER'}
                                        </span>
                                    </div>

                                    <div style={{ fontSize: '12px', color: '#475569', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '4px' }}>
                                        💬 {s.title}
                                    </div>

                                    {s.lastMessage && (
                                        <div style={{ fontSize: '11px', color: '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {s.lastMessage.content}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Right: Active Chat Conversation View & Intervention */}
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'rgba(255, 255, 255, 0.95)' }}>
                    {selectedSession ? (
                        <>
                            {/* Active Chat Header */}
                            <div style={{ padding: '16px 24px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#FAFAFA' }}>
                                <div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <h3 style={{ fontSize: '16px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                            {selectedSession.user?.name || 'यूजर बातचीत'}
                                        </h3>
                                        <span style={{ fontSize: '11px', background: '#DBEAFE', color: '#1E40AF', padding: '2px 8px', borderRadius: '8px', fontWeight: '800' }}>
                                            {selectedSession.user?.role}
                                        </span>
                                        {selectedSession.user?.mobile && (
                                            <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '700' }}>
                                                📞 {selectedSession.user.mobile}
                                            </span>
                                        )}
                                    </div>
                                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600', marginTop: '2px' }}>
                                        विषय: {selectedSession.title}
                                    </div>
                                </div>

                                <span style={{ fontSize: '11px', background: '#ECFDF5', color: '#059669', border: '1px solid #A7F3D0', padding: '4px 10px', borderRadius: '10px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                    <Shield size={12} /> लाइव इंटरवेंशन सक्रिय
                                </span>
                            </div>

                            {/* Chat Messages Log */}
                            <div style={{ flex: 1, padding: '20px', overflowY: 'auto', background: '#F8FAFC', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {loadingMessages && (
                                    <div style={{ textAlign: 'center', padding: '40px 0', color: '#94A3B8' }}>
                                        <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                                        <p style={{ fontSize: '13px', fontWeight: '700' }}>बातचीत लोड हो रही है...</p>
                                    </div>
                                )}

                                {!loadingMessages && (selectedSession.messages || []).map((m: any) => {
                                    const isUser = m.senderRole === 'user';
                                    const isSuperAdmin = m.senderRole === 'superadmin';

                                    return (
                                        <div
                                            key={m.id}
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: isUser ? 'flex-start' : (isSuperAdmin ? 'flex-end' : 'flex-start'),
                                                maxWidth: '85%',
                                                alignSelf: isUser ? 'flex-start' : (isSuperAdmin ? 'flex-end' : 'flex-start')
                                            }}
                                        >
                                            <div style={{ fontSize: '11px', fontWeight: '800', color: isUser ? '#2563EB' : (isSuperAdmin ? '#D97706' : '#475569'), marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                {isUser && <User size={12} />}
                                                {isSuperAdmin && <Shield size={12} />}
                                                {!isUser && !isSuperAdmin && <Bot size={12} />}
                                                {m.senderName || (isUser ? 'यूजर' : (isSuperAdmin ? 'सुपर एडमिन' : 'एआई हेल्पर'))}
                                            </div>

                                            <div style={{
                                                padding: '12px 16px',
                                                borderRadius: isSuperAdmin ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                                                background: isSuperAdmin ? '#FEF3C7' : (isUser ? '#EFF6FF' : 'white'),
                                                color: '#1E293B',
                                                border: isSuperAdmin ? '1.5px solid #F59E0B' : (isUser ? '1px solid #BFDBFE' : '1px solid #E2E8F0'),
                                                fontSize: '13px',
                                                lineHeight: '1.6',
                                                fontWeight: '600',
                                                whiteSpace: 'pre-line',
                                                boxShadow: '0 2px 4px rgba(0,0,0,0.03)'
                                            }}>
                                                {m.content}
                                            </div>

                                            <span style={{ fontSize: '10px', color: '#94A3B8', marginTop: '3px' }}>
                                                {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Super Admin Reply Bar */}
                            <div style={{ padding: '16px 20px', borderTop: '1px solid #E2E8F0', background: 'white', display: 'flex', gap: '10px', alignItems: 'center' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#D97706', fontSize: '12px', fontWeight: '800', flexShrink: 0 }}>
                                    <Shield size={16} /> एडमिन उत्तर:
                                </div>
                                <input
                                    type="text"
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleSendAdminReply(); }}
                                    placeholder="यूजर को सुपर एडमिन के रूप में उत्तर भेजें..."
                                    disabled={sendingReply}
                                    style={{
                                        flex: 1,
                                        padding: '12px 16px',
                                        borderRadius: '12px',
                                        border: '1.5px solid #CBD5E1',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        outline: 'none',
                                        background: '#F8FAFC'
                                    }}
                                />
                                <button
                                    onClick={handleSendAdminReply}
                                    disabled={sendingReply || !replyText.trim()}
                                    style={{
                                        padding: '12px 20px',
                                        borderRadius: '12px',
                                        background: replyText.trim() ? '#D97706' : '#E2E8F0',
                                        color: replyText.trim() ? 'white' : '#94A3B8',
                                        border: 'none',
                                        fontWeight: '800',
                                        fontSize: '13px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        cursor: replyText.trim() ? 'pointer' : 'default',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    {sendingReply ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                                    भेजें
                                </button>
                            </div>
                        </>
                    ) : (
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#94A3B8', padding: '40px' }}>
                            <Bot size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
                            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                कोई चैट चयनित नहीं है
                            </h3>
                            <p style={{ fontSize: '13px', margin: 0, fontWeight: '600' }}>
                                बाईं सूची में से किसी यूजर की बातचीत पर क्लिक करके देखें।
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* 🔑 API Keys Management Modal */}
            {keysModalOpen && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 100005,
                    background: 'rgba(15, 23, 42, 0.7)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '16px'
                }}>
                    <div style={{
                        background: 'white',
                        width: '600px',
                        maxWidth: '100%',
                        borderRadius: '24px',
                        padding: '24px',
                        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
                        maxHeight: '90vh',
                        overflowY: 'auto'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <Key size={22} />
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                        गूगल जेमिनी एपीआई कीज प्रबंधन
                                    </h3>
                                    <p style={{ fontSize: '12px', color: '#64748B', margin: 0, fontWeight: '600' }}>
                                        ऑटो-रोटेशन और लोड बैलेंसिंग के लिए सभी API Keys यहाँ प्रबंधित करें।
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setKeysModalOpen(false)}
                                style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: '4px' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Textarea for keys */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                                एपीआई कीज (प्रत्येक लाइन में एक Key लिखें):
                            </label>
                            <textarea
                                value={apiKeysInput}
                                onChange={(e) => setApiKeysInput(e.target.value)}
                                rows={6}
                                placeholder="AQ.Ab8RN6...&#10;AIzaSy..."
                                style={{
                                    width: '100%',
                                    padding: '12px 14px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #CBD5E1',
                                    fontSize: '12px',
                                    fontFamily: 'monospace',
                                    fontWeight: '600',
                                    outline: 'none',
                                    background: '#F8FAFC'
                                }}
                            />
                            <p style={{ fontSize: '11px', color: '#64748B', margin: '4px 0 0', fontWeight: '600' }}>
                                💡 सिस्टम इन सभी Keys को स्वचालित रूप से राउंड-रॉबिन तरीके से रोटेट करेगा ताकि कभी कोई रुकावट न आए।
                            </p>
                        </div>

                        {/* Active Keys List & Test Tool */}
                        {activeKeys.length > 0 && (
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', color: '#64748B', marginBottom: '8px' }}>
                                    सक्रिय कीज ({activeKeys.length}) व सत्यापन:
                                </label>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {activeKeys.map((k, idx) => (
                                        <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                                            <span style={{ fontSize: '12px', fontFamily: 'monospace', color: '#334155', fontWeight: '700' }}>
                                                #{idx + 1}: {k.substring(0, 14)}...{k.substring(k.length - 6)}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleTestKey(k)}
                                                disabled={testingKey === k}
                                                style={{
                                                    padding: '4px 10px',
                                                    borderRadius: '8px',
                                                    border: '1px solid #CBD5E1',
                                                    background: 'white',
                                                    fontSize: '11px',
                                                    fontWeight: '700',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                {testingKey === k ? <Loader2 size={12} className="animate-spin" /> : 'सत्यापित करें'}
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                {testResult && (
                                    <div style={{ marginTop: '10px', padding: '10px 14px', borderRadius: '10px', background: testResult.valid ? '#ECFDF5' : '#FEF2F2', border: testResult.valid ? '1px solid #A7F3D0' : '1px solid #FECACA', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', fontWeight: '700', color: testResult.valid ? '#059669' : '#DC2626' }}>
                                        {testResult.valid ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                                        {testResult.valid ? `सफलता! की सक्रिय है (मॉडल: ${testResult.model})` : `त्रुटि: ${testResult.error || 'अमान्य की'}`}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Modal Footer Buttons */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                            <button
                                type="button"
                                onClick={() => setKeysModalOpen(false)}
                                style={{ padding: '10px 18px', borderRadius: '10px', border: '1px solid #CBD5E1', background: 'white', fontWeight: '700', fontSize: '13px', cursor: 'pointer' }}
                            >
                                रद्द करें
                            </button>
                            <button
                                type="button"
                                onClick={handleSaveKeys}
                                disabled={savingKeys}
                                style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: '#2563EB', color: 'white', fontWeight: '800', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                {savingKeys ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                कीज सुरक्षित करें
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
