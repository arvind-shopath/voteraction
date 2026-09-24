'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Bot, X, Send, Trash2, Sparkles, User, Shield, Loader2, MessageSquare, ChevronDown, Ticket, Image as ImageIcon, UploadCloud, CheckCircle2, AlertTriangle, Paperclip, Plus, Phone, Mail, MapPin } from 'lucide-react';
import { getAiChatHistory, sendAiHelperMessage, clearAiChatHistory } from '@/app/actions/ai-helper';
import { getUserActiveTicket, raiseSupportTicket } from '@/app/actions/tickets';
import { isDemoUser, isDemoAssembly } from '@/lib/demo-utils';
import { submitLead } from '@/app/actions/lead';

interface AiMessage {
    id: string;
    senderRole: string; // 'user', 'assistant', 'superadmin'
    senderName?: string;
    content: string;
    createdAt: string;
}

export default function AiHelperWidget({ currentUser }: { currentUser?: any }) {
    const isDemo = Boolean(
        isDemoUser(currentUser) ||
        isDemoAssembly(currentUser?.assemblyId) ||
        currentUser?.isDemoUser ||
        (currentUser?.mobile && /^000000000[0-9]$/.test(currentUser.mobile)) ||
        (typeof window !== 'undefined' && (
            localStorage.getItem('va_active_assembly_number') === '999' ||
            localStorage.getItem('va_active_assembly_id') === '32' ||
            localStorage.getItem('va_is_demo') === 'true'
        ))
    );

    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<AiMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const [historyLoaded, setHistoryLoaded] = useState(false);
    const [hasUnread, setHasUnread] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // Demo Lead Gatekeeper state
    const [isLeadCaptured, setIsLeadCaptured] = useState(false);
    const [leadName, setLeadName] = useState('');
    const [leadAssembly, setLeadAssembly] = useState('');
    const [leadPhone, setLeadPhone] = useState('');
    const [leadEmail, setLeadEmail] = useState('');
    const [leadSubmitting, setLeadSubmitting] = useState(false);
    const [leadError, setLeadError] = useState<string | null>(null);

    // Demo 1-Question Limit tracking
    const [demoQuestionsAsked, setDemoQuestionsAsked] = useState<number>(0);
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const check = () => {
            setIsModalOpen(document.body.classList.contains('has-modal-open'));
        };
        check();
        const observer = new MutationObserver(check);
        observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            if (!isDemo) {
                setIsLeadCaptured(true);
            } else {
                const stored = localStorage.getItem('voteraction_demo_lead') || sessionStorage.getItem('voteraction_demo_lead');
                if (stored) {
                    try {
                        const parsed = JSON.parse(stored);
                        // ALL 4 fields are strictly mandatory
                        if (parsed?.name && parsed?.phone && parsed?.assembly && parsed?.email) {
                            setIsLeadCaptured(true);
                            setLeadName(parsed.name);
                            setLeadPhone(parsed.phone);
                            setLeadAssembly(parsed.assembly);
                            setLeadEmail(parsed.email);

                            const asked = Number(localStorage.getItem(`va_demo_ai_q_count_${parsed.phone}`) || 0);
                            setDemoQuestionsAsked(asked);
                        } else {
                            setIsLeadCaptured(false);
                        }
                    } catch {
                        setIsLeadCaptured(false);
                    }
                } else {
                    setIsLeadCaptured(false);
                }
            }
        }
    }, [isDemo]);

    // Active Ticket state
    const [activeTicket, setActiveTicket] = useState<any>(null);

    // Ticket Modal state
    const [showTicketModal, setShowTicketModal] = useState(false);
    const [ticketCategory, setTicketCategory] = useState('तकनीकी समस्या');
    const [ticketSubject, setTicketSubject] = useState('');
    const [ticketDescription, setTicketDescription] = useState('');
    const [ticketScreenshots, setTicketScreenshots] = useState<string[]>([]);
    const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
    const [ticketSubmitSuccess, setTicketSubmitSuccess] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Quick starter chips based on role
    const quickPrompts = React.useMemo(() => {
        const role = currentUser?.role || 'WORKER';
        const base = ['🎫 समस्या है? टिकट दर्ज करें'];
        if (role === 'CANDIDATE' || role === 'SUPERADMIN') {
            return [
                ...base,
                'डैशबोर्ड के आंकड़े कैसे समझें?',
                'बूथ की स्थिति कैसे देखें?',
                'वॉर रूम से अलर्ट कैसे भेजें?',
                'टीम को टास्क कैसे दें?'
            ];
        } else if (role === 'ADMIN' || role === 'BOOTH_MANAGER') {
            return [
                ...base,
                'पन्ना प्रमुख कैसे जोड़ें?',
                'मतदाता सूची कैसे खोजें?',
                'पोल डे पर वोटिंग कैसे मार्क करें?',
                'घर-घर जनसंपर्क कैसे दर्ज करें?'
            ];
        } else {
            return [
                ...base,
                'मुझे क्या करना है?',
                'मेरे पन्ने के वोटर कहाँ दिखेंगे?',
                'समर्थक वोटर कैसे मार्क करें?'
            ];
        }
    }, [currentUser?.role]);

    // Load chat history & check active ticket when widget is opened
    useEffect(() => {
        if (isOpen) {
            fetchHistory();
            fetchActiveTicket();
            const interval = setInterval(() => {
                fetchHistory();
                fetchActiveTicket();
            }, 6000);
            return () => clearInterval(interval);
        }
    }, [isOpen]);

    const fetchHistory = async () => {
        try {
            const res = await getAiChatHistory();
            if (res.success && res.messages) {
                setMessages(res.messages);
                setHistoryLoaded(true);
            }
        } catch (e) {
            console.error('Failed to fetch AI history:', e);
        }
    };

    const fetchActiveTicket = async () => {
        try {
            const res = await getUserActiveTicket();
            if (res.success && res.ticket) {
                setActiveTicket(res.ticket);
            } else {
                setActiveTicket(null);
            }
        } catch (e) {
            console.error('Failed to fetch active ticket:', e);
        }
    };

    useEffect(() => {
        if (isOpen && !showTicketModal) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            inputRef.current?.focus();
        }
    }, [messages, isOpen, showTicketModal]);

    const handleSend = async (customText?: string) => {
        const textToSend = (customText || inputText).trim();
        if (!textToSend || loading) return;

        // If user explicitly clicks the ticket quick prompt
        if (textToSend.includes('टिकट दर्ज करें')) {
            setInputText('');
            setTicketSubject('एप्प में समस्या');
            setTicketDescription('');
            setShowTicketModal(true);
            return;
        }

        // If Demo and already asked 1 question: STRICTLY BLOCK!
        if (isDemo && demoQuestionsAsked >= 1) {
            setInputText('');
            setMessages(prev => [
                ...prev,
                {
                    id: 'limit-' + Date.now(),
                    senderRole: 'assistant',
                    senderName: 'एआई हेल्पर',
                    content: '🔒 **डेमो सीमा समाप्त:** डेमो अकाउंट में एआई हेल्पर केवल 1 सवाल का उत्तर देने की अनुमति देता है।\n\nकृपया अपनी विधानसभा के लिए असीमित 24x7 एआई चुनावी रणनीति, बूथ-वार वोटर डेटा विश्लेषण और संपूर्ण सॉफ्टवेयर एक्सेस पाने के लिए पहले सब्सक्रिप्शन लीजिए।\n\n📞 एडमिन कॉल/व्हाट्सएप्प: +91 9723338321',
                    createdAt: new Date().toISOString()
                }
            ]);
            return;
        }

        setInputText('');
        setLoading(true);

        // Optimistic UI for user query
        const tempUserMsg: AiMessage = {
            id: 'temp-' + Date.now(),
            senderRole: 'user',
            senderName: currentUser?.name || 'आप',
            content: textToSend,
            createdAt: new Date().toISOString()
        };
        setMessages(prev => [...prev, tempUserMsg]);

        try {
            const res = await sendAiHelperMessage(textToSend);
            if (res.success && res.aiMessage) {
                if (isDemo) {
                    const nextQ = demoQuestionsAsked + 1;
                    setDemoQuestionsAsked(nextQ);
                    const phoneKey = leadPhone || currentUser?.mobile || 'guest';
                    try {
                        localStorage.setItem(`va_demo_ai_q_count_${phoneKey}`, String(nextQ));
                    } catch {}
                }
                setMessages(prev => {
                    const withoutTemp = prev.filter(m => m.id !== tempUserMsg.id);
                    return [...withoutTemp, res.userMessage, res.aiMessage];
                });
            } else {
                setMessages(prev => [
                    ...prev,
                    {
                        id: 'err-' + Date.now(),
                        senderRole: 'assistant',
                        senderName: 'एआई हेल्पर',
                        content: res.error || 'उत्तर प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।',
                        createdAt: new Date().toISOString()
                    }
                ]);
            }
        } catch (err: any) {
            setMessages(prev => [
                ...prev,
                {
                    id: 'err-' + Date.now(),
                    senderRole: 'assistant',
                    senderName: 'एआई हेल्पर',
                    content: 'सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।',
                    createdAt: new Date().toISOString()
                }
            ]);
        } finally {
            setLoading(false);
        }
    };

    const handleClear = async () => {
        if (confirm('क्या आप चैट हिस्ट्री मिटाना चाहते हैं?')) {
            await clearAiChatHistory();
            setMessages([]);
        }
    };

    // Handle Screenshot Upload (NEVER sent to AI, only for ticket)
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        for (let i = 0; i < Math.min(files.length, 3); i++) {
            const file = files[i];
            if (!file.type.startsWith('image/')) continue;
            const reader = new FileReader();
            reader.onload = (uploadEvent) => {
                const base64 = uploadEvent.target?.result as string;
                if (base64) {
                    setTicketScreenshots(prev => [...prev, base64]);
                }
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleRemoveScreenshot = (index: number) => {
        setTicketScreenshots(prev => prev.filter((_, i) => i !== index));
    };

    // Submit Ticket to Server (Direct Server Action with media)
    const handleSubmitTicket = async () => {
        if (!ticketSubject.trim() || !ticketDescription.trim() || isSubmittingTicket) return;
        setIsSubmittingTicket(true);
        try {
            const res = await raiseSupportTicket({
                subject: ticketSubject.trim(),
                description: ticketDescription.trim(),
                category: ticketCategory,
                screenshots: ticketScreenshots,
                deviceInfo: typeof navigator !== 'undefined' ? `${navigator.userAgent} (${window.innerWidth}x${window.innerHeight})` : undefined
            });

            if (res.success) {
                setTicketSubmitSuccess(res.ticketNumber || 'TKT');
                fetchActiveTicket();

                // Add confirmation message to chat
                const confirmationMsg: AiMessage = {
                    id: 'ticket-' + Date.now(),
                    senderRole: 'assistant',
                    senderName: 'सपोर्ट डेस्क',
                    content: `✅ आपका सपोर्ट टिकट #${res.ticketNumber} दर्ज कर लिया गया है!\nविषय: ${ticketSubject.trim()}\n\nहमारी तकनीकी टीम इसकी समीक्षा करके जल्द ही समाधान करेगी। जैसे ही टिकट क्लोज होगा, आपको स्क्रीन पर समाधान का नोटिफिकेशन मिल जाएगा।`,
                    createdAt: new Date().toISOString()
                };
                setMessages(prev => [...prev, confirmationMsg]);

                setTimeout(() => {
                    setShowTicketModal(false);
                    setTicketSubject('');
                    setTicketDescription('');
                    setTicketScreenshots([]);
                    setTicketSubmitSuccess(null);
                }, 1500);
            } else {
                alert(res.error || 'टिकट दर्ज करने में त्रुटि');
            }
        } catch (e: any) {
            alert(e.message || 'त्रुटि हुई');
        } finally {
            setIsSubmittingTicket(false);
        }
    };

    const handleLeadSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLeadError(null);

        const name = leadName.trim();
        const assembly = leadAssembly.trim();
        const phone = leadPhone.trim().replace(/[^0-9]/g, '');
        const email = leadEmail.trim().toLowerCase();

        if (!name) {
            setLeadError('कृपया अपना पूरा नाम दर्ज करें।');
            return;
        }
        if (!assembly) {
            setLeadError('कृपया अपनी विधानसभा का नाम व राज्य दर्ज करें।');
            return;
        }
        if (phone.length !== 10) {
            setLeadError('मोबाइल नंबर ठीक 10 अंकों का होना चाहिए।');
            return;
        }
        if (!/^[6-9]/.test(phone)) {
            setLeadError('कृपया 6, 7, 8 या 9 से शुरू होने वाला मान्य भारतीय मोबाइल नंबर दर्ज करें।');
            return;
        }
        if (/^(\d)\1{9}$/.test(phone)) {
            setLeadError('कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें (एक ही अंक दोहराया नहीं जा सकता)।');
            return;
        }
        const fakePhones = ['0123456789', '1234567890', '9876543210', '0987654321', '1122334455', '1212121212'];
        if (fakePhones.includes(phone)) {
            setLeadError('कृपया अपना वास्तविक और सक्रिय मोबाइल नंबर दर्ज करें।');
            return;
        }
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(email)) {
            setLeadError('कृपया एक वैध ईमेल पता दर्ज करें (उदा. rahul@gmail.com)।');
            return;
        }
        const fakeEmails = ['test@test.com', 'a@b.com', 'abc@gmail.com', 'xyz@gmail.com', 'none@none.com', 'admin@admin.com'];
        if (fakeEmails.includes(email)) {
            setLeadError('कृपया अपना वास्तविक ईमेल पता दर्ज करें।');
            return;
        }

        setLeadSubmitting(true);
        try {
            const res = await submitLead({
                name,
                phone,
                assembly,
                email,
                role: 'DEMO_VISITOR',
                message: 'डेमो एआई हेल्पर से कैप्चर किया गया विवरण'
            });

            if (!res.success) {
                setLeadError(res.error || 'विवरण सबमिट नहीं हो सका। कृपया पुनः प्रयास करें।');
                setLeadSubmitting(false);
                return;
            }

            const leadObj = JSON.stringify({ name, phone, assembly, email });
            localStorage.setItem('voteraction_demo_lead', leadObj);
            sessionStorage.setItem('voteraction_demo_lead', leadObj);
            setIsLeadCaptured(true);
            setLeadName(name);
            setLeadPhone(phone);
            setLeadAssembly(assembly);
            setLeadEmail(email);

            const asked = Number(localStorage.getItem(`va_demo_ai_q_count_${phone}`) || 0);
            setDemoQuestionsAsked(asked);

            // Add greeting with 1-question policy
            setMessages(prev => [
                ...prev,
                {
                    id: 'demo-welcome-' + Date.now(),
                    senderRole: 'assistant',
                    senderName: 'एआई हेल्पर',
                    content: `नमस्ते ${name} जी! 🙏 आपका विवरण दर्ज हो गया है।\n\n📌 **डेमो नियम:** डेमो खाते में आप अपनी विधानसभा (${assembly}) या वोटरएक्शन के फीचर्स से संबंधित केवल 1 सवाल पूछ सकते हैं।\n\nकृपया अपना सवाल नीचे लिखकर पूछें:`,
                    createdAt: new Date().toISOString()
                }
            ]);
        } catch (err: any) {
            setLeadError('सर्वर से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।');
        } finally {
            setLeadSubmitting(false);
        }
    };

    if (isModalOpen && !isOpen) return null;

    return (
        <div className="ai-helper-widget" data-floating-action="true" style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999 }}>
            {/* Floating Open Button */}
            {!isOpen && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {/* Label Pill */}
                    <span style={{
                        background: 'linear-gradient(155deg, #FFFFFF 0%, #EFF6FF 100%)',
                        color: '#1D4ED8',
                        padding: '6px 12px',
                        borderRadius: '14px',
                        fontSize: '12px',
                        fontWeight: '950',
                        letterSpacing: '0.3px',
                        border: '1.5px solid #BFDBFE',
                        boxShadow: '0 6px 16px rgba(37, 99, 235, 0.18), inset 0 1px 1px #FFFFFF',
                        whiteSpace: 'nowrap',
                        pointerEvents: 'none'
                    }}>
                        एआई
                    </span>

                    <button
                        onClick={() => setIsOpen(true)}
                        style={{
                            width: '58px',
                            height: '58px',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle at 35% 30%, #60A5FA 0%, #2563EB 55%, #1D4ED8 100%)',
                            color: 'white',
                            border: '1px solid rgba(255, 255, 255, 0.35)',
                            boxShadow: '0 14px 30px -4px rgba(37, 99, 235, 0.55), 0 4px 10px rgba(0, 0, 0, 0.12), inset 0 3px 4px rgba(255, 255, 255, 0.65), inset 0 -3px 6px rgba(30, 58, 138, 0.8)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                            position: 'relative'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.08)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
                        title="एआई हेल्पर से पूछें"
                    >
                        <Bot size={28} style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.3))' }} />
                        {activeTicket ? (
                            <span style={{
                                position: 'absolute',
                                top: '-2px',
                                right: '-2px',
                                width: '15px',
                                height: '15px',
                                borderRadius: '50%',
                                background: activeTicket.status === 'Resolved' ? '#10B981' : '#F59E0B',
                                border: '2px solid white',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.3)'
                            }} />
                        ) : (
                            <span style={{
                                position: 'absolute',
                                top: '-2px',
                                right: '-2px',
                                width: '14px',
                                height: '14px',
                                borderRadius: '50%',
                                background: '#10B981',
                                border: '2px solid white',
                                boxShadow: '0 2px 6px rgba(16,185,129,0.5)'
                            }} />
                        )}
                    </button>
                </div>
            )}

            {/* Chat Modal */}
            {isOpen && (
                <div style={{
                    width: '380px',
                    maxWidth: 'calc(100vw - 32px)',
                    height: '560px',
                    maxHeight: 'calc(100vh - 100px)',
                    background: '#FFFFFF',
                    borderRadius: '24px',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0,0,0,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    animation: 'slideUpModal 0.25s ease-out',
                    position: 'relative'
                }}>
                    {/* Header */}
                    <div style={{
                        padding: '16px 20px',
                        background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '12px',
                                background: 'rgba(255,255,255,0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifySelf: 'center'
                            }}>
                                <Bot size={22} color="white" style={{ margin: 'auto' }} />
                            </div>
                            <div>
                                <div style={{ fontSize: '15px', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    एआई हेल्पर
                                    <span style={{ width: '8px', height: '8px', borderRadius: '4px', background: '#10B981' }}></span>
                                </div>
                                <div style={{ fontSize: '11px', opacity: 0.85, fontWeight: '600' }}>
                                    स्मार्ट सपोर्ट एवं गाइड
                                </div>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                                onClick={() => setShowTicketModal(true)}
                                style={{
                                    background: 'rgba(255,255,255,0.2)',
                                    border: 'none',
                                    color: 'white',
                                    cursor: 'pointer',
                                    padding: '5px 10px',
                                    borderRadius: '8px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                                title="सपोर्ट टिकट दर्ज करें"
                            >
                                <Ticket size={13} />
                                <span>टिकट</span>
                            </button>
                            {messages.length > 0 && (
                                <button
                                    onClick={handleClear}
                                    style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.8)', cursor: 'pointer', padding: '6px', borderRadius: '8px' }}
                                    title="चैट साफ़ करें"
                                >
                                    <Trash2 size={16} />
                                </button>
                            )}
                            <button
                                onClick={() => setIsOpen(false)}
                                style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white', cursor: 'pointer', padding: '6px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </div>

                    {isDemo && !isLeadCaptured ? (
                        <div style={{
                            flex: 1,
                            padding: '16px',
                            overflowY: 'auto',
                            background: '#F8FAFC',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center'
                        }}>
                            <div style={{
                                background: 'white',
                                borderRadius: '18px',
                                padding: '18px 16px',
                                border: '1.5px solid #E2E8F0',
                                boxShadow: '0 4px 16px rgba(0,0,0,0.05)'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                    <Sparkles size={18} color="#F59E0B" />
                                    <h4 style={{ fontSize: '15px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                        डेमो एआई हेल्पर (Demo Access)
                                    </h4>
                                </div>
                                <p style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5', marginBottom: '14px', fontWeight: '500' }}>
                                    यह एक डमी डेमो खाता है। आपके सवालों के सटीक जवाब और डेमो सहायता शुरू करने के लिए कृपया पहले अपना विवरण दर्ज करें:
                                </p>

                                {leadError && (
                                    <div style={{
                                        background: '#FEF2F2',
                                        border: '1px solid #FECACA',
                                        color: '#DC2626',
                                        padding: '8px 12px',
                                        borderRadius: '10px',
                                        fontSize: '11px',
                                        fontWeight: '700',
                                        marginBottom: '12px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px'
                                    }}>
                                        <AlertTriangle size={14} color="#DC2626" />
                                        <span>{leadError}</span>
                                    </div>
                                )}

                                <form onSubmit={handleLeadSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                    <div>
                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                            आपका नाम *
                                        </label>
                                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                            <User size={15} color="#94A3B8" style={{ position: 'absolute', left: '10px' }} />
                                            <input
                                                type="text"
                                                value={leadName}
                                                onChange={(e) => setLeadName(e.target.value)}
                                                placeholder="पूरा नाम दर्ज करें"
                                                style={{
                                                    width: '100%',
                                                    padding: '9px 12px 9px 32px',
                                                    borderRadius: '10px',
                                                    border: '1px solid #CBD5E1',
                                                    fontSize: '13px',
                                                    color: '#0F172A',
                                                    outline: 'none',
                                                    boxSizing: 'border-box'
                                                }}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                            विधानसभा का नाम व राज्य *
                                        </label>
                                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                            <MapPin size={15} color="#94A3B8" style={{ position: 'absolute', left: '10px' }} />
                                            <input
                                                type="text"
                                                value={leadAssembly}
                                                onChange={(e) => setLeadAssembly(e.target.value)}
                                                placeholder="उदा. मोहान (उत्तर प्रदेश)"
                                                style={{
                                                    width: '100%',
                                                    padding: '9px 12px 9px 32px',
                                                    borderRadius: '10px',
                                                    border: '1px solid #CBD5E1',
                                                    fontSize: '13px',
                                                    color: '#0F172A',
                                                    outline: 'none',
                                                    boxSizing: 'border-box'
                                                }}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                            10-अंकीय मोबाइल नंबर *
                                        </label>
                                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                            <Phone size={15} color="#94A3B8" style={{ position: 'absolute', left: '10px' }} />
                                            <input
                                                type="tel"
                                                maxLength={10}
                                                value={leadPhone}
                                                onChange={(e) => setLeadPhone(e.target.value.replace(/[^0-9]/g, ''))}
                                                placeholder="10 अंकों का सक्रिय नंबर"
                                                style={{
                                                    width: '100%',
                                                    padding: '9px 12px 9px 32px',
                                                    borderRadius: '10px',
                                                    border: '1px solid #CBD5E1',
                                                    fontSize: '13px',
                                                    color: '#0F172A',
                                                    outline: 'none',
                                                    boxSizing: 'border-box'
                                                }}
                                                required
                                            />
                                        </div>
                                        <span style={{ fontSize: '10px', color: '#94A3B8', marginTop: '2px', display: 'block' }}>
                                            (0123456789 या 9999999999 जैसे नंबर स्वीकार नहीं होंगे)
                                        </span>
                                    </div>

                                    <div>
                                        <label style={{ fontSize: '11px', fontWeight: '800', color: '#334155', display: 'block', marginBottom: '4px' }}>
                                            ईमेल पता *
                                        </label>
                                        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                                            <Mail size={15} color="#94A3B8" style={{ position: 'absolute', left: '10px' }} />
                                            <input
                                                type="email"
                                                value={leadEmail}
                                                onChange={(e) => setLeadEmail(e.target.value)}
                                                placeholder="उदा. candidate@gmail.com"
                                                style={{
                                                    width: '100%',
                                                    padding: '9px 12px 9px 32px',
                                                    borderRadius: '10px',
                                                    border: '1px solid #CBD5E1',
                                                    fontSize: '13px',
                                                    color: '#0F172A',
                                                    outline: 'none',
                                                    boxSizing: 'border-box'
                                                }}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={leadSubmitting}
                                        style={{
                                            marginTop: '6px',
                                            padding: '11px',
                                            borderRadius: '12px',
                                            background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                                            color: 'white',
                                            border: 'none',
                                            fontSize: '13px',
                                            fontWeight: '800',
                                            cursor: leadSubmitting ? 'default' : 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '6px',
                                            boxShadow: '0 4px 12px rgba(37, 99, 235, 0.35)'
                                        }}
                                    >
                                        {leadSubmitting ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                <span>सत्यापित हो रहा है...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Sparkles size={16} color="#FDE047" />
                                                <span>सत्यापित करें एवं एआई शुरू करें</span>
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Active Ticket Banner */}
                    {activeTicket && (
                        <div style={{
                            background: activeTicket.status === 'Resolved' ? '#F0FDF4' : '#EFF6FF',
                            borderBottom: `1px solid ${activeTicket.status === 'Resolved' ? '#BBF7D0' : '#BFDBFE'}`,
                            padding: '8px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            fontSize: '11px',
                            fontWeight: '700'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: activeTicket.status === 'Resolved' ? '#15803D' : '#1D4ED8' }}>
                                <Ticket size={14} />
                                <span>सक्रिय टिकट #{activeTicket.ticketNumber}: {activeTicket.subject.substring(0, 22)}...</span>
                            </div>
                            <span style={{
                                padding: '2px 8px',
                                borderRadius: '100px',
                                fontSize: '10px',
                                background: activeTicket.status === 'Resolved' ? '#DCFCE7' : '#DBEAFE',
                                color: activeTicket.status === 'Resolved' ? '#166534' : '#1E40AF'
                            }}>
                                {activeTicket.status === 'Resolved' ? 'सॉल्व्ड' : (activeTicket.status === 'In-Progress' ? 'प्रोग्रेस में' : 'खुला है')}
                            </span>
                        </div>
                    )}

                    {/* Messages Container */}
                    <div style={{
                        flex: 1,
                        padding: '16px',
                        overflowY: 'auto',
                        background: '#F8FAFC',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                    }}>
                        {/* Welcome message */}
                        {messages.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '20px 10px' }}>
                                <div style={{ width: '56px', height: '56px', borderRadius: '28px', background: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                                    <Sparkles size={28} />
                                </div>
                                <h4 style={{ fontSize: '15px', fontWeight: '800', color: '#1E293B', marginBottom: '6px' }}>
                                    नमस्ते {currentUser?.name || 'साथी'}! 🙏
                                </h4>
                                <p style={{ fontSize: '12px', color: '#64748B', lineHeight: '1.5', margin: '0 0 16px' }}>
                                    मैं वोटर एक्शन का एआई हेल्पर हूँ। आप मुझसे एप्प चलाने या किसी भी फीचर के बारे में पूछ सकते हैं।
                                </p>

                                {/* Starter chips */}
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                    {quickPrompts.map((q, idx) => (
                                        <button
                                            key={idx}
                                            onClick={() => handleSend(q)}
                                            style={{
                                                padding: '8px 12px',
                                                borderRadius: '10px',
                                                border: q.includes('टिकट') ? '1.5px solid #FCA5A5' : '1px solid #E2E8F0',
                                                background: q.includes('टिकट') ? '#FEF2F2' : 'white',
                                                color: q.includes('टिकट') ? '#DC2626' : '#334155',
                                                fontSize: '12px',
                                                fontWeight: '700',
                                                cursor: 'pointer',
                                                textAlign: 'left',
                                                transition: 'all 0.15s'
                                            }}
                                        >
                                            👉 {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Messages Feed */}
                        {messages.map((m) => {
                            const isUser = m.senderRole === 'user';
                            const isAdmin = m.senderRole === 'superadmin' || m.senderRole === 'admin';
                            const isIssueRelated = !isUser && (
                                m.content.includes('समस्या') ||
                                m.content.includes('बग') ||
                                m.content.includes('त्रुटि') ||
                                m.content.includes('दिक्कत') ||
                                m.content.includes('टिकट') ||
                                m.content.includes('एरर')
                            );

                            return (
                                <div
                                    key={m.id}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: isUser ? 'flex-end' : 'flex-start'
                                    }}
                                >
                                    <div style={{
                                        maxWidth: '88%',
                                        padding: '10px 14px',
                                        borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                                        background: isUser ? '#2563EB' : (isAdmin ? '#FEF3C7' : 'white'),
                                        color: isUser ? 'white' : '#1E293B',
                                        border: isAdmin ? '1px solid #F59E0B' : (isUser ? 'none' : '1px solid #E2E8F0'),
                                        fontSize: '13px',
                                        lineHeight: '1.5',
                                        fontWeight: '600',
                                        whiteSpace: 'pre-line',
                                        boxShadow: isUser ? '0 4px 12px rgba(37,99,235,0.2)' : '0 2px 4px rgba(0,0,0,0.03)'
                                    }}>
                                        {isAdmin && (
                                            <div style={{ fontSize: '11px', fontWeight: '900', color: '#D97706', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <Shield size={12} /> {m.senderName || 'सुपर एडमिन'}
                                            </div>
                                        )}
                                        {m.content}

                                        {/* Inline Ticket Raise Button if AI mentions issue */}
                                        {isIssueRelated && (
                                            <button
                                                onClick={() => {
                                                    setTicketSubject('एप्प में समस्या रिपोर्ट');
                                                    setTicketDescription(m.content);
                                                    setShowTicketModal(true);
                                                }}
                                                style={{
                                                    marginTop: '8px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    background: '#FEF2F2',
                                                    border: '1px solid #FECACA',
                                                    color: '#DC2626',
                                                    padding: '6px 10px',
                                                    borderRadius: '8px',
                                                    fontSize: '11px',
                                                    fontWeight: '800',
                                                    cursor: 'pointer'
                                                }}
                                            >
                                                <Ticket size={13} />
                                                <span>समस्या के लिए टिकट दर्ज करें</span>
                                            </button>
                                        )}
                                    </div>
                                    <span style={{ fontSize: '10px', color: '#94A3B8', marginTop: '3px', padding: '0 4px' }}>
                                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                </div>
                            );
                        })}

                        {/* Loading Indicator */}
                        {loading && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748B', fontSize: '12px', fontWeight: '700', padding: '6px 10px', background: 'white', borderRadius: '12px', width: 'fit-content', border: '1px solid #E2E8F0' }}>
                                <Loader2 size={14} className="animate-spin" color="#2563EB" />
                                <span>एआई सोच रहा है...</span>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Bar or Demo Subscription Lock */}
                    {isDemo && demoQuestionsAsked >= 1 ? (
                        <div style={{
                            padding: '14px 16px',
                            background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
                            borderTop: '1.5px solid #F59E0B',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                <span style={{ fontSize: '20px', lineHeight: 1 }}>🔒</span>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '13px', fontWeight: '900', color: '#92400E' }}>
                                        डेमो सीमा समाप्त: 1 सवाल का उत्तर पूर्ण
                                    </div>
                                    <div style={{ fontSize: '11.5px', color: '#78350F', fontWeight: '600', marginTop: '3px', lineHeight: 1.4 }}>
                                        कृपया अपनी विधानसभा के लिए असीमित 24x7 एआई चुनावी रणनीतिकार, वोटर डेटा व संपूर्ण सॉफ्टवेयर एक्सेस पाने के लिए पहले सब्सक्रिप्शन लीजिए।
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <a
                                    href="https://wa.me/919723338321?text=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87%2C%20%E0%A4%AE%E0%A5%88%E0%A4%82%20VoterAction%20%E0%A4%95%E0%A4%BE%20%E0%A4%B8%E0%A4%AC%E0%A5%8D%E0%A4%B8%E0%A4%95%E0%A5%8D%E0%A4%B0%E0%A4%BF%E0%A4%AA%E0%A5%8D%E0%A4%B6%E0%A4%A8%20%E0%A4%B2%E0%A5%87%E0%A4%A8%E0%A4%BE%20%E0%A4%9A%E0%A4%BE%E0%A4%B9%E0%A4%A4%E0%A4%BE%20%E0%A4%B9%E0%A5%82%E0%A4%81%E0%A5%A4"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{
                                        flex: '1 1 180px',
                                        background: '#059669',
                                        color: 'white',
                                        padding: '10px 14px',
                                        borderRadius: '10px',
                                        fontWeight: '800',
                                        fontSize: '12px',
                                        textAlign: 'center',
                                        textDecoration: 'none',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '6px',
                                        boxShadow: '0 2px 6px rgba(5, 150, 105, 0.3)'
                                    }}
                                >
                                    <Phone size={14} /> <span>कॉल / WhatsApp बात करें</span>
                                </a>
                                <button
                                    onClick={() => {
                                        window.location.href = 'tel:+919723338321';
                                    }}
                                    style={{
                                        background: '#1E3A8A',
                                        color: 'white',
                                        padding: '10px 14px',
                                        borderRadius: '10px',
                                        fontWeight: '800',
                                        fontSize: '12px',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    📞 9723338321
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div style={{
                            padding: '12px 14px',
                            background: 'white',
                            borderTop: '1px solid #E2E8F0',
                            display: 'flex',
                            gap: '8px',
                            alignItems: 'center'
                        }}>
                            <button
                                onClick={() => setShowTicketModal(true)}
                                title="सपोर्ट टिकट दर्ज करें"
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '12px',
                                    background: '#FEF2F2',
                                    color: '#DC2626',
                                    border: '1px solid #FECACA',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    flexShrink: 0
                                }}
                            >
                                <Ticket size={18} />
                            </button>

                            <input
                                ref={inputRef}
                                type="text"
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                                placeholder={isDemo ? "डेमो: अपना 1 सवाल यहाँ पूछें..." : "एप्प के बारे में कुछ भी पूछें..."}
                                disabled={loading}
                                style={{
                                    flex: 1,
                                    padding: '10px 14px',
                                    borderRadius: '12px',
                                    border: '1.5px solid #E2E8F0',
                                    fontSize: '13px',
                                    fontWeight: '600',
                                    outline: 'none',
                                    background: '#F8FAFC'
                                }}
                            />
                            <button
                                onClick={() => handleSend()}
                                disabled={loading || !inputText.trim()}
                                style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '12px',
                                    background: inputText.trim() ? '#2563EB' : '#E2E8F0',
                                    color: inputText.trim() ? 'white' : '#94A3B8',
                                    border: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: inputText.trim() ? 'pointer' : 'default',
                                    transition: 'all 0.2s',
                                    flexShrink: 0
                                }}
                            >
                                <Send size={16} />
                            </button>
                        </div>
                    )}
                </>
            )}

                    {/* TICKET MODAL OVERLAY */}
                    {showTicketModal && (
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: '#FFFFFF',
                            zIndex: 100,
                            display: 'flex',
                            flexDirection: 'column',
                            animation: 'fadeIn 0.2s ease-out'
                        }}>
                            {/* Modal Header */}
                            <div style={{
                                padding: '14px 18px',
                                background: '#1E293B',
                                color: 'white',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Ticket size={18} color="#60A5FA" />
                                    <span style={{ fontSize: '14px', fontWeight: '900' }}>सपोर्ट टिकट दर्ज करें</span>
                                </div>
                                <button
                                    onClick={() => setShowTicketModal(false)}
                                    style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {/* Modal Body Form */}
                            <div style={{ flex: 1, padding: '16px', overflowY: 'auto' }}>
                                {ticketSubmitSuccess ? (
                                    <div style={{ textAlign: 'center', padding: '40px 10px' }}>
                                        <CheckCircle2 size={48} color="#10B981" style={{ margin: '0 auto 12px' }} />
                                        <h4 style={{ fontSize: '16px', fontWeight: '900', color: '#1E293B', marginBottom: '6px' }}>
                                            टिकट सफलतापूर्वक दर्ज!
                                        </h4>
                                        <p style={{ fontSize: '13px', color: '#64748B', fontWeight: '700' }}>
                                            टिकट नंबर: <strong style={{ color: '#2563EB' }}>#{ticketSubmitSuccess}</strong>
                                        </p>
                                    </div>
                                ) : (
                                    <>
                                        {/* Category */}
                                        <div style={{ marginBottom: '12px' }}>
                                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                                समस्या की श्रेणी:
                                            </label>
                                            <select
                                                value={ticketCategory}
                                                onChange={(e) => setTicketCategory(e.target.value)}
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 12px',
                                                    borderRadius: '8px',
                                                    border: '1.5px solid #CBD5E1',
                                                    fontSize: '12px',
                                                    fontWeight: '700',
                                                    background: '#F8FAFC',
                                                    outline: 'none'
                                                }}
                                            >
                                                <option value="तकनीकी समस्या">तकनीकी समस्या (Bug / Error)</option>
                                                <option value="डेटा / वोटर लिस्ट">डेटा / वोटर लिस्ट समस्या</option>
                                                <option value="लॉगिन / अकाउंट">लॉगिन / अकाउंट समस्या</option>
                                                <option value="ईवीएम सिमुलेशन">ईवीएम सिमुलेशन समस्या</option>
                                                <option value="अन्य">अन्य समस्या</option>
                                            </select>
                                        </div>

                                        {/* Subject */}
                                        <div style={{ marginBottom: '12px' }}>
                                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                                समस्या का विषय (Subject) *
                                            </label>
                                            <input
                                                type="text"
                                                value={ticketSubject}
                                                onChange={(e) => setTicketSubject(e.target.value)}
                                                placeholder="उदा. पन्ना प्रमुख का नाम सेव नहीं हो रहा"
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 12px',
                                                    borderRadius: '8px',
                                                    border: '1.5px solid #CBD5E1',
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    outline: 'none'
                                                }}
                                            />
                                        </div>

                                        {/* Description */}
                                        <div style={{ marginBottom: '12px' }}>
                                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                                समस्या का पूरा विवरण *
                                            </label>
                                            <textarea
                                                rows={4}
                                                value={ticketDescription}
                                                onChange={(e) => setTicketDescription(e.target.value)}
                                                placeholder="कृपया विस्तार से बताएं कि क्या दिक्कत आ रही है..."
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 12px',
                                                    borderRadius: '8px',
                                                    border: '1.5px solid #CBD5E1',
                                                    fontSize: '12px',
                                                    fontWeight: '600',
                                                    outline: 'none',
                                                    resize: 'vertical'
                                                }}
                                            />
                                        </div>

                                        {/* Screenshot Upload (STRICT: For ticket only, never sent to AI) */}
                                        <div style={{ marginBottom: '16px' }}>
                                            <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#475569', marginBottom: '4px' }}>
                                                स्क्रीनशॉट / फोटो अपलोड (अधिकतम 3)
                                            </label>

                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                onChange={handleFileSelect}
                                                style={{ display: 'none' }}
                                            />

                                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                                {ticketScreenshots.map((img, idx) => (
                                                    <div
                                                        key={idx}
                                                        style={{
                                                            position: 'relative',
                                                            width: '60px',
                                                            height: '60px',
                                                            borderRadius: '8px',
                                                            overflow: 'hidden',
                                                            border: '1.5px solid #CBD5E1'
                                                        }}
                                                    >
                                                        <img src={img} alt="Screenshot" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        <button
                                                            onClick={() => handleRemoveScreenshot(idx)}
                                                            style={{
                                                                position: 'absolute',
                                                                top: '2px',
                                                                right: '2px',
                                                                width: '18px',
                                                                height: '18px',
                                                                borderRadius: '9px',
                                                                background: '#DC2626',
                                                                color: 'white',
                                                                border: 'none',
                                                                cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                padding: 0
                                                            }}
                                                        >
                                                            <X size={12} />
                                                        </button>
                                                    </div>
                                                ))}

                                                {ticketScreenshots.length < 3 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => fileInputRef.current?.click()}
                                                        style={{
                                                            width: '60px',
                                                            height: '60px',
                                                            borderRadius: '8px',
                                                            border: '1.5px dashed #94A3B8',
                                                            background: '#F8FAFC',
                                                            color: '#64748B',
                                                            display: 'flex',
                                                            flexDirection: 'column',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            cursor: 'pointer',
                                                            gap: '2px'
                                                        }}
                                                    >
                                                        <Paperclip size={16} />
                                                        <span style={{ fontSize: '9px', fontWeight: '800' }}>जोड़ें</span>
                                                    </button>
                                                )}
                                            </div>
                                            <div style={{ fontSize: '10px', color: '#64748B', marginTop: '6px', fontWeight: '600' }}>
                                                🔒 यह फोटो केवल सपोर्ट टीम को जाएगी, एआई को नहीं भेजी जाएगी।
                                            </div>
                                        </div>

                                        {/* Action Submit */}
                                        <button
                                            onClick={handleSubmitTicket}
                                            disabled={isSubmittingTicket || !ticketSubject.trim() || !ticketDescription.trim()}
                                            style={{
                                                width: '100%',
                                                padding: '12px',
                                                borderRadius: '10px',
                                                background: (!ticketSubject.trim() || !ticketDescription.trim()) ? '#CBD5E1' : '#2563EB',
                                                color: 'white',
                                                border: 'none',
                                                fontSize: '13px',
                                                fontWeight: '800',
                                                cursor: (!ticketSubject.trim() || !ticketDescription.trim()) ? 'default' : 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            {isSubmittingTicket ? (
                                                <>
                                                    <Loader2 size={16} className="animate-spin" />
                                                    <span>दर्ज हो रहा है...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Ticket size={16} />
                                                    <span>सपोर्ट टिकट सबमिट करें</span>
                                                </>
                                            )}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
