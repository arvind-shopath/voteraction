'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Smartphone,
  LogIn,
  Menu,
  X,
  Compass,
  Tag,
  BookOpen,
  PhoneCall,
  Sparkles
} from 'lucide-react';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';
import { isInstalledOrNativeApp } from '@/lib/app-utils';

interface LandingNavProps {
  currentLang?: AppLanguage;
  onLangChange?: (lang: AppLanguage) => void;
  onLogoClick?: (e: React.MouseEvent) => void;
}

export default function LandingNav({ currentLang, onLangChange, onLogoClick }: LandingNavProps) {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const [isApp, setIsApp] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Sync language with localStorage
  useEffect(() => {
    const sync = () => {
      const active = getActiveLanguage();
      setLang(active);
    };

    sync();

    window.addEventListener('app_language_change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('app_language_change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Parent override for currentLang
  useEffect(() => {
    if (currentLang) {
      setLang(currentLang);
    }
  }, [currentLang]);

  // App detection: strictly show login button in app, never on public web
  useEffect(() => {
    const detectApp = () => {
      setIsApp(isInstalledOrNativeApp());
    };
    detectApp();

    // Check again in case Capacitor or WebView bridge initializes asynchronously
    const t1 = setTimeout(detectApp, 300);
    const t2 = setTimeout(detectApp, 1000);

    const handleResize = () => {
      if (window.innerWidth > 960) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleToggle = (newLang: AppLanguage) => {
    setActiveLanguage(newLang);
    setLang(newLang);
    if (onLangChange) onLangChange(newLang);
  };

  const navText = {
    hi: {
      brandSub: 'इलेक्शन कैंपेन ऐप',
      apps: 'एप्प डाउनलोड',
      deck: 'प्लेटफॉर्म टूर',
      pricing: 'प्राइस',
      blog: 'ब्लॉग',
      contact: 'संपर्क',
      demo: '🎯 फ्री डेमो',
      demoShort: '🎯 डेमो',
      login: 'लॉगइन'
    },
    en: {
      brandSub: 'Election Campaign App',
      apps: 'Download App',
      deck: 'Platform Tour',
      pricing: 'Pricing',
      blog: 'Blog',
      contact: 'Contact',
      demo: '🎯 Free Demo',
      demoShort: '🎯 Demo',
      login: 'Login'
    }
  }[lang];

  return (
    <>
      <style jsx global>{`
        .landing-header-container {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          max-width: 100vw;
          height: 68px;
          background: rgba(255, 255, 255, 0.96);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(207, 214, 196, 0.7);
          z-index: 1000;
          box-sizing: border-box;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 4%;
          transition: height 0.2s ease, padding 0.2s ease;
        }

        .landing-logo-link {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          text-decoration: none;
          flex-shrink: 0;
          user-select: none;
        }

        .landing-logo-badge {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: #FFFFFF;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 6px 14px -2px rgba(194, 65, 12, 0.3), inset 0 2px 2px #fff;
          border: 1.5px solid rgba(194, 65, 12, 0.45);
          flex-shrink: 0;
          transition: width 0.2s ease, height 0.2s ease;
        }

        .landing-logo-img {
          height: 28px;
          width: auto;
          object-fit: contain;
          transition: height 0.2s ease;
        }

        .landing-brand-text {
          display: flex;
          flex-direction: column;
          line-height: 1;
        }

        .landing-brand-title {
          font-size: 23px;
          font-weight: 950;
          letter-spacing: -0.03em;
          color: #1E2B20;
          white-space: nowrap;
          transition: font-size 0.2s ease;
        }

        .landing-brand-sub {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2px;
          color: #15803D;
          text-transform: uppercase;
          margin-top: 3px;
          white-space: nowrap;
        }

        .landing-nav-right {
          display: flex;
          align-items: center;
          gap: 14px;
          flex-shrink: 0;
        }

        .landing-lang-toggle {
          display: flex;
          background: #F1F5F9;
          padding: 3px;
          border-radius: 10px;
          border: 1px solid rgba(207, 214, 196, 0.7);
          flex-shrink: 0;
        }

        .landing-lang-btn {
          padding: 5px 13px;
          font-size: 12px;
          font-weight: 800;
          border-radius: 7px;
          border: none;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }

        .nav-links-desktop {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .nav-link-item {
          color: #2D372E;
          text-decoration: none;
          font-weight: 800;
          font-size: 14px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: color 0.15s ease;
          white-space: nowrap;
        }

        .nav-link-item:hover {
          color: #C2410C;
        }

        .landing-login-btn {
          background: linear-gradient(145deg, #16A34A 0%, #15803D 100%);
          color: #FFFFFF !important;
          padding: 8px 18px;
          border-radius: 999px;
          font-weight: 950;
          font-size: 13.5px;
          text-decoration: none;
          border: 1.5px solid rgba(255, 255, 255, 0.4);
          border-bottom: 3px solid #14532D;
          box-shadow: 0 4px 12px rgba(21, 128, 61, 0.35);
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .landing-demo-btn {
          background: linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%);
          color: #5D2919 !important;
          padding: 8px 20px;
          border-radius: 999px;
          font-weight: 950;
          font-size: 13.5px;
          text-decoration: none;
          border: 1.5px solid rgba(255, 255, 255, 0.85);
          border-bottom: 3px solid #D89885;
          box-shadow: 0 6px 16px rgba(194, 65, 12, 0.22);
          display: inline-flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .landing-hamburger-btn {
          display: none;
          background: #FFFFFF;
          border: 1.5px solid rgba(207, 214, 196, 0.9);
          border-radius: 10px;
          width: 38px;
          height: 38px;
          align-items: center;
          justify-content: center;
          color: #1E293B;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(0,0,0,0.06);
          flex-shrink: 0;
          padding: 0;
          transition: background 0.15s ease, transform 0.15s ease;
        }

        .landing-hamburger-btn:active {
          transform: scale(0.94);
        }

        /* Mobile Dropdown Drawer */
        .landing-mobile-menu {
          position: fixed;
          top: 68px;
          left: 0;
          width: 100%;
          max-height: calc(100vh - 68px);
          overflow-y: auto;
          background: rgba(255, 255, 255, 0.98);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-bottom: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 16px 36px rgba(15, 23, 42, 0.15);
          padding: 16px 20px 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          z-index: 999;
          animation: slideDownNav 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes slideDownNav {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .landing-mobile-menu-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-radius: 12px;
          background: #F8FAFC;
          color: #1E293B;
          font-weight: 800;
          font-size: 15px;
          text-decoration: none;
          border: 1px solid #E2E8F0;
          transition: background 0.15s ease, border-color 0.15s ease;
        }

        .landing-mobile-menu-link:hover,
        .landing-mobile-menu-link:active {
          background: #FFF7ED;
          border-color: #FDBA74;
          color: #C2410C;
        }

        /* Responsive Breakpoints */
        @media (max-width: 960px) {
          .nav-links-desktop {
            display: none !important;
          }
          .landing-hamburger-btn {
            display: flex !important;
          }
        }

        @media (max-width: 680px) {
          .landing-header-container {
            height: 60px;
            padding: 0 12px;
          }
          .landing-mobile-menu {
            top: 60px;
            max-height: calc(100vh - 60px);
          }
          .landing-logo-link {
            gap: 8px;
          }
          .landing-logo-badge {
            width: 36px;
            height: 36px;
            border-radius: 10px;
          }
          .landing-logo-img {
            height: 24px;
          }
          .landing-brand-title {
            font-size: 19px;
          }
          .landing-brand-sub {
            font-size: 8px;
            letter-spacing: 1px;
            margin-top: 2px;
          }
          .landing-nav-right {
            gap: 7px;
          }
          .landing-lang-btn {
            padding: 4px 8px;
            font-size: 11px;
          }
          .landing-login-btn {
            padding: 6px 12px;
            font-size: 12px;
            gap: 4px;
          }
          .landing-demo-btn {
            padding: 6px 13px;
            font-size: 12px;
            gap: 4px;
          }
          .landing-hamburger-btn {
            width: 34px;
            height: 34px;
          }
        }

        @media (max-width: 420px) {
          .landing-header-container {
            height: 56px;
            padding: 0 8px;
          }
          .landing-mobile-menu {
            top: 56px;
            max-height: calc(100vh - 56px);
            padding: 12px 14px 20px;
          }
          .landing-logo-link {
            gap: 6px;
          }
          .landing-logo-badge {
            width: 32px;
            height: 32px;
            border-radius: 8px;
          }
          .landing-logo-img {
            height: 20px;
          }
          .landing-brand-title {
            font-size: 17px;
          }
          .landing-brand-sub {
            display: none !important;
          }
          .landing-nav-right {
            gap: 5px;
          }
          .landing-lang-toggle {
            padding: 2px;
          }
          .landing-lang-btn {
            padding: 3px 6px;
            font-size: 10.5px;
          }
          .landing-login-btn {
            padding: 5px 9px;
            font-size: 11.5px;
            border-bottom-width: 2px;
          }
          .landing-demo-btn {
            padding: 5px 9px;
            font-size: 11.5px;
            border-bottom-width: 2px;
          }
          .landing-hamburger-btn {
            width: 32px;
            height: 32px;
            border-radius: 8px;
          }
        }

        @media (max-width: 360px) {
          .landing-brand-title {
            font-size: 15px;
          }
          .landing-demo-full-text {
            display: none;
          }
          .landing-demo-short-text {
            display: inline;
          }
        }

        @media (min-width: 361px) {
          .landing-demo-full-text {
            display: inline;
          }
          .landing-demo-short-text {
            display: none;
          }
        }
      `}</style>

      <header className="landing-header-container">
        {/* VoterAction Brand Logo */}
        <Link
          href="/"
          onClick={(e) => {
            setMobileMenuOpen(false);
            if (onLogoClick) {
              onLogoClick(e);
            }
          }}
          className="landing-logo-link"
        >
          <div className="landing-logo-badge">
            <img
              src="/brand-icon.png?v=20260901"
              alt="VoterAction"
              className="landing-logo-img"
            />
          </div>
          <div className="landing-brand-text">
            <span className="landing-brand-title">
              Voter<span style={{ color: '#C2410C' }}>Action</span>
            </span>
            <span className="landing-brand-sub">
              {navText.brandSub}
            </span>
          </div>
        </Link>

        {/* Right Nav Area */}
        <div className="landing-nav-right">
          {/* 🌐 Sidebar-Style Language Switcher */}
          <div className="landing-lang-toggle">
            <button
              type="button"
              onClick={() => handleToggle('hi')}
              className="landing-lang-btn"
              style={{
                background: lang === 'hi' ? '#FFFFFF' : 'transparent',
                color: lang === 'hi' ? '#1E293B' : '#64748B',
                boxShadow: lang === 'hi' ? '0 1px 3px rgba(0,0,0,0.12)' : 'none'
              }}
            >
              हिंदी
            </button>
            <button
              type="button"
              onClick={() => handleToggle('en')}
              className="landing-lang-btn"
              style={{
                background: lang === 'en' ? '#FFFFFF' : 'transparent',
                color: lang === 'en' ? '#1E293B' : '#64748B',
                boxShadow: lang === 'en' ? '0 1px 3px rgba(0,0,0,0.12)' : 'none'
              }}
            >
              English
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="nav-links-desktop">
            <Link href="/apps" className="nav-link-item">
              <Smartphone size={16} color="#15803D" /> {navText.apps}
            </Link>
            <Link href="/deck" className="nav-link-item">
              {navText.deck}
            </Link>
            <Link href="/pricing" className="nav-link-item">
              {navText.pricing}
            </Link>
            <Link href="/blog" className="nav-link-item">
              {navText.blog}
            </Link>
            <Link href="/contact" className="nav-link-item">
              {navText.contact}
            </Link>
          </nav>

          {/* 🔑 LOGIN BUTTON: STRICTLY IN-APP ONLY (Never on public web) */}
          {isApp && (
            <Link
              href="/login"
              className="landing-login-btn clay-btn-pressable"
              onClick={() => setMobileMenuOpen(false)}
            >
              <LogIn size={14} />
              <span>{navText.login}</span>
            </Link>
          )}

          {/* 🎯 Free Demo Button */}
          <Link
            href="/demo"
            className="landing-demo-btn clay-btn-pressable"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span className="landing-demo-full-text">{navText.demo}</span>
            <span className="landing-demo-short-text">{navText.demoShort}</span>
          </Link>

          {/* 🍔 Mobile Hamburger Menu Toggle Button */}
          <button
            type="button"
            className="landing-hamburger-btn"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* 📱 Mobile Menu Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="landing-mobile-menu">
          <Link
            href="/apps"
            className="landing-mobile-menu-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Smartphone size={17} color="#15803D" />
              {navText.apps}
            </span>
            <span style={{ color: '#94A3B8', fontSize: '13px' }}>→</span>
          </Link>

          <Link
            href="/deck"
            className="landing-mobile-menu-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Compass size={17} color="#2563EB" />
              {navText.deck}
            </span>
            <span style={{ color: '#94A3B8', fontSize: '13px' }}>→</span>
          </Link>

          <Link
            href="/pricing"
            className="landing-mobile-menu-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Tag size={17} color="#C2410C" />
              {navText.pricing}
            </span>
            <span style={{ color: '#94A3B8', fontSize: '13px' }}>→</span>
          </Link>

          <Link
            href="/blog"
            className="landing-mobile-menu-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={17} color="#7C3AED" />
              {navText.blog}
            </span>
            <span style={{ color: '#94A3B8', fontSize: '13px' }}>→</span>
          </Link>

          <Link
            href="/contact"
            className="landing-mobile-menu-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <PhoneCall size={17} color="#059669" />
              {navText.contact}
            </span>
            <span style={{ color: '#94A3B8', fontSize: '13px' }}>→</span>
          </Link>

          {isApp && (
            <Link
              href="/login"
              className="landing-mobile-menu-link"
              onClick={() => setMobileMenuOpen(false)}
              style={{ background: '#ECFDF5', borderColor: '#A7F3D0', color: '#065F46' }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 950 }}>
                <LogIn size={17} color="#059669" />
                {navText.login} (Login)
              </span>
              <span style={{ color: '#059669', fontSize: '13px' }}>→</span>
            </Link>
          )}

          <Link
            href="/demo"
            className="landing-mobile-menu-link"
            onClick={() => setMobileMenuOpen(false)}
            style={{ background: '#FFF7ED', borderColor: '#FFEDD5', color: '#9A3412' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 950 }}>
              <Sparkles size={17} color="#EA580C" />
              {navText.demo}
            </span>
            <span style={{ color: '#EA580C', fontSize: '13px' }}>→</span>
          </Link>
        </div>
      )}
    </>
  );
}
