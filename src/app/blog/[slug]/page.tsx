'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';
import { getBlogPostBySlug, BLOG_POSTS, BlogPost } from '@/lib/blog-data';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';
import {
  Filter,
  CheckSquare,
  Users,
  BookOpen,
  Briefcase,
  Vote,
  Activity,
  Award,
  Truck,
  Megaphone,
  ArrowLeft,
  ArrowRight,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Shield,
  Layers,
  Sparkles,
  MessageSquare,
  DollarSign,
  Zap,
  ChevronRight
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  Filter,
  CheckSquare,
  Users,
  BookOpen,
  Briefcase,
  Vote,
  Activity,
  Award,
  Truck,
  Megaphone
};

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export default function BlogPostPage({ params }: BlogPostPageProps) {
  const resolvedParams = use(params);
  const { slug } = resolvedParams;
  const post = getBlogPostBySlug(slug);

  const [lang, setLang] = useState<AppLanguage>('hi');
  const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';

  useEffect(() => {
    setLang(getActiveLanguage());
    const handleSync = () => setLang(getActiveLanguage());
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

  if (!post) {
    notFound();
  }

  const content = post[lang];
  const IconComp = ICON_MAP[post.iconName] || Layers;
  const readTime = lang === 'hi' ? post.readTimeHi : post.readTimeEn;
  const author = lang === 'hi' ? post.authorHi : post.authorEn;

  // Next & previous post
  const currentIndex = BLOG_POSTS.findIndex((p) => p.slug === slug);
  const prevPost = currentIndex > 0 ? BLOG_POSTS[currentIndex - 1] : null;
  const nextPost = currentIndex < BLOG_POSTS.length - 1 ? BLOG_POSTS[currentIndex + 1] : null;

  const labels = {
    hi: {
      backToBlog: '← सभी आर्टिकल्स पर वापस जाएं',
      home: 'होम',
      blog: 'ब्लॉग',
      sec1: '1. इलेक्शन में यह क्यों और क्या जरूरी है?',
      sec2: '2. वोटरएक्शन (VoterAction) इसमें कैसे मदद करता है?',
      sec3: '3. मार्केट की बाकी ऐप्स क्या-क्या देती हैं?',
      sec4: '4. वोटरएक्शन बाकी ऐप्स से कैसे अलग है?',
      sec5: '5. मार्केट में दूसरी ऐप्स कितना अमाउंट मांग रही हैं?',
      sec6: '6. दूसरी ऐप्स में क्या-क्या कमियां हैं?',
      sec7: '7. वोटरएक्शन इस्तेमाल में बाकी ऐप्स से कैसे आसान है?',
      sec8: '8. मुख्य निष्कर्ष व रणनीतिक सलाह',
      otherAppsTitle: 'मार्केट की बाकी ऐप्स',
      voterActionTitle: 'वोटरएक्शन (VoterAction)',
      marketCostLabel: 'मार्केट में सामान्य दर:',
      voterActionCostLabel: 'वोटरएक्शन की दर:',
      savingsLabel: 'लागत विश्लेषण व बचत:',
      ctaTitle: 'अपनी विधानसभा के लिए यह फीचर लाइव टेस्ट करें',
      ctaDesc: '1-क्लिक में फ्री लाइव डेमो खोलें और खुद अनुभव करें कि वोटरएक्शन आपके चुनाव को कैसे आसान और विजयी बना सकता है।',
      demoBtn: '🎯 100% फ्री लाइव डेमो टेस्ट करें',
      waBtn: 'व्हाट्सएप पर पर्सनल डेमो मांगें',
      prevArticle: 'पिछला आर्टिकल',
      nextArticle: 'अगला आर्टिकल'
    },
    en: {
      backToBlog: '← Back to All Articles',
      home: 'Home',
      blog: 'Blog',
      sec1: '1. Why is this Critical in Modern Elections?',
      sec2: '2. How Does VoterAction Solve This Problem?',
      sec3: '3. What Do Other Market Apps Offer?',
      sec4: '4. How Does VoterAction Differ from Competitors?',
      sec5: '5. What are Other Apps Charging in the Market?',
      sec6: '6. Critical Flaws & Limitations in Other Apps',
      sec7: '7. Why VoterAction is 10x Easier to Operate',
      sec8: '8. Strategic Summary & Final Verdict',
      otherAppsTitle: 'Conventional Market Apps',
      voterActionTitle: 'VoterAction Platform',
      marketCostLabel: 'Typical Market Rate:',
      voterActionCostLabel: 'VoterAction Rate:',
      savingsLabel: 'Cost Analysis & Value:',
      ctaTitle: 'Test This Feature Live for Your Constituency',
      ctaDesc: 'Launch our instant interactive demo and experience firsthand how VoterAction transforms your ground election execution.',
      demoBtn: '🎯 Test 100% Free Live Demo',
      waBtn: 'Request VIP Demo on WhatsApp',
      prevArticle: 'Previous Article',
      nextArticle: 'Next Article'
    }
  }[lang];

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": content.title,
    "description": content.summary,
    "author": {
      "@type": "Organization",
      "name": author || "VoterAction Research Cell"
    },
    "publisher": {
      "@type": "Organization",
      "name": "VoterAction",
      "logo": {
        "@type": "ImageObject",
        "url": "https://voteraction.thefreelance.in/brand-logo.png"
      }
    },
    "datePublished": post.publishDate,
    "dateModified": post.publishDate,
    "mainEntityOfPage": `https://voteraction.thefreelance.in/blog/${post.slug}`
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #F5F1E8 0%, #CFE6D8 35%, #FCD2B5 75%, #F7EFE3 100%)',
      fontFamily: 'var(--font-inter), Inter, sans-serif',
      color: '#1E2B20',
      display: 'flex',
      flexDirection: 'column',
      overflowX: 'hidden'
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

        .article-section {
          background: #FFFFFF;
          border-radius: 24px;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 12px 30px -8px rgba(45, 60, 48, 0.07), inset 0 2px 2px #fff;
          padding: 32px 30px;
          margin-bottom: 24px;
        }

        @media (max-width: 900px) {
          .nav-links-desktop { display: none !important; }
          .article-container { padding: 95px 16px 60px !important; }
          .article-section { padding: 22px 18px !important; border-radius: 20px !important; }
          .prev-next-grid { grid-template-columns: 1fr !important; gap: 14px !important; }
        }
      `}</style>

      {/* 🧭 Unified Fixed Top Navbar */}
      <LandingNav currentLang={lang} onLangChange={handleLangSwitch} />

      {/* 🏷️ Structured Data for Google & AI Engines */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />

      {/* Main Article Container */}
      <main className="article-container" style={{ flex: 1, padding: '115px 5% 70px', maxWidth: '960px', margin: '0 auto', width: '100%' }}>
        
        {/* Breadcrumb + Back link */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <Link
            href="/blog"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: '#C2410C',
              fontWeight: '800',
              fontSize: '13.5px',
              textDecoration: 'none'
            }}
          >
            {labels.backToBlog}
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#64748B', fontWeight: '700' }}>
            <Link href="/" style={{ color: '#64748B', textDecoration: 'none' }}>{labels.home}</Link>
            <span>/</span>
            <Link href="/blog" style={{ color: '#64748B', textDecoration: 'none' }}>{labels.blog}</Link>
            <span>/</span>
            <span style={{ color: '#1E2B20' }}>{post.topic}</span>
          </div>
        </div>

        {/* Hero Card */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: '28px',
          padding: '36px 32px',
          border: '1.5px solid rgba(207, 214, 196, 0.85)',
          boxShadow: '0 16px 40px -8px rgba(45, 60, 48, 0.1), inset 0 2px 2px #fff',
          marginBottom: '28px'
        }}>
          {/* Topic Badge + Icon + Read Time */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
            <div style={{
              width: '52px',
              height: '52px',
              borderRadius: '16px',
              background: post.gradient,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 8px 18px -3px ${post.color}55, inset 0 2px 2px rgba(255,255,255,0.6)`,
              border: '1.5px solid rgba(255, 255, 255, 0.7)',
              flexShrink: 0
            }}>
              <IconComp size={26} color="#FFFFFF" strokeWidth={2.4} />
            </div>

            <span style={{
              background: '#FFEDD5',
              color: '#C2410C',
              border: '1px solid #FED7AA',
              padding: '6px 14px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: '900',
              textTransform: 'uppercase',
              letterSpacing: '0.4px'
            }}>
              {post.topic}
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#64748B', fontWeight: '700', marginLeft: 'auto' }}>
              <Clock size={14} /> {readTime}
              <span style={{ margin: '0 4px' }}>•</span>
              <Calendar size={14} /> {post.publishDate}
            </div>
          </div>

          {/* Article Main Title */}
          <h1 style={{
            fontSize: 'clamp(26px, 3.8vw, 38px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 14px',
            lineHeight: '1.25',
            letterSpacing: '-0.025em'
          }}>
            {content.title}
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: '16px',
            color: '#475569',
            margin: '0 0 20px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {content.subtitle}
          </p>

          {/* Summary Box */}
          <div style={{
            background: 'linear-gradient(145deg, #F0FDF4 0%, #DCFCE7 100%)',
            border: '1.5px solid #BBF7D0',
            borderRadius: '18px',
            padding: '18px 22px',
            fontSize: '14.5px',
            color: '#166534',
            lineHeight: '1.65',
            fontWeight: '700'
          }}>
            <span style={{ fontWeight: '950' }}>💡 {lang === 'hi' ? 'संक्षेप (Summary):' : 'Executive Summary:'}</span> {content.summary}
          </div>
        </div>

        {/* Section 1: इलेक्शन में यह क्यों और क्या जरूरी है */}
        <div className="article-section">
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#1E2B20', margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '8px', height: '24px', background: '#EA580C', borderRadius: '4px' }} />
            {labels.sec1}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {content.whyNeeded.map((point, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', fontSize: '15px', color: '#334155', lineHeight: '1.6', fontWeight: '600' }}>
                <AlertTriangle size={18} color="#EA580C" style={{ flexShrink: 0, marginTop: '3px' }} />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 2: वोटरएक्शन कैसे मदद करता है */}
        <div className="article-section" style={{ borderLeft: '4px solid #16A34A' }}>
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#166534', margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Sparkles size={22} color="#16A34A" />
            {labels.sec2}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {content.howVoterActionHelps.map((point, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', fontSize: '15px', color: '#1E2B20', lineHeight: '1.6', fontWeight: '700' }}>
                <CheckCircle2 size={18} color="#16A34A" style={{ flexShrink: 0, marginTop: '3px' }} />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3 & 4: बाकी ऐप्स vs वोटरएक्शन तुलना */}
        <div className="article-section">
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#1E2B20', margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '8px', height: '24px', background: '#2563EB', borderRadius: '4px' }} />
            {lang === 'hi' ? 'सीधी तुलना: बाकी ऐप्स vs वोटरएक्शन' : 'Direct Comparison: Market Apps vs VoterAction'}
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            {/* Other Apps */}
            <div style={{
              background: '#FEF2F2',
              border: '1.5px solid #FECACA',
              borderRadius: '20px',
              padding: '22px 20px'
            }}>
              <h3 style={{ fontSize: '16.5px', fontWeight: '950', color: '#991B1B', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <XCircle size={18} color="#DC2626" />
                {labels.otherAppsTitle}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {content.whatOtherAppsGive.map((p, idx) => (
                  <div key={idx} style={{ fontSize: '13.5px', color: '#7F1D1D', lineHeight: '1.55', fontWeight: '600', display: 'flex', gap: '8px' }}>
                    <span style={{ color: '#DC2626', fontWeight: '950' }}>•</span>
                    <span>{p}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* VoterAction */}
            <div style={{
              background: '#F0FDF4',
              border: '1.5px solid #BBF7D0',
              borderRadius: '20px',
              padding: '22px 20px'
            }}>
              <h3 style={{ fontSize: '16.5px', fontWeight: '950', color: '#166534', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={18} color="#16A34A" />
                {labels.voterActionTitle}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {content.howVoterActionDiffers.map((p, idx) => (
                  <div key={idx} style={{ fontSize: '13.5px', color: '#14532D', lineHeight: '1.55', fontWeight: '700', display: 'flex', gap: '8px' }}>
                    <span style={{ color: '#16A34A', fontWeight: '950' }}>✓</span>
                    <span>{p}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: मार्केट में दूसरी ऐप्स कितना अमाउंट मांग रही हैं */}
        <div className="article-section" style={{ background: '#FFFBEB', borderColor: '#FDE68A' }}>
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#92400E', margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <DollarSign size={22} color="#D97706" />
            {labels.sec5}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14.5px', lineHeight: '1.6' }}>
            <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid #FEF3C7' }}>
              <span style={{ fontWeight: '900', color: '#DC2626' }}>❌ {labels.marketCostLabel} </span>
              <span style={{ fontWeight: '700', color: '#334155' }}>{content.marketPricing.otherAppsRate}</span>
            </div>

            <div style={{ background: '#FFFFFF', padding: '16px 20px', borderRadius: '16px', border: '1px solid #BBF7D0' }}>
              <span style={{ fontWeight: '900', color: '#16A34A' }}>✅ {labels.voterActionCostLabel} </span>
              <span style={{ fontWeight: '800', color: '#166534' }}>{content.marketPricing.voterActionRate}</span>
            </div>

            <p style={{ margin: '6px 0 0', color: '#78350F', fontWeight: '700' }}>
              {content.marketPricing.analysis}
            </p>
          </div>
        </div>

        {/* Section 6: दूसरी ऐप्स में क्या-क्या कमियां हैं */}
        <div className="article-section">
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#991B1B', margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertTriangle size={22} color="#DC2626" />
            {labels.sec6}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {content.flawsInOtherApps.map((flaw, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', fontSize: '15px', color: '#7F1D1D', lineHeight: '1.6', fontWeight: '600' }}>
                <XCircle size={18} color="#DC2626" style={{ flexShrink: 0, marginTop: '3px' }} />
                <span>{flaw}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 7: वोटरएक्शन इस्तेमाल में बाकी ऐप्स से कैसे आसान है */}
        <div className="article-section" style={{ background: 'linear-gradient(145deg, #FFFFFF 0%, #F0FDF4 100%)' }}>
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#15803D', margin: '0 0 18px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Zap size={22} color="#15803D" />
            {labels.sec7}
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {content.whyVoterActionIsEasier.map((easyPoint, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', fontSize: '15px', color: '#1E2B20', lineHeight: '1.6', fontWeight: '700' }}>
                <CheckCircle2 size={18} color="#16A34A" style={{ flexShrink: 0, marginTop: '3px' }} />
                <span>{easyPoint}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 8: मुख्य निष्कर्ष व रणनीतिक सलाह */}
        <div className="article-section" style={{
          background: 'linear-gradient(145deg, #1E2B20 0%, #2D3E30 100%)',
          color: '#FFFFFF',
          border: '1.5px solid rgba(255, 255, 255, 0.15)'
        }}>
          <h2 style={{ fontSize: '21px', fontWeight: '950', color: '#FCD2B5', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Award size={22} color="#FCD2B5" />
            {labels.sec8}
          </h2>
          <p style={{ fontSize: '16px', lineHeight: '1.7', margin: 0, fontWeight: '600', color: '#E2E8F0' }}>
            {content.keyTakeaway}
          </p>
        </div>

        {/* Bottom CTA Box */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: '26px',
          padding: '36px 30px',
          border: '1.5px solid rgba(207, 214, 196, 0.85)',
          boxShadow: '0 16px 40px -8px rgba(45, 60, 48, 0.1), inset 0 2px 2px #fff',
          textAlign: 'center',
          marginBottom: '32px'
        }}>
          <h3 style={{ fontSize: '24px', fontWeight: '950', color: '#1E2B20', margin: '0 0 10px' }}>
            {labels.ctaTitle}
          </h3>
          <p style={{ fontSize: '15px', color: '#475569', maxWidth: '640px', margin: '0 auto 24px', lineHeight: '1.6', fontWeight: '600' }}>
            {labels.ctaDesc}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link
              href="/demo"
              className="clay-btn-pressable"
              style={{
                background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                color: '#5D2919',
                padding: '12px 28px',
                borderRadius: '999px',
                fontWeight: '950',
                fontSize: '14.5px',
                textDecoration: 'none',
                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                borderBottom: '3.5px solid #D89885',
                boxShadow: '0 8px 20px rgba(194, 65, 12, 0.25)'
              }}
            >
              {labels.demoBtn}
            </Link>

            <a
              href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(lang === 'hi' ? `नमस्ते, मुझे वोटरएक्शन के "${content.title}" फीचर के बारे में जानकारी चाहिए।` : `Hello, I want to learn more about "${content.title}" in VoterAction.`)}`}
              target="_blank"
              rel="noreferrer"
              className="clay-btn-pressable"
              style={{
                background: 'linear-gradient(145deg, #25D366 0%, #128C7E 100%)',
                color: 'white',
                padding: '12px 26px',
                borderRadius: '999px',
                fontWeight: '950',
                fontSize: '14px',
                textDecoration: 'none',
                boxShadow: '0 8px 20px rgba(18, 140, 126, 0.35)',
                border: '1.5px solid rgba(255, 255, 255, 0.6)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <MessageSquare size={16} /> {labels.waBtn}
            </a>
          </div>
        </div>

        {/* Prev / Next Article Navigation Grid */}
        <div className="prev-next-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '18px',
          marginBottom: '40px'
        }}>
          {prevPost ? (
            <Link
              href={`/blog/${prevPost.slug}`}
              className="clay-btn-pressable"
              style={{
                background: '#FFFFFF',
                borderRadius: '20px',
                padding: '18px 20px',
                border: '1.5px solid rgba(207, 214, 196, 0.85)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.04)',
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                flexDirection: 'column'
              }}
            >
              <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#C2410C', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ArrowLeft size={13} /> {labels.prevArticle}
              </span>
              <span style={{ fontSize: '14.5px', fontWeight: '950', color: '#1E2B20', lineHeight: '1.4' }}>
                {prevPost[lang].title}
              </span>
            </Link>
          ) : <div />}

          {nextPost ? (
            <Link
              href={`/blog/${nextPost.slug}`}
              className="clay-btn-pressable"
              style={{
                background: '#FFFFFF',
                borderRadius: '20px',
                padding: '18px 20px',
                border: '1.5px solid rgba(207, 214, 196, 0.85)',
                boxShadow: '0 8px 20px rgba(0,0,0,0.04)',
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                textAlign: 'right'
              }}
            >
              <span style={{ fontSize: '11.5px', fontWeight: '800', color: '#16A34A', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                {labels.nextArticle} <ArrowRight size={13} />
              </span>
              <span style={{ fontSize: '14.5px', fontWeight: '950', color: '#1E2B20', lineHeight: '1.4' }}>
                {nextPost[lang].title}
              </span>
            </Link>
          ) : <div />}
        </div>
      </main>

      {/* ⚓ Shared Landing Footer */}
      <LandingFooter lang={lang} />
    </div>
  );
}
