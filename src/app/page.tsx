'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Smartphone,
  Sparkles,
  Database,
  Printer,
  Vote,
  BarChart3,
  Calendar,
  MessageSquare,
  Building2,
  Landmark,
  Home,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Handshake,
  Zap,
  ListTodo,
  TrendingUp,
  Search,
  Users
} from 'lucide-react';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';
import { useSession } from '@/hooks/useSafeSession';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';

export default function HomePage() {
  const { data: session, status } = useSession();
  useEffect(() => {
    if (status === 'authenticated') {
      const user = session?.user as any;
      if (user?.role === 'ADMIN' || user?.role === 'SUPERADMIN') {
        window.location.replace('/admin');
      } else if (user?.status?.toLowerCase() === 'active') {
        window.location.replace('/dashboard');
      } else {
        window.location.replace('/pending');
      }
    }
  }, [status, session]);
  const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';
  const [currentSection, setCurrentSection] = useState(0);
  const totalSections = 8; // 0: Hero, 1: Stats, 2: Levels of Democracy, 3: Mobile App & Sidebar, 4: 4 Steps, 5: Core Features, 6: Testimonials, 7: Final Action
  const isAnimatingRef = useRef(false);

  // Language state: Default is 'hi' (Hindi)
  const [lang, setLang] = useState<AppLanguage>('hi');

  // Testimonial Carousel State
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [isTestimonialHovered, setIsTestimonialHovered] = useState(false);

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

  // Testimonial auto-movement (advances every 4 seconds, pauses on hover)
  useEffect(() => {
    if (isTestimonialHovered) return;
    const interval = setInterval(() => {
      setActiveTestimonial((prev) => (prev + 1) % 9);
    }, 4000);
    return () => clearInterval(interval);
  }, [isTestimonialHovered]);

  const prevTestimonial = () => {
    setActiveTestimonial((prev) => (prev - 1 + 9) % 9);
  };

  const nextTestimonial = () => {
    setActiveTestimonial((prev) => (prev + 1) % 9);
  };

  // 10 Key Parties (National + UP + Bihar) - Logos Only
  const partyLogos = [
    { name: 'भारतीय जनता पार्टी (BJP)', logo: '/logos/bjp.png' },
    { name: 'समाजवादी पार्टी (SP)', logo: '/logos/sp.png' },
    { name: 'बहुजन समाज पार्टी (BSP)', logo: '/logos/bsp.png' },
    { name: 'भारतीय राष्ट्रीय कांग्रेस (INC)', logo: '/logos/inc.png' },
    { name: 'राष्ट्रीय जनता दल (RJD)', logo: '/logos/rjd.png' },
    { name: 'जनता दल - यूनाइटेड (JDU)', logo: '/logos/jdu.png' },
    { name: 'लोक जनशक्ति पार्टी (LJP)', logo: '/logos/ljp.png' },
    { name: 'राष्ट्रीय लोकदल (RLD)', logo: '/logos/rld.png' },
    { name: 'आम आदमी पार्टी (AAP)', logo: '/logos/aap.png' },
    { name: 'भाकपा माले (CPI-ML)', logo: '/logos/cpiml.png' },
  ];

  const goToSection = (index: number) => {
    if (index >= 0 && index < totalSections) {
      setCurrentSection(index);
    }
  };

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const activeEl = document.querySelector(`[data-section-index="${currentSection}"]`) as HTMLElement | null;
      if (activeEl && activeEl.scrollHeight > activeEl.clientHeight + 10) {
        const atBottom = activeEl.scrollTop + activeEl.clientHeight >= activeEl.scrollHeight - 10;
        const atTop = activeEl.scrollTop <= 10;
        if (e.deltaY > 0 && !atBottom) return;
        if (e.deltaY < 0 && !atTop) return;
      }

      if (isAnimatingRef.current) {
        e.preventDefault();
        return;
      }

      if (Math.abs(e.deltaY) > 5) {
        e.preventDefault();
        isAnimatingRef.current = true;
        if (e.deltaY > 0) {
          setCurrentSection((prev) => Math.min(prev + 1, totalSections - 1));
        } else {
          setCurrentSection((prev) => Math.max(prev - 1, 0));
        }
        setTimeout(() => {
          isAnimatingRef.current = false;
        }, 400);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnimatingRef.current) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        isAnimatingRef.current = true;
        setCurrentSection((prev) => Math.min(prev + 1, totalSections - 1));
        setTimeout(() => { isAnimatingRef.current = false; }, 400);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        isAnimatingRef.current = true;
        setCurrentSection((prev) => Math.max(prev - 1, 0));
        setTimeout(() => { isAnimatingRef.current = false; }, 400);
      }
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
    };
    const handleTouchEnd = (e: TouchEvent) => {
      if (isAnimatingRef.current) return;
      const touchEndY = e.changedTouches[0].clientY;
      const diff = touchStartY - touchEndY;

      const activeEl = document.querySelector(`[data-section-index="${currentSection}"]`) as HTMLElement | null;
      if (activeEl && activeEl.scrollHeight > activeEl.clientHeight + 10) {
        const atBottom = activeEl.scrollTop + activeEl.clientHeight >= activeEl.scrollHeight - 15;
        const atTop = activeEl.scrollTop <= 15;
        if (diff > 25 && !atBottom) return;
        if (diff < -25 && !atTop) return;
      }

      if (Math.abs(diff) > 25) {
        isAnimatingRef.current = true;
        if (diff > 0) {
          setCurrentSection((prev) => Math.min(prev + 1, totalSections - 1));
        } else {
          setCurrentSection((prev) => Math.max(prev - 1, 0));
        }
        setTimeout(() => { isAnimatingRef.current = false; }, 400);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [totalSections, currentSection]);

  // Helper for Section-Over-Section Stacking
  const getSectionStyle = (idx: number, bgStyle: React.CSSProperties = {}): React.CSSProperties => {
    const isPast = idx < currentSection;
    const isCurrent = idx === currentSection;
    const isFuture = idx > currentSection;

    return {
      position: 'absolute',
      inset: 0,
      width: '100vw',
      height: '100vh',
      maxHeight: '100vh',
      overflowY: 'auto',
      overflowX: 'hidden',
      WebkitOverflowScrolling: 'touch',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '76px 6% 48px',
      boxSizing: 'border-box',
      zIndex: idx + 10,
      transform: isFuture ? 'translateY(100%)' : 'translateY(0%)',
      transition: 'transform 0.75s cubic-bezier(0.16, 1, 0.3, 1), filter 0.5s ease',
      boxShadow: isCurrent && idx > 0 ? '0 -25px 60px rgba(45, 60, 48, 0.32)' : 'none',
      filter: isPast ? 'brightness(0.96)' : 'none',
      pointerEvents: isCurrent ? 'auto' : 'none',
      ...bgStyle
    };
  };

  // Translations: Pure Hindi in 'hi', Pure English in 'en'
  const t = {
    hi: {
      brandSub: 'इलेक्शन कैंपेन ऐप',
      navApps: 'एप्प डाउनलोड',
      navPricing: 'प्राइस',
      navContact: 'संपर्क',
      navDemo: '🎯 फ्री डेमो',

      // Hero
      heroBadge: 'वोटर + इंट्रैक्शन = वोटरएक्शन',
      heroPre: 'सर्वश्रेष्ठ चुनाव प्रबंधन',
      heroTitle: 'एवं डिजिटल कैंपेन प्लेटफॉर्म',
      heroDesc: 'वोटरएक्शन हर प्रत्याशी को सबसे स्मार्ट और तेज चुनाव अभियान चलाने की पूर्ण तकनीक देता है — ग्राम पंचायत से लेकर विधानसभा व लोकसभा तक।',
      heroCtaDemo: '🎯 फ्री डेमो देखें',
      heroCtaFeatures: 'सभी विशेषताएं देखें',
      heroSocial: 'कई प्रत्याशियों ने वोटरएक्शन के साथ चुनाव जीता',

      // Section 1: Platform & Stats
      sec1Badge: 'भारत का सबसे स्मार्ट चुनावी सॉफ्टवेयर',
      sec1Title: 'भारत की सबसे आधुनिक इलेक्शन मैनेजमेंट कंपनी',
      sec1Desc: 'बढ़ती प्रतिस्पर्धा, जटिल वोटर समीकरण और समय-सीमा में सही निर्णय — वोटरएक्शन आपको देता है पूर्ण स्पष्टता, गति और अपने बूथों पर मजबूत नियंत्रण।',
      sec1Cards: [
        { stat: '50+ विधानसभाएं', title: 'सफल चुनाव अभियान', desc: 'हर स्तर पर सिद्ध व परखा हुआ सिस्टम' },
        { stat: '12,000+ सक्रिय बूथ', title: 'बूथ स्तर पर मजबूत पकड़', desc: 'गांव-गांव कार्यकर्ताओं के लिए सबसे आसान' },
        { stat: 'वेब + एप्प + सॉफ्टवेयर', title: 'ऑल-इन-वन प्लेटफॉर्म', desc: 'एंड्रॉयड मोबाइल एप्प, वेब पोर्टल व वॉर रूम' },
        { stat: '100% गोपनीय व सुरक्षित', title: 'पूर्णतः सुरक्षित व एन्क्रिप्टेड', desc: 'मतदाता डेटा व रणनीति पूर्ण गोपनीय' }
      ],
      sec1Strip: [
        '🏛️ 50+ विधानसभा क्षेत्र',
        '📍 12,000+ मतदान केंद्र',
        '👥 45,000+ सक्रिय पन्ना प्रमुख',
        '📩 15 लाख+ डिजिटल पर्ची वितरित'
      ],

      // Section 2: Levels of Indian Democracy (Screenshot 4)
      demoBadge: 'लोकतंत्र के हर स्तर पर',
      demoTitlePre: 'भारतीय लोकतंत्र के हर स्तर के लिए',
      demoTitleHighlight: 'इलेक्शन सॉफ्टवेयर',
      demoDesc: 'ग्राम पंचायत से लेकर संसद तक — वोटरएक्शन हर स्तर के चुनाव अभियान के लिए विशेष रूप से निर्मित है।',
      demoLevels: [
        {
          icon: <Landmark size={26} color="#C2410C" />,
          title: 'लोकसभा चुनाव',
          subtitle: 'संसदीय क्षेत्र संपूर्ण इलेक्शन सॉफ्टवेयर व वॉर रूम',
          tag: 'लाखों मतदाता प्रबंधन'
        },
        {
          icon: <Building2 size={26} color="#15803D" />,
          title: 'विधानसभा चुनाव',
          subtitle: 'विधानसभा कैंपेन मैनेजमेंट व बूथ नेटवर्क',
          tag: 'पन्ना प्रमुख व बूथ ट्रैकिंग'
        },
        {
          icon: <Landmark size={26} color="#2563EB" />,
          title: 'नगर निगम चुनाव',
          subtitle: 'शहरी निकाय चुनाव प्रबंधन व वार्ड ट्रैकिंग',
          tag: 'वार्ड वार डिजिटल मैपिंग'
        },
        {
          icon: <Home size={26} color="#D97706" />,
          title: 'नगर पालिका / नगर पंचायत',
          subtitle: 'कस्बा व वार्ड स्तर मतदाता प्रबंधन',
          tag: 'मोहल्ला वार वोटर पर्ची'
        },
        {
          icon: <MapPin size={26} color="#0D9488" />,
          title: 'ग्राम पंचायत चुनाव',
          subtitle: 'ग्रामीण प्रधान / बीडीसी चुनाव प्रबंधन',
          tag: 'ऑफलाइन ग्राउंड मोड'
        },
        {
          icon: <Vote size={26} color="#7C3AED" />,
          title: 'जिला पंचायत चुनाव',
          subtitle: 'जिला परिषद व ब्लॉक स्तर अभियान प्लेटफॉर्म',
          tag: 'मल्टी-गांव बूथ नेटवर्क'
        }
      ],

      // Section 4: Mobile App & All Sidebar Features (Phone Mockup + Left & Right Sidebar Cards + Download Link)
      appMockupBadge: '📱 मोबाइल एप्प व सम्पूर्ण कार्यप्रणाली',
      appMockupTitlePre: 'एक ही एप्प में',
      appMockupTitleHighlight: 'इलेक्शन मैनेजमेंट के सभी फीचर्स',
      appMockupDesc: 'बूथ कार्यकर्ता से लेकर वॉर रूम कमांडर तक — वोटरएक्शन मोबाइल एप्प हर कार्यकर्ता को फील्ड में शक्तिशाली बनाता है।',
      appLeftFeatures: [
        {
          icon: <Vote size={22} color="#FFFFFF" />,
          bgColor: '#C2410C',
          title: 'मतदाता सूची व खोज',
          desc: 'जाति, उम्र, वार्ड व बूथ अनुसार तुरंत खोजें'
        },
        {
          icon: <Handshake size={22} color="#FFFFFF" />,
          bgColor: '#15803D',
          title: 'डोर-टू-डोर जनसंपर्क',
          desc: 'मतदाताओं से संवाद, समस्याएं व संपर्क इतिहास'
        },
        {
          icon: <BarChart3 size={22} color="#FFFFFF" />,
          bgColor: '#2563EB',
          title: 'ग्राउंड जनमत सर्वे',
          desc: 'वालंटियर्स द्वारा घर-घर सर्वे व लाइव आंकड़े'
        },
        {
          icon: <Printer size={22} color="#FFFFFF" />,
          bgColor: '#0D9488',
          title: 'डिजिटल वोटर पर्ची',
          desc: 'WhatsApp पर तुरंत पर्ची भेजें व 1-क्लिक प्रिंट'
        }
      ],
      appRightFeatures: [
        {
          icon: <Zap size={22} color="#FFFFFF" />,
          bgColor: '#EA580C',
          title: 'लाइव वॉर रूम',
          desc: 'मतदान दिवस पर बूथवार लाइव टर्नआउट ट्रैकिंग'
        },
        {
          icon: <Calendar size={22} color="#FFFFFF" />,
          bgColor: '#7C3AED',
          title: 'इवेंट व बैठकें',
          desc: 'रैलियों, पदयात्राओं व बैठकों का प्रबंधन'
        },
        {
          icon: <ListTodo size={22} color="#FFFFFF" />,
          bgColor: '#0284C7',
          title: 'कार्यकर्ता टास्क',
          desc: 'पन्ना प्रमुखों को काम सौंपें व मॉनिटर करें'
        },
        {
          icon: <TrendingUp size={22} color="#FFFFFF" />,
          bgColor: '#16A34A',
          title: 'ग्राउंड प्रोग्रेस',
          desc: 'पूरी विधानसभा की दैनिक प्रगति व रिपोर्टिंग'
        }
      ],
      appDownloadPrompt: 'वोटरएक्शन एप्प अभी डाउनलोड करें',
      appDownloadSub: 'Android APK व वेब एप्प उपलब्ध',

      // Section 4: 4 Steps (Screenshots 2 & 3, refined copy)
      sec2Badge: 'कार्यप्रणाली',
      sec2TitlePre: '4 आसान चरणों में',
      sec2TitleHighlight: 'शुरुआत करें',
      sec2Desc: 'बिना किसी तकनीकी जटिलता के आपकी पूरी चुनावी टीम कुछ ही घंटों में सक्रिय होकर मैदान में उतर जाती है।',
      sec2Steps: [
        {
          num: '01',
          title: 'अपना कैंपेन शुरू करें',
          desc: 'अपना विवरण दर्ज करें — आपकी विधानसभा की पूरी मतदाता सूची, बूथ व वार्ड का डेटा हमारे सिस्टम द्वारा पहले से ही सटीक भरा हुआ व मैप मिलेगा।',
          badge: '1-क्लिक ऑनबोर्डिंग'
        },
        {
          num: '02',
          title: 'अपनी टीम को जोड़ें',
          desc: 'बूथ एजेंट, पन्ना प्रमुख और इलेक्शन मैनेजरों को रोल-बेस्ड एक्सेस दें ताकि हर कार्यकर्ता को सिर्फ वही दिखे जो उसके क्षेत्र के लिए जरूरी है।',
          badge: 'रोल-बेस्ड सुरक्षा'
        },
        {
          num: '03',
          title: 'इलेक्शन कैंपेन का संचालन',
          desc: 'अपने खुद के वालंटियर्स से घर-घर जनमत सर्वे करवाएं, मतदाताओं की समस्याएं व रुझान दर्ज करें, बूथवार पन्ना प्रमुखों की फील्ड एक्टिविटी ट्रैक करें और व्यक्तिगत डिजिटल वोटर पर्ची वितरित करें।',
          badge: 'वालंटियर सर्वे व पर्ची'
        },
        {
          num: '04',
          title: 'मतदान दिवस पर जीत',
          desc: 'मतदान दिवस पर प्रति घंटा लाइव टर्नआउट मॉनिटर करें, वॉर रूम से कमजोर बूथों पर अतिरिक्त जोर लगाएं और डेटा-संचालित सटीक रणनीतिक बढ़त बनाएं।',
          badge: 'लाइव वॉर रूम व जीत'
        }
      ],

      // Section 5: Core Features
      sec3Badge: 'प्रमुख विशेषताएं',
      sec3Title: 'चुनावी अभियान की हर जरूरत का संपूर्ण समाधान',
      sec3Desc: 'हर चुनाव जीतने के लिए आवश्यक सभी आधुनिक टूल्स — एक ही सहज और तेज प्लेटफॉर्म पर।',
      sec3Features: [
        {
          title: 'मतदाता सूची मोबाइल एप्प व सॉफ्टवेयर',
          desc: 'एंड्रॉयड मोबाइल एप्प व वेब पोर्टल। जाति, उम्र, वार्ड और बूथ वार वर्गीकरण के साथ कहीं भी तुरंत खोजें।'
        },
        {
          title: 'डिजिटल व प्रिंटेबल वोटर पर्ची',
          desc: 'व्हाट्सएप पर सीधे भेजें या 1-क्लिक में प्रिंट निकालें। प्रत्याशी का नाम, फोटो, चुनाव चिह्न व बूथ लोकेशन सहित।'
        },
        {
          title: 'ईवीएम मॉक डेमो लिंक',
          desc: 'मतदाताओं को ईवीएम पर अपना चुनाव चिह्न और क्रम संख्या आसानी से समझाएं। संशय दूर करें और बूथ आत्मविश्वास बढ़ाएं।'
        },
        {
          title: 'लाइव इलेक्शन वॉर रूम',
          desc: 'मतदान दिवस पर बूथवार लाइव टर्नआउट ट्रैकिंग, प्रति घंटा वोटिंग आंकड़े और संपूर्ण प्रदर्शन का वॉर रूम डैशबोर्ड।'
        },
        {
          title: 'इवेंट व कार्यकर्ता प्रबंधन',
          desc: 'रैलियों, पदयात्राओं, बैठकों का शेड्यूल बनाएं और बूथ-स्तर के कार्यकर्ताओं को काम सौंपें व रियल-टाइम ट्रैक करें।'
        },
        {
          title: 'ऑफलाइन ग्राउंड मोड',
          desc: 'गांवों में बिना इंटरनेट के भी पूरा काम चालू रखें। नेटवर्क मिलते ही सर्वे और पर्ची डेटा स्वतः सिंक हो जाता है।'
        }
      ],

      // Section 6: Testimonials (Screenshot 5 - Kanpur, Lucknow, Unnao, Sitapur, West Champaran, Patna, Jabalpur, Raipur, Bilaspur)
      testiBadge: '✨ संतुष्ट प्रत्याशियों के अनुभव',
      testiTitle: 'सैकड़ों प्रत्याशियों और चुनाव प्रबंधकों का अटूट विश्वास',
      testiDesc: 'उत्तर प्रदेश, बिहार, मध्य प्रदेश और छत्तीसगढ़ के विभिन्न क्षेत्रों से वास्तविक अनुभव',
      testimonials: [
        {
          quote: 'कानपुर की सघन विधानसभा में लाखों मतदाताओं का प्रबंधन करना पहले बहुत मुश्किल था। वोटरएक्शन के जरिए हमारे 300+ बूथों के पन्ना प्रमुख सीधे जुड़े और वोटिंग के दिन 12% टर्नआउट बढ़त मिली।',
          role: 'विधायक प्रत्याशी',
          place: 'कानपुर (उत्तर प्रदेश)'
        },
        {
          quote: 'वोटरएक्शन का वालंटियर सर्वे और लाइव वॉर रूम वाकई क्रांतिकारी है। हमारे वॉर रूम को हर घंटे पता था कि किस बूथ पर वोटिंग धीमी है, जिससे हम तुरंत फील्ड टीम भेज सके।',
          role: 'मुख्य चुनाव संयोजक',
          place: 'लखनऊ (उत्तर प्रदेश)'
        },
        {
          quote: 'ग्रामीण और कस्बाई इलाकों में इंटरनेट की समस्या रहती थी। वोटरएक्शन का ऑफलाइन मोड हमारे कार्यकर्ताओं के लिए वरदान साबित हुआ। पूरा डेटा गांव से लौटते ही स्वतः सिंक हो गया।',
          role: 'विधानसभा प्रत्याशी प्रतिनिधि',
          place: 'उन्नाव (उत्तर प्रदेश)'
        },
        {
          quote: 'डिजिटल वोटर पर्ची सीधे मतदाताओं के व्हाट्सएप पर एक क्लिक में पहुंच गई। प्रत्याशी की फोटो और चुनाव चिन्ह देखकर मतदाताओं में जबरदस्त विश्वास और उत्साह पैदा हुआ।',
          role: 'वरिष्ठ चुनाव रणनीतिकार',
          place: 'सीतापुर (उत्तर प्रदेश)'
        },
        {
          quote: 'चंपारण में बूथ स्तर तक जातीय और पारिवारिक समीकरण को समझना बहुत कठिन था। वोटरएक्शन के परिवार मैपिंग और जातिगत फिल्टर ने हमारा काम 10 गुना आसान कर दिया।',
          role: 'विधानसभा अभियान प्रभारी',
          place: 'पश्चिमी चंपारण (बिहार)'
        },
        {
          quote: 'पटना के शहरी और ग्रामीण दोनों क्षेत्रों में हमारे सैकड़ों वालंटियर्स ने वोटरएक्शन एप्प से घर-घर जनमत सर्वे किया। वास्तविक डेटा पर आधारित सटीक रणनीति से हमें स्पष्ट जीत मिली।',
          role: 'मुख्य कैंपेन मैनेजर',
          place: 'पटना (बिहार)'
        },
        {
          quote: 'ईवीएम डेमो लिंक फीचर मतदाताओं के लिए बहुत असरदार रहा। कई नए मतदाताओं को क्रम संख्या और चुनाव चिन्ह समझाने में इससे अभूतपूर्व मदद मिली और भ्रम दूर हुआ।',
          role: 'अभियान प्रमुख',
          place: 'जबलपुर (मध्य प्रदेश)'
        },
        {
          quote: 'पन्ना प्रमुखों को ट्रैक करना और उन्हें जिम्मेदारी सौंपना इतना आसान कभी नहीं था। वोटरएक्शन ने हमारे पूरे संगठन को मजबूत बनाया और बूथ पर हमारी पकड़ मजबूत की।',
          role: 'वरिष्ठ चुनाव संचालक',
          place: 'रायपुर (छत्तीसगढ़)'
        },
        {
          quote: 'तकनीक और रणनीति का ऐसा बेजोड़ संगम हमने पहले किसी सॉफ्टवेयर में नहीं देखा। वोटरएक्शन की टीम का सपोर्ट और सिस्टम दोनों 100% भरोसेमंद हैं।',
          role: 'विधानसभा प्रत्याशी',
          place: 'बिलासपुर (छत्तीसगढ़)'
        }
      ],

      // Section 7: Real Showcase & Action
      sec4Badge: '✨ आधुनिक चुनावी तकनीक',
      sec4Title: 'क्या आप अपना चुनाव जीतने के लिए तैयार हैं?',
      sec4Desc: 'वोटरएक्शन के साथ अपने विधानसभा क्षेत्र के हर बूथ और कार्यकर्ता को जोड़ें।',
      sec4CtaDemo: '🎯 फ्री डेमो देखें',
      sec4CtaPricing: '💰 प्राइसिंग देखें',
      sec4CtaContact: 'संपर्क करें',

      // Floating WhatsApp & Footer
      waTooltip: 'व्हाट्सएप पर संपर्क करें',
      waMessage: 'नमस्ते, मुझे VoterAction के बारे में जानकारी चाहिए।',
      footerCopy: '© 2026 VoterAction · सर्वाधिकार सुरक्षित',
      footerEmail: 'ईमेल:',
      footerContact: 'संपर्क करें',
      footerPrivacy: 'गोपनीयता नीति',
      footerTerms: 'नियम और शर्तें',
      dotTitle: 'सेक्शन'
    },
    en: {
      brandSub: 'Election Campaign App',
      navApps: 'Download App',
      navPricing: 'Pricing',
      navContact: 'Contact',
      navDemo: '🎯 Free Demo',

      // Hero
      heroBadge: 'Voter + Interaction = VoterAction',
      heroPre: 'Election Software',
      heroTitle: '& Campaign Management Platform',
      heroDesc: 'VoterAction empowers every candidate with cutting-edge technology to run the smartest and fastest election campaigns — from Gram Panchayat to Assembly and Parliament.',
      heroCtaDemo: '🎯 View Free Demo',
      heroCtaFeatures: 'Explore Features',
      heroSocial: 'Many candidates won their elections with VoterAction',

      // Section 1: Platform & Stats
      sec1Badge: 'The Smartest Election Management Software',
      sec1Title: "India's Most Advanced Election Management Platform",
      sec1Desc: 'Rising competition, complex voter demographics, and timely execution — VoterAction gives you absolute clarity, speed, and command over your booths.',
      sec1Cards: [
        { stat: '50+ Assemblies', title: 'Proven Campaigns', desc: 'Field-tested and trusted system at every scale' },
        { stat: '12,000+ Active Booths', title: 'Strong Ground Grip', desc: 'Easiest interface for village & booth workers' },
        { stat: 'Web + App + Software', title: 'All-in-One Platform', desc: 'Android mobile app, web portal & war room' },
        { stat: '100% Confidential & Secure', title: 'End-to-End Encrypted', desc: 'Complete voter data & strategy privacy' }
      ],
      sec1Strip: [
        '🏛️ 50+ Constituencies',
        '📍 12,000+ Polling Booths',
        '👥 45,000+ Active Panna Pramukhs',
        '📩 1.5M+ Digital Slips Delivered'
      ],

      // Section 2: Levels of Democracy
      demoBadge: 'Every Level of Democracy',
      demoTitlePre: 'Election software for every level of',
      demoTitleHighlight: 'Indian democracy',
      demoDesc: 'From village panchayat to Parliament — VoterAction election management platform is built for all of them.',
      demoLevels: [
        {
          icon: <Landmark size={26} color="#C2410C" />,
          title: 'Lok Sabha Elections',
          subtitle: 'Parliamentary constituency election software & war room',
          tag: 'Constituency-wide operations'
        },
        {
          icon: <Building2 size={26} color="#15803D" />,
          title: 'State Assembly Elections',
          subtitle: 'Vidhan Sabha campaign management & booth network',
          tag: 'Panna Pramukh network'
        },
        {
          icon: <Landmark size={26} color="#2563EB" />,
          title: 'Municipal Corporation',
          subtitle: 'City-level election management & ward booth tracking',
          tag: 'Ward-level digital mapping'
        },
        {
          icon: <Home size={26} color="#D97706" />,
          title: 'Nagar Palika Elections',
          subtitle: 'Town council election voter management',
          tag: 'Town slip distribution'
        },
        {
          icon: <MapPin size={26} color="#0D9488" />,
          title: 'Gram Panchayat Elections',
          subtitle: 'Village-level election software - rural candidates',
          tag: 'Offline ground mode'
        },
        {
          icon: <Vote size={26} color="#7C3AED" />,
          title: 'Zilla Parishad Elections',
          subtitle: 'District council campaign platform',
          tag: 'Multi-village network'
        }
      ],

      // Section 4: Mobile App & All Sidebar Features
      appMockupBadge: '📱 Mobile App & Command System',
      appMockupTitlePre: 'All Election Management Features',
      appMockupTitleHighlight: 'in One Powerful App',
      appMockupDesc: 'From ground booth workers to war room strategists — VoterAction mobile app puts election victory directly in your hands.',
      appLeftFeatures: [
        {
          icon: <Vote size={22} color="#FFFFFF" />,
          bgColor: '#C2410C',
          title: 'Voter List & Search',
          desc: 'Instant search by caste, age, ward & booth'
        },
        {
          icon: <Handshake size={22} color="#FFFFFF" />,
          bgColor: '#15803D',
          title: 'Door-to-Door Outreach',
          desc: 'Direct voter contact, grievances & follow-ups'
        },
        {
          icon: <BarChart3 size={22} color="#FFFFFF" />,
          bgColor: '#2563EB',
          title: 'Ground Opinion Survey',
          desc: 'Door-to-door surveys by your own volunteers'
        },
        {
          icon: <Printer size={22} color="#FFFFFF" />,
          bgColor: '#0D9488',
          title: 'Digital Voter Slip',
          desc: 'Instant WhatsApp slip dispatch & 1-click print'
        }
      ],
      appRightFeatures: [
        {
          icon: <Zap size={22} color="#FFFFFF" />,
          bgColor: '#EA580C',
          title: 'Live War Room',
          desc: 'Real-time turnout tracking & weak booth alerts'
        },
        {
          icon: <Calendar size={22} color="#FFFFFF" />,
          bgColor: '#7C3AED',
          title: 'Events & Meetings',
          desc: 'Schedule rallies, padayatras, and meetings'
        },
        {
          icon: <ListTodo size={22} color="#FFFFFF" />,
          bgColor: '#0284C7',
          title: 'Volunteer Tasks',
          desc: 'Assign booth tasks and track worker progress'
        },
        {
          icon: <TrendingUp size={22} color="#FFFFFF" />,
          bgColor: '#16A34A',
          title: 'Ground Progress',
          desc: 'Constituency-wide daily progress analytics'
        }
      ],
      appDownloadPrompt: 'Download VoterAction App Today',
      appDownloadSub: 'Android APK and Web App Available',

      // Section 4: 4 Steps
      sec2Badge: 'How It Works',
      sec2TitlePre: 'Up and running in 4',
      sec2TitleHighlight: 'simple steps',
      sec2Desc: 'Getting your election management software campaign live takes less than a day.',
      sec2Steps: [
        {
          num: '01',
          title: 'Setup your campaign',
          desc: "Submit your details — your constituency's complete voter list, booths, and wards come pre-configured and accurately mapped.",
          badge: '1-Click Onboarding'
        },
        {
          num: '02',
          title: 'Invite your team',
          desc: 'Grant role-based access to booth agents, panna pramukhs, and campaign managers so everyone sees only what they need.',
          badge: 'Role-Based Access'
        },
        {
          num: '03',
          title: 'Run Election Campaign',
          desc: 'Conduct door-to-door ground surveys with your own volunteers, capture voter sentiment and issues, track panna pramukh field activity in real time, and deliver personalized digital voter slips.',
          badge: 'Volunteer Surveys & Slips'
        },
        {
          num: '04',
          title: 'Win on election day',
          desc: 'Track live voter turnout on polling day, manage the war room, boost weaker booths, and secure a data-driven victory.',
          badge: 'War Room & Victory'
        }
      ],

      // Section 5: Core Features
      sec3Badge: 'Core Features',
      sec3Title: 'Everything your election campaign needs',
      sec3Desc: 'All modern tools required to win an election — combined into one intuitive, lightning-fast platform.',
      sec3Features: [
        {
          title: 'Voter List App & Software',
          desc: 'Android mobile app and web portal. Search instantly by caste, age, ward, and booth classification.'
        },
        {
          title: 'Digital & Printable Voter Slips',
          desc: 'Send directly via WhatsApp or print in 1-click. Complete with candidate photo, symbol, and polling station location.'
        },
        {
          title: 'EVM Mock Demo Link',
          desc: 'Help voters understand candidate symbol and ballot position on EVM. Eliminate doubt and boost booth confidence.'
        },
        {
          title: 'Real-Time War Room',
          desc: 'Live booth turnout tracking on polling day, hourly voting trends, and unified war room dashboard.'
        },
        {
          title: 'Events & Volunteer Management',
          desc: 'Schedule rallies, padayatras, and meetings. Assign duties and track ground volunteers in real time.'
        },
        {
          title: 'Offline-First Ground Mode',
          desc: 'Continue fieldwork seamlessly in remote villages without internet. Auto-syncs as soon as connection is restored.'
        }
      ],

      // Section 6: Testimonials
      testiBadge: '✨ Candidate Testimonials',
      testiTitle: 'Trusted by Hundreds of Candidates & Campaign Managers',
      testiDesc: 'Real election experiences from across leading constituencies in North & Central India',
      testimonials: [
        {
          quote: 'Managing lakhs of voters in dense Kanpur constituency was a massive challenge. VoterAction connected 300+ booth panna pramukhs directly, resulting in a 12% turnout surge on voting day.',
          role: 'Candidate / MLA Representative',
          place: 'Kanpur (Uttar Pradesh)'
        },
        {
          quote: 'VoterAction’s volunteer survey and live war room were truly revolutionary. Our war room knew every single hour which booth had slow polling, so we dispatched field teams immediately.',
          role: 'Chief Election Convener',
          place: 'Lucknow (Uttar Pradesh)'
        },
        {
          quote: 'Internet was patchy in rural blocks. VoterAction’s offline mode was a lifesaver for our ground workers. All survey and contact data auto-synced the moment they returned to town.',
          role: 'Campaign Representative',
          place: 'Unnao (Uttar Pradesh)'
        },
        {
          quote: 'Digital voter slips went straight to voters on WhatsApp with one click. Seeing candidate photo and election symbol created immense trust and voter turnout excitement.',
          role: 'Senior Campaign Strategist',
          place: 'Sitapur (Uttar Pradesh)'
        },
        {
          quote: 'Understanding family and caste dynamics at booth level was tough in Champaran. VoterAction’s family mapping and demographic filters simplified our work tenfold.',
          role: 'Assembly Campaign Incharge',
          place: 'West Champaran (Bihar)'
        },
        {
          quote: 'Hundreds of our volunteers used the VoterAction app for door-to-door sentiment surveys in Patna. Real data-backed ground strategy gave us an unambiguous victory.',
          role: 'Chief Campaign Manager',
          place: 'Patna (Bihar)'
        },
        {
          quote: 'The EVM mock demo link was hugely effective for first-time voters. It clarified the candidate serial number and election symbol, removing any booth confusion.',
          role: 'Campaign Head',
          place: 'Jabalpur (Madhya Pradesh)'
        },
        {
          quote: 'Assigning booth tasks and tracking panna pramukh attendance was never this simple. VoterAction united our entire organization into a cohesive, disciplined winning machine.',
          role: 'Senior Election Director',
          place: 'Raipur (Chhattisgarh)'
        },
        {
          quote: 'Such a seamless blend of technology and political strategy is unprecedented. VoterAction’s tech support and system reliability are 100% trustworthy.',
          role: 'Assembly Candidate',
          place: 'Bilaspur (Chhattisgarh)'
        }
      ],

      // Section 7: Real Showcase & Action
      sec4Badge: '✨ Modern Election Technology',
      sec4Title: 'Ready to win your next election?',
      sec4Desc: 'Empower every booth and volunteer across your constituency with VoterAction.',
      sec4CtaDemo: '🎯 View Free Demo',
      sec4CtaPricing: '💰 View Pricing',
      sec4CtaContact: 'Contact Us',

      // Floating WhatsApp & Footer
      waTooltip: 'Chat on WhatsApp',
      waMessage: 'Hello, I would like to learn more about VoterAction.',
      footerCopy: '© 2026 VoterAction · All Rights Reserved',
      footerEmail: 'Email:',
      footerContact: 'Contact Us',
      footerPrivacy: 'Privacy Policy',
      footerTerms: 'Terms & Conditions',
      dotTitle: 'Section'
    }
  };

  const cur = t[lang];

  // Helper to slice 3 visible testimonials around activeTestimonial
  const totalTestimonialsCount = cur.testimonials.length;
  const visibleTestimonials = [
    cur.testimonials[activeTestimonial % totalTestimonialsCount],
    cur.testimonials[(activeTestimonial + 1) % totalTestimonialsCount],
    cur.testimonials[(activeTestimonial + 2) % totalTestimonialsCount]
  ];

  return (
    <div style={{
      fontFamily: 'var(--font-inter)',
      background: '#F7F5F0',
      color: '#1E2B20',
      width: '100vw',
      height: '100vh',
      overflow: 'hidden',
      position: 'relative'
    }}>
      <style jsx global>{`
        * { box-sizing: border-box; }
        html, body {
          margin: 0;
          padding: 0;
          width: 100%;
          height: 100%;
          overflow: hidden !important;
          background: #F7F5F0;
        }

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

        /* 🌈 Border Trace Animation Card */
        .trace-card {
          position: relative;
          border-radius: 20px;
          background: #FFFFFF;
          border: 1.5px solid rgba(207, 214, 196, 0.8);
          box-shadow: 0 12px 30px -6px rgba(45, 60, 48, 0.1), inset 0 2px 2px #fff;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .trace-card:hover {
          transform: translateY(-4px);
          border-color: #C2410C;
          box-shadow: 0 18px 38px -6px rgba(194, 65, 12, 0.18), inset 0 2px 2px #fff;
        }
        .trace-card .border-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 10;
        }
        .trace-card .border-rect {
          fill: none;
          stroke: #C2410C;
          stroke-width: 3.5;
          stroke-linecap: round;
          stroke-dasharray: 2000;
          stroke-dashoffset: 2000;
          transition: stroke-dashoffset 0.85s cubic-bezier(0.2, 0.9, 0.3, 1);
        }
        .trace-card:hover .border-rect {
          stroke-dashoffset: 0;
        }

        /* Step Card interactive styling (Screenshots 2 & 3) */
        .step-card {
          position: relative;
          border-radius: 20px;
          background: #FFFFFF;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 10px 26px -6px rgba(45, 60, 48, 0.08), inset 0 2px 2px #fff;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex;
          flex-direction: column;
          justifyContent: space-between;
        }
        .step-card:hover {
          transform: translateY(-5px);
          border-color: #C2410C;
          box-shadow: 0 18px 36px -6px rgba(194, 65, 12, 0.16), inset 0 2px 2px #fff;
        }
        .step-card .step-num {
          color: #1E2B20;
          transition: color 0.25s ease;
        }
        .step-card:hover .step-num {
          color: #C2410C;
        }
        .step-card .step-bar {
          height: 3.5px;
          width: 100%;
          background: #E2E8F0;
          border-radius: 999px;
          transition: background 0.3s ease;
        }
        .step-card:hover .step-bar {
          background: #C2410C;
        }

        /* Sidebar Feature Pill hover effect (User Screenshot 1) */
        .sidebar-feature-pill {
          background: #FFFFFF;
          border-radius: 999px;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 6px 18px -4px rgba(45, 60, 48, 0.08), inset 0 2px 2px #fff;
          padding: 8px 18px 8px 8px;
          display: flex;
          alignItems: center;
          gap: 12px;
          transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
          cursor: pointer;
        }
        .sidebar-feature-pill:hover {
          transform: scale(1.02);
          border-color: #C2410C;
          box-shadow: 0 10px 24px -4px rgba(194, 65, 12, 0.2), inset 0 2px 2px #fff;
        }

        /* 3D Testimonial Folding Triptych Styling (Screenshot 5) */
        .testi-perspective-wrap {
          perspective: 1200px;
          perspective-origin: center center;
        }
        .testi-card {
          border-radius: 24px;
          background: #FFFFFF;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          display: flex;
          flex-direction: column;
          justifyContent: space-between;
          transition: all 0.45s cubic-bezier(0.16, 1, 0.3, 1);
          transform-style: preserve-3d;
        }
        .testi-card-left {
          transform: perspective(1000px) rotateY(12deg) scale(0.96);
          transform-origin: right center;
          box-shadow: -14px 20px 40px -10px rgba(45, 60, 48, 0.16), inset 0 2px 2px #fff;
        }
        .testi-card-center {
          transform: perspective(1000px) translateZ(28px) scale(1.03);
          z-index: 5;
          border-color: #C2410C !important;
          box-shadow: 0 24px 55px -10px rgba(194, 65, 12, 0.22), inset 0 2px 2px #fff !important;
        }
        .testi-card-right {
          transform: perspective(1000px) rotateY(-12deg) scale(0.96);
          transform-origin: left center;
          box-shadow: 14px 20px 40px -10px rgba(45, 60, 48, 0.16), inset 0 2px 2px #fff;
        }
        .testi-card:hover {
          transform: translateY(-8px) scale(1.02) !important;
          z-index: 10 !important;
          box-shadow: 0 24px 50px -10px rgba(45, 60, 48, 0.25), inset 0 2px 2px #fff !important;
        }

        /* Continuous Marquee Animation for Parties */
        @keyframes marqueeScroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .marquee-track {
          display: flex;
          gap: 20px;
          width: max-content;
          animation: marqueeScroll 26s linear infinite;
        }
        .marquee-track:hover {
          animation-play-state: paused;
        }

        @media (max-width: 900px) {
          .stack-section {
            justify-content: flex-start !important;
            padding: 74px 14px 64px !important;
            height: 100vh !important;
            max-height: 100vh !important;
            overflow-y: auto !important;
            -webkit-overflow-scrolling: touch !important;
          }
          .nav-links-desktop { display: none !important; }
          .hero-content-box { max-width: 100% !important; text-align: center !important; }
          .hero-cta-group { justify-content: center !important; flex-direction: column !important; width: 100% !important; }
          .hero-cta-group a { width: 100% !important; justify-content: center !important; }

          .grid-4-cols { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
          .grid-3-cols { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }
          .steps-grid { grid-template-columns: repeat(2, 1fr) !important; gap: 8px !important; }

          .trace-card { padding: 12px 10px !important; gap: 8px !important; border-radius: 14px !important; }
          .trace-card h3 { font-size: 13px !important; }
          .trace-card p { font-size: 11px !important; line-height: 1.35 !important; }

          .step-card { padding: 12px 10px !important; min-height: 140px !important; border-radius: 16px !important; }
          .step-card .step-num { font-size: 22px !important; }
          .step-card h3 { font-size: 13px !important; margin: 0 0 4px !important; }
          .step-card p { font-size: 10.5px !important; line-height: 1.35 !important; }

          .app-showcase-row { flex-direction: column !important; gap: 10px !important; align-items: center !important; }
          .app-side-column { width: 100% !important; display: grid !important; grid-template-columns: repeat(2, 1fr) !important; gap: 6px !important; }
          .sidebar-feature-pill { padding: 6px 8px !important; gap: 6px !important; border-radius: 12px !important; }
          .sidebar-feature-pill .pill-desc { display: none !important; }
          .phone-mockup-wrap { width: 190px !important; height: 260px !important; padding: 6px !important; margin: 2px auto !important; }

          .testi-grid { grid-template-columns: 1fr !important; width: 100% !important; }
          .testi-card-left, .testi-card-right { display: none !important; }
          .testi-card-center { transform: none !important; box-shadow: 0 8px 24px rgba(45, 60, 48, 0.12) !important; padding: 18px 16px !important; }

          .sec7-image-wrap { max-width: 100% !important; margin-bottom: 12px !important; }
          .sec7-image-wrap img { max-height: 160px !important; }
          .sec7-cta-group { flex-direction: column !important; width: 100% !important; gap: 8px !important; }
          .sec7-cta-group a { width: 100% !important; justify-content: center !important; }

          .stack-dots-container { right: 6px !important; gap: 6px !important; }
        }
      `}</style>

      {/* ======================================================== */}
      {/* 🧭 UNIFIED TOP NAVBAR with Live Sync & Section 0 Scroll  */}
      {/* ======================================================== */}
      <LandingNav
        currentLang={lang}
        onLangChange={handleLangSwitch}
        onLogoClick={(e) => {
          e.preventDefault();
          goToSection(0);
        }}
      />

      {/* ======================================================== */}
      {/* 🚀 SECTION 0: HERO */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="0"
        style={getSectionStyle(0, {
          backgroundImage: 'linear-gradient(to right, rgba(253, 248, 242, 0.96) 0%, rgba(253, 248, 242, 0.85) 44%, rgba(253, 248, 242, 0.22) 75%, rgba(253, 248, 242, 0.05) 100%), url("/election-hero-banner.png")',
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          alignItems: 'flex-start'
        })}
      >
        <div className="hero-content-box" style={{ maxWidth: '640px', width: '100%', marginTop: '6px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255, 255, 255, 0.92)',
            border: '1.5px solid rgba(207, 214, 196, 0.8)',
            padding: '6px 16px',
            borderRadius: '999px',
            marginBottom: '14px',
            boxShadow: '0 4px 12px rgba(101, 113, 102, 0.1)'
          }}>
            <Sparkles size={16} color="#C2410C" />
            <span style={{ fontSize: '13px', fontWeight: '900', color: '#1E2B20' }}>
              {cur.heroBadge}
            </span>
          </div>

          <div style={{
            fontSize: 'clamp(30px, 4.5vw, 50px)',
            fontWeight: '950',
            color: '#C2410C',
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            marginBottom: '4px'
          }}>
            {cur.heroPre}
          </div>

          <h1 style={{
            fontSize: 'clamp(30px, 4.5vw, 50px)',
            fontWeight: '950',
            color: '#1E2B20',
            letterSpacing: '-0.02em',
            lineHeight: 1.15,
            margin: '0 0 16px 0'
          }}>
            {cur.heroTitle}
          </h1>

          <p style={{
            fontSize: 'clamp(15px, 2vw, 17px)',
            color: '#4A5B4D',
            lineHeight: '1.65',
            margin: '0 0 26px 0',
            fontWeight: '600',
            maxWidth: '560px'
          }}>
            {cur.heroDesc}
          </p>

          <div className="hero-cta-group" style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '30px' }}>
            <Link
              href="/demo"
              className="clay-btn-pressable"
              style={{
                background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                color: '#5D2919',
                padding: '14px 30px',
                borderRadius: '18px',
                fontWeight: '950',
                fontSize: '15.5px',
                textDecoration: 'none',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                borderBottom: '4px solid #D89885',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 12px 24px -2px rgba(194, 65, 12, 0.3)'
              }}
            >
              <span>{cur.heroCtaDemo}</span>
            </Link>

            <button
              onClick={() => goToSection(2)}
              className="clay-btn-pressable"
              style={{
                background: 'linear-gradient(145deg, #FFFFFF 0%, #F5F3ED 100%)',
                color: '#2D372E',
                padding: '14px 26px',
                borderRadius: '18px',
                fontWeight: '900',
                fontSize: '15px',
                border: '1.5px solid rgba(207, 214, 196, 0.9)',
                borderBottom: '4px solid #BAC4B2',
                cursor: 'pointer',
                boxShadow: '0 8px 18px rgba(45, 55, 45, 0.1)'
              }}
            >
              {cur.heroCtaFeatures}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {['#10B981', '#3B82F6', '#EF4444', '#F59E0B'].map((bg, i) => (
                <div
                  key={i}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: bg,
                    border: '2px solid #FFFFFF',
                    marginLeft: i > 0 ? '-9px' : 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: '900',
                    color: 'white'
                  }}
                >
                  ✓
                </div>
              ))}
            </div>
            <span style={{ fontSize: '14.5px', fontWeight: '800', color: '#1E2B20' }}>
              {cur.heroSocial}
            </span>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 🏛️ SECTION 1: PLATFORM & STATS + PROMINENT LOGOS MARQUEE */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="1"
        style={getSectionStyle(1, {
          background: 'linear-gradient(180deg, #F7F5F0 0%, #DAEBE3 100%)',
          textAlign: 'center'
        })}
      >
        <div style={{ maxWidth: '1180px', width: '100%', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(255, 255, 255, 0.9)',
            color: '#166534',
            padding: '5px 18px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: '900',
            textTransform: 'uppercase',
            marginBottom: '8px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
          }}>
            {cur.sec1Badge}
          </div>

          <h2 style={{
            fontSize: 'clamp(24px, 3.8vw, 36px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 8px',
            letterSpacing: '-0.02em'
          }}>
            {cur.sec1Title}
          </h2>

          <p style={{
            fontSize: '14.5px',
            color: '#4A5B4D',
            maxWidth: '680px',
            margin: '0 auto 22px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {cur.sec1Desc}
          </p>

          {/* 4 Performance Cards */}
          <div
            className="grid-4-cols"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '18px',
              textAlign: 'center',
              marginBottom: '20px'
            }}
          >
            {cur.sec1Cards.map((c, i) => (
              <div key={i} className="trace-card" style={{ padding: '24px 18px' }}>
                <svg className="border-svg">
                  <rect x="2" y="2" width="98%" height="98%" rx="18" className="border-rect" />
                </svg>

                <div style={{ fontSize: '26px', fontWeight: '950', color: '#C2410C', letterSpacing: '-0.5px' }}>
                  {c.stat}
                </div>
                <div style={{ fontSize: '15px', fontWeight: '900', color: '#1E2B20', marginTop: '6px' }}>
                  {c.title}
                </div>
                <div style={{ fontSize: '12.5px', color: '#657166', marginTop: '4px', fontWeight: '600' }}>
                  {c.desc}
                </div>
              </div>
            ))}
          </div>

          {/* High-activity statistics strip */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.85)',
            border: '1.5px solid rgba(207, 214, 196, 0.8)',
            borderRadius: '16px',
            padding: '8px 24px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '24px',
            fontSize: '13px',
            fontWeight: '800',
            color: '#1E2B20',
            marginBottom: '16px',
            flexWrap: 'wrap',
            justifyContent: 'center'
          }}>
            {cur.sec1Strip.map((item, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span style={{ color: '#BAC4B2' }}>•</span>}
                <span>{item}</span>
              </React.Fragment>
            ))}
          </div>

          {/* Infinite Marquee Scrolling Parties (Only Logos, Bigger & Prominent) */}
          <div style={{ overflow: 'hidden', width: '100%', maxWidth: '960px', margin: '0 auto', position: 'relative' }}>
            <div className="marquee-track">
              {[...partyLogos, ...partyLogos].map((party, i) => (
                <div
                  key={i}
                  title={party.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: '#FFFFFF',
                    padding: '8px 22px',
                    borderRadius: '16px',
                    border: '1.5px solid rgba(207, 214, 196, 0.85)',
                    boxShadow: '0 6px 14px rgba(0,0,0,0.05)',
                    flexShrink: 0,
                    height: '58px',
                    minWidth: '88px'
                  }}
                >
                  <img
                    src={party.logo}
                    alt={party.name}
                    style={{
                      height: '40px',
                      width: 'auto',
                      maxWidth: '72px',
                      objectFit: 'contain'
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 🗳️ SECTION 2: LEVELS OF INDIAN DEMOCRACY (Screenshot 4) */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="2"
        style={getSectionStyle(2, {
          background: 'linear-gradient(180deg, #FDE8D3 0%, #F7F5F0 100%)',
          textAlign: 'center'
        })}
      >
        <div style={{ maxWidth: '1180px', width: '100%', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#FFFFFF',
            color: '#C2410C',
            padding: '5px 18px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: '900',
            textTransform: 'uppercase',
            marginBottom: '8px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
          }}>
            {cur.demoBadge}
          </div>

          <h2 style={{
            fontSize: 'clamp(24px, 3.8vw, 36px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 8px',
            letterSpacing: '-0.02em'
          }}>
            {cur.demoTitlePre} <span style={{ color: '#C2410C' }}>{cur.demoTitleHighlight}</span>
          </h2>

          <p style={{
            fontSize: '14.5px',
            color: '#657166',
            maxWidth: '680px',
            margin: '0 auto 26px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {cur.demoDesc}
          </p>

          {/* 6 Democracy Level Cards (3x2 Grid) */}
          <div
            className="grid-3-cols"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '16px',
              textAlign: 'left'
            }}
          >
            {cur.demoLevels.map((lvl, i) => (
              <div
                key={i}
                className="trace-card"
                style={{
                  padding: '20px 22px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '14px',
                  cursor: 'pointer'
                }}
              >
                <svg className="border-svg">
                  <rect x="2" y="2" width="98%" height="98%" rx="18" className="border-rect" />
                </svg>

                <div style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '14px',
                  background: '#F1F5F9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  boxShadow: 'inset 1px 1px 3px rgba(0,0,0,0.06)'
                }}>
                  {lvl.icon}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <h3 style={{ fontSize: '16.5px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>
                      {lvl.title}
                    </h3>
                  </div>

                  <p style={{ fontSize: '12.5px', color: '#4A5B4D', margin: '4px 0 8px', lineHeight: '1.5', fontWeight: '600' }}>
                    {lvl.subtitle}
                  </p>

                  <span style={{
                    display: 'inline-block',
                    background: '#EDF0EC',
                    color: '#15803D',
                    fontSize: '11px',
                    fontWeight: '800',
                    padding: '2px 10px',
                    borderRadius: '999px'
                  }}>
                    ✓ {lvl.tag}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* ⚡ SECTION 3: CORE PLATFORM CAPABILITIES */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="3"
        style={getSectionStyle(3, {
          background: 'linear-gradient(180deg, #F7F5F0 0%, #DAEBE3 100%)',
          textAlign: 'center'
        })}
      >
        <div style={{ maxWidth: '1180px', width: '100%', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#DAEBE3',
            color: '#166534',
            padding: '5px 18px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: '900',
            textTransform: 'uppercase',
            marginBottom: '8px'
          }}>
            {cur.sec3Badge}
          </div>

          <h2 style={{
            fontSize: 'clamp(24px, 3.8vw, 36px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 8px',
            letterSpacing: '-0.02em'
          }}>
            {cur.sec3Title}
          </h2>

          <p style={{
            fontSize: '14.5px',
            color: '#657166',
            maxWidth: '640px',
            margin: '0 auto 26px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {cur.sec3Desc}
          </p>

          <div
            className="grid-3-cols"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '18px',
              textAlign: 'left'
            }}
          >
            {cur.sec3Features.map((f, i) => {
              const icons = [
                <Database key="db" size={24} color="#2563EB" />,
                <Printer key="pr" size={24} color="#0D9488" />,
                <Vote key="vt" size={24} color="#EA580C" />,
                <BarChart3 key="bc" size={24} color="#16A34A" />,
                <Calendar key="cal" size={24} color="#7C3AED" />,
                <Smartphone key="sm" size={24} color="#15803D" />
              ];
              return (
                <div
                  key={i}
                  className="trace-card"
                  style={{
                    padding: '22px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  <svg className="border-svg">
                    <rect x="2" y="2" width="98%" height="98%" rx="18" className="border-rect" />
                  </svg>

                  <div style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    background: '#EDF0EC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 'inset 2px 2px 5px rgba(0,0,0,0.06)'
                  }}>
                    {icons[i]}
                  </div>

                  <h3 style={{ fontSize: '16.5px', fontWeight: '950', color: '#1E2B20', margin: 0 }}>
                    {f.title}
                  </h3>

                  <p style={{ fontSize: '13px', color: '#4A5B4D', lineHeight: '1.55', margin: 0, fontWeight: '600' }}>
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 📱 SECTION 4: MOBILE APP SHOWCASE (Screenshot 1 - Two pages above Testimonials) */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="4"
        style={getSectionStyle(4, {
          background: 'linear-gradient(180deg, #F7F5F0 0%, #DAEBE3 100%)',
          textAlign: 'center'
        })}
      >
        <div style={{ maxWidth: '1180px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', minHeight: '100%', justifyContent: 'space-between' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#FFFFFF',
              color: '#C2410C',
              padding: '5px 18px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: '900',
              textTransform: 'uppercase',
              marginBottom: '6px',
              boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
            }}>
              {cur.appMockupBadge}
            </div>

            <h2 style={{
              fontSize: 'clamp(22px, 3.4vw, 34px)',
              fontWeight: '950',
              color: '#1E2B20',
              margin: '0 0 6px',
              letterSpacing: '-0.02em'
            }}>
              {cur.appMockupTitlePre} <span style={{ color: '#C2410C' }}>{cur.appMockupTitleHighlight}</span>
            </h2>

            <p style={{
              fontSize: '13.5px',
              color: '#4A5B4D',
              maxWidth: '680px',
              margin: '0 auto 18px',
              lineHeight: '1.5',
              fontWeight: '600'
            }}>
              {cur.appMockupDesc}
            </p>

            {/* Central 3-Column Layout: Left Features | Center Real Phone Mockup | Right Features */}
            <div
              className="app-showcase-row"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '28px',
                width: '100%'
              }}
            >
              {/* Left Column (4 Sidebar Feature Pills) */}
              <div
                className="app-side-column"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  width: '320px',
                  textAlign: 'left'
                }}
              >
                {cur.appLeftFeatures.map((f, i) => (
                  <div key={i} className="sidebar-feature-pill">
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: f.bgColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
                      flexShrink: 0
                    }}>
                      {f.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: '950', color: '#1E2B20' }}>
                        {f.title}
                      </div>
                      <div className="pill-desc" style={{ fontSize: '11px', color: '#657166', fontWeight: '600', marginTop: '2px' }}>
                        {f.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Center: Real VoterAction Mobile App Mockup */}
              <div
                className="phone-mockup-wrap"
                style={{
                  width: '260px',
                  height: '380px',
                  borderRadius: '34px',
                  background: '#0F172A',
                  padding: '8px',
                  boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.4), inset 0 2px 2px #fff',
                  border: '3px solid #334155',
                  position: 'relative',
                  flexShrink: 0
                }}
              >
                {/* Notch / Speaker */}
                <div style={{
                  width: '74px',
                  height: '14px',
                  background: '#0F172A',
                  borderRadius: '0 0 10px 10px',
                  margin: '0 auto',
                  position: 'absolute',
                  top: 0,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 20
                }} />

                {/* Inner Screen */}
                <div style={{
                  borderRadius: '26px',
                  background: '#F8FAFC',
                  width: '100%',
                  height: '100%',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  fontSize: '11px',
                  textAlign: 'left'
                }}>
                  {/* Status Bar */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 14px 2px', fontSize: '9px', fontWeight: '800', color: '#475569' }}>
                    <span>9:41</span>
                    <span>5G • 100%</span>
                  </div>

                  {/* App Header */}
                  <div style={{ padding: '8px 12px', background: '#FFFFFF', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <img src="/brand-icon.png" alt="VA" style={{ height: '18px', width: 'auto' }} />
                      <span style={{ fontWeight: '950', fontSize: '13px', color: '#1E2B20' }}>
                        Voter<span style={{ color: '#C2410C' }}>Action</span>
                      </span>
                    </div>
                    <span style={{ background: '#DAEBE3', color: '#166534', padding: '2px 8px', borderRadius: '999px', fontSize: '9px', fontWeight: '900' }}>
                      375-सदर
                    </span>
                  </div>

                  {/* 4 App Tiles (Like User Screenshot 1) */}
                  <div style={{ padding: '10px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', flex: 1 }}>
                    <div style={{ background: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '14px', padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#EA580C', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Search size={14} />
                      </div>
                      <span style={{ fontWeight: '900', fontSize: '10.5px', color: '#9A3412' }}>{lang === 'hi' ? 'मतदाता खोज' : 'Voter Search'}</span>
                    </div>

                    <div style={{ background: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: '14px', padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#16A34A', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Building2 size={14} />
                      </div>
                      <span style={{ fontWeight: '900', fontSize: '10.5px', color: '#166534' }}>{lang === 'hi' ? 'बूथ नेटवर्क' : 'Booth List'}</span>
                    </div>

                    <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '14px', padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#2563EB', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <BarChart3 size={14} />
                      </div>
                      <span style={{ fontWeight: '900', fontSize: '10.5px', color: '#1E40AF' }}>{lang === 'hi' ? 'जनमत सर्वे' : 'Field Survey'}</span>
                    </div>

                    <div style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', borderRadius: '14px', padding: '10px 8px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '4px' }}>
                      <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: '#7C3AED', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Zap size={14} />
                      </div>
                      <span style={{ fontWeight: '900', fontSize: '10.5px', color: '#6B21A8' }}>{lang === 'hi' ? 'वॉर रूम LIVE' : 'War Room'}</span>
                    </div>
                  </div>

                  {/* Middle WhatsApp Slip Quick Bar */}
                  <div style={{ margin: '0 10px 8px', background: '#22C55E', color: 'white', padding: '6px 10px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '10px', fontWeight: '800' }}>
                    <span>📩 {lang === 'hi' ? 'व्हाट्सएप पर्ची जनरेटर' : 'WhatsApp Slip'}</span>
                    <span>✓ LIVE</span>
                  </div>

                  {/* App Bottom Navigation */}
                  <div style={{ background: '#FFFFFF', borderTop: '1px solid #E2E8F0', padding: '6px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748B' }}>
                    <Home size={14} color="#C2410C" />
                    <Vote size={14} />
                    <ListTodo size={14} />
                    <Users size={14} />
                  </div>
                </div>
              </div>

              {/* Right Column (4 Sidebar Feature Pills) */}
              <div
                className="app-side-column"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  width: '320px',
                  textAlign: 'left'
                }}
              >
                {cur.appRightFeatures.map((f, i) => (
                  <div key={i} className="sidebar-feature-pill">
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      background: f.bgColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
                      flexShrink: 0
                    }}>
                      {f.icon}
                    </div>
                    <div>
                      <div style={{ fontSize: '13.5px', fontWeight: '950', color: '#1E2B20' }}>
                        {f.title}
                      </div>
                      <div className="pill-desc" style={{ fontSize: '11px', color: '#657166', fontWeight: '600', marginTop: '2px' }}>
                        {f.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom App Download Link Bar (User explicitly requested link to download page) */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
            flexWrap: 'wrap',
            marginTop: '8px'
          }}>
            <Link
              href="/apps"
              className="clay-btn-pressable"
              style={{
                background: 'linear-gradient(145deg, #1E293B 0%, #0F172A 100%)',
                color: '#FFFFFF',
                padding: '9px 24px',
                borderRadius: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                textDecoration: 'none',
                boxShadow: '0 8px 20px rgba(15, 23, 42, 0.28)',
                border: '1.5px solid rgba(255, 255, 255, 0.2)'
              }}
            >
              <Smartphone size={20} color="#22C55E" />
              <div style={{ textAlign: 'left', lineHeight: 1.15 }}>
                <div style={{ fontSize: '9.5px', textTransform: 'uppercase', color: '#94A3B8', fontWeight: '700' }}>
                  {lang === 'hi' ? 'एंड्रॉयड व वेब एप्प' : 'Android & Web App'}
                </div>
                <div style={{ fontSize: '13.5px', fontWeight: '950', color: '#FFFFFF' }}>
                  {cur.appDownloadPrompt}
                </div>
              </div>
            </Link>

            <Link
              href="/apps"
              className="clay-btn-pressable"
              style={{
                background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                color: '#5D2919',
                padding: '9px 22px',
                borderRadius: '14px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                textDecoration: 'none',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                borderBottom: '3px solid #D89885',
                boxShadow: '0 6px 16px rgba(194, 65, 12, 0.22)',
                fontWeight: '900',
                fontSize: '13.5px'
              }}
            >
              <span>📥 {lang === 'hi' ? 'सभी डाउनलोड लिंक्स देखें' : 'View All Download Links'}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 🪜 SECTION 5: 4 STEPS (Screenshot 2 - Directly after App, followed by Testimonials) */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="5"
        style={getSectionStyle(5, {
          background: '#F7F5F0',
          textAlign: 'center'
        })}
      >
        <div style={{ maxWidth: '1180px', width: '100%', margin: '0 auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#FFFFFF',
            color: '#C2410C',
            padding: '5px 18px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: '900',
            textTransform: 'uppercase',
            marginBottom: '8px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
          }}>
            {cur.sec2Badge}
          </div>

          <h2 style={{
            fontSize: 'clamp(24px, 3.8vw, 36px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 8px',
            letterSpacing: '-0.02em'
          }}>
            {cur.sec2TitlePre} <span style={{ color: '#C2410C' }}>{cur.sec2TitleHighlight}</span>
          </h2>

          <p style={{
            fontSize: '14.5px',
            color: '#657166',
            maxWidth: '640px',
            margin: '0 auto 28px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {cur.sec2Desc}
          </p>

          {/* 4 Interactive Step Cards */}
          <div
            className="grid-4-cols steps-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '18px',
              textAlign: 'left'
            }}
          >
            {cur.sec2Steps.map((step, i) => (
              <div
                key={i}
                className="step-card"
                style={{
                  padding: '24px 20px',
                  minHeight: '260px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div className="step-num" style={{ fontSize: '36px', fontWeight: '950', letterSpacing: '-1px', lineHeight: 1 }}>
                      {step.num}
                    </div>
                    <span style={{
                      background: '#F1F5F9',
                      color: '#475569',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '3px 10px',
                      borderRadius: '999px'
                    }}>
                      {step.badge}
                    </span>
                  </div>

                  {/* Underline bar with hover glow */}
                  <div className="step-bar" style={{ marginBottom: '14px' }} />

                  <h3 style={{ fontSize: '17.5px', fontWeight: '950', color: '#1E2B20', margin: '0 0 8px' }}>
                    {step.title}
                  </h3>

                  <p style={{ fontSize: '13px', color: '#4A5B4D', lineHeight: '1.6', margin: 0, fontWeight: '600' }}>
                    {step.desc}
                  </p>
                </div>

                <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: '800', color: '#15803D' }}>
                  <CheckCircle2 size={14} color="#15803D" />
                  <span>{i === 3 ? (lang === 'hi' ? 'विजयी परिणाम' : 'Winning Victory') : (lang === 'hi' ? 'सक्रिय प्रणाली' : 'Active System')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 🌟 SECTION 6: CANDIDATE TESTIMONIALS (3D Folding Triptych) */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="6"
        style={getSectionStyle(6, {
          background: 'linear-gradient(180deg, #FDE8D3 0%, #F7F5F0 100%)',
          textAlign: 'center'
        })}
      >
        <div
          onMouseEnter={() => setIsTestimonialHovered(true)}
          onMouseLeave={() => setIsTestimonialHovered(false)}
          style={{ maxWidth: '1200px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}
        >
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#FFFFFF',
            color: '#C2410C',
            padding: '5px 18px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: '900',
            textTransform: 'uppercase',
            marginBottom: '8px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
          }}>
            {cur.testiBadge}
          </div>

          <h2 style={{
            fontSize: 'clamp(24px, 3.8vw, 36px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 8px',
            letterSpacing: '-0.02em'
          }}>
            {cur.testiTitle}
          </h2>

          <p style={{
            fontSize: '14.5px',
            color: '#657166',
            maxWidth: '680px',
            margin: '0 auto 24px',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {cur.testiDesc}
          </p>

          {/* Testimonial Cards Carousel View (3D Folding Triptych) */}
          <div className="testi-perspective-wrap" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '14px', width: '100%' }}>
            {/* Prev Button */}
            <button
              onClick={prevTestimonial}
              className="clay-btn-pressable"
              title="पिछला"
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#FFFFFF',
                border: '1.5px solid rgba(207, 214, 196, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 14px rgba(0,0,0,0.08)',
                cursor: 'pointer',
                flexShrink: 0,
                zIndex: 20
              }}
            >
              <ChevronLeft size={24} color="#1E2B20" />
            </button>

            {/* 3 Visible Cards with 3D Folding effect (left rotated in, center elevated, right rotated in) */}
            <div
              className="testi-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
                width: '100%',
                textAlign: 'left'
              }}
            >
              {visibleTestimonials.map((item, i) => (
                <div
                  key={i}
                  className={`testi-card ${i === 0 ? 'testi-card-left' : i === 1 ? 'testi-card-center' : 'testi-card-right'}`}
                  style={{
                    padding: '28px 24px',
                    minHeight: '270px'
                  }}
                >
                  <div>
                    {/* Giant Terracotta Quote Symbol like Screenshot 5 */}
                    <div style={{
                      fontSize: '48px',
                      fontWeight: '900',
                      color: '#C2410C',
                      lineHeight: 0.8,
                      fontFamily: 'serif',
                      marginBottom: '12px'
                    }}>
                      “
                    </div>

                    <p style={{
                      fontSize: '13.5px',
                      color: '#2D372E',
                      lineHeight: '1.65',
                      margin: '0 0 16px 0',
                      fontWeight: '600'
                    }}>
                      &quot;{item.quote}&quot;
                    </p>
                  </div>

                  <div>
                    {/* 5 Golden Stars */}
                    <div style={{ display: 'flex', gap: '4px', color: '#F59E0B', fontSize: '18px', marginBottom: '12px' }}>
                      {'★★★★★'}
                    </div>

                    <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '12px' }}>
                      <div style={{ fontSize: '14px', fontWeight: '900', color: '#1E2B20' }}>
                        — {item.role}
                      </div>
                      <div style={{ fontSize: '12.5px', fontWeight: '800', color: '#C2410C', marginTop: '3px' }}>
                        📍 {item.place}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Next Button */}
            <button
              onClick={nextTestimonial}
              className="clay-btn-pressable"
              title="अगला"
              style={{
                width: '46px',
                height: '46px',
                borderRadius: '50%',
                background: '#FFFFFF',
                border: '1.5px solid rgba(207, 214, 196, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 14px rgba(0,0,0,0.08)',
                cursor: 'pointer',
                flexShrink: 0,
                zIndex: 20
              }}
            >
              <ChevronRight size={24} color="#1E2B20" />
            </button>
          </div>

          {/* Testimonial Dot Indicators for All 9 Places */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
            {cur.testimonials.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveTestimonial(idx)}
                style={{
                  width: activeTestimonial === idx ? '24px' : '8px',
                  height: '8px',
                  borderRadius: '999px',
                  background: activeTestimonial === idx ? '#C2410C' : 'rgba(101, 113, 102, 0.35)',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  padding: 0
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 📊 SECTION 7: SHOWCASE IMAGE & ACTION CTAs (Screenshot 3 - The Last Page) */}
      {/* ======================================================== */}
      <section
        className="stack-section"
        data-section-index="7"
        style={getSectionStyle(7, {
          background: 'linear-gradient(180deg, #FDE8D3 0%, #FFFFFF 100%)',
          textAlign: 'center'
        })}
      >
        <div style={{ maxWidth: '1180px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'center' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#FFFFFF',
              color: '#C2410C',
              padding: '5px 18px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: '900',
              textTransform: 'uppercase',
              marginBottom: '8px',
              boxShadow: '0 4px 10px rgba(0,0,0,0.05)'
            }}>
              {cur.sec4Badge}
            </div>

            <h2 style={{
              fontSize: 'clamp(24px, 3.6vw, 34px)',
              fontWeight: '950',
              color: '#1E2B20',
              margin: '0 0 6px',
              letterSpacing: '-0.02em'
            }}>
              {cur.sec4Title}
            </h2>

            <p style={{
              fontSize: '14px',
              color: '#657166',
              maxWidth: '620px',
              margin: '0 auto 16px',
              lineHeight: '1.5',
              fontWeight: '600'
            }}>
              {cur.sec4Desc}
            </p>

            {/* User Provided Image */}
            <div
              className="sec7-image-wrap"
              style={{
                maxWidth: '780px',
                margin: '0 auto 18px',
                borderRadius: '20px',
                overflow: 'hidden',
                background: '#FFFFFF',
                border: '2px solid rgba(207, 214, 196, 0.9)',
                boxShadow: '0 18px 45px -8px rgba(45, 60, 48, 0.22), inset 0 2px 2px #fff',
                position: 'relative'
              }}
            >
              <img
                src="/voteraction_hero.jpg"
                alt={lang === 'hi' ? 'वोटरएक्शन चुनावी प्लेटफॉर्म' : 'VoterAction Election Platform'}
                style={{
                  width: '100%',
                  maxHeight: '290px',
                  objectFit: 'cover',
                  display: 'block'
                }}
              />
            </div>

            {/* CTAs */}
            <div className="sec7-cta-group" style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '8px' }}>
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
                  border: '1.5px solid rgba(255, 255, 255, 0.9)',
                  borderBottom: '3.5px solid #D89885',
                  boxShadow: '0 8px 20px rgba(110, 45, 25, 0.28)'
                }}
              >
                {cur.sec4CtaDemo}
              </Link>

              <Link
                href="/pricing"
                className="clay-btn-pressable"
                style={{
                  background: 'linear-gradient(145deg, #FFFFFF 0%, #F5F3ED 100%)',
                  color: '#2D372E',
                  padding: '12px 24px',
                  borderRadius: '999px',
                  fontWeight: '900',
                  fontSize: '14.5px',
                  textDecoration: 'none',
                  border: '1.5px solid rgba(207, 214, 196, 0.8)',
                  borderBottom: '3.5px solid #BAC4B2',
                  boxShadow: '0 6px 16px rgba(45, 55, 45, 0.1)'
                }}
              >
                {cur.sec4CtaPricing}
              </Link>

              <Link
                href="/contact"
                className="clay-btn-pressable"
                style={{
                  background: 'linear-gradient(145deg, #22C55E 0%, #16A34A 100%)',
                  color: '#FFFFFF',
                  padding: '12px 24px',
                  borderRadius: '999px',
                  fontWeight: '950',
                  fontSize: '14.5px',
                  textDecoration: 'none',
                  border: '1.5px solid rgba(255, 255, 255, 0.8)',
                  borderBottom: '3.5px solid #0E7043',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 8px 20px rgba(22, 163, 74, 0.3)'
                }}
              >
                <MessageSquare size={16} /> {cur.sec4CtaContact}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 🔘 VERTICAL STACK DOTS CONTROLLER (8 Sections) */}
      {/* ======================================================== */}
      <div
        className="stack-dots-container"
        style={{
          position: 'fixed',
          right: '20px',
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          zIndex: 9999
        }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
          <button
            key={idx}
            onClick={() => goToSection(idx)}
            title={`${cur.dotTitle} ${idx + 1}`}
            style={{
              width: currentSection === idx ? '12px' : '8px',
              height: currentSection === idx ? '26px' : '8px',
              borderRadius: '999px',
              background: currentSection === idx ? '#C2410C' : 'rgba(101, 113, 102, 0.4)',
              border: currentSection === idx ? '2px solid #FFFFFF' : 'none',
              boxShadow: currentSection === idx ? '0 2px 8px rgba(194, 65, 12, 0.4)' : 'none',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              padding: 0
            }}
          />
        ))}
      </div>

      {/* ======================================================== */}
      {/* 💬 FLOATING WHATSAPP BUTTON (Round Icon Only, No Text) */}
      {/* ======================================================== */}
      <a
        href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(cur.waMessage)}`}
        target="_blank"
        rel="noopener noreferrer"
        title={cur.waTooltip}
        className="clay-btn-pressable"
        style={{
          position: 'fixed',
          bottom: '56px',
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
          zIndex: 99999,
          cursor: 'pointer'
        }}
      >
        <MessageSquare size={26} />
      </a>

      {/* ⚓ Shared Landing Footer */}
      <LandingFooter lang={lang} />
    </div>
  );
}
