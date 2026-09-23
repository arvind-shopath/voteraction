'use client';

import React from 'react';
import Link from 'next/link';
import { Download, Monitor, Smartphone, ShieldCheck, Zap, ArrowLeft, MessageSquare, CheckCircle2, Shield, Mail } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AppDownloadPage() {
    const router = useRouter();

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #F5F1E8 0%, #CFE6D8 35%, #FCD2B5 75%, #F7EFE3 100%)',
            fontFamily: 'var(--font-inter), Inter, sans-serif',
            overflowX: 'hidden'
        }}>
            <style jsx global>{`
                * { box-sizing: border-box; }
                body { margin: 0; padding: 0; background: #F7F5F0; overflow-x: hidden; }

                /* 🌟 Smooth Entrance Animations */
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes floatSoft {
                    0%, 100% { transform: translateY(0px); }
                    50% { transform: translateY(-4px); }
                }

                .anim-fade-up {
                    animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
                }
                .anim-delay-1 { animation-delay: 0.1s; }
                .anim-delay-2 { animation-delay: 0.2s; }
                .anim-float {
                    animation: floatSoft 4s ease-in-out infinite;
                }

                /* 🎨 Tactile 3D Clay Card (Smooth Satin Organic Lighting) */
                .clay-card-3d {
                    border-radius: 36px;
                    border: 1.5px solid rgba(255, 255, 255, 0.28);
                    position: relative;
                    overflow: hidden;
                    isolation: isolate;
                    transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.3s ease;
                }
                .clay-card-3d:hover {
                    transform: translateY(-8px) scale(1.01);
                }
                .clay-card-3d::before {
                    content: '';
                    position: absolute;
                    inset: 0;
                    border-radius: inherit;
                    pointer-events: none;
                    background: 
                        radial-gradient(ellipse at 35% 0%, rgba(255, 255, 255, 0.35) 0%, transparent 60%),
                        radial-gradient(ellipse at 75% 100%, rgba(0, 0, 0, 0.22) 0%, transparent 65%);
                    z-index: 1;
                }
                .clay-card-3d::after {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 10%;
                    right: 10%;
                    height: 2px;
                    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.85), transparent);
                    border-radius: 999px;
                    pointer-events: none;
                    z-index: 2;
                }

                /* 🔘 3D Pressable Clay Buttons */
                .clay-btn-pressable {
                    transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, filter 0.2s ease;
                    position: relative;
                }
                .clay-btn-pressable:hover {
                    transform: translateY(-3px);
                    filter: brightness(1.03);
                }
                .clay-btn-pressable:active {
                    transform: translateY(3px) !important;
                    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.25), inset 0 2px 4px rgba(0, 0, 0, 0.2) !important;
                    border-bottom-width: 1px !important;
                }

                @media (max-width: 820px) {
                    .apps-grid { grid-template-columns: 1fr !important; gap: 24px !important; }
                    .nav-container { padding: 12px 16px !important; }
                    .apps-main-section { padding: 95px 16px 40px !important; }
                    .nav-back-text { display: none !important; }
                }
            `}</style>

            {/* Top Navigation Bar (Soft 3D Claymorphic Theme Bar) */}
            <nav className="nav-container" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 5%',
                position: 'fixed',
                top: 0,
                width: '100%',
                background: 'rgba(247, 245, 240, 0.92)',
                backdropFilter: 'blur(16px)',
                zIndex: 1000,
                borderBottom: '1px solid rgba(207, 214, 196, 0.7)',
                boxSizing: 'border-box'
            }}>
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', minWidth: 0 }}>
                    <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        background: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 8px 16px -2px rgba(194, 65, 12, 0.3), 0 2px 6px rgba(0, 0, 0, 0.08), inset 0 2px 2px #fff',
                        border: '1.5px solid rgba(194, 65, 12, 0.45)',
                        flexShrink: 0
                    }}>
                        <img src="/brand-icon.png?v=20260901" alt="VoterAction" style={{ height: '30px', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 2px 5px rgba(194, 65, 12, 0.35))' }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1, minWidth: 0 }}>
                        <span style={{ fontSize: 'clamp(20px, 4.5vw, 24px)', fontWeight: '950', letterSpacing: '-0.03em', color: '#1E2B20', whiteSpace: 'nowrap' }}>
                            Voter<span style={{ color: '#C2410C', textShadow: '0 2px 10px rgba(194, 65, 12, 0.35)' }}>Action</span>
                        </span>
                        <span style={{ fontSize: '9px', fontWeight: '900', letterSpacing: '2px', color: '#15803D', textTransform: 'uppercase', marginTop: '3px', whiteSpace: 'nowrap' }}>
                            इलेक्शन कैंपेन ऐप
                        </span>
                    </div>
                </Link>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Link
                        href="/"
                        className="clay-btn-pressable"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'linear-gradient(145deg, #FFFFFF 0%, #F5F3ED 100%)',
                            color: '#2D372E',
                            padding: '8px 16px',
                            borderRadius: '14px',
                            fontWeight: '800',
                            textDecoration: 'none',
                            fontSize: '12.5px',
                            border: '1.5px solid rgba(207, 214, 196, 0.8)',
                            borderBottom: '3px solid #BAC4B2',
                            boxShadow: '0 6px 14px -2px rgba(45, 55, 45, 0.16), inset 0 1.5px 2px #fff',
                            whiteSpace: 'nowrap'
                        }}
                    >
                        <ArrowLeft size={15} /> <span className="nav-back-text">मुख्य वेबसाइट</span>
                    </Link>
                    <button
                        onClick={() => router.push('/login')}
                        className="clay-btn-pressable"
                        style={{
                            background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                            color: '#5D2919',
                            padding: '9px 24px',
                            borderRadius: '14px',
                            fontWeight: '900',
                            border: '1.5px solid rgba(255, 255, 255, 0.8)',
                            borderBottom: '3.5px solid #D89885',
                            cursor: 'pointer',
                            fontSize: '13px',
                            whiteSpace: 'nowrap',
                            boxShadow: '0 10px 20px -2px rgba(110, 45, 25, 0.38), 0 4px 8px rgba(110, 45, 25, 0.22), inset 0 2px 2px #fff, inset 0 -2px 4px rgba(140, 50, 25, 0.35)'
                        }}
                    >
                        लॉगिन करें
                    </button>
                </div>
            </nav>

            {/* Main Content Section */}
            <main className="apps-main-section" style={{ maxWidth: '980px', margin: '0 auto', padding: '115px 20px 50px' }}>
                
                {/* 🌟 2 Main Download Cards (High Contrast, Deep Shadow, Center Orbs) */}
                <div className="apps-grid anim-fade-up" style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '32px',
                    marginBottom: '40px'
                }}>
                    
                    {/* 📱 1. Android Mobile App Card (Native Android Green Clay Theme) */}
                    <div className="clay-card-3d" style={{
                        padding: '44px 32px 36px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'center',
                        background: 'linear-gradient(150deg, #10B981 0%, #047857 100%)',
                        border: '1.5px solid rgba(255, 255, 255, 0.28)',
                        boxShadow: '0 28px 56px -10px rgba(4, 120, 87, 0.45), 0 10px 22px -4px rgba(4, 120, 87, 0.22), inset 0 3px 4px rgba(255, 255, 255, 0.45), inset 0 -6px 12px rgba(0, 0, 0, 0.35)'
                    }}>
                        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 3 }}>
                            {/* Centered 3D Circular Orb with Intense 45° Cast Shadow */}
                            <div style={{ position: 'relative', marginBottom: '22px' }}>
                                <div style={{
                                    position: 'absolute',
                                    top: '12px',
                                    left: '12px',
                                    width: '86px',
                                    height: '86px',
                                    borderRadius: '50%',
                                    background: 'radial-gradient(circle, rgba(0, 0, 0, 0.45) 0%, transparent 70%)',
                                    filter: 'blur(8px)',
                                    zIndex: 1,
                                    pointerEvents: 'none'
                                }} />
                                <div className="anim-float" style={{
                                    width: '86px',
                                    height: '86px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(145deg, #34D399 0%, #059669 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '12px 16px 24px -2px rgba(0, 0, 0, 0.4), inset 0 2px 3px rgba(255, 255, 255, 0.6), inset 0 -3px 4px rgba(0, 0, 0, 0.4)',
                                    border: '2px solid rgba(255, 255, 255, 0.65)',
                                    position: 'relative',
                                    zIndex: 2
                                }}>
                                    <Smartphone size={42} color="#FFFFFF" strokeWidth={2.4} />
                                </div>
                            </div>

                            {/* Card Title */}
                            <h2 style={{
                                fontSize: '24px',
                                fontWeight: '950',
                                color: '#FFFFFF',
                                margin: '0 0 26px 0',
                                letterSpacing: '-0.3px',
                                textShadow: '0 2px 4px rgba(0, 0, 0, 0.35)'
                            }}>
                                VoterAction मोबाइल (Android)
                            </h2>
                        </div>

                        {/* Raised 3D Download Button & Metadata */}
                        <div style={{ width: '100%', position: 'relative', zIndex: 3 }}>
                            <a
                                href="/apps/voteraction.apk"
                                download
                                className="clay-btn-pressable"
                                style={{
                                    width: '100%',
                                    height: '54px',
                                    borderRadius: '999px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '10px',
                                    background: 'linear-gradient(145deg, #FFFFFF 0%, #F0FDF4 100%)',
                                    color: '#047857',
                                    fontSize: '16.5px',
                                    fontWeight: '950',
                                    textDecoration: 'none',
                                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                    borderBottom: '4.5px solid #A7F3D0',
                                    boxShadow: '0 16px 32px -4px rgba(0, 0, 0, 0.28), 0 6px 14px -2px rgba(0, 0, 0, 0.15), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(4, 120, 87, 0.2)'
                                }}
                            >
                                <Download size={21} strokeWidth={2.6} /> डाउनलोड APK (Android)
                            </a>
                            <p style={{ fontSize: '13px', color: '#DAEBE3', marginTop: '14px', textAlign: 'center', fontWeight: '800', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                                नवीनतम वर्जन: v1.1.1 • साइज: ~3.8 MB
                            </p>
                        </div>
                    </div>

                    {/* 💻 2. Windows Desktop App Card (Native Windows Blue Clay Theme) */}
                    <div className="clay-card-3d" style={{
                        padding: '44px 32px 36px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'center',
                        background: 'linear-gradient(150deg, #0284C7 0%, #0369A1 100%)',
                        border: '1.5px solid rgba(255, 255, 255, 0.28)',
                        boxShadow: '0 28px 56px -10px rgba(3, 105, 161, 0.45), 0 10px 22px -4px rgba(3, 105, 161, 0.22), inset 0 3px 4px rgba(255, 255, 255, 0.45), inset 0 -6px 12px rgba(0, 0, 0, 0.35)'
                    }}>
                        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 3 }}>
                            {/* Centered 3D Circular Orb with Intense 45° Cast Shadow */}
                            <div style={{ position: 'relative', marginBottom: '22px' }}>
                                <div style={{
                                    position: 'absolute',
                                    top: '12px',
                                    left: '12px',
                                    width: '86px',
                                    height: '86px',
                                    borderRadius: '50%',
                                    background: 'radial-gradient(circle, rgba(0, 0, 0, 0.45) 0%, transparent 70%)',
                                    filter: 'blur(8px)',
                                    zIndex: 1,
                                    pointerEvents: 'none'
                                }} />
                                <div className="anim-float" style={{
                                    width: '86px',
                                    height: '86px',
                                    borderRadius: '50%',
                                    background: 'linear-gradient(145deg, #38BDF8 0%, #0284C7 100%)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    boxShadow: '12px 16px 24px -2px rgba(0, 0, 0, 0.4), inset 0 2px 3px rgba(255, 255, 255, 0.6), inset 0 -3px 4px rgba(0, 0, 0, 0.4)',
                                    border: '2px solid rgba(255, 255, 255, 0.65)',
                                    position: 'relative',
                                    zIndex: 2
                                }}>
                                    <Monitor size={42} color="#FFFFFF" strokeWidth={2.4} />
                                </div>
                            </div>

                            {/* Card Title */}
                            <h2 style={{
                                fontSize: '24px',
                                fontWeight: '950',
                                color: '#FFFFFF',
                                margin: '0 0 26px 0',
                                letterSpacing: '-0.3px',
                                textShadow: '0 2px 4px rgba(0, 0, 0, 0.35)'
                            }}>
                                VoterAction डेस्कटॉप (Windows)
                            </h2>
                        </div>

                        {/* Raised 3D Download Button & Metadata */}
                        <div style={{ width: '100%', position: 'relative', zIndex: 3 }}>
                            <a
                                href="/apps/voteraction_setup.exe"
                                download
                                className="clay-btn-pressable"
                                style={{
                                    width: '100%',
                                    height: '54px',
                                    borderRadius: '999px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '10px',
                                    background: 'linear-gradient(145deg, #FFFFFF 0%, #F0F9FF 100%)',
                                    color: '#0369A1',
                                    fontSize: '16.5px',
                                    fontWeight: '950',
                                    textDecoration: 'none',
                                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                                    borderBottom: '4.5px solid #BAE6FD',
                                    boxShadow: '0 16px 32px -4px rgba(0, 0, 0, 0.28), 0 6px 14px -2px rgba(0, 0, 0, 0.15), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(3, 105, 161, 0.2)'
                                }}
                            >
                                <Download size={21} strokeWidth={2.6} /> डाउनलोड सेटअप (Windows EXE)
                            </a>
                            <p style={{ fontSize: '13px', color: '#E0F2FE', marginTop: '14px', textAlign: 'center', fontWeight: '800', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                                नवीनतम वर्जन: v1.1.1 • साइज: ~180 MB
                            </p>
                        </div>
                    </div>
                </div>

                {/* 🌟 Features Card (Claymorphic Theme Style) */}
                <div className="clay-card-3d anim-fade-up anim-delay-1" style={{
                    padding: '32px 36px',
                    marginBottom: '32px',
                    background: 'linear-gradient(150deg, #FFFFFF 0%, #F5F1E8 100%)',
                    border: '1.5px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 20px 40px -8px rgba(101, 113, 102, 0.18), 0 6px 14px -2px rgba(0, 0, 0, 0.05), inset 0 2px 2px #FFFFFF'
                }}>
                    <h3 style={{
                        fontSize: '20px',
                        fontWeight: '950',
                        color: '#1E2B20',
                        marginBottom: '20px',
                        letterSpacing: '-0.3px',
                        position: 'relative',
                        zIndex: 3
                    }}>
                        वोटरएक्शन ऐप्स की प्रमुख विशेषताएं
                    </h3>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '20px',
                        position: 'relative',
                        zIndex: 3
                    }}>
                        <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                background: 'linear-gradient(145deg, #DAEBE3, #B8D6C9)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 6px 12px rgba(28, 62, 50, 0.2), inset 0 1px 1px #fff'
                            }}>
                                <CheckCircle2 size={20} color="#1C3E32" strokeWidth={2.5} />
                            </div>
                            <div>
                                <h4 style={{ fontWeight: '900', fontSize: '15px', color: '#1E2B20', margin: '0 0 3px' }}>100% ऑफलाइन कार्यक्षमता</h4>
                                <p style={{ fontSize: '13px', color: '#556356', lineHeight: '1.5', margin: 0, fontWeight: '600' }}>नेटवर्क न होने पर भी मतदाता खोजें, पर्ची बनाएं और संपर्क दर्ज करें।</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                background: 'linear-gradient(145deg, #CFE8F0, #99CDD8)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 6px 12px rgba(20, 75, 90, 0.2), inset 0 1px 1px #fff'
                            }}>
                                <ShieldCheck size={20} color="#0E4450" strokeWidth={2.5} />
                            </div>
                            <div>
                                <h4 style={{ fontWeight: '900', fontSize: '15px', color: '#1E2B20', margin: '0 0 3px' }}>ऑटो सिंक व सुरक्षित स्टोरेज</h4>
                                <p style={{ fontSize: '13px', color: '#556356', lineHeight: '1.5', margin: 0, fontWeight: '600' }}>इंटरनेट आते ही डेटा अपने आप सर्वर पर सुरक्षित हो जाता है।</p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                            <div style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                background: 'linear-gradient(145deg, #FDE8D3, #F3C3B2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                boxShadow: '0 6px 12px rgba(110, 45, 25, 0.2), inset 0 1px 1px #fff'
                            }}>
                                <Zap size={20} color="#78350F" strokeWidth={2.5} />
                            </div>
                            <div>
                                <h4 style={{ fontWeight: '900', fontSize: '15px', color: '#1E2B20', margin: '0 0 3px' }}>हवा में लाइव अपडेट्स (OTA)</h4>
                                <p style={{ fontSize: '13px', color: '#556356', lineHeight: '1.5', margin: 0, fontWeight: '600' }}>नए फीचर्स बिना अनइंस्टॉल किए ऑटोमैटिकली अपडेट हो जाते हैं।</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 🌟 Direct WhatsApp Support (Deep Pine Clay Theme Banner) */}
                <div className="anim-fade-up anim-delay-2" style={{
                    background: 'linear-gradient(145deg, #1C3E32 0%, #102920 100%)',
                    color: 'white',
                    padding: '28px 36px',
                    borderRadius: '28px',
                    border: '1.5px solid rgba(255, 255, 255, 0.15)',
                    boxShadow: '0 24px 48px -12px rgba(16, 41, 32, 0.45), inset 0 2px 3px rgba(255, 255, 255, 0.22), inset 0 -3px 6px rgba(0, 0, 0, 0.4)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '20px',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                    <div style={{ position: 'relative', zIndex: 2 }}>
                        <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: 'rgba(218, 235, 227, 0.15)',
                            backdropFilter: 'blur(8px)',
                            border: '1px solid rgba(218, 235, 227, 0.3)',
                            padding: '3px 12px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: '800',
                            color: '#DAEBE3',
                            marginBottom: '8px'
                        }}>
                            💬 24x7 सहायता उपलब्ध
                        </div>
                        <h4 style={{ fontSize: '20px', fontWeight: '950', margin: '0 0 4px 0', letterSpacing: '-0.3px' }}>ऐप इंस्टॉलेशन में कोई समस्या?</h4>
                        <p style={{ fontSize: '13.5px', color: 'rgba(218, 235, 227, 0.9)', margin: 0, fontWeight: '600' }}>हमारी तकनीकी टीम से व्हाट्सएप पर तुरंत सहायता प्राप्त करें।</p>
                    </div>
                    <a
                        href="https://wa.me/919723338321?text=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87,%20%E0%A4%AE%E0%A5%81%E0%A4%9D%E0%A5%87%20VoterAction%20%E0%A4%8F%E0%A4%AA%E0%A5%8D%E0%A4%AA%20%E0%A4%A1%E0%A4%BE%E0%A4%89%E0%A4%A8%E0%A4%B2%E0%A5%8B%E0%A4%A1/%E0%A4%87%E0%A4%82%E0%A4%B8%E0%A5%8D%E0%A4%9F%E0%A5%89%E0%A4%B2%20%E0%A4%AE%E0%A5%87%E0%A4%82%20%E0%A4%B8%E0%A4%B9%E0%A4%AE%E0%A4%AF%E0%A4%A4%E0%A4%BE%20%E0%A4%9A%E0%A4%BE%E0%A4%B9%E0%A4%BF%E0%A4%8F%E0%A5%A4"
                        target="_blank"
                        rel="noreferrer"
                        className="clay-btn-pressable"
                        style={{
                            background: '#16A34A',
                            color: 'white',
                            padding: '12px 24px',
                            borderRadius: '999px',
                            fontWeight: '900',
                            fontSize: '14px',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            border: '1px solid rgba(255, 255, 255, 0.4)',
                            borderBottom: '3.5px solid #0E7043',
                            boxShadow: '0 8px 18px rgba(0, 0, 0, 0.3)',
                            position: 'relative',
                            zIndex: 2
                        }}
                    >
                        <MessageSquare size={17} /> व्हाट्सएप सपोर्ट
                    </a>
                </div>
            </main>

            {/* Exclusive Theme Footer */}
            <footer style={{
                background: 'rgba(255, 255, 255, 0.75)',
                backdropFilter: 'blur(12px)',
                borderTop: '1px solid rgba(207, 214, 196, 0.6)',
                padding: '14px 5%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: '#657166',
                fontSize: '12px',
                zIndex: 10,
                flexWrap: 'wrap',
                gap: '8px'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: '800', color: '#1E2B20', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Shield size={14} color="#16A34A" /> तकनीकी सहायता:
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
                            padding: '4px 12px',
                            borderRadius: '999px',
                            fontWeight: '800',
                            fontSize: '11.5px',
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
                            color: '#1E2B20',
                            textDecoration: 'none',
                            fontWeight: '800',
                            fontSize: '12px'
                        }}
                    >
                        <Mail size={13} color="#16A34A" /> voteraction1010@gmail.com
                    </a>
                </div>

                <div style={{ color: '#657166', fontSize: '11.5px', fontWeight: '700' }}>
                    © 2026 VoterAction • सर्वाधिकार सुरक्षित
                </div>
            </footer>
        </div>
    );
}
