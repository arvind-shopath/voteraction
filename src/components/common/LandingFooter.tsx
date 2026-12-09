'use client';

import React from 'react';
import Link from 'next/link';
import { AppLanguage } from '@/lib/language-utils';

interface LandingFooterProps {
  lang: AppLanguage;
  contactPhone?: string;
}

const footerText = {
  hi: {
    copy: '© 2026 VoterAction · सर्वाधिकार सुरक्षित',
    email: 'ईमेल:',
    contact: 'संपर्क करें',
    privacy: 'गोपनीयता नीति',
    terms: 'नियम और शर्तें'
  },
  en: {
    copy: '© 2026 VoterAction · All Rights Reserved',
    email: 'Email:',
    contact: 'Contact Us',
    privacy: 'Privacy Policy',
    terms: 'Terms & Conditions'
  }
};

export default function LandingFooter({ lang }: LandingFooterProps) {
  const t = footerText[lang];

  return (
    <footer style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      width: '100%',
      height: '42px',
      background: '#FFFFFF',
      borderTop: '1px solid #E2E8F0',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '0 5%',
      zIndex: 1000,
      boxSizing: 'border-box',
      fontSize: '12.5px',
      color: '#64748B'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span>{t.copy}</span>
        <span style={{ color: '#CBD5E1' }}>|</span>
        <span>
          {t.email}{' '}
          <a href="mailto:voteraction1010@gmail.com" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: '700' }}>
            voteraction1010@gmail.com
          </a>
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'nowrap' }}>
        {/* Partner Ventures Promotion */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* 1. ShoPath */}
          <a
            href="https://shopath.in/"
            target="_blank"
            rel="noopener noreferrer"
            title="ShoPath - Store at Your Door"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 8px',
              borderRadius: '6px',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              textDecoration: 'none',
              color: '#0F172A',
              fontWeight: '800',
              fontSize: '11px',
              transition: 'all 0.2s ease',
            }}
          >
            <img
              src="/partners/shopath.png"
              alt="ShoPath"
              style={{ width: '16px', height: '16px', borderRadius: '3px', objectFit: 'contain' }}
            />
            <span>ShoPath</span>
          </a>

          {/* 2. The FreeLance */}
          <a
            href="https://thefreelance.in/"
            target="_blank"
            rel="noopener noreferrer"
            title="The FreeLance - डिजिटल न्यूज़ पोर्टल"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 8px',
              borderRadius: '6px',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              textDecoration: 'none',
              color: '#0F172A',
              fontWeight: '800',
              fontSize: '11px',
              transition: 'all 0.2s ease',
            }}
          >
            <img
              src="/partners/thefreelance.png"
              alt="The FreeLance"
              style={{ width: '16px', height: '16px', borderRadius: '3px', objectFit: 'contain' }}
            />
            <span>The FreeLance</span>
          </a>

          {/* 3. SocialCraft */}
          <a
            href="https://socialcraft.thefreelance.in/"
            target="_blank"
            rel="noopener noreferrer"
            title="SocialCraft - Digital Growth Agency"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '2px 8px',
              borderRadius: '6px',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              textDecoration: 'none',
              color: '#0F172A',
              fontWeight: '800',
              fontSize: '11px',
              transition: 'all 0.2s ease',
            }}
          >
            <img
              src="/partners/socialcraft.png"
              alt="SocialCraft"
              style={{ width: '16px', height: '16px', borderRadius: '3px', objectFit: 'contain' }}
            />
            <span>SocialCraft</span>
          </a>
        </div>

        <span style={{ color: '#CBD5E1' }}>|</span>

        <Link href="/privacy" style={{ color: '#64748B', textDecoration: 'none', fontSize: '11.5px', fontWeight: '700' }}>
          {t.privacy}
        </Link>
        <Link href="/terms-conditions" style={{ color: '#64748B', textDecoration: 'none', fontSize: '11.5px', fontWeight: '700' }}>
          {t.terms}
        </Link>
      </div>
    </footer>
  );
}
