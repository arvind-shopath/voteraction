'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';
import { BLOG_POSTS, BlogPost } from '@/lib/blog-data';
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
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  Calendar,
  CheckCircle2,
  Shield,
  Layers,
  HelpCircle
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

export default function BlogIndexPage() {
  const [lang, setLang] = useState<AppLanguage>('hi');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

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

  const uiText = {
    hi: {
      badge: 'इलेक्शन स्ट्रैटेजी और टेक्नोलॉजी ब्लॉग',
      title: 'आधुनिक चुनावी प्रबंधन के 10 स्तंभ: वोटरएक्शन गाइड',
      desc: 'चुनाव कैसे जीता जाता है? पारंपरिक कागजी तरीकों और महंगी विदेशी कंसल्टेंसी से आगे बढ़कर जानिए कि कैसे वोटरएक्शन आपके हर बूथ, कार्यकर्ता और वोटर को विजय के सूत्र में पिरोता है।',
      searchPlaceholder: 'विषय या कीवर्ड खोजें (उदा. बूथ, पन्ना प्रमुख, ईवीएम, सर्वे)...',
      allTopic: 'सभी आर्टिकल्स',
      readArticle: 'पूरा आर्टिकल पढ़ें',
      readTime: 'पठन',
      by: 'द्वारा:',
      noResults: 'आपके द्वारा खोजे गए शब्द के लिए कोई आर्टिकल नहीं मिला।',
      resetFilter: 'सभी आर्टिकल्स देखें',
      compareBadge: 'मार्केट एनालिसिस व बचत',
      compareTitle: 'दूसरी ऐप्स ₹1.5L - ₹5L मांग रही हैं, वोटरएक्शन क्यों बेहतर और आसान है?',
      compareDesc: 'पारंपरिक ऐप्स केवल धीमे और जटिल डेटाबेस देती हैं। वोटरएक्शन बिना इंटरनेट के चलने वाला, गेमिफाइड और 1-क्लिक समाधान है जो हर कार्यकर्ता के लिए आसान है।',
      demoCta: '🎯 फ्री लाइव डेमो देखें',
      pricingCta: '💰 प्राइसिंग देखें'
    },
    en: {
      badge: 'Election Strategy & Technology Blog',
      title: '10 Pillars of Modern Election Management: The VoterAction Guide',
      desc: 'How are modern elections won? Move beyond outdated paper lists and overpriced consultancies to see how VoterAction orchestrates your booths, cadres, and voter turnout into a decisive victory.',
      searchPlaceholder: 'Search topics or keywords (e.g., booth, panna pramukh, EVM, survey)...',
      allTopic: 'All Articles',
      readArticle: 'Read Full Article',
      readTime: 'read',
      by: 'By:',
      noResults: 'No articles matched your search query.',
      resetFilter: 'Show All Articles',
      compareBadge: 'Market Comparison & Savings',
      compareTitle: 'Market Apps Charge ₹1.5L - ₹5L+. Why VoterAction is Faster, Smarter & Easier',
      compareDesc: 'Legacy apps deliver clunky, slow databases that crash on poll day. VoterAction is a lightweight, offline-capable, gamified command system anyone can master in 60 seconds.',
      demoCta: '🎯 Test Free Live Demo',
      pricingCta: '💰 View Transparent Pricing'
    }
  }[lang];

  // Unique topics
  const topics = useMemo(() => {
    const set = new Set<string>();
    BLOG_POSTS.forEach((p) => set.add(p.topic));
    return Array.from(set);
  }, []);

  // Filtered posts
  const filteredPosts = useMemo(() => {
    return BLOG_POSTS.filter((post) => {
      const content = post[lang];
      const matchesTopic = selectedTopic === 'all' || post.topic === selectedTopic;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        post.topic.toLowerCase().includes(q) ||
        content.title.toLowerCase().includes(q) ||
        content.subtitle.toLowerCase().includes(q) ||
        content.summary.toLowerCase().includes(q);

      return matchesTopic && matchesSearch;
    });
  }, [selectedTopic, searchQuery, lang]);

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

        .blog-card {
          background: #FFFFFF;
          border-radius: 26px;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 14px 34px -8px rgba(45, 60, 48, 0.08), inset 0 2px 2px #fff;
          display: flex;
          flex-direction: column;
          justifyContent: space-between;
          padding: 28px 24px 22px;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          text-decoration: none;
          color: inherit;
        }
        .blog-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 24px 48px -10px rgba(45, 60, 48, 0.16), inset 0 2px 2px #fff;
          border-color: rgba(194, 65, 12, 0.45);
        }

        @media (max-width: 900px) {
          .nav-links-desktop { display: none !important; }
          .blog-hero-padding { padding-top: 90px !important; }
          .blog-grid { grid-template-columns: 1fr !important; gap: 18px !important; }
          .topic-pills-row { overflow-x: auto; padding-bottom: 8px; }
        }
      `}</style>

      {/* 🧭 Unified Fixed Top Navbar */}
      <LandingNav currentLang={lang} onLangChange={handleLangSwitch} />

      {/* Main Content */}
      <main className="blog-hero-padding" style={{ flex: 1, padding: '115px 5% 70px', maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
        
        {/* Header Hero */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'linear-gradient(145deg, #FFEDD5 0%, #FED7AA 100%)',
            color: '#C2410C',
            padding: '6px 20px',
            borderRadius: '999px',
            fontSize: '12.5px',
            fontWeight: '900',
            marginBottom: '14px',
            border: '1px solid rgba(251, 146, 60, 0.35)',
            boxShadow: '0 4px 12px rgba(194, 65, 12, 0.12)'
          }}>
            <Sparkles size={15} /> {uiText.badge}
          </div>

          <h1 style={{
            fontSize: 'clamp(28px, 4.4vw, 44px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 14px',
            letterSpacing: '-0.025em',
            lineHeight: 1.2
          }}>
            {uiText.title}
          </h1>

          <p style={{
            fontSize: '15.5px',
            color: '#475569',
            maxWidth: '740px',
            margin: '0 auto 28px',
            lineHeight: '1.65',
            fontWeight: '600'
          }}>
            {uiText.desc}
          </p>

          {/* Search Box */}
          <div style={{
            maxWidth: '620px',
            margin: '0 auto 24px',
            position: 'relative'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: '#FFFFFF',
              borderRadius: '999px',
              padding: '6px 20px',
              border: '1.5px solid rgba(207, 214, 196, 0.9)',
              boxShadow: '0 10px 24px -4px rgba(45, 60, 48, 0.08), inset 0 2px 2px #fff'
            }}>
              <Search size={20} color="#64748B" style={{ flexShrink: 0, marginRight: '10px' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={uiText.searchPlaceholder}
                style={{
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  fontSize: '14.5px',
                  fontWeight: '600',
                  color: '#1E2B20',
                  background: 'transparent'
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    border: 'none',
                    background: '#F1F5F9',
                    color: '#64748B',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '900',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginLeft: '8px'
                  }}
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Topic Filter Pills */}
          <div className="topic-pills-row" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            maxWidth: '920px',
            margin: '0 auto'
          }}>
            <button
              onClick={() => setSelectedTopic('all')}
              className="clay-btn-pressable"
              style={{
                padding: '7px 16px',
                borderRadius: '999px',
                fontSize: '12.5px',
                fontWeight: '800',
                border: selectedTopic === 'all' ? '1.5px solid #C2410C' : '1px solid #CBD5E1',
                background: selectedTopic === 'all' ? '#C2410C' : '#FFFFFF',
                color: selectedTopic === 'all' ? '#FFFFFF' : '#475569',
                boxShadow: selectedTopic === 'all' ? '0 4px 12px rgba(194, 65, 12, 0.25)' : 'none',
                cursor: 'pointer'
              }}
            >
              {uiText.allTopic}
            </button>

            {topics.map((tName) => {
              const isSelected = selectedTopic === tName;
              return (
                <button
                  key={tName}
                  onClick={() => setSelectedTopic(tName)}
                  className="clay-btn-pressable"
                  style={{
                    padding: '7px 16px',
                    borderRadius: '999px',
                    fontSize: '12.5px',
                    fontWeight: '800',
                    border: isSelected ? '1.5px solid #15803D' : '1px solid #CBD5E1',
                    background: isSelected ? '#15803D' : '#FFFFFF',
                    color: isSelected ? '#FFFFFF' : '#475569',
                    boxShadow: isSelected ? '0 4px 12px rgba(21, 128, 61, 0.25)' : 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {tName}
                </button>
              );
            })}
          </div>
        </div>

        {/* 10 Articles Grid */}
        {filteredPosts.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '50px 20px',
            background: '#FFFFFF',
            borderRadius: '24px',
            border: '1.5px solid rgba(207, 214, 196, 0.85)',
            boxShadow: '0 10px 24px rgba(0,0,0,0.05)'
          }}>
            <p style={{ fontSize: '16px', fontWeight: '800', color: '#64748B', marginBottom: '14px' }}>
              {uiText.noResults}
            </p>
            <button
              onClick={() => { setSelectedTopic('all'); setSearchQuery(''); }}
              className="clay-btn-pressable"
              style={{
                padding: '9px 20px',
                borderRadius: '999px',
                background: '#15803D',
                color: 'white',
                border: 'none',
                fontWeight: '800',
                fontSize: '13.5px',
                cursor: 'pointer'
              }}
            >
              {uiText.resetFilter}
            </button>
          </div>
        ) : (
          <div
            className="blog-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
              gap: '24px',
              marginBottom: '50px'
            }}
          >
            {filteredPosts.map((post) => {
              const content = post[lang];
              const IconComp = ICON_MAP[post.iconName] || Layers;
              const readTime = lang === 'hi' ? post.readTimeHi : post.readTimeEn;
              const author = lang === 'hi' ? post.authorHi : post.authorEn;

              return (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="blog-card"
                >
                  <div>
                    {/* Top Meta: Icon + Topic Badge + Read Time */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '14px',
                          background: post.gradient,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: `0 6px 14px -2px ${post.color}55, inset 0 2px 2px rgba(255,255,255,0.6)`,
                          border: '1.5px solid rgba(255, 255, 255, 0.7)',
                          flexShrink: 0
                        }}>
                          <IconComp size={22} color="#FFFFFF" strokeWidth={2.4} />
                        </div>
                        <span style={{
                          background: '#F1F5F9',
                          color: '#334155',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '11.5px',
                          fontWeight: '800',
                          border: '1px solid #E2E8F0'
                        }}>
                          {post.topic}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11.5px', color: '#64748B', fontWeight: '700' }}>
                        <Clock size={13} /> {readTime}
                      </div>
                    </div>

                    {/* Article Title */}
                    <h2 style={{
                      fontSize: '19px',
                      fontWeight: '950',
                      color: '#1E2B20',
                      margin: '0 0 10px',
                      lineHeight: '1.35',
                      letterSpacing: '-0.02em'
                    }}>
                      {content.title}
                    </h2>

                    {/* Subtitle / Teaser */}
                    <p style={{
                      fontSize: '13.5px',
                      color: '#475569',
                      margin: '0 0 16px',
                      lineHeight: '1.55',
                      fontWeight: '600'
                    }}>
                      {content.subtitle}
                    </p>

                    {/* Price Comparison Snippet Box */}
                    <div style={{
                      background: '#FFF7ED',
                      border: '1px solid #FFEDD5',
                      borderRadius: '12px',
                      padding: '10px 12px',
                      marginBottom: '16px',
                      fontSize: '12px',
                      color: '#9A3412',
                      lineHeight: '1.4'
                    }}>
                      <div style={{ fontWeight: '900', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span>💰 {lang === 'hi' ? 'मार्केट रेट:' : 'Market Cost:'}</span>
                        <span style={{ textDecoration: 'line-through', color: '#DC2626' }}>
                          {content.marketPricing.otherAppsRate.split('(')[0]}
                        </span>
                      </div>
                      <div style={{ fontWeight: '800', color: '#166534' }}>
                        ✓ {lang === 'hi' ? 'वोटरएक्शन:' : 'VoterAction:'} {content.marketPricing.voterActionRate.split('(')[0]}
                      </div>
                    </div>
                  </div>

                  {/* Read Article Footer Link */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '12px',
                    borderTop: '1px solid #F1F5F9',
                    marginTop: '4px'
                  }}>
                    <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: '600' }}>
                      {post.publishDate}
                    </span>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: '#C2410C',
                      fontWeight: '900',
                      fontSize: '13.5px'
                    }}>
                      {uiText.readArticle} <ArrowRight size={15} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Bottom Comparison Callout */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: '28px',
          padding: '36px 32px',
          border: '1.5px solid rgba(207, 214, 196, 0.85)',
          boxShadow: '0 16px 40px -8px rgba(45, 60, 48, 0.1), inset 0 2px 2px #fff',
          textAlign: 'center',
          marginBottom: '30px'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'linear-gradient(145deg, #DCFCE7 0%, #BBF7D0 100%)',
            color: '#166534',
            padding: '6px 18px',
            borderRadius: '999px',
            fontSize: '12.5px',
            fontWeight: '900',
            marginBottom: '12px',
            border: '1px solid rgba(34, 197, 94, 0.35)'
          }}>
            <Shield size={15} /> {uiText.compareBadge}
          </div>

          <h3 style={{
            fontSize: 'clamp(22px, 3.2vw, 30px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 12px'
          }}>
            {uiText.compareTitle}
          </h3>

          <p style={{
            fontSize: '14.5px',
            color: '#475569',
            maxWidth: '720px',
            margin: '0 auto 24px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {uiText.compareDesc}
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
              {uiText.demoCta}
            </Link>

            <Link
              href="/pricing"
              className="clay-btn-pressable"
              style={{
                background: '#FFFFFF',
                color: '#1E2B20',
                padding: '12px 28px',
                borderRadius: '999px',
                fontWeight: '900',
                fontSize: '14.5px',
                textDecoration: 'none',
                border: '1.5px solid rgba(207, 214, 196, 0.9)',
                borderBottom: '3.5px solid #BAC4B2',
                boxShadow: '0 6px 16px rgba(45, 60, 48, 0.08)'
              }}
            >
              {uiText.pricingCta}
            </Link>
          </div>
        </div>

        {/* Spacer before footer */}
        <div style={{ height: '30px' }} />
      </main>

      {/* ⚓ Shared Landing Footer */}
      <LandingFooter lang={lang} />
    </div>
  );
}
