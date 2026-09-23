'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { signIn } from '@/hooks/useSafeSession';
import { useSession } from '@/hooks/useSafeSession';
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Shield,
  Zap,
  ChevronRight,
  Database,
  BarChart3,
  Smartphone,
  Lock,
  Globe,
  Users,
  User,
  MapPin,
  Handshake,
  Phone,
  Mail,
  MessageSquare,
  CheckCircle2,
  Sparkles,
  Send,
  Loader2
} from 'lucide-react';
import { submitLead } from '@/app/actions/lead';
import { isInstalledOrNativeApp } from '@/lib/app-utils';

export default function LandingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isNativeApp, setIsNativeApp] = useState(false);

  // Contact Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    assembly: '',
    role: 'प्रत्याशी (MLA / Candidate)',
    message: ''
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const [demoLoadingRole, setDemoLoadingRole] = useState<string | null>(null);

  useEffect(() => {
    setIsNativeApp(isInstalledOrNativeApp());
    if (status === "authenticated") {
      const user = session?.user as any;
      if (user?.role === "ADMIN" || user?.role === "SUPERADMIN") {
        window.location.replace("/admin");
      } else if (user?.status?.toLowerCase() === "active") {
        window.location.replace("/dashboard");
      } else {
        window.location.replace("/pending");
      }
    }
  }, [status, session]);

  // 🌟 Lazy Scroll-Reveal Animation (triggers only when scrolled into viewport)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    const elements = document.querySelectorAll('.scroll-reveal');
    elements.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, []);

  const handleLoginRedirect = () => {
    router.push("/login");
  };

  const handleDemoLogin = async (mobile: string, roleName: string) => {
    setDemoLoadingRole(roleName);
    try {
      localStorage.removeItem('va_cached_session');
      localStorage.removeItem('effectiveRole');
      localStorage.removeItem('effectiveWorkerType');
      localStorage.removeItem('simulationPersona');
      localStorage.removeItem('va_active_assembly_id');
      localStorage.removeItem('va_active_assembly_name');
      localStorage.removeItem('va_active_assembly_number');
      // Purge stale assembly-level caches so fresh demo data hydrates accurately
      try {
        Object.keys(localStorage).forEach(k => {
          if (k.startsWith('dash_cache_') || k.startsWith('va_booths_') || k.startsWith('va_stations_') || k.startsWith('va_events_')) {
            localStorage.removeItem(k);
          }
        });
      } catch {}

      const res = await signIn('credentials', {
        mobile,
        password: 'demo123',
        redirect: false,
      });

      if (res?.error) {
        window.location.href = `/login?demoMobile=${mobile}`;
      } else {
        try {
          const sRes = await fetch('/api/auth/session').then(r => r.json()).catch(() => null);
          if (sRes?.user?.assemblyId) {
            localStorage.setItem('va_active_assembly_id', String(sRes.user.assemblyId));
            if (sRes.user.assemblyName) localStorage.setItem('va_active_assembly_name', sRes.user.assemblyName);
            if (sRes.user.assemblyNumber) localStorage.setItem('va_active_assembly_number', String(sRes.user.assemblyNumber));
          }
        } catch {}
        window.location.href = '/dashboard';
      }
    } catch (e: any) {
      window.location.href = `/login?demoMobile=${mobile}`;
    }
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError('');

    try {
      const res = await submitLead({
        name: formData.name,
        phone: formData.phone,
        assembly: formData.assembly,
        party: formData.role,
        message: formData.message
      });

      if (res.success) {
        setFormSubmitted(true);
        setFormData({ name: '', phone: '', assembly: '', role: 'प्रत्याशी (MLA / Candidate)', message: '' });
      } else {
        setFormError(res.error || 'सबमिट करने में समस्या आई। कृपया पुनः प्रयास करें।');
      }
    } catch (err: any) {
      setFormError('त्रुटि: ' + err.message);
    } finally {
      setFormSubmitting(false);
    }
  };

  if (status === "authenticated") {
    return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>डैशबोर्ड पर पुनर्निर्देशित किया जा रहा है...</div>;
  }

  return (
    <div style={{ background: 'linear-gradient(180deg, #DAEBE3 0%, #FDE8D3 35%, #F7F5F0 75%, #DAEBE3 100%) fixed', minHeight: '100vh', fontFamily: 'var(--font-inter)', overflowX: 'hidden' }}>
      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; padding: 0; overflow-x: hidden; width: 100%; background: linear-gradient(180deg, #DAEBE3 0%, #FDE8D3 35%, #F7F5F0 75%, #DAEBE3 100%) fixed !important; background-attachment: fixed !important; }
        
        /* 🌟 Smooth Entrance Animations */
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(24px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes floatSoft {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-5px);
          }
        }

        .anim-fade-up {
          animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .anim-delay-1 { animation-delay: 0.08s; }
        .anim-delay-2 { animation-delay: 0.16s; }
        .anim-delay-3 { animation-delay: 0.24s; }
        .anim-delay-4 { animation-delay: 0.32s; }
        .anim-delay-5 { animation-delay: 0.40s; }

        .anim-float {
          animation: floatSoft 4s ease-in-out infinite;
        }

        /* 🌟 Lazy Scroll-Reveal System (triggers as user scrolls to each item) */
        .scroll-reveal {
          opacity: 0;
          transform: translateY(32px);
          transition: opacity 0.75s cubic-bezier(0.16, 1, 0.3, 1), transform 0.75s cubic-bezier(0.16, 1, 0.3, 1);
          will-change: opacity, transform;
        }
        .scroll-reveal.is-revealed {
          opacity: 1;
          transform: translateY(0);
        }
        .reveal-delay-1 { transition-delay: 0.08s; }
        .reveal-delay-2 { transition-delay: 0.16s; }
        .reveal-delay-3 { transition-delay: 0.24s; }
        .reveal-delay-4 { transition-delay: 0.32s; }
        .reveal-delay-5 { transition-delay: 0.40s; }
        .reveal-delay-6 { transition-delay: 0.48s; }

        .grid-container {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 24px;
        }
        .contact-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 28px;
            align-items: stretch;
        }

        @media (max-width: 992px) {
            .grid-container { grid-template-columns: repeat(2, 1fr); }
            .contact-grid { grid-template-columns: 1fr; }
        }
        @media (max-width: 640px) {
            .grid-container { grid-template-columns: 1fr; gap: 18px; }
            .contact-grid { grid-template-columns: 1fr; gap: 20px; }
            .nav-container { padding: 10px 14px !important; }
            .hero-section { padding: 85px 14px 24px !important; }
            .features-section { padding: 32px 14px !important; }
            .contact-section { padding: 32px 14px !important; }
            .footer-container { flex-direction: column !important; gap: 8px !important; text-align: center; }
            .nav-app-btn span { display: none !important; }
        }

        /* 🎨 Rich Tactile 3D Clay Cards (Smooth Satin Clay + Top Radial Dome + Bevel Rim) */
        .clay-card-3d {
            position: relative;
            isolation: isolate;
            overflow: hidden;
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
                radial-gradient(ellipse at 35% 0%, rgba(255, 255, 255, 0.32) 0%, transparent 60%),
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

        /* 🌿 4-Pillar Wide Landscape Banner (Smooth Satin Forest Clay) */
        .wide-pillar-banner {
            position: relative;
            isolation: isolate;
            overflow: hidden;
        }
        .wide-pillar-banner::before {
            content: '';
            position: absolute;
            inset: 0;
            border-radius: inherit;
            pointer-events: none;
            background: 
                radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.22) 0%, transparent 65%),
                radial-gradient(ellipse at 50% 100%, rgba(0, 0, 0, 0.3) 0%, transparent 70%);
            z-index: 1;
        }
        .wide-pillar-banner::after {
            content: '';
            position: absolute;
            top: 0;
            left: 8%;
            right: 8%;
            height: 2px;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.75), transparent);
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

        /* 📝 Authentic Rounded Neumorphic Form Inset Input (Matching media_1790053486222.png) */
        .form-inset-input {
            width: 100%;
            height: 54px;
            border-radius: 999px;
            background: #EDF0EC;
            border: 1.5px solid rgba(207, 214, 196, 0.55);
            box-shadow: inset 4px 5px 9px rgba(101, 113, 102, 0.22), inset -4px -4px 8px #FFFFFF;
            display: flex;
            align-items: center;
            padding: 0 20px;
            gap: 12px;
            transition: all 0.22s ease;
            box-sizing: border-box;
        }
        .form-inset-input:focus-within {
            border-color: #4BB6CF !important;
            background: #FFFFFF !important;
            box-shadow: inset 3px 4px 7px rgba(75, 182, 207, 0.18), inset -3px -3px 6px #FFFFFF, 0 0 0 3px rgba(75, 182, 207, 0.25) !important;
        }

        .form-inset-textarea {
            width: 100%;
            border-radius: 22px;
            background: #EDF0EC;
            border: 1.5px solid rgba(207, 214, 196, 0.55);
            box-shadow: inset 4px 5px 9px rgba(101, 113, 102, 0.22), inset -4px -4px 8px #FFFFFF;
            padding: 14px 18px;
            transition: all 0.22s ease;
            box-sizing: border-box;
        }
        .form-inset-textarea:focus-within {
            border-color: #4BB6CF !important;
            background: #FFFFFF !important;
            box-shadow: inset 3px 4px 7px rgba(75, 182, 207, 0.18), inset -3px -3px 6px #FFFFFF, 0 0 0 3px rgba(75, 182, 207, 0.25) !important;
        }
      `}</style>

      {/* Navigation (Soft 3D Claymorphic Bar) */}
      <nav className="nav-container" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '14px 5%',
        position: 'fixed',
        top: 0,
        width: '100%',
        background: 'rgba(247, 245, 240, 0.88)',
        backdropFilter: 'blur(16px)',
        zIndex: 1000,
        borderBottom: '1px solid rgba(207, 214, 196, 0.6)',
        boxSizing: 'border-box'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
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
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
          {!isNativeApp && (
            <Link
              href="/apps"
              className="clay-btn-pressable nav-app-btn"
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
                fontSize: '12px',
                border: '1.5px solid rgba(207, 214, 196, 0.8)',
                borderBottom: '3px solid #BAC4B2',
                boxShadow: '0 8px 16px -2px rgba(45, 55, 45, 0.2), 0 3px 6px rgba(45, 55, 45, 0.1), inset 0 1.5px 2px #fff, inset 0 -2px 3px rgba(101, 113, 102, 0.18)',
                whiteSpace: 'nowrap'
              }}
            >
              <Smartphone size={15} color="#2D372E" /> <span>ऐप्स</span>
            </Link>
          )}
          <button
            onClick={handleLoginRedirect}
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
            लॉगिन
          </button>
        </div>
      </nav>

      {/* Hero Section (Organic 3D Wave Flow - Screenshot 1 & Reference Inspiration) */}
      <section className="hero-section" style={{
        padding: '115px 20px 32px',
        textAlign: 'center',
        background: 'linear-gradient(180deg, #DAEBE3 0%, #FDE8D3 40%, #F7F5F0 100%)',
        width: '100%',
        position: 'relative'
      }}>
        <div style={{ maxWidth: '840px', margin: '0 auto', position: 'relative', zIndex: 10 }}>
          
          {/* Brand Logo with 3D Elevation & Floating Animation */}
          <div className="anim-fade-up" style={{ marginBottom: '22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div className="anim-float" style={{
              width: '112px',
              height: '112px',
              borderRadius: '34px',
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 24px 44px -8px rgba(234, 88, 12, 0.38), 0 8px 18px -2px rgba(0, 0, 0, 0.08), inset 0 3px 3px #FFFFFF, inset 0 -3px 5px rgba(234, 88, 12, 0.15)',
              border: '2.5px solid rgba(255, 255, 255, 0.95)',
              position: 'relative'
            }}>
              <img 
                src="/brand-icon.png?v=20260901" 
                alt="VoterAction Emblem" 
                style={{ height: '74px', width: 'auto', objectFit: 'contain', filter: 'drop-shadow(0 8px 16px rgba(194, 65, 12, 0.4))' }} 
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', lineHeight: 1.1 }}>
              <span style={{ fontSize: 'clamp(34px, 6vw, 48px)', fontWeight: '950', letterSpacing: '-0.03em', color: '#1E2B20' }}>
                Voter<span style={{ color: '#C2410C', textShadow: '0 4px 18px rgba(194, 65, 12, 0.4)' }}>Action</span>
              </span>
              <span style={{ fontSize: '11px', fontWeight: '900', letterSpacing: '3px', color: '#15803D', textTransform: 'uppercase', marginTop: '5px' }}>
                इलेक्शन कैंपेन ऐप
              </span>
            </div>
          </div>

          {/* Equation Badge (3D Pill) */}
          <div className="anim-fade-up anim-delay-1" style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px',
            background: 'rgba(255, 255, 255, 0.85)',
            border: '1.5px solid rgba(207, 214, 196, 0.7)',
            padding: '9px 24px',
            borderRadius: '999px',
            marginBottom: '20px',
            boxShadow: '0 8px 18px -4px rgba(101, 113, 102, 0.12), inset 0 2px 2px #fff'
          }}>
            <Sparkles size={17} color="#C2410C" />
            <span style={{ fontSize: 'clamp(13.5px, 3.5vw, 16px)', fontWeight: '950', color: '#2D372E' }}>
              वोटर <span style={{ color: '#657166' }}>+</span> इंट्रैक्शन <span style={{ color: '#657166' }}>=</span> <span style={{ color: '#C2410C', textDecoration: 'underline', textDecorationColor: '#F3C3B2', textDecorationThickness: '3px' }}>VoterAction</span>
            </span>
          </div>

          <h1 className="anim-fade-up anim-delay-2" style={{
            fontSize: 'clamp(30px, 6.5vw, 56px)',
            fontWeight: '950',
            color: '#2D372E',
            lineHeight: '1.2',
            letterSpacing: '-0.02em',
            marginBottom: '14px'
          }}>
            आपका चुनाव, <span style={{ color: '#1A3F49' }}>हमारी तकनीक</span>
          </h1>
          <p className="anim-fade-up anim-delay-3" style={{
            fontSize: 'clamp(15px, 4vw, 18px)',
            color: '#657166',
            lineHeight: '1.6',
            marginBottom: '28px',
            maxWidth: '680px',
            margin: '0 auto 28px',
            fontWeight: '600'
          }}>
            इलेक्शन मैनेजमेंट के लिए सबसे आसान और आधुनिक एप्प।
          </p>

          {/* 3D Action Buttons (Direct Inspiration from Heses Roge in Reference Image) */}
          <div className="anim-fade-up anim-delay-4" style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <button 
              onClick={handleLoginRedirect} 
              className="clay-btn-pressable"
              style={{
                padding: '16px 36px',
                background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                color: '#5D2919',
                borderRadius: '22px',
                fontSize: '17px',
                fontWeight: '950',
                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                borderBottom: '4.5px solid #D89885',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                boxShadow: '0 20px 40px -4px rgba(110, 45, 25, 0.42), 0 8px 16px -2px rgba(110, 45, 25, 0.28), inset 0 2.5px 3px #FFFFFF, inset 0 -4px 6px rgba(140, 50, 25, 0.38)'
              }}
            >
              लॉगिन करें <ChevronRight size={20} />
            </button>

            {!isNativeApp && (
              <Link
                href="/apps"
                className="clay-btn-pressable"
                style={{
                  padding: '16px 30px',
                  background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F5EE 100%)',
                  color: '#2D372E',
                  border: '1.5px solid rgba(207, 214, 196, 0.9)',
                  borderBottom: '4.5px solid #BAC4B2',
                  borderRadius: '22px',
                  fontSize: '17px',
                  fontWeight: '950',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  boxShadow: '0 20px 40px -4px rgba(45, 55, 45, 0.25), 0 8px 16px -2px rgba(45, 55, 45, 0.16), inset 0 2.5px 3px #FFFFFF, inset 0 -4px 6px rgba(101, 113, 102, 0.22)'
                }}
              >
                <Smartphone size={20} color="#2D372E" /> ऐप डाउनलोड
              </Link>
            )}

            <a
              href="#contact-section"
              className="clay-btn-pressable"
              style={{
                padding: '16px 30px',
                background: 'linear-gradient(145deg, #A8D8E2 0%, #76B4C4 100%)',
                color: '#0E333C',
                borderRadius: '22px',
                fontSize: '17px',
                fontWeight: '950',
                border: '1.5px solid rgba(255, 255, 255, 0.8)',
                borderBottom: '4.5px solid #4D8F9E',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                boxShadow: '0 20px 40px -4px rgba(20, 75, 90, 0.42), 0 8px 16px -2px rgba(20, 75, 90, 0.25), inset 0 2.5px 3px #FFFFFF, inset 0 -4px 6px rgba(20, 75, 90, 0.38)'
              }}
            >
              <Users size={18} /> संपर्क व लाइव डेमो
            </a>
          </div>

          {/* 🎯 DEMO LOGIN 3D CARD (Unified Single Card - All Demo Roles with Same 3D Button) */}
          {!isNativeApp && (
            <div className="scroll-reveal" style={{
              background: '#FFFFFF',
              borderRadius: '36px',
              border: '2px solid rgba(255, 255, 255, 0.95)',
              padding: 'clamp(20px, 3vw, 26px) clamp(20px, 3.5vw, 32px)',
              boxShadow: '0 24px 50px -8px rgba(45, 60, 48, 0.2), 0 8px 18px -2px rgba(0, 0, 0, 0.06), inset 0 2px 2px #FFFFFF, inset 0 -3px 5px rgba(207, 214, 196, 0.35)',
              maxWidth: '940px',
              margin: '36px auto 0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '18px'
            }}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: 'linear-gradient(145deg, #FFF0DE, #FDE8D3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px',
                  boxShadow: '0 6px 14px -2px rgba(120, 50, 30, 0.25), inset 0 1px 1px #fff',
                  border: '1.5px solid #F3C3B2',
                  flexShrink: 0
                }}>
                  🎯
                </div>
                <h3 style={{ fontSize: '19px', fontWeight: '950', color: '#1E2B20', margin: 0, letterSpacing: '-0.3px' }}>
                  LIVE डेमो, वन क्लिक लॉगइन
                </h3>
              </div>

              {/* All Demo Login Buttons (Pure Hindi & Distinct Theme Palette Colors) */}
              <div style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '12px',
                width: '100%'
              }}>
                {[
                  {
                    role: 'प्रत्याशी',
                    mobile: '0000000000',
                    icon: '🏆',
                    bg: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                    color: '#5D2919',
                    borderBottom: '3.5px solid #D89885',
                    shadow: '0 8px 18px -2px rgba(120, 50, 30, 0.28), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(140, 50, 25, 0.3)'
                  },
                  {
                    role: 'इलेक्शन मैनेजर',
                    mobile: '0000000001',
                    icon: '👔',
                    bg: 'linear-gradient(145deg, #E2F0D9 0%, #C8E6C9 100%)',
                    color: '#1E4620',
                    borderBottom: '3.5px solid #A5D6A7',
                    shadow: '0 8px 18px -2px rgba(30, 70, 32, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(25, 60, 28, 0.25)'
                  },
                  {
                    role: 'बूथ अध्यक्ष',
                    mobile: '0000000002',
                    icon: '🚩',
                    bg: 'linear-gradient(145deg, #FEF3C7 0%, #FDE68A 100%)',
                    color: '#78350F',
                    borderBottom: '3.5px solid #FCD34D',
                    shadow: '0 8px 18px -2px rgba(120, 53, 15, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(100, 45, 12, 0.25)'
                  },
                  {
                    role: 'पन्ना प्रमुख',
                    mobile: '0000000003',
                    icon: '📋',
                    bg: 'linear-gradient(145deg, #DAEBE3 0%, #B8D6C9 100%)',
                    color: '#164E3D',
                    borderBottom: '3.5px solid #93C5AE',
                    shadow: '0 8px 18px -2px rgba(22, 78, 61, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(18, 65, 50, 0.25)'
                  },
                  {
                    role: 'ग्राउंड वर्कर',
                    mobile: '0000000004',
                    icon: '🚶',
                    bg: 'linear-gradient(145deg, #FFF1DC 0%, #F8D7A6 100%)',
                    color: '#6B4210',
                    borderBottom: '3.5px solid #E6BA7E',
                    shadow: '0 8px 18px -2px rgba(107, 66, 16, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(90, 55, 14, 0.25)'
                  },
                  {
                    role: 'पोलिंग स्टेशन इंचार्ज',
                    mobile: '0000000005',
                    icon: '🏢',
                    bg: 'linear-gradient(145deg, #F5EBE6 0%, #E8D3C7 100%)',
                    color: '#4A2E26',
                    borderBottom: '3.5px solid #CCAFA1',
                    shadow: '0 8px 18px -2px rgba(74, 46, 38, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -2px 3px rgba(60, 38, 32, 0.25)'
                  },
                ].map((demo, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleDemoLogin(demo.mobile, demo.role)}
                    disabled={demoLoadingRole !== null}
                    className="clay-btn-pressable"
                    style={{
                      background: demo.bg,
                      color: demo.color,
                      border: '1.5px solid rgba(255, 255, 255, 0.85)',
                      borderBottom: demo.borderBottom,
                      borderRadius: '999px',
                      padding: '11px 20px',
                      fontSize: '14.5px',
                      fontWeight: '950',
                      cursor: demoLoadingRole ? 'wait' : 'pointer',
                      boxShadow: demo.shadow,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {demoLoadingRole === demo.role ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>लॉगिन...</span>
                      </>
                    ) : (
                      <>
                        <span>{demo.icon} {demo.role}</span>
                        <ChevronRight size={15} />
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ============================================================ */}
      {/* 🌟 4-PILLAR CORE FLOW + 6 3D TACTILE FEATURE CARDS (Direct Inspiration from Reference Image media_1790051604377.png) */}
      {/* ============================================================ */}
      <section className="features-section" style={{ padding: '48px 5%', background: '#F7F5F0', width: '100%' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          
          {/* Section Header */}
          <div className="scroll-reveal" style={{ textAlign: 'center', marginBottom: '36px' }}>
            <span style={{ 
              color: '#1E3F31', 
              fontWeight: '900', 
              fontSize: '12px', 
              textTransform: 'uppercase', 
              background: '#DAEBE3', 
              padding: '6px 20px', 
              borderRadius: '999px',
              boxShadow: '0 4px 10px rgba(101, 113, 102, 0.12), inset 0 1px 1px #fff'
            }}>
              शक्तिशाली चुनावी टूल्स
            </span>
            <h2 style={{ fontSize: 'clamp(26px, 5.5vw, 42px)', fontWeight: '950', color: '#1E2B20', marginTop: '14px', letterSpacing: '-0.5px' }}>
              चुनाव जीतने के आधुनिक टूल्स
            </h2>
          </div>

          {/* 🌿 WIDE 4-PILLAR LANDSCAPE BANNER (Tactile Satin Clay + Organic Leaf Silhouettes - Matching Rennale Renuelly Reference) */}
          <div className="wide-pillar-banner scroll-reveal reveal-delay-1" style={{
            background: 'linear-gradient(150deg, #163C2E 0%, #0C241B 100%)',
            borderRadius: '36px',
            padding: 'clamp(28px, 4vw, 38px) clamp(20px, 3vw, 32px)',
            marginBottom: '36px',
            boxShadow: '0 24px 48px -10px rgba(10, 30, 22, 0.45), inset 0 3px 4px rgba(255, 255, 255, 0.3), inset 0 -5px 8px rgba(0, 0, 0, 0.45)',
            border: '1.5px solid rgba(255, 255, 255, 0.2)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* 🍃 Organic Layered Leaf & Wave Silhouettes (Exact match from reference media_1790053968344.png) */}
            <svg
              preserveAspectRatio="none"
              viewBox="0 0 1000 200"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 1,
                opacity: 0.6
              }}
            >
              {/* Organic wave underlay */}
              <path
                d="M0,200 L0,110 Q125,40 250,110 T500,110 T750,110 T1000,110 L1000,200 Z"
                fill="rgba(255, 255, 255, 0.035)"
              />
              {/* Pointed leaf/arch contours framing each pillar */}
              <path
                d="M25,200 C25,70 125,20 125,20 C125,20 225,70 225,200 Z"
                fill="rgba(255, 255, 255, 0.04)"
              />
              <path
                d="M275,200 C275,70 375,20 375,20 C375,20 475,70 475,200 Z"
                fill="rgba(255, 255, 255, 0.04)"
              />
              <path
                d="M525,200 C525,70 625,20 625,20 C625,20 725,70 725,200 Z"
                fill="rgba(255, 255, 255, 0.04)"
              />
              <path
                d="M775,200 C775,70 875,20 875,20 C875,20 975,70 975,200 Z"
                fill="rgba(255, 255, 255, 0.04)"
              />
            </svg>

            {/* Seamless 4-Pillar Grid (No nested rectangle boxes) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '24px',
              textAlign: 'center',
              position: 'relative',
              zIndex: 3
            }}>
              {[
                { icon: <Database size={28} color="#FFFFFF" strokeWidth={2.4} />, title: '1. वोटर लिस्ट', desc: 'जाति व परिवार के अनुसार' },
                { icon: <Users size={28} color="#FFFFFF" strokeWidth={2.4} />, title: '2. बूथ टीम', desc: 'बूथ अध्यक्ष और पन्ना प्रमुख' },
                { icon: <Handshake size={28} color="#FFFFFF" strokeWidth={2.4} />, title: '3. जनसंपर्क', desc: 'घर-घर मिलना व समस्याएं' },
                { icon: <BarChart3 size={28} color="#FFFFFF" strokeWidth={2.4} />, title: '4. मतदान दिवस', desc: 'वोटिंग के दिन लाइव रिजल्ट' },
              ].map((pillar, idx) => (
                <div key={idx} style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '8px 12px'
                }}>
                  {/* Circular 3D Emblem with Inset Diffuse Glow */}
                  <div style={{
                    width: '62px',
                    height: '62px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.25) 0%, rgba(0,0,0,0.4) 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 12px 24px -4px rgba(0,0,0,0.45), inset 0 2px 3px rgba(255,255,255,0.4), inset 0 -3px 4px rgba(0,0,0,0.5)',
                    border: '1.5px solid rgba(255, 255, 255, 0.28)'
                  }}>
                    {pillar.icon}
                  </div>
                  <h4 style={{ color: '#FFFFFF', fontSize: '18px', fontWeight: '950', margin: 0, letterSpacing: '-0.2px', textShadow: '0 2px 4px rgba(0, 0, 0, 0.4)' }}>
                    {pillar.title}
                  </h4>
                  <p style={{ color: '#DAEBE3', fontSize: '14px', margin: 0, fontWeight: '600', lineHeight: '1.4', textShadow: '0 1px 2px rgba(0, 0, 0, 0.3)' }}>
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 🎯 THE 6 VIBRANT 3D CLAY CARDS (Exact Match from Rennale Renuelly Reference) */}
          <div className="grid-container">
            {[
              {
                icon: <Database size={32} color="#FFFFFF" strokeWidth={2.4} />,
                title: 'वोटर लिस्ट व जाति डेटा',
                desc: 'जाति, उम्र और मकान नंबर के आधार पर सिर्फ 1 टच में वोटर ढूंढें।',
                cardGradient: 'linear-gradient(150deg, #629452 0%, #437333 100%)',
                cardShadow: '0 24px 44px -8px rgba(35, 60, 25, 0.38), 0 8px 18px -4px rgba(35, 60, 25, 0.2)',
                orbGradient: 'linear-gradient(145deg, #7EB86B 0%, #4C823B 100%)',
                orbShadow: '12px 16px 22px -2px rgba(0, 0, 0, 0.38), inset 0 2px 3px rgba(255, 255, 255, 0.45), inset 0 -3px 4px rgba(0, 0, 0, 0.35)'
              },
              {
                icon: <MapPin size={32} color="#FFFFFF" strokeWidth={2.4} />,
                title: 'घर-घर परिवार मैप',
                desc: 'हर परिवार के मुखिया की पहचान और घर की सही लोकेशन आसानी से देखें।',
                cardGradient: 'linear-gradient(150deg, #A85338 0%, #833720 100%)',
                cardShadow: '0 24px 44px -8px rgba(65, 22, 16, 0.4), 0 8px 18px -4px rgba(65, 22, 16, 0.22)',
                orbGradient: 'linear-gradient(145deg, #37414B 0%, #1A2127 100%)', // Contrasting stone disc from reference
                orbShadow: '12px 16px 22px -2px rgba(0, 0, 0, 0.48), inset 0 2px 3px rgba(255, 255, 255, 0.35), inset 0 -3px 4px rgba(0, 0, 0, 0.5)'
              },
              {
                icon: <Handshake size={32} color="#FFFFFF" strokeWidth={2.4} />,
                title: 'जनसंपर्क व समस्याएं',
                desc: 'गांव और मोहल्ले में लोगों से मिलना और उनकी शिकायतों को तुरंत नोट करना।',
                cardGradient: 'linear-gradient(150deg, #BC7B3E 0%, #965922 100%)',
                cardShadow: '0 24px 44px -8px rgba(70, 38, 18, 0.38), 0 8px 18px -4px rgba(70, 38, 18, 0.2)',
                orbGradient: 'linear-gradient(145deg, #DB9956 0%, #A66528 100%)',
                orbShadow: '12px 16px 22px -2px rgba(0, 0, 0, 0.4), inset 0 2px 3px rgba(255, 255, 255, 0.42), inset 0 -3px 4px rgba(0, 0, 0, 0.38)'
              },
              {
                icon: <Users size={32} color="#FFFFFF" strokeWidth={2.4} />,
                title: 'पन्ना प्रमुख टीम',
                desc: 'कौन सा कार्यकर्ता फील्ड में सक्रिय है, उसकी सीधी लाइव रिपोर्ट अपने फोन पर देखें।',
                cardGradient: 'linear-gradient(150deg, #1D5842 0%, #0F3B2A 100%)',
                cardShadow: '0 24px 44px -8px rgba(16, 45, 28, 0.42), 0 8px 18px -4px rgba(16, 45, 28, 0.22)',
                orbGradient: 'linear-gradient(145deg, #2E785B 0%, #164C37 100%)',
                orbShadow: '12px 16px 22px -2px rgba(0, 0, 0, 0.42), inset 0 2px 3px rgba(255, 255, 255, 0.38), inset 0 -3px 4px rgba(0, 0, 0, 0.42)'
              },
              {
                icon: <BarChart3 size={32} color="#FFFFFF" strokeWidth={2.4} />,
                title: 'बूथ रिपोर्ट व आंकड़े',
                desc: 'किस बूथ पर हमारा वोट मजबूत है और कहां मेहनत की जरूरत है, तुरंत जानें।',
                cardGradient: 'linear-gradient(150deg, #54362E 0%, #361F1A 100%)',
                cardShadow: '0 24px 44px -8px rgba(45, 18, 12, 0.42), 0 8px 18px -4px rgba(45, 18, 12, 0.22)',
                orbGradient: 'linear-gradient(145deg, #37414B 0%, #1A2126 100%)', // Contrasting stone disc from reference
                orbShadow: '12px 16px 22px -2px rgba(0, 0, 0, 0.5), inset 0 2px 3px rgba(255, 255, 255, 0.35), inset 0 -3px 4px rgba(0, 0, 0, 0.48)'
              },
              {
                icon: <Smartphone size={32} color="#FFFFFF" strokeWidth={2.4} />,
                title: 'बिना इंटरनेट के भी चालू',
                desc: 'गांव में नेटवर्क न होने पर भी काम करेगा। इंटरनेट मिलते ही डेटा अपने आप सेव हो जाएगा।',
                cardGradient: 'linear-gradient(150deg, #D99E55 0%, #B87B32 100%)',
                cardShadow: '0 24px 44px -8px rgba(80, 48, 22, 0.35), 0 8px 18px -4px rgba(80, 48, 22, 0.18)',
                orbGradient: 'linear-gradient(145deg, #F0B56E 0%, #C9883E 100%)',
                orbShadow: '12px 16px 22px -2px rgba(0, 0, 0, 0.38), inset 0 2px 3px rgba(255, 255, 255, 0.42), inset 0 -3px 4px rgba(0, 0, 0, 0.35)'
              },
            ].map((f, i) => (
              <div 
                key={i} 
                className={`clay-card-3d scroll-reveal reveal-delay-${(i % 3) + 1}`}
                style={{
                  padding: '42px 26px 36px',
                  borderRadius: '32px',
                  background: f.cardGradient,
                  border: '1.5px solid rgba(255, 255, 255, 0.28)',
                  boxShadow: `${f.cardShadow}, inset 0 3px 4px rgba(255, 255, 255, 0.45), inset 0 -6px 12px rgba(0, 0, 0, 0.35), inset 2px 0 4px rgba(255, 255, 255, 0.2)`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  position: 'relative'
                }}
              >
                <div style={{ position: 'relative', zIndex: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
                  {/* 🌟 Centered 3D Circular Orb with Intense 45° Diagonal Cast Shadow */}
                  <div style={{
                    width: '74px',
                    height: '74px',
                    borderRadius: '50%',
                    background: f.orbGradient,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: f.orbShadow,
                    margin: '0 auto 22px',
                    position: 'relative',
                    flexShrink: 0,
                    border: '1px solid rgba(255, 255, 255, 0.25)'
                  }}>
                    {f.icon}
                  </div>

                  <h3 style={{ 
                    fontSize: '20px', 
                    fontWeight: '950', 
                    color: '#FFFFFF', 
                    margin: '0 0 10px 0', 
                    letterSpacing: '-0.3px',
                    textShadow: '0 2px 4px rgba(0, 0, 0, 0.4)'
                  }}>
                    {f.title}
                  </h3>
                  <p style={{ 
                    fontSize: '14.5px', 
                    color: '#FFFFFF', 
                    lineHeight: '1.55', 
                    margin: 0, 
                    fontWeight: '600',
                    opacity: 0.95,
                    textShadow: '0 1px 3px rgba(0, 0, 0, 0.35)'
                  }}>
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 📝 CONTACT & LEAD CAPTURE SECTION (Neumorphic 3D Makeover) */}
      <section id="contact-section" className="contact-section" style={{ padding: '48px 5%', background: '#F7F5F0', width: '100%' }}>
        <div style={{ maxWidth: '1080px', margin: '0 auto' }}>
          <div className="scroll-reveal" style={{ textAlign: 'center', marginBottom: '32px' }}>
            <span style={{ fontSize: '12px', fontWeight: '900', color: '#166534', background: '#DAEBE3', padding: '6px 20px', borderRadius: '999px' }}>
              सीधा संपर्क व डेमो
            </span>
            <h2 style={{ fontSize: 'clamp(26px, 5.5vw, 38px)', fontWeight: '950', color: '#1E2B20', margin: '12px 0 6px', letterSpacing: '-0.5px' }}>
              अपनी विधानसभा के लिए वोटरएक्शन शुरू करें
            </h2>
            <p style={{ color: '#657166', fontSize: '15px', maxWidth: '600px', margin: '0 auto', fontWeight: '600', lineHeight: '1.5' }}>
              नीचे फॉर्म भरें, हमारी टीम तुरंत संपर्क कर आपको पूरा डेमो दिखाएगी।
            </p>
          </div>

          <div className="contact-grid">
            {/* 🌟 3D Neumorphic Form Card (With Outer Glow & Deep Neumorphic Insets) */}
            <div className="scroll-reveal reveal-delay-1" style={{
              background: '#FFFFFF',
              padding: 'clamp(28px, 4vw, 42px)',
              borderRadius: '38px',
              border: '2px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 28px 65px -10px rgba(101, 113, 102, 0.22), 0 0 50px rgba(218, 235, 227, 0.75), -14px -14px 35px #FFFFFF, inset 0 2px 3px #FFFFFF',
              position: 'relative',
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxSizing: 'border-box'
            }}>
              {formSubmitted ? (
                <div style={{ textAlign: 'center', padding: '36px 12px' }}>
                  <div style={{ width: '68px', height: '68px', borderRadius: '50%', background: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', boxShadow: '0 8px 18px rgba(22, 163, 74, 0.25)' }}>
                    <CheckCircle2 size={38} />
                  </div>
                  <h3 style={{ fontSize: '21px', fontWeight: '950', color: '#166534', margin: '0 0 8px' }}>
                    अनुरोध सफलतापूर्वक दर्ज हो गया! 🎉
                  </h3>
                  <p style={{ fontSize: '14.5px', color: '#475569', lineHeight: '1.6', margin: '0 0 24px' }}>
                    धन्यवाद! हमारी टीम शीघ्र ही आपके दिए गए नंबर पर संपर्क करेगी। तुरंत सहायता के लिए आप हमें कॉल या व्हाट्सएप भी कर सकते हैं।
                  </p>
                  <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <a
                      href="https://wa.me/919723338321?text=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87,%20%E0%A4%AE%E0%A5%88%E0%A4%82%E0%A4%A8%E0%A5%87%20VoterAction%20%E0%A4%AA%E0%A4%B0%20%E0%A4%A1%E0%A5%87%E0%A4%AE%E0%A5%8B%20%E0%A4%B0%E0%A4%BF%E0%A4%95%E0%A5%8D%E0%A4%B5%E0%A5%87%E0%A4%B8%E0%A5%8D%E0%A4%9F%20%E0%A4%AD%E0%A5%87%E0%A4%9C%E0%A5%80%20%E0%A4%B9%E0%A5%88%E0%A5%A4"
                      target="_blank"
                      rel="noreferrer"
                      className="clay-btn-pressable"
                      style={{
                        padding: '12px 22px',
                        background: 'linear-gradient(145deg, #22C55E, #16A34A)',
                        color: 'white',
                        borderRadius: '999px',
                        textDecoration: 'none',
                        fontWeight: '900',
                        fontSize: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: '0 8px 16px -2px rgba(22, 163, 74, 0.4), inset 0 1px 1px #fff'
                      }}
                    >
                      <MessageSquare size={17} /> व्हाट्सएप पर जुड़ें
                    </a>
                    <button
                      onClick={() => setFormSubmitted(false)}
                      className="clay-btn-pressable"
                      style={{
                        padding: '12px 22px',
                        background: '#F1F5F9',
                        color: '#334155',
                        border: '1px solid #CBD5E1',
                        borderRadius: '999px',
                        fontWeight: '800',
                        fontSize: '14px',
                        cursor: 'pointer'
                      }}
                    >
                      नया फॉर्म भरें
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '22px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '50%', background: 'linear-gradient(145deg, #DAEBE3, #B8D6C9)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', boxShadow: '0 6px 14px -2px rgba(28, 62, 50, 0.25), inset 0 1px 1px #fff' }}>
                      💬
                    </div>
                    <h3 style={{ fontSize: '22px', fontWeight: '950', color: '#1E2B20', margin: 0, letterSpacing: '-0.3px' }}>
                      संपर्क करें
                    </h3>
                  </div>

                  {formError && (
                    <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', color: '#991B1B', padding: '10px 14px', borderRadius: '14px', fontSize: '13px', fontWeight: '800', marginBottom: '16px' }}>
                      ⚠️ {formError}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {/* Name */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E2B20', marginBottom: '6px' }}>
                        नाम <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <div className="form-inset-input">
                        <User size={18} color="#657166" style={{ flexShrink: 0 }} />
                        <input
                          type="text"
                          required
                          placeholder="नाम दर्ज करें"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '15px', fontWeight: '700', color: '#1E2B20' }}
                        />
                      </div>
                    </div>

                    {/* Phone */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E2B20', marginBottom: '6px' }}>
                        मोबाइल <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <div className="form-inset-input">
                        <Phone size={18} color="#657166" style={{ flexShrink: 0 }} />
                        <input
                          type="tel"
                          required
                          maxLength={10}
                          placeholder="10-अंकीय मोबाइल नंबर"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/[^0-9]/g, '') })}
                          style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '15px', fontWeight: '700', color: '#1E2B20' }}
                        />
                      </div>
                    </div>

                    {/* Assembly */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E2B20', marginBottom: '6px' }}>
                        विधानसभा <span style={{ color: '#DC2626' }}>*</span>
                      </label>
                      <div className="form-inset-input">
                        <MapPin size={18} color="#657166" style={{ flexShrink: 0 }} />
                        <input
                          type="text"
                          required
                          placeholder="उदा. लहरपुर (सीतापुर)"
                          value={formData.assembly}
                          onChange={(e) => setFormData({ ...formData, assembly: e.target.value })}
                          style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '15px', fontWeight: '700', color: '#1E2B20' }}
                        />
                      </div>
                    </div>

                    {/* Message */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#1E2B20', marginBottom: '6px' }}>
                        संदेश (वैकल्पिक)
                      </label>
                      <div className="form-inset-textarea">
                        <textarea
                          rows={2}
                          placeholder="अपनी बात या आवश्यकता लिखें..."
                          value={formData.message}
                          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                          style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '14.5px', fontWeight: '600', color: '#1E2B20', resize: 'vertical' }}
                        />
                      </div>
                    </div>

                    {/* Submit Button (Positive Green 3D Raised Button) */}
                    <button
                      type="submit"
                      disabled={formSubmitting}
                      className="clay-btn-pressable"
                      style={{
                        height: '54px',
                        borderRadius: '999px',
                        background: 'linear-gradient(145deg, #22C55E 0%, #16A34A 100%)',
                        color: '#FFFFFF',
                        border: '1.5px solid rgba(255, 255, 255, 0.85)',
                        borderBottom: '4.5px solid #0E7043',
                        fontWeight: '950',
                        fontSize: '17px',
                        cursor: formSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        boxShadow: '0 16px 32px -4px rgba(22, 163, 74, 0.45), 0 6px 14px -2px rgba(22, 163, 74, 0.25), inset 0 2px 2px #FFFFFF, inset 0 -3px 4px rgba(14, 112, 67, 0.4)',
                        marginTop: '6px'
                      }}
                    >
                      {formSubmitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin" /> भेजा जा रहा है...
                        </>
                      ) : (
                        <>
                          <Send size={18} /> भेजें
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* 🌟 3D Deep Pine Sidebar Card (Matching Left Form Size & Dimensions) */}
            <div className="scroll-reveal reveal-delay-2" style={{ height: '100%', boxSizing: 'border-box' }}>
              <div style={{
                height: '100%',
                boxSizing: 'border-box',
                background: 'linear-gradient(145deg, #1C3E32 0%, #102920 100%)',
                color: 'white',
                padding: 'clamp(28px, 4vw, 42px)',
                borderRadius: '38px',
                border: '1.5px solid rgba(255, 255, 255, 0.18)',
                boxShadow: '0 28px 65px -10px rgba(16, 41, 32, 0.38), inset 0 2px 3px rgba(255, 255, 255, 0.2), inset 0 -3px 6px rgba(0,0,0,0.4)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', boxShadow: '0 4px 10px rgba(0,0,0,0.2), inset 0 1px 1px rgba(255,255,255,0.3)' }}>
                      📞
                    </div>
                    <h3 style={{ fontSize: '22px', fontWeight: '950', margin: 0, letterSpacing: '-0.3px' }}>
                      सीधा संपर्क सूत्र
                    </h3>
                  </div>
                  <p style={{ fontSize: '14.5px', color: '#DAEBE3', lineHeight: '1.6', margin: '0 0 24px 0', fontWeight: '600' }}>
                    प्रत्याशी या चुनाव प्रबंधक अपनी विधानसभा के सेटअप और कस्टमाइजेशन के लिए सीधे हमसे संपर्क करें:
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <a
                      href="https://wa.me/919723338321?text=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87,%20%E0%A4%AE%E0%A5%81%E0%A4%9D%E0%A5%87%20VoterAction%20%E0%A4%AA%E0%A5%8D%E0%A4%B2%E0%A5%87%E0%A4%9F%E0%A4%AB%E0%A5%89%E0%A4%B0%E0%A5%8D%E0%A4%AE%20%E0%A4%95%E0%A5%87%20%E0%A4%AC%E0%A4%BE%E0%A4%B0%E0%A5%87%20%E0%A4%AE%E0%A5%87%E0%A4%82%20%E0%A4%9C%E0%A4%BE%E0%A4%A8%E0%A4%95%E0%A4%BE%E0%A4%B0%E0%A5%80%20%E0%A4%9A%E0%A4%BE%E0%A4%B9%E0%A4%BF%E0%A4%8F%E0%A5%A4"
                      target="_blank"
                      rel="noreferrer"
                      className="clay-btn-pressable"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        background: 'linear-gradient(145deg, #22C55E 0%, #16A34A 100%)',
                        height: '54px',
                        borderRadius: '999px',
                        color: 'white',
                        textDecoration: 'none',
                        fontWeight: '900',
                        fontSize: '16px',
                        border: '1.5px solid rgba(255, 255, 255, 0.4)',
                        borderBottom: '4.5px solid #0E7043',
                        boxShadow: '0 12px 24px -2px rgba(22, 163, 74, 0.45), inset 0 2px 2px rgba(255,255,255,0.4)'
                      }}
                    >
                      <MessageSquare size={20} /> व्हाट्सएप पर सीधा संपर्क
                    </a>

                    <a
                      href="mailto:voteraction1010@gmail.com"
                      className="clay-btn-pressable"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '12px',
                        background: 'rgba(255, 255, 255, 0.12)',
                        height: '52px',
                        borderRadius: '999px',
                        color: 'white',
                        textDecoration: 'none',
                        fontWeight: '800',
                        fontSize: '14.5px',
                        border: '1px solid rgba(255,255,255,0.22)',
                        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.2)'
                      }}
                    >
                      <Mail size={18} color="#99CDD8" /> voteraction1010@gmail.com
                    </a>
                  </div>
                </div>

                {/* 100% Secure Guarantee integrated inside bottom */}
                <div style={{
                  marginTop: '24px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderRadius: '24px',
                  padding: '16px 20px',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px'
                }}>
                  <Shield size={24} color="#86EFAC" style={{ flexShrink: 0 }} />
                  <div style={{ fontSize: '13px', color: '#DAEBE3', lineHeight: '1.5', fontWeight: '600' }}>
                    <span style={{ color: '#FFFFFF', fontWeight: '900', display: 'block', fontSize: '14px', marginBottom: '2px' }}>100% गोपनीय व सुरक्षित</span>
                    आपका मतदाता डेटा और रणनीति पूरी तरह सुरक्षित रहती है।
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '12px 5%', borderTop: '1px solid #E2E8F0', background: 'white' }}>
        <div className="footer-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <img src="/brand-logo.png?v=20260901" alt="VoterAction Logo" style={{ height: '24px', width: 'auto' }} />
            <span style={{ color: '#CBD5E1' }}>|</span>
            <span style={{ color: '#64748B', fontSize: '13px', fontWeight: '600' }}>
              © 2026 VoterAction · सर्वाधिकार सुरक्षित
            </span>
            <span style={{ color: '#CBD5E1' }}>|</span>
            <span style={{ color: '#64748B', fontSize: '13px', fontWeight: '600' }}>
              ईमेल: <a href="mailto:voteraction1010@gmail.com" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: '700' }}>voteraction1010@gmail.com</a>
            </span>
          </div>
          <div style={{ display: 'flex', gap: '18px', alignItems: 'center', flexWrap: 'wrap' }}>
            <a href="mailto:voteraction1010@gmail.com" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: '700', fontSize: '13px' }}>संपर्क करें</a>
            <Link href="/privacy" style={{ color: '#64748B', textDecoration: 'none', fontWeight: '600', fontSize: '13px' }}>गोपनीयता नीति</Link>
            <Link href="/terms-conditions" style={{ color: '#64748B', textDecoration: 'none', fontWeight: '600', fontSize: '13px' }}>नियम और शर्तें</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

