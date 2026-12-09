'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Check,
  Smartphone,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Shield,
  HelpCircle,
  Users,
  CheckCircle2,
  KeyRound
} from 'lucide-react';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';

export default function PricingPage() {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';

  useEffect(() => {
    setLang(getActiveLanguage());

    const handleSync = () => {
      setLang(getActiveLanguage());
    };

    window.addEventListener('app_language_change', handleSync);
    window.addEventListener('storage', handleSync);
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

      basic: {
        badge: '● बेसिक प्लान',
        title: 'बेसिक प्लान (Basic)',
        subtitle: 'मतदाता सूची, बूथ प्रबंधन व डिजिटल पर्ची',
        priceNotice: 'कीमत जानने के लिए संपर्क करें',
        priceNoticeSub: 'कस्टम विधानसभा बजट',
        workerLimit: 'कार्यकर्ता सीमा: अधिकतम 10 मुख्य कार्यकर्ता',
        roleAllowed: 'अनुमत पद: केवल बूथ मैनेजर (Booth Manager)',
        features: [
          'डिजिटल वोटर पर्ची (PDF व WhatsApp शेयरिंग)',
          'मेरे मतदाता (सूची, त्वरित खोज व फिल्टर)',
          'बूथ प्रबंधन व वोटर संख्या विश्लेषण',
          'गांव व वार्ड वार मतदाता विश्लेषण',
          'चुनाव आयोग (ECI) आवश्यक नियम व अपडेट्स'
        ],
        btn: 'बेसिक प्लान चुनें'
      },
      election: {
        badge: '⭐ सबसे लोकप्रिय • इलेक्शन प्लान',
        title: '🚩 इलेक्शन प्लान (Election)',
        subtitle: 'जनसंपर्क, पदयात्रा, टास्क व संपूर्ण प्रचार हिसाब',
        priceNotice: 'कीमत जानने के लिए संपर्क करें',
        priceNoticeSub: 'विधानसभा अनुसार कस्टम पैकेज',
        workerLimit: 'कार्यकर्ता सीमा: 100 कार्यकर्ता',
        roleAllowed: 'अनुमत पद: बूथ, इलेक्शन व ट्रांसपोर्ट मैनेजर',
        features: [
          'बेसिक प्लान के सभी फीचर्स शामिल',
          'जनसंपर्क व प्रचार यात्रा (पदयात्रा रूट ट्रैकिंग)',
          'इवेंट्स, सभाएं व बैठकों का कैलेंडर',
          'कार्य प्रबंधन (Tasks) व कार्यकर्ता निगरानी',
          'चुनावी खर्च डायरी (ECI दैनिक हिसाब)',
          'कैंपेन प्रोग्रेस रिपोर्ट (तैयारी पाई चार्ट)'
        ],
        btn: 'इलेक्शन प्लान चुनें'
      },
      pro: {
        badge: '⚡ इलेक्शन मैनेजमेंट प्रो',
        title: '⚡ इलेक्शन मैनेजमेंट प्रो (Pro)',
        subtitle: 'मतदान दिवस लाइव वॉर रूम, फ्लीट व संपूर्ण कमान',
        priceNotice: 'कीमत जानने के लिए संपर्क करें',
        priceNoticeSub: 'संपूर्ण कैंपेन तकनीकी कमान',
        workerLimit: 'कार्यकर्ता सीमा: असीमित (Unlimited)',
        roleAllowed: 'अनुमत पद: सभी 7 पद (पन्ना प्रमुख, बूथ आदि)',
        features: [
          'इलेक्शन प्लान के सभी फीचर्स शामिल',
          'मतदान वॉर रूम - LIVE (लाइव टर्नआउट ट्रैकिंग)',
          'ट्रांसपोर्ट फ्लीट व वाहन/ड्राइवर मैनेजमेंट',
          'जनमत सर्वे (पब्लिक व कार्यकर्ता ओपिनियन पोल)',
          'डिजिटल ईवीएम व वीवीपैट सिमुलेटर',
          'मतदाता व बूथ सेटेलाइट मैप (GIS)',
          '24/7 प्राथमिकता वीआईपी टेक्निकल सहायता'
        ],
        btn: 'प्रो प्लान चुनें'
      },
      guaranteeTitle: '100% डेटा गोपनीयता व ईसीआई सुरक्षा',
      guaranteeDesc: 'आपका मतदाता और चुनावी रणनीति डेटा केवल आपके पास सुरक्षित और एन्क्रिप्टेड रहता है।'
    },
    en: {
      brandSub: 'ELECTION CAMPAIGN APP',
      navApps: 'Download App',
      navPricing: 'Pricing',
      navContact: 'Contact',
      navDemo: '🎯 Free Demo',

      basic: {
        badge: '● Basic Plan',
        title: 'Basic Plan (Basic)',
        subtitle: 'Voter list, booth management & digital slip',
        priceNotice: 'Contact for Pricing',
        priceNoticeSub: 'Custom Constituency Budget',
        workerLimit: 'Worker Limit: Max 10 key workers',
        roleAllowed: 'Allowed Role: Booth Manager only',
        features: [
          'Digital Voter Slip (PDF & WhatsApp sharing)',
          'My Voters (List, quick search & filters)',
          'Booth management & voter count analytics',
          'Village & ward-level voter breakdown',
          'Election Commission (ECI) essential rules'
        ],
        btn: 'Select Basic Plan'
      },
      election: {
        badge: '⭐ Most Popular • Election Plan',
        title: '🚩 Election Plan (Election)',
        subtitle: 'Outreach, padayatra, tasks & campaign accounts',
        priceNotice: 'Contact for Pricing',
        priceNoticeSub: 'Custom Assembly Package',
        workerLimit: 'Worker Limit: 100 workers',
        roleAllowed: 'Allowed Roles: Booth, Election & Transport Manager',
        features: [
          'All features of Basic Plan included',
          'Outreach & Padayatra campaign route tracking',
          'Events, rallies & public meeting calendar',
          'Task delegation & ground volunteer monitoring',
          'Election Expense Diary (ECI daily compliance)',
          'Campaign Progress Analytics (Preparedness pie charts)'
        ],
        btn: 'Select Election Plan'
      },
      pro: {
        badge: '⚡ Election Management Pro',
        title: '⚡ Election Management Pro (Pro)',
        subtitle: 'Polling Day Live War Room, Fleet & Command',
        priceNotice: 'Contact for Pricing',
        priceNoticeSub: 'Full Campaign Command',
        workerLimit: 'Worker Limit: Unlimited',
        roleAllowed: 'Allowed Roles: All 7 Roles (Panna Pramukh, Booth, etc.)',
        features: [
          'All features of Election Plan included',
          'Live War Room on Polling Day (Real-time turnout tracking)',
          'Transport fleet, vehicle & driver coordination',
          'Voter opinion & sentiment survey modules',
          'Digital EVM & VVPAT Mock Simulator',
          'Voter & Booth Satellite GIS Mapping',
          '24/7 Priority Dedicated VIP Technical Support'
        ],
        btn: 'Select Pro Plan'
      },
      guaranteeTitle: '100% Data Confidentiality & ECI Compliance',
      guaranteeDesc: 'Your voter lists, caste metrics, and campaign strategies are encrypted and accessible only to you.'
    }
  };

  const cur = t[lang];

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

        .pricing-card {
          border-radius: 28px;
          background: #FFFFFF;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 16px 40px -8px rgba(45, 60, 48, 0.1), inset 0 2px 2px #fff;
          display: flex;
          flex-direction: column;
          justifyContent: space-between;
          padding: 32px 26px;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
        }
        .pricing-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 24px 50px -10px rgba(45, 60, 48, 0.18), inset 0 2px 2px #fff;
        }

        .pricing-card-highlighted {
          border-color: #C2410C !important;
          box-shadow: 0 20px 48px -6px rgba(194, 65, 12, 0.18), inset 0 2px 2px #fff !important;
        }

        @media (max-width: 960px) {
          .pricing-grid {
            grid-template-columns: 1fr !important;
          }
          main {
            padding: 80px 14px 60px !important;
          }
        }
      `}</style>

      {/* ======================================================== */}
      {/* 🧭 UNIFIED TOP NAVBAR                                    */}
      {/* ======================================================== */}
      <LandingNav currentLang={lang} onLangChange={handleLangSwitch} />

      {/* Main Container */}
      <main style={{ flex: 1, padding: '100px 4% 60px', maxWidth: '1240px', margin: '0 auto', width: '100%', boxSizing: 'border-box' }}>
        {/* Header Heading */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '950', color: '#1E2B20', margin: '0 0 10px' }}>
            {lang === 'hi' ? 'विधानसभा चुनाव कैंपेन प्लान्स' : 'Election Campaign Plans'}
          </h1>
          <p style={{ fontSize: '15px', color: '#64748B', fontWeight: '600', maxWidth: '640px', margin: '0 auto' }}>
            {lang === 'hi'
              ? 'अपनी विधानसभा और टीम के अनुसार सही प्लान चुनें। कीमत जानने व विशेष कोटेशन हेतु सीधे संपर्क करें।'
              : 'Choose the ideal plan tailored to your constituency. Contact us for custom quotes.'}
          </p>
        </div>

        {/* 3 Pricing Cards Grid */}
        <div className="pricing-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '24px',
          alignItems: 'stretch'
        }}>
          {/* ======================================================== */}
          {/* CARD 1: बेसिक प्लान (Basic)                              */}
          {/* ======================================================== */}
          <div className="pricing-card">
            <div>
              {/* Badge */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#DCFCE7',
                color: '#166534',
                padding: '4px 14px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: '900',
                marginBottom: '16px'
              }}>
                {cur.basic.badge}
              </div>

              {/* Title & Subtitle */}
              <h2 style={{ fontSize: '24px', fontWeight: '950', color: '#1E2B20', margin: '0 0 6px' }}>
                {cur.basic.title}
              </h2>
              <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 20px', lineHeight: '1.4', fontWeight: '600' }}>
                {cur.basic.subtitle}
              </p>

              {/* Price / Quote Info */}
              <div style={{
                background: '#F0FDF4',
                borderRadius: '16px',
                padding: '14px 16px',
                border: '1.5px dashed #86EFAC',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#166534', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    {lang === 'hi' ? 'प्लान शुल्क' : 'Pricing'}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: '950', color: '#15803D', marginTop: '2px' }}>
                    {cur.basic.priceNotice}
                  </div>
                </div>
                <div style={{
                  padding: '5px 10px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  border: '1px solid #BBF7D0',
                  fontSize: '11.5px',
                  fontWeight: '800',
                  color: '#166534',
                  whiteSpace: 'nowrap'
                }}>
                  📞 {lang === 'hi' ? 'कोटेशन लें' : 'Get Quote'}
                </div>
              </div>

              {/* Meta Box (Grey background with worker & role info) */}
              <div style={{
                background: '#F8FAFC',
                borderRadius: '16px',
                padding: '12px 14px',
                border: '1px solid #E2E8F0',
                marginBottom: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#166534', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={15} /> {cur.basic.workerLimit}
                </div>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#475569', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <KeyRound size={14} color="#D97706" /> {cur.basic.roleAllowed}
                </div>
              </div>

              {/* Checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
                {cur.basic.features.map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: '#DCFCE7',
                      color: '#166534',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}>
                      <Check size={12} strokeWidth={3} />
                    </div>
                    <span style={{ fontSize: '13.5px', color: '#334155', lineHeight: '1.45', fontWeight: '600' }}>
                      {feat}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Button */}
            <Link
              href="/contact?plan=basic"
              className="clay-btn-pressable"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                padding: '12px 20px',
                borderRadius: '16px',
                background: '#F8FAFC',
                color: '#1E2B20',
                fontWeight: '900',
                fontSize: '14.5px',
                textDecoration: 'none',
                border: '1.5px solid #CBD5E1',
                textAlign: 'center'
              }}
            >
              <MessageSquare size={16} /> {cur.basic.btn}
            </Link>
          </div>

          {/* ======================================================== */}
          {/* CARD 2: इलेक्शन प्लान (Election) - HIGHLIGHTED           */}
          {/* ======================================================== */}
          <div className="pricing-card pricing-card-highlighted">
            <div>
              {/* Badge */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#FFEDD5',
                color: '#9A3412',
                padding: '4px 14px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: '900',
                marginBottom: '16px'
              }}>
                {cur.election.badge}
              </div>

              {/* Title & Subtitle */}
              <h2 style={{ fontSize: '24px', fontWeight: '950', color: '#C2410C', margin: '0 0 6px' }}>
                {cur.election.title}
              </h2>
              <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 20px', lineHeight: '1.4', fontWeight: '600' }}>
                {cur.election.subtitle}
              </p>

              {/* Price / Quote Info */}
              <div style={{
                background: '#FFF7ED',
                borderRadius: '16px',
                padding: '14px 16px',
                border: '1.5px dashed #FDBA74',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#9A3412', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    {lang === 'hi' ? 'प्लान शुल्क' : 'Pricing'}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: '950', color: '#C2410C', marginTop: '2px' }}>
                    {cur.election.priceNotice}
                  </div>
                </div>
                <div style={{
                  padding: '5px 10px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  border: '1px solid #FFEDD5',
                  fontSize: '11.5px',
                  fontWeight: '800',
                  color: '#C2410C',
                  whiteSpace: 'nowrap'
                }}>
                  📞 {lang === 'hi' ? 'कोटेशन लें' : 'Get Quote'}
                </div>
              </div>

              {/* Meta Box (Peach background with worker & role info) */}
              <div style={{
                background: '#FFF7ED',
                borderRadius: '16px',
                padding: '12px 14px',
                border: '1px solid #FFEDD5',
                marginBottom: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#9A3412', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={15} /> {cur.election.workerLimit}
                </div>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#7C2D12', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <KeyRound size={14} color="#C2410C" /> {cur.election.roleAllowed}
                </div>
              </div>

              {/* Checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
                {cur.election.features.map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: '#FFEDD5',
                      color: '#C2410C',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}>
                      <Check size={12} strokeWidth={3} />
                    </div>
                    <span style={{ fontSize: '13.5px', color: '#334155', lineHeight: '1.45', fontWeight: '600' }}>
                      {feat}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Button */}
            <Link
              href="/contact?plan=election"
              className="clay-btn-pressable"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                padding: '12px 20px',
                borderRadius: '16px',
                background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                color: '#5D2919',
                fontWeight: '950',
                fontSize: '14.5px',
                textDecoration: 'none',
                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                borderBottom: '3px solid #D89885',
                boxShadow: '0 6px 16px rgba(194, 65, 12, 0.25)',
                textAlign: 'center'
              }}
            >
              <MessageSquare size={16} /> {cur.election.btn}
            </Link>
          </div>

          {/* ======================================================== */}
          {/* CARD 3: इलेक्शन मैनेजमेंट प्रो (Pro)                      */}
          {/* ======================================================== */}
          <div className="pricing-card">
            <div>
              {/* Badge */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#E0F2FE',
                color: '#0369A1',
                padding: '4px 14px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: '900',
                marginBottom: '16px'
              }}>
                {cur.pro.badge}
              </div>

              {/* Title & Subtitle */}
              <h2 style={{ fontSize: '24px', fontWeight: '950', color: '#1E2B20', margin: '0 0 6px' }}>
                {cur.pro.title}
              </h2>
              <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 20px', lineHeight: '1.4', fontWeight: '600' }}>
                {cur.pro.subtitle}
              </p>

              {/* Price / Quote Info */}
              <div style={{
                background: '#F0F9FF',
                borderRadius: '16px',
                padding: '14px 16px',
                border: '1.5px dashed #7DD3FC',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px'
              }}>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: '#0369A1', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    {lang === 'hi' ? 'प्लान शुल्क' : 'Pricing'}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: '950', color: '#0369A1', marginTop: '2px' }}>
                    {cur.pro.priceNotice}
                  </div>
                </div>
                <div style={{
                  padding: '5px 10px',
                  borderRadius: '10px',
                  background: '#FFFFFF',
                  border: '1px solid #E0F2FE',
                  fontSize: '11.5px',
                  fontWeight: '800',
                  color: '#0284C7',
                  whiteSpace: 'nowrap'
                }}>
                  📞 {lang === 'hi' ? 'कोटेशन लें' : 'Get Quote'}
                </div>
              </div>

              {/* Meta Box (Cyan/Blue background with worker & role info) */}
              <div style={{
                background: '#F0F9FF',
                borderRadius: '16px',
                padding: '12px 14px',
                border: '1px solid #E0F2FE',
                marginBottom: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#0369A1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={15} /> {cur.pro.workerLimit}
                </div>
                <div style={{ fontSize: '12px', fontWeight: '700', color: '#075985', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <KeyRound size={14} color="#0284C7" /> {cur.pro.roleAllowed}
                </div>
              </div>

              {/* Checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '28px' }}>
                {cur.pro.features.map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                    <div style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: '#E0F2FE',
                      color: '#0284C7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px'
                    }}>
                      <Check size={12} strokeWidth={3} />
                    </div>
                    <span style={{ fontSize: '13.5px', color: '#334155', lineHeight: '1.45', fontWeight: '600' }}>
                      {feat}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Button */}
            <Link
              href="/contact?plan=pro"
              className="clay-btn-pressable"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                width: '100%',
                padding: '12px 20px',
                borderRadius: '16px',
                background: 'linear-gradient(145deg, #E0F2FE 0%, #BAE6FD 100%)',
                color: '#0369A1',
                fontWeight: '950',
                fontSize: '14.5px',
                textDecoration: 'none',
                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                borderBottom: '3px solid #7DD3FC',
                boxShadow: '0 6px 16px rgba(2, 132, 199, 0.2)',
                textAlign: 'center'
              }}
            >
              <MessageSquare size={16} /> {cur.pro.btn}
            </Link>
          </div>
        </div>

        {/* Security & Confidentiality Footer Note */}
        <div style={{
          marginTop: '48px',
          textAlign: 'center',
          padding: '24px',
          background: '#FFFFFF',
          borderRadius: '20px',
          border: '1.5px solid rgba(207, 214, 196, 0.85)',
          boxShadow: '0 10px 24px -6px rgba(45, 60, 48, 0.06)'
        }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#15803D', fontWeight: '900', fontSize: '15px', marginBottom: '6px' }}>
            <Shield size={18} /> {cur.guaranteeTitle}
          </div>
          <p style={{ margin: 0, color: '#64748B', fontSize: '13.5px', fontWeight: '600', maxWidth: '600px', marginLeft: 'auto', marginRight: 'auto' }}>
            {cur.guaranteeDesc}
          </p>
        </div>

        {/* Bottom padding so footer doesn't overlap content */}
        <div style={{ height: '60px' }} />
      </main>

      {/* ⚓ Shared Landing Footer */}
      <LandingFooter lang={lang} />
    </div>
  );
}
