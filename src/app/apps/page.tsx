'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Download, Monitor, Smartphone, ShieldCheck, Zap, MessageSquare, CheckCircle2, Shield, Mail } from 'lucide-react';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';

export default function AppDownloadPage() {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';

  const handleLangSwitch = (newLang: AppLanguage) => {
    setActiveLanguage(newLang);
    setLang(newLang);
  };

  useEffect(() => {
    setLang(getActiveLanguage());

    const handleLangSync = () => {
      setLang(getActiveLanguage());
    };

    window.addEventListener('app_language_change', handleLangSync);
    window.addEventListener('storage', handleLangSync);
    return () => {
      window.removeEventListener('app_language_change', handleLangSync);
      window.removeEventListener('storage', handleLangSync);
    };
  }, []);

  const t = {
    hi: {
      androidTitle: 'VoterAction मोबाइल (Android)',
      androidBtn: 'डाउनलोड APK (Android)',
      androidMeta: 'नवीनतम वर्जन: v1.1.1 • साइज: ~3.8 MB',
      windowsTitle: 'VoterAction डेस्कटॉप (Windows)',
      windowsBtn: 'डाउनलोड सेटअप (Windows EXE)',
      windowsMeta: 'नवीनतम वर्जन: v1.1.1 • साइज: ~180 MB',
      featuresTitle: 'वोटरएक्शन ऐप्स की प्रमुख विशेषताएं',
      feat1Title: '100% ऑफलाइन कार्यक्षमता',
      feat1Desc: 'नेटवर्क न होने पर भी मतदाता खोजें, पर्ची बनाएं और संपर्क दर्ज करें।',
      feat2Title: 'ऑटो सिंक व सुरक्षित स्टोरेज',
      feat2Desc: 'इंटरनेट आते ही डेटा अपने आप सर्वर पर सुरक्षित हो जाता है।',
      feat3Title: 'हवा में लाइव अपडेट्स (OTA)',
      feat3Desc: 'नए फीचर्स बिना अनइंस्टॉल किए ऑटोमैटिकली अपडेट हो जाते हैं।',
      supportBadge: '💬 24x7 सहायता उपलब्ध',
      supportTitle: 'ऐप इंस्टॉलेशन में कोई समस्या?',
      supportDesc: 'हमारी तकनीकी टीम से व्हाट्सएप पर तुरंत सहायता प्राप्त करें।',
      supportBtn: 'व्हाट्सएप सपोर्ट',
      footerTech: 'तकनीकी सहायता:',
      footerWa: 'व्हाट्सएप सहायता',
      footerCopy: '© 2026 VoterAction • सर्वाधिकार सुरक्षित',
      waMessage: 'नमस्ते, मुझे VoterAction ऐप डाउनलोड और इंस्टॉलेशन में सहायता चाहिए।'
    },
    en: {
      androidTitle: 'VoterAction Mobile (Android)',
      androidBtn: 'Download APK (Android)',
      androidMeta: 'Latest Version: v1.1.1 • Size: ~3.8 MB',
      windowsTitle: 'VoterAction Desktop (Windows)',
      windowsBtn: 'Download Setup (Windows EXE)',
      windowsMeta: 'Latest Version: v1.1.1 • Size: ~180 MB',
      featuresTitle: 'Key Features of VoterAction Apps',
      feat1Title: '100% Offline Capability',
      feat1Desc: 'Search voters, generate slips, and log contacts even with zero internet coverage.',
      feat2Title: 'Auto Sync & Secure Storage',
      feat2Desc: 'All field data automatically syncs safely to cloud server whenever internet is detected.',
      feat3Title: 'Over-The-Air Updates (OTA)',
      feat3Desc: 'Receive brand-new campaign features instantly without manual uninstall or re-setup.',
      supportBadge: '💬 24x7 Support Available',
      supportTitle: 'Need help installing the App?',
      supportDesc: 'Get immediate direct assistance from our technical team on WhatsApp.',
      supportBtn: 'WhatsApp Support',
      footerTech: 'Technical Support:',
      footerWa: 'WhatsApp Help',
      footerCopy: '© 2026 VoterAction • All Rights Reserved',
      waMessage: 'Hello, I need assistance downloading and installing the VoterAction App.'
    }
  }[lang];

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
          .nav-links-desktop { display: none !important; }
          .apps-main-section { padding: 95px 16px 40px !important; }
        }
      `}</style>

      {/* 🧭 Unified Landing Header */}
      <LandingNav currentLang={lang} onLangChange={handleLangSwitch} />

      {/* Main Content Section */}
      <main className="apps-main-section" style={{ maxWidth: '980px', margin: '0 auto', padding: '115px 20px 50px' }}>
        
        {/* 🌟 2 Main Download Cards */}
        <div className="apps-grid anim-fade-up" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '32px',
          marginBottom: '40px'
        }}>
          
          {/* 📱 1. Android Mobile App Card */}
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
              {/* Centered 3D Circular Orb */}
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
                {t.androidTitle}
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
                <Download size={21} strokeWidth={2.6} /> {t.androidBtn}
              </a>
              <p style={{ fontSize: '13px', color: '#DAEBE3', marginTop: '14px', textAlign: 'center', fontWeight: '800', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                {t.androidMeta}
              </p>
            </div>
          </div>

          {/* 💻 2. Windows Desktop App Card */}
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
              {/* Centered 3D Circular Orb */}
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
                {t.windowsTitle}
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
                <Download size={21} strokeWidth={2.6} /> {t.windowsBtn}
              </a>
              <p style={{ fontSize: '13px', color: '#E0F2FE', marginTop: '14px', textAlign: 'center', fontWeight: '800', textShadow: '0 1px 2px rgba(0,0,0,0.3)' }}>
                {t.windowsMeta}
              </p>
            </div>
          </div>
        </div>

        {/* 🌟 Features Card */}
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
            {t.featuresTitle}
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
                <h4 style={{ fontWeight: '900', fontSize: '15px', color: '#1E2B20', margin: '0 0 3px' }}>{t.feat1Title}</h4>
                <p style={{ fontSize: '13px', color: '#556356', lineHeight: '1.5', margin: 0, fontWeight: '600' }}>{t.feat1Desc}</p>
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
                <h4 style={{ fontWeight: '900', fontSize: '15px', color: '#1E2B20', margin: '0 0 3px' }}>{t.feat2Title}</h4>
                <p style={{ fontSize: '13px', color: '#556356', lineHeight: '1.5', margin: 0, fontWeight: '600' }}>{t.feat2Desc}</p>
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
                <h4 style={{ fontWeight: '900', fontSize: '15px', color: '#1E2B20', margin: '0 0 3px' }}>{t.feat3Title}</h4>
                <p style={{ fontSize: '13px', color: '#556356', lineHeight: '1.5', margin: 0, fontWeight: '600' }}>{t.feat3Desc}</p>
              </div>
            </div>
          </div>
        </div>

        {/* 🌟 Direct WhatsApp Support */}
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
              {t.supportBadge}
            </div>
            <h4 style={{ fontSize: '20px', fontWeight: '950', margin: '0 0 4px 0', letterSpacing: '-0.3px' }}>{t.supportTitle}</h4>
            <p style={{ fontSize: '13.5px', color: 'rgba(218, 235, 227, 0.9)', margin: 0, fontWeight: '600' }}>{t.supportDesc}</p>
          </div>
          <a
            href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(t.waMessage)}`}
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
            <MessageSquare size={17} /> {t.supportBtn}
          </a>
        </div>
      </main>

      {/* ⚓ Shared Landing Footer */}
      <LandingFooter lang={lang} />
    </div>
  );
}
