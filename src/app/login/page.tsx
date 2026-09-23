'use client';

import { useState, useRef, useEffect } from 'react';
import { signIn, useSession } from '@/hooks/useSafeSession';
import { useRouter } from 'next/navigation';
import { Lock, Phone, ArrowLeft, Eye, EyeOff, Shield, Database, Users, BarChart3, Mail, MessageSquare } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
    const { data: session, status } = useSession();
    const [digits, setDigits] = useState<string[]>(Array(10).fill(''));
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [syncStatus, setSyncStatus] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);

    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const passwordRef = useRef<HTMLInputElement | null>(null);
    const router = useRouter();

    // Auto-redirect if already authenticated
    useEffect(() => {
        if (status === 'authenticated' && session?.user) {
            const role = (session.user as any)?.role;
            const target = (role === 'SUPERADMIN' || role === 'ADMIN') ? '/admin' : '/dashboard';
            window.location.href = target;
        }
    }, [status, session]);

    const handleDigitChange = (index: number, value: string) => {
        const cleaned = value.replace(/[^0-9]/g, '');
        if (!cleaned) {
            const newDigits = [...digits];
            newDigits[index] = '';
            setDigits(newDigits);
            return;
        }

        if (cleaned.length > 1) {
            // Multi-digit paste or autofill
            const newDigits = [...digits];
            for (let i = 0; i < cleaned.length && (index + i) < 10; i++) {
                newDigits[index + i] = cleaned[i];
            }
            setDigits(newDigits);
            if (newDigits.join('').length === 10) {
                passwordRef.current?.focus();
            } else {
                const nextIdx = Math.min(index + cleaned.length, 9);
                inputRefs.current[nextIdx]?.focus();
            }
            return;
        }

        // Single digit input
        const newDigits = [...digits];
        newDigits[index] = cleaned[cleaned.length - 1];
        setDigits(newDigits);

        if (index < 9) {
            inputRefs.current[index + 1]?.focus();
        } else if (newDigits.join('').length === 10) {
            passwordRef.current?.focus();
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Backspace') {
            if (!digits[index] && index > 0) {
                const newDigits = [...digits];
                newDigits[index - 1] = '';
                setDigits(newDigits);
                inputRefs.current[index - 1]?.focus();
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pasteData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 10);
        if (!pasteData) return;

        const newDigits = Array(10).fill('');
        for (let i = 0; i < pasteData.length; i++) {
            newDigits[i] = pasteData[i];
        }
        setDigits(newDigits);

        if (pasteData.length === 10) {
            passwordRef.current?.focus();
        } else {
            inputRefs.current[pasteData.length]?.focus();
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const fullMobile = digits.join('');
        if (fullMobile.length < 10) {
            setError('कृपया 10-अंकीय मोबाइल नंबर पूरा दर्ज करें');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const res = await signIn('credentials', {
                mobile: fullMobile,
                password,
                rememberMe: rememberMe ? 'true' : 'false',
                redirect: false,
            });

            if (res?.error) {
                setError('गलत मोबाइल नंबर या पासवर्ड');
                setLoading(false);
            } else {
                try {
                    let sessionRes = await fetch('/api/auth/session').then(r => r.json()).catch(() => null);
                    if (!sessionRes?.user?.role) {
                        await new Promise(r => setTimeout(r, 250));
                        sessionRes = await fetch('/api/auth/session').then(r => r.json()).catch(() => null);
                    }
                    const userRole = sessionRes?.user?.role;
                    const userStatus = sessionRes?.user?.status;

                    // For SUPERADMIN and ADMIN: Zero cache policy! Purge everything completely!
                    if (userRole === 'SUPERADMIN' || userRole === 'ADMIN') {
                        localStorage.clear();
                        sessionStorage.clear();
                        if ('serviceWorker' in navigator) {
                            const regs = await navigator.serviceWorker.getRegistrations();
                            for (const r of regs) await r.unregister();
                        }
                        if ('caches' in window) {
                            const keys = await caches.keys();
                            for (const k of keys) await caches.delete(k);
                        }
                    } else {
                        localStorage.removeItem('va_cached_session');
                        localStorage.removeItem('effectiveRole');
                        localStorage.removeItem('effectiveWorkerType');
                        Object.keys(localStorage).forEach(k => {
                            if (k.startsWith('dash_cache_')) localStorage.removeItem(k);
                        });

                        // ⚡ Instant Offline Hydration for seamless offline operation
                        setSyncStatus('सत्यापित! डेटा व पेजेस ऑफलाइन सुरक्षित किए जा रहे हैं...');
                        try {
                            if ('serviceWorker' in navigator) {
                                await navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
                            }
                            const { openDB, runSync, precacheAppShellAndChunks } = await import('@/components/offline/OfflineManager');
                            const db = await openDB();
                            await Promise.race([
                                Promise.all([
                                    runSync(db, true),
                                    precacheAppShellAndChunks()
                                ]),
                                new Promise((resolve) => setTimeout(resolve, 2500))
                            ]);
                        } catch (hydrationErr) {
                            console.warn('[Login Hydration]', hydrationErr);
                        }
                    }

                    // Direct redirect to proper destination (never strand on landing page!)
                    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
                    const callbackUrl = urlParams?.get('callbackUrl');

                    let target = '/dashboard';
                    if (callbackUrl && callbackUrl.startsWith('/') && !callbackUrl.startsWith('//') && callbackUrl !== '/login' && callbackUrl !== '/') {
                        target = callbackUrl;
                    } else if (userRole === 'SUPERADMIN' || userRole === 'ADMIN') {
                        target = '/admin';
                    } else if (userStatus && userStatus.toLowerCase() !== 'active') {
                        target = '/pending';
                    } else {
                        target = '/dashboard';
                    }

                    window.location.href = target;
                } catch (e) {
                    window.location.href = '/dashboard';
                }
            }
        } catch (error) {
            setError('कुछ गलत हुआ, कृपया पुन: प्रयास करें');
            setLoading(false);
            setSyncStatus('');
        }
    };

    return (
        <div className="login-root" style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #1E40AF 100%)',
            fontFamily: 'var(--font-inter), Inter, sans-serif',
            boxSizing: 'border-box'
        }}>
            <style jsx global>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                * { box-sizing: border-box; }
                html, body { margin: 0; padding: 0; min-height: 100%; }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }

                .digit-input-box {
                    flex: 1 1 0%;
                    min-width: 0 !important;
                    max-width: 38px;
                    height: 42px;
                    text-align: center;
                    font-size: 17px;
                    font-weight: 900;
                    border-radius: 8px;
                    outline: none;
                    padding: 0;
                    box-sizing: border-box;
                    transition: all 0.15s ease;
                }

                @media (max-width: 960px) {
                    .login-root {
                        height: auto !important;
                        min-height: 100vh !important;
                        overflow-y: auto !important;
                    }
                    .login-main {
                        flex-direction: column !important;
                        overflow: visible !important;
                        flex: 1 0 auto !important;
                    }
                    .branding-side {
                        display: none !important;
                    }
                    .login-side {
                        padding: 20px 12px 24px !important;
                        height: auto !important;
                        min-height: calc(100vh - 90px) !important;
                        justify-content: center !important;
                    }
                    .login-card {
                        padding: 20px 14px !important;
                        border-radius: 20px !important;
                        max-width: 100% !important;
                        box-shadow: 0 15px 35px -5px rgba(0,0,0,0.3) !important;
                    }
                    .digit-input-box {
                        height: 38px !important;
                        font-size: 15px !important;
                        border-radius: 6px !important;
                    }
                    .login-footer {
                        flex-direction: column !important;
                        gap: 10px !important;
                        text-align: center !important;
                        padding: 12px 14px !important;
                    }
                    .footer-links-wrap {
                        justify-content: center !important;
                        flex-wrap: wrap !important;
                        gap: 8px !important;
                    }
                }
            `}</style>

            {/* Upper Main Body: Left Brand + Right Login Card */}
            <div className="login-main" style={{
                flex: 1,
                display: 'flex',
                overflow: 'hidden',
                position: 'relative'
            }}>
                {/* Left Side: Branding & Value Proposition */}
                <div className="branding-side" style={{
                    flex: '1.1',
                    padding: '36px 48px',
                    color: 'white',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                    overflow: 'hidden',
                    borderRight: '1px solid rgba(255, 255, 255, 0.1)'
                }}>
                    {/* Glows */}
                    <div style={{ position: 'absolute', top: '-120px', left: '-120px', width: '380px', height: '380px', background: 'rgba(59, 130, 246, 0.15)', borderRadius: '50%', filter: 'blur(60px)' }}></div>
                    <div style={{ position: 'absolute', bottom: '-80px', right: '-80px', width: '300px', height: '300px', background: 'rgba(234, 88, 12, 0.12)', borderRadius: '50%', filter: 'blur(60px)' }}></div>

                    {/* Top Logo */}
                    <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src="/brand-icon.png?v=20260901" alt="VoterAction" style={{ height: '42px', width: 'auto', objectFit: 'contain' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
                            <span style={{ fontSize: '24px', fontWeight: '950', letterSpacing: '-0.02em', color: '#FFFFFF' }}>
                                Voter<span style={{ color: '#FB923C' }}>Action</span>
                            </span>
                            <span style={{ fontSize: '8px', fontWeight: '800', letterSpacing: '2px', color: '#93C5FD', textTransform: 'uppercase', marginTop: '3px' }}>
                                Election Campaign OS
                            </span>
                        </div>
                    </div>

                    {/* Main Message */}
                    <div style={{ position: 'relative', zIndex: 1, maxWidth: '480px', margin: '16px 0' }}>
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: 'rgba(255, 255, 255, 0.1)',
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            padding: '5px 14px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '800',
                            color: '#BFDBFE',
                            marginBottom: '14px'
                        }}>
                            🗳️ संपूर्ण चुनावी प्रबंधन प्रणाली
                        </div>

                        <h1 style={{ fontSize: 'clamp(26px, 3vw, 38px)', fontWeight: '950', lineHeight: '1.2', marginBottom: '12px', letterSpacing: '-0.02em' }}>
                            वोटरएक्शन: <br /><span style={{ color: '#93C5FD' }}>जीत की डिजिटल रणनीति</span>
                        </h1>

                        <p style={{ fontSize: '14.5px', color: '#BFDBFE', lineHeight: '1.5', marginBottom: '24px' }}>
                            MLAs और उम्मीदवारों के लिए सबसे आधुनिक डेटा एनालिटिक्स और बूथ प्रबंधन प्लेटफार्म। जीत की रणनीति अब आपके हाथों में।
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                            {[
                                { icon: <Database size={18} color="#93C5FD" />, title: 'सटीक वोटर डेटाबेस', desc: 'जाति और उम्र के आधार पर सटीक विश्लेषण' },
                                { icon: <Users size={18} color="#93C5FD" />, title: 'कार्यकर्ता मैनेजमेंट', desc: 'पन्ना प्रमुखों की बेहतर रीयल-टाइम मॉनिटरिंग' },
                                { icon: <BarChart3 size={18} color="#93C5FD" />, title: 'बूथ-वार रिपोर्टिंग', desc: 'हर बूथ पर अपनी पकड़ मजबूत करें' }
                            ].map((item, idx) => (
                                <div key={idx} style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                                    <div style={{ background: 'rgba(255, 255, 255, 0.12)', width: '36px', height: '36px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        {item.icon}
                                    </div>
                                    <div>
                                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '800', color: 'white' }}>{item.title}</h4>
                                        <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#BFDBFE' }}>{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom Trust Badge */}
                    <div style={{
                        position: 'relative',
                        zIndex: 1,
                        padding: '10px 16px',
                        background: 'rgba(255, 255, 255, 0.08)',
                        backdropFilter: 'blur(8px)',
                        borderRadius: '14px',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px'
                    }}>
                        <div style={{ display: 'flex' }}>
                            {['👑', '🎯', '🏛️', '📊'].map((emoji, i) => (
                                <div key={i} style={{ width: '26px', height: '26px', borderRadius: '50%', background: '#2563EB', border: '2px solid #1E3A8A', marginLeft: i === 0 ? 0 : '-8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>{emoji}</div>
                            ))}
                        </div>
                        <span style={{ fontSize: '12px', fontWeight: '800', color: '#DBEAFE' }}>
                            विधानसभा प्रत्याशियों व चुनाव प्रबंधकों द्वारा विश्वसनीय
                        </span>
                    </div>
                </div>

                {/* Right Side: Clean Centered Floating Login Card */}
                <div className="login-side" style={{
                    flex: '0.9',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '24px 30px',
                    overflowY: 'auto',
                    boxSizing: 'border-box'
                }}>
                    <div className="login-card" style={{
                        width: '100%',
                        maxWidth: '430px',
                        background: '#FFFFFF',
                        borderRadius: '24px',
                        padding: '28px 28px',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
                        border: '1px solid rgba(255, 255, 255, 0.3)',
                        textAlign: 'center',
                        boxSizing: 'border-box'
                    }}>
                        {/* Brand Header */}
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '18px' }}>
                            <Link href="/" style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                fontSize: '12px',
                                color: '#64748B',
                                textDecoration: 'none',
                                marginBottom: '12px',
                                fontWeight: '800',
                                padding: '4px 10px',
                                background: '#F1F5F9',
                                borderRadius: '8px',
                                border: '1px solid #E2E8F0',
                                alignSelf: 'flex-start'
                            }}>
                                <ArrowLeft size={13} /> वेबसाइट पर वापस जाएं
                            </Link>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                <img src="/brand-icon.png?v=20260901" alt="VoterAction" style={{ height: '36px', width: 'auto', objectFit: 'contain' }} />
                                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1, textAlign: 'left' }}>
                                    <span style={{ fontSize: '22px', fontWeight: '950', letterSpacing: '-0.02em', color: '#0F172A' }}>
                                        Voter<span style={{ color: '#C2410C' }}>Action</span>
                                    </span>
                                    <span style={{ fontSize: '7.5px', fontWeight: '800', letterSpacing: '1.2px', color: '#64748B', textTransform: 'uppercase', marginTop: '2px' }}>
                                        Election Campaign OS
                                    </span>
                                </div>
                            </div>

                            <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#0F172A', margin: '4px 0 2px', letterSpacing: '-0.02em' }}>
                                वोटरएक्शन लॉगिन
                            </h2>
                            <p style={{ color: '#64748B', fontSize: '13px', margin: 0, fontWeight: '600' }}>
                                जारी रखने के लिए 10-अंकीय मोबाइल नंबर दर्ज करें
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} style={{ textAlign: 'left', width: '100%' }}>
                            {/* 10-Digit Mobile Input Box Grid (100% Fluid & Responsive) */}
                            <div style={{ marginBottom: '16px', width: '100%' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                    <label style={{ fontSize: '12px', fontWeight: '800', color: '#334155', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <Phone size={13} color="#2563EB" /> पंजीकृत मोबाइल नंबर
                                    </label>
                                    <span style={{ fontSize: '11px', fontWeight: '800', color: digits.filter(Boolean).length === 10 ? '#16A34A' : '#64748B' }}>
                                        {digits.filter(Boolean).length}/10 अंक
                                    </span>
                                </div>

                                <div style={{ display: 'flex', gap: '3px', width: '100%', justifyContent: 'space-between', boxSizing: 'border-box' }}>
                                    {digits.map((digit, idx) => (
                                        <input
                                            key={idx}
                                            ref={(el) => { inputRefs.current[idx] = el; }}
                                            type="text"
                                            inputMode="numeric"
                                            pattern="[0-9]*"
                                            maxLength={idx === 0 ? 10 : 1}
                                            value={digit}
                                            onChange={(e) => handleDigitChange(idx, e.target.value)}
                                            onKeyDown={(e) => handleKeyDown(idx, e)}
                                            onPaste={idx === 0 ? handlePaste : undefined}
                                            className="digit-input-box"
                                            style={{
                                                border: digit ? '2px solid #2563EB' : '1.5px solid #CBD5E1',
                                                background: digit ? '#EFF6FF' : '#F8FAFC',
                                                color: '#0F172A'
                                            }}
                                            onFocus={(e) => {
                                                e.target.style.border = '2px solid #2563EB';
                                                e.target.style.background = '#FFFFFF';
                                                e.target.style.boxShadow = '0 0 0 2.5px rgba(37, 99, 235, 0.18)';
                                                e.target.select();
                                            }}
                                            onBlur={(e) => {
                                                e.target.style.border = digit ? '2px solid #2563EB' : '1.5px solid #CBD5E1';
                                                e.target.style.background = digit ? '#EFF6FF' : '#F8FAFC';
                                                e.target.style.boxShadow = 'none';
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Password Input */}
                            <div style={{ marginBottom: '14px', width: '100%' }}>
                                <label style={{ display: 'block', fontSize: '12px', fontWeight: '800', marginBottom: '6px', color: '#334155' }}>
                                    आपका पासवर्ड
                                </label>
                                <div style={{ position: 'relative', width: '100%' }}>
                                    <div style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Lock size={15} />
                                        <div style={{ width: '1px', height: '14px', background: '#CBD5E1' }}></div>
                                    </div>
                                    <input
                                        ref={passwordRef}
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '11px 40px 11px 42px',
                                            borderRadius: '10px',
                                            border: '1.5px solid #E2E8F0',
                                            background: '#F8FAFC',
                                            outline: 'none',
                                            fontSize: '14px',
                                            fontWeight: '600',
                                            color: '#1E293B',
                                            boxSizing: 'border-box'
                                        }}
                                        placeholder="पासवर्ड लिखें"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{
                                            position: 'absolute',
                                            right: '10px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'none',
                                            border: 'none',
                                            color: '#94A3B8',
                                            cursor: 'pointer',
                                            padding: '4px',
                                            display: 'flex',
                                            alignItems: 'center'
                                        }}
                                    >
                                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                                    </button>
                                </div>
                            </div>

                            <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <input
                                    type="checkbox"
                                    id="rememberMe"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    style={{
                                        width: '16px',
                                        height: '16px',
                                        cursor: 'pointer',
                                        accentColor: '#2563EB',
                                        borderRadius: '4px'
                                    }}
                                />
                                <label htmlFor="rememberMe" style={{ fontSize: '12.5px', color: '#475569', fontWeight: '700', cursor: 'pointer' }}>
                                    लॉगिन बनाए रखें
                                </label>
                            </div>

                            {error && (
                                <div style={{
                                    marginBottom: '14px',
                                    padding: '8px 12px',
                                    background: '#FFF1F2',
                                    color: '#E11D48',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: '800',
                                    textAlign: 'center',
                                    border: '1px solid #FFE4E6'
                                }}>
                                    ⚠️ {error}
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                style={{
                                    width: '100%',
                                    padding: '13px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: '#2563EB',
                                    color: 'white',
                                    fontSize: '15px',
                                    fontWeight: '900',
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    opacity: loading ? 0.7 : 1,
                                    boxShadow: '0 8px 18px -2px rgba(37, 99, 235, 0.35)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    boxSizing: 'border-box'
                                }}
                            >
                                {syncStatus ? (
                                    <>
                                        <div style={{
                                            width: '15px',
                                            height: '15px',
                                            border: '2px solid rgba(255,255,255,0.3)',
                                            borderTop: '2px solid white',
                                            borderRadius: '50%',
                                            animation: 'spin 1s linear infinite'
                                        }}></div>
                                        <span>{syncStatus}</span>
                                    </>
                                ) : loading ? (
                                    <>
                                        <div style={{
                                            width: '15px',
                                            height: '15px',
                                            border: '2px solid rgba(255,255,255,0.3)',
                                            borderTop: '2px solid white',
                                            borderRadius: '50%',
                                            animation: 'spin 1s linear infinite'
                                        }}></div>
                                        <span>लॉगिन हो रहा है...</span>
                                    </>
                                ) : 'लॉगिन करें'}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Exclusive Login Page Bottom Footer: Help Desk */}
            <footer className="login-footer" style={{
                background: 'rgba(15, 23, 42, 0.92)',
                backdropFilter: 'blur(16px)',
                borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                padding: '10px 5%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#CBD5E1',
                fontSize: '12.5px',
                zIndex: 10,
                boxSizing: 'border-box'
            }}>
                <div className="footer-links-wrap" style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: '800', color: '#F8FAFC', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Shield size={14} color="#60A5FA" /> तकनीकी सहायता के लिए संपर्क करें:
                    </span>

                    <a
                        href="https://wa.me/919723338321?text=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87,%20%E0%A4%AE%E0%A5%81%E0%A4%9D%E0%A5%87%20VoterAction%20%E0%A4%B8%E0%A4%AA%E0%A5%8B%E0%A4%B0%E0%A5%8D%E0%A4%9F%20%E0%A4%95%E0%A5%80%20%E0%A4%86%E0%A4%B5%E0%A4%B6%E0%A5%8D%E0%A4%AF%E0%A4%95%E0%A4%A4%E0%A4%BE%20%E0%A4%B9%E0%A5%88%E0%A5%A4"
                        target="_blank"
                        rel="noreferrer"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#16A34A',
                            color: 'white',
                            padding: '5px 12px',
                            borderRadius: '8px',
                            fontWeight: '800',
                            fontSize: '12px',
                            textDecoration: 'none'
                        }}
                    >
                        <MessageSquare size={13} /> व्हाट्सएप सहायता
                    </a>

                    <a
                        href="mailto:voteraction1010@gmail.com"
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#2563EB',
                            color: 'white',
                            padding: '5px 12px',
                            borderRadius: '8px',
                            fontWeight: '800',
                            fontSize: '12px',
                            textDecoration: 'none'
                        }}
                    >
                        <Mail size={13} /> ईमेल सहायता
                    </a>

                    <span style={{ color: '#94A3B8', fontSize: '12px', fontWeight: '700' }}>
                        ईमेल: <a href="mailto:voteraction1010@gmail.com" style={{ color: '#60A5FA', textDecoration: 'none', fontWeight: '800' }}>voteraction1010@gmail.com</a>
                    </span>
                </div>

                <div style={{ color: '#94A3B8', fontSize: '11.5px', fontWeight: '600' }}>
                    © 2026 VoterAction • सुरक्षित चुनावी प्रबंधन
                </div>
            </footer>
        </div>
    );
}
