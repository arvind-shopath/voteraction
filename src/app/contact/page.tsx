'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  Smartphone,
  MessageSquare,
  Sparkles,
  Phone,
  Mail,
  User,
  MapPin,
  Send,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { submitLead } from '@/app/actions/lead';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';

export default function ContactPage() {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    assembly: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';

  useEffect(() => {
    setLang(getActiveLanguage());

    const handleSync = () => {
      setLang(getActiveLanguage());
    };

    window.addEventListener('app_language_change', handleSync);
    window.addEventListener('storage', handleSync);

    // Detect plan from query string
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const plan = params.get('plan');
      if (plan) {
        setSelectedPlan(plan);
        const planName = plan === 'basic' ? 'बेसिक प्लान (Basic Plan)' : plan === 'pro' ? 'इलेक्शन मैनेजमेंट प्रो (Pro Plan)' : 'इलेक्शन प्लान (Election Plan)';
        setFormData(prev => ({
          ...prev,
          message: prev.message || `${planName} की कीमत व संपूर्ण विवरण हेतु पूछताछ।`
        }));
      }
    }

    return () => {
      window.removeEventListener('app_language_change', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const handleLangSwitch = (newLang: AppLanguage) => {
    setActiveLanguage(newLang);
    setLang(newLang);
  };

  const t = {
    hi: {
      brandSub: 'इलेक्शन कैंपेन ऐप',
      navApps: 'एप्प डाउनलोड',
      navPricing: 'प्राइस',
      navContact: 'संपर्क',
      navDemo: '🎯 फ्री डेमो',

      badge: 'सीधा व समर्पित संपर्क',
      title: 'अपनी विधानसभा के लिए संपर्क करें',
      desc: 'हमारी टीम प्रत्याशी और इलेक्शन मैनेजरों के लिए 24/7 तकनीकी सहायता और डेमो उपलब्ध कराती है।',

      formTitle: 'पूछताछ फॉर्म भरें',
      nameLabel: 'नाम *',
      namePlaceholder: 'नाम दर्ज करें',
      phoneLabel: 'मोबाइल *',
      phonePlaceholder: '10-अंकीय मोबाइल नंबर',
      assemblyLabel: 'विधानसभा क्षेत्र *',
      assemblyPlaceholder: 'विधानसभा का नाम',
      msgLabel: 'संदेश',
      msgPlaceholder: 'अपनी आवश्यकता या सवाल लिखें...',
      btnSubmit: 'संदेश भेजें',

      successTitle: 'संदेश सफलतापूर्वक भेजा गया!',
      successDesc: 'धन्यवाद! हमारी टीम शीघ्र ही आपके दिए गए नंबर पर संपर्क करेगी।',
      btnNewMsg: 'नया संदेश लिखें',

      directTitle: 'सीधा संपर्क सूत्र',
      directDesc: 'आप सीधे हमारे आधिकारिक नंबर पर कॉल या व्हाट्सएप करके अपनी विधानसभा का ऑन-डिमांड डेमो बुक कर सकते हैं।',
      waBtn: 'व्हाट्सएप पर सीधा संपर्क',

      securityTitle: '100% गोपनीय व सुरक्षित प्लेटफॉर्म',
      securityDesc: 'आपका मतदाता डेटा और रणनीति पूर्ण रूप से एन्क्रिप्टेड और सुरक्षित रहती है।'
    },
    en: {
      brandSub: 'ELECTION CAMPAIGN APP',
      navApps: 'Download App',
      navPricing: 'Pricing',
      navContact: 'Contact',
      navDemo: '🎯 Free Demo',

      badge: 'Direct & Dedicated Contact',
      title: 'Contact for Your Constituency',
      desc: 'Our team provides 24/7 technology consulting, walkthroughs, and live demos for candidates and election managers.',

      formTitle: 'Inquiry Form',
      nameLabel: 'Full Name *',
      namePlaceholder: 'Enter your name',
      phoneLabel: 'Mobile Number *',
      phonePlaceholder: '10-digit mobile number',
      assemblyLabel: 'Constituency / Assembly *',
      assemblyPlaceholder: 'Assembly name',
      msgLabel: 'Message',
      msgPlaceholder: 'Enter your requirements or questions...',
      btnSubmit: 'Send Message',

      successTitle: 'Message Sent Successfully!',
      successDesc: 'Thank you! Our technical team will get in touch with you shortly.',
      btnNewMsg: 'Write New Message',

      directTitle: 'Direct Channels',
      directDesc: 'Reach us directly on our official WhatsApp or phone line for an instant consultation.',
      waBtn: 'Direct WhatsApp Chat',

      securityTitle: '100% Encrypted & Confidential Platform',
      securityDesc: 'Your constituency voter data and ground strategy remain completely confidential.'
    }
  };

  const cur = t[lang];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await submitLead({
        name: formData.name,
        phone: formData.phone,
        assembly: formData.assembly,
        party: 'संपर्क पेज से पूछताछ',
        message: formData.message
      });

      if (res.success) {
        setSubmitted(true);
        setFormData({ name: '', phone: '', assembly: '', message: '' });
      } else {
        setError(res.error || (lang === 'hi' ? 'सबमिट करने में समस्या आई। पुनः प्रयास करें।' : 'Failed to submit. Please try again.'));
      }
    } catch (err: any) {
      setError((lang === 'hi' ? 'त्रुटि: ' : 'Error: ') + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: '#F7F5F0',
      fontFamily: 'var(--font-inter)',
      color: '#1E2B20',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <style jsx global>{`
        * { box-sizing: border-box; }
        .clay-btn-pressable {
          transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.2s ease, filter 0.2s ease;
          position: relative;
          cursor: pointer;
        }
        .clay-btn-pressable:hover {
          transform: translateY(-2px);
          filter: brightness(1.03);
        }
        .clay-btn-pressable:active {
          transform: translateY(2px) !important;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2) !important;
        }
        @media (max-width: 900px) {
          main {
            padding: 80px 14px 50px !important;
          }
        }
      `}</style>

      {/* ======================================================== */}
      {/* 🧭 UNIFIED TOP NAVBAR                                    */}
      {/* ======================================================== */}
      <LandingNav currentLang={lang} onLangChange={handleLangSwitch} />

      {/* Main Content */}
      <main style={{ flex: 1, padding: '100px 4% 50px', maxWidth: '1060px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#FEE2E2',
            color: '#B91C1C',
            padding: '5px 18px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: '900',
            marginBottom: '14px'
          }}>
            <Sparkles size={14} /> {cur.badge}
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 4.5vw, 40px)', fontWeight: '950', color: '#1E2B20', margin: '0 0 10px', letterSpacing: '-0.02em' }}>
            {cur.title}
          </h1>
          <p style={{ fontSize: '15px', color: '#657166', maxWidth: '640px', margin: '0 auto', lineHeight: '1.6', fontWeight: '600' }}>
            {cur.desc}
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '28px' }}>
          {/* Form */}
          <div style={{
            background: '#FFFFFF',
            borderRadius: '28px',
            padding: '36px 30px',
            border: '1.5px solid rgba(207, 214, 196, 0.85)',
            boxShadow: '0 16px 40px -8px rgba(45, 60, 48, 0.1), inset 0 2px 2px #fff'
          }}>
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '36px 12px' }}>
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <CheckCircle2 size={36} />
                </div>
                <h3 style={{ fontSize: '21px', fontWeight: '950', color: '#16A34A', margin: '0 0 8px' }}>
                  {cur.successTitle}
                </h3>
                <p style={{ fontSize: '14.5px', color: '#64748B', lineHeight: '1.6', margin: '0 0 24px' }}>
                  {cur.successDesc}
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '999px',
                    border: '1px solid #CBD5E1',
                    background: '#F8FAFC',
                    fontWeight: '800',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  {cur.btnNewMsg}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: '950', color: '#1E2B20', margin: '0 0 4px' }}>
                  {cur.formTitle}
                </h3>

                {selectedPlan && (
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '10px',
                    background: selectedPlan === 'election' ? '#FFEDD5' : selectedPlan === 'pro' ? '#E0F2FE' : '#DCFCE7',
                    color: selectedPlan === 'election' ? '#9A3412' : selectedPlan === 'pro' ? '#0369A1' : '#166534',
                    fontSize: '13px',
                    fontWeight: '900',
                    border: '1px solid currentColor',
                    width: 'fit-content'
                  }}>
                    🎯 {lang === 'hi' ? 'चयनित प्लान:' : 'Selected Plan:'} {selectedPlan === 'basic' ? 'बेसिक प्लान (Basic Plan)' : selectedPlan === 'pro' ? 'इलेक्शन मैनेजमेंट प्रो (Pro Plan)' : '🚩 इलेक्शन प्लान (Election Plan)'}
                  </div>
                )}

                {error && (
                  <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', color: '#991B1B', padding: '10px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '800' }}>
                    ⚠️ {error}
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>{cur.nameLabel}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F8FAFC', borderRadius: '14px', padding: '0 16px', height: '48px', border: '1px solid #CBD5E1' }}>
                    <User size={18} color="#64748B" />
                    <input
                      type="text"
                      required
                      placeholder={cur.namePlaceholder}
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '14.5px', fontWeight: '600' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>{cur.phoneLabel}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F8FAFC', borderRadius: '14px', padding: '0 16px', height: '48px', border: '1px solid #CBD5E1' }}>
                    <Phone size={18} color="#64748B" />
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder={cur.phonePlaceholder}
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value.replace(/[^0-9]/g, '') })}
                      style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '14.5px', fontWeight: '600' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>{cur.assemblyLabel}</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F8FAFC', borderRadius: '14px', padding: '0 16px', height: '48px', border: '1px solid #CBD5E1' }}>
                    <MapPin size={18} color="#64748B" />
                    <input
                      type="text"
                      required
                      placeholder={cur.assemblyPlaceholder}
                      value={formData.assembly}
                      onChange={(e) => setFormData({ ...formData, assembly: e.target.value })}
                      style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '14.5px', fontWeight: '600' }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>{cur.msgLabel}</label>
                  <div style={{ background: '#F8FAFC', borderRadius: '14px', padding: '12px 16px', border: '1px solid #CBD5E1' }}>
                    <textarea
                      rows={3}
                      placeholder={cur.msgPlaceholder}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '14px', fontWeight: '600', resize: 'vertical' }}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="clay-btn-pressable"
                  style={{
                    height: '50px',
                    borderRadius: '999px',
                    background: 'linear-gradient(145deg, #22C55E 0%, #16A34A 100%)',
                    color: '#FFFFFF',
                    border: '1.5px solid rgba(255, 255, 255, 0.85)',
                    borderBottom: '3.5px solid #0E7043',
                    fontWeight: '950',
                    fontSize: '15px',
                    cursor: submitting ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: '0 8px 20px rgba(22, 163, 74, 0.3)',
                    marginTop: '4px'
                  }}
                >
                  {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} {cur.btnSubmit}
                </button>
              </form>
            )}
          </div>

          {/* Direct channels & Security */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{
              background: '#1E2B20',
              color: 'white',
              borderRadius: '28px',
              padding: '36px 30px',
              boxShadow: '0 16px 40px -8px rgba(30, 43, 32, 0.25)'
            }}>
              <h3 style={{ fontSize: '20px', fontWeight: '950', margin: '0 0 14px' }}>
                {cur.directTitle}
              </h3>
              <p style={{ fontSize: '14.5px', color: '#CBD5E1', lineHeight: '1.6', margin: '0 0 24px' }}>
                {cur.directDesc}
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <a
                  href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(lang === 'hi' ? 'नमस्ते, मुझे VoterAction के बारे में जानकारी चाहिए।' : 'Hello, I want to learn more about VoterAction.')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="clay-btn-pressable"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    background: 'linear-gradient(145deg, #25D366 0%, #128C7E 100%)',
                    height: '50px',
                    borderRadius: '999px',
                    color: 'white',
                    textDecoration: 'none',
                    fontWeight: '950',
                    fontSize: '15px',
                    boxShadow: '0 8px 20px rgba(18, 140, 126, 0.35)',
                    border: '1.5px solid rgba(255, 255, 255, 0.3)'
                  }}
                >
                  <MessageSquare size={18} /> {cur.waBtn}
                </a>

                <a
                  href="mailto:voteraction1010@gmail.com"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    height: '48px',
                    borderRadius: '999px',
                    color: 'white',
                    textDecoration: 'none',
                    fontWeight: '800',
                    fontSize: '14px',
                    border: '1px solid rgba(255, 255, 255, 0.15)'
                  }}
                >
                  <Mail size={16} /> voteraction1010@gmail.com
                </a>
              </div>
            </div>

            <div style={{
              background: '#FFFFFF',
              borderRadius: '24px',
              padding: '24px',
              border: '1.5px solid rgba(207, 214, 196, 0.85)',
              boxShadow: '0 10px 24px -6px rgba(45, 60, 48, 0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: '14px'
            }}>
              <Shield size={32} color="#15803D" style={{ flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: '15px', fontWeight: '950', color: '#1E2B20' }}>
                  {cur.securityTitle}
                </div>
                <div style={{ fontSize: '13px', color: '#657166', fontWeight: '600', marginTop: '2px' }}>
                  {cur.securityDesc}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Floating WhatsApp (Round Icon Only, No Text) */}
      <a
        href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(lang === 'hi' ? 'नमस्ते, मुझे VoterAction के बारे में जानकारी चाहिए।' : 'Hello, I want to learn more about VoterAction.')}`}
        target="_blank"
        rel="noopener noreferrer"
        title="WhatsApp"
        className="clay-btn-pressable"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          width: '54px',
          height: '54px',
          borderRadius: '50%',
          background: 'linear-gradient(145deg, #25D366 0%, #128C7E 100%)',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 8px 24px rgba(18, 140, 126, 0.45), inset 0 2px 2px #fff',
          border: '2px solid rgba(255, 255, 255, 0.9)',
          zIndex: 999
        }}
      >
        <MessageSquare size={24} />
      </a>

      {/* ⚓ Shared Landing Footer */}
      <LandingFooter lang={lang} />
    </div>
  );
}
