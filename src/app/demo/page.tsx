'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from '@/hooks/useSafeSession';
import LandingNav from '@/components/common/LandingNav';
import LandingFooter from '@/components/common/LandingFooter';
import { getActiveLanguage, setActiveLanguage, AppLanguage } from '@/lib/language-utils';
import {
  Award,
  Briefcase,
  CheckSquare,
  BookOpen,
  Users,
  Building2,
  Megaphone,
  Truck,
  CheckCircle2,
  Lock,
  Unlock,
  Loader2,
  Sparkles,
  MessageSquare,
  KeyRound,
  User,
  Phone,
  MapPin,
  ChevronRight,
  Shield
} from 'lucide-react';
import { submitLead } from '@/app/actions/lead';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';

const DEMO_PERSONAS = [
  {
    id: 'candidate',
    mobile: '0000000000',
    icon: Award,
    color: '#EA580C',
    gradient: 'linear-gradient(145deg, #F97316 0%, #C2410C 100%)',
    lightBg: '#FFF7ED',
    borderLight: '#FFEDD5',
    hi: {
      title: 'प्रत्याशी',
      badge: 'कमांड वॉर रूम',
      desc: 'पूरी विधानसभा का 360° ओवरव्यू, बूथ-वाइज मार्जिन और लाइव इलेक्शन कंट्रोल।',
      highlights: ['विधानसभा लाइव आंकड़े', 'फंड व बजट ट्रैकिंग', 'वॉर रूम अलर्ट्स'],
      cta: 'प्रत्याशी डैशबोर्ड खोलें'
    },
    en: {
      title: 'Candidate',
      badge: 'Chief War Room',
      desc: '360° constituency overview, booth-level margin projections & election war room.',
      highlights: ['Assembly-wide Stats', 'Budget & Expense Tracking', 'War Room Alerts'],
      cta: 'Open Candidate Dashboard'
    }
  },
  {
    id: 'manager',
    mobile: '0000000001',
    icon: Briefcase,
    color: '#2563EB',
    gradient: 'linear-gradient(145deg, #3B82F6 0%, #1D4ED8 100%)',
    lightBg: '#EFF6FF',
    borderLight: '#DBEAFE',
    hi: {
      title: 'इलेक्शन मैनेजर',
      badge: 'रणनीतिक कमान',
      desc: 'कार्यकर्ताओं को टास्क आवंटन, विधानसभा-स्तरीय दैनिक प्रोग्रेस व टीम समीक्षा।',
      highlights: ['कार्यकर्ता टास्क आवंटन', 'दैनिक रिपोर्ट समीक्षा', 'फील्ड टीम मॉनिटरिंग'],
      cta: 'मैनेजर डैशबोर्ड खोलें'
    },
    en: {
      title: 'Election Manager',
      badge: 'Strategy & Ops',
      desc: 'Assign daily field tasks, track ground progress, and manage campaign staff.',
      highlights: ['Worker Task Allocation', 'Daily Report Review', 'Cadre Supervision'],
      cta: 'Open Manager Dashboard'
    }
  },
  {
    id: 'booth',
    mobile: '0000000002',
    icon: CheckSquare,
    color: '#16A34A',
    gradient: 'linear-gradient(145deg, #22C55E 0%, #15803D 100%)',
    lightBg: '#F0FDF4',
    borderLight: '#DCFCE7',
    hi: {
      title: 'बूथ अध्यक्ष',
      badge: 'बूथ कमांड',
      desc: 'अपने बूथ की पूरी मतदाता सूची, जातिगत समीकरण और परिवार-वार मैपिंग।',
      highlights: ['बूथ मतदाता सूची', 'जातिगत व परिवार मैपिंग', 'पर्ची वितरण स्थिति'],
      cta: 'बूथ डैशबोर्ड खोलें'
    },
    en: {
      title: 'Booth Incharge',
      badge: 'Booth Command',
      desc: 'Complete voter list of the booth, family grouping and contact verification.',
      highlights: ['Booth Voter List', 'Caste & Family Mapping', 'Voter Slip Delivery'],
      cta: 'Open Booth Dashboard'
    }
  },
  {
    id: 'panna',
    mobile: '0000000003',
    icon: BookOpen,
    color: '#7C3AED',
    gradient: 'linear-gradient(145deg, #8B5CF6 0%, #6D28D9 100%)',
    lightBg: '#FAF5FF',
    borderLight: '#F3E8FF',
    hi: {
      title: 'पन्ना प्रमुख',
      badge: 'माइक्रो मैनेजमेंट',
      desc: 'एक पन्ने के 30 से 60 मतदाताओं से सीधा संपर्क और व्यक्तिगत पोलिंग ट्रैकिंग।',
      highlights: ['30-60 मतदाताओं का डेटा', 'व्यक्तिगत पर्ची वितरण', 'लाइव वोटिंग ट्रैकिंग'],
      cta: 'पन्ना प्रमुख ऐप खोलें'
    },
    en: {
      title: 'Panna Pramukh',
      badge: 'Micro Level',
      desc: 'Direct coverage of 30-60 assigned voters with real-time turnout logging.',
      highlights: ['30-60 Voter Micro-List', 'Personal Voter Slips', 'Live Voting Status'],
      cta: 'Open Panna Pramukh App'
    }
  },
  {
    id: 'worker',
    mobile: '0000000004',
    icon: Users,
    color: '#0D9488',
    gradient: 'linear-gradient(145deg, #14B8A6 0%, #0F766E 100%)',
    lightBg: '#F0FDFA',
    borderLight: '#CCFBF1',
    hi: {
      title: 'ग्राउंड वर्कर',
      badge: 'फील्ड एक्शन',
      desc: 'घर-घर जनसंपर्क, लाइव सर्वे, मतदाताओं की समस्याएं दर्ज करना और फॉलो-अप।',
      highlights: ['डोर-टू-डोर सर्वे', 'समस्या व शिकायत पंजीकरण', 'मतदाता संपर्क अपडेट'],
      cta: 'वर्कर मोबाइल व्यू खोलें'
    },
    en: {
      title: 'Field Worker',
      badge: 'Field Action',
      desc: 'Door-to-door voter interaction, opinion surveys, and ground feedback entry.',
      highlights: ['Door-to-Door Surveys', 'Issue Logging', 'Contact Verification'],
      cta: 'Open Worker Mobile View'
    }
  },
  {
    id: 'station',
    mobile: '0000000005',
    icon: Building2,
    color: '#D97706',
    gradient: 'linear-gradient(145deg, #F59E0B 0%, #B45309 100%)',
    lightBg: '#FFFBEB',
    borderLight: '#FEF3C7',
    hi: {
      title: 'पोलिंग स्टेशन इंचार्ज',
      badge: 'मतदान केंद्र',
      desc: 'मतदान केंद्र के अधीन सभी बूथों का समन्वय, लाइन व भीड़ की रियल-टाइम स्थिति।',
      highlights: ['क्लस्टर बूथ मॉनिटरिंग', 'भीड़ व कतार प्रबंधन', 'इमरजेंसी सहायता'],
      cta: 'स्टेशन डैशबोर्ड खोलें'
    },
    en: {
      title: 'Station Incharge',
      badge: 'Polling Centre',
      desc: 'Multi-booth station coordination, queue monitoring & logistics on poll day.',
      highlights: ['Multi-Booth Oversight', 'Queue Monitoring', 'Emergency Dispatch'],
      cta: 'Open Station Dashboard'
    }
  },
  {
    id: 'social',
    mobile: '0000000006',
    icon: Megaphone,
    color: '#E11D48',
    gradient: 'linear-gradient(145deg, #F43F5E 0%, #BE123C 100%)',
    lightBg: '#FFF1F2',
    borderLight: '#FFE4E6',
    hi: {
      title: 'सोशल मीडिया इंचार्ज',
      badge: 'डिजिटल सेना',
      desc: 'विधानसभा के दैनिक चुनावी पोस्टर्स, रील्स, वॉट्सएप ब्रॉडकास्ट व आईटी टीम।',
      highlights: ['दैनिक ऑटो-पोस्टर्स', 'रील्स व वीडियो लाइब्रेरी', 'वॉट्सएप ब्रॉडकास्ट'],
      cta: 'सोशल मीडिया डैशबोर्ड खोलें'
    },
    en: {
      title: 'Social Media Head',
      badge: 'Digital Sena',
      desc: 'Campaign posters, reels distribution, WhatsApp broadcasting & IT cell tasks.',
      highlights: ['Automated Daily Posters', 'Reel & Video Library', 'WhatsApp Broadcasts'],
      cta: 'Open Social Media Hub'
    }
  },
  {
    id: 'transport',
    mobile: '0000000007',
    icon: Truck,
    color: '#4F46E5',
    gradient: 'linear-gradient(145deg, #6366F1 0%, #4338CA 100%)',
    lightBg: '#EEF2FF',
    borderLight: '#E0E7FF',
    hi: {
      title: 'ट्रांसपोर्ट प्रभारी',
      badge: 'वाहन व लॉजिस्टिक्स',
      desc: 'मतदान के दिन वाहनों का आवंटन, रूट मैपिंग और बुजुर्ग मतदाताओं को पिक-अप।',
      highlights: ['वाहन फ्लीट प्रबंधन', 'रूट व ड्राइवर ट्रैकिंग', 'वरिष्ठ मतदाता सहायता'],
      cta: 'ट्रांसपोर्ट डैशबोर्ड खोलें'
    },
    en: {
      title: 'Transport Incharge',
      badge: 'Logistics Ops',
      desc: 'Poll-day fleet allocation, vehicle route dispatch & elderly voter transit.',
      highlights: ['Fleet Allocation', 'Driver & Route Tracking', 'Senior Citizen Transit'],
      cta: 'Open Transport Dashboard'
    }
  }
];

export default function DemoPage() {
  const router = useRouter();
  const [lang, setLang] = useState<AppLanguage>('hi');
  const [demoUnlocked, setDemoUnlocked] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    assembly: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';

  useEffect(() => {
    setLang(getActiveLanguage());
    const handleLangEvt = () => setLang(getActiveLanguage());
    window.addEventListener('app_language_change', handleLangEvt);
    window.addEventListener('storage', handleLangEvt);
    
    // Check if previously unlocked in this session or browser
    if (typeof window !== 'undefined' && (sessionStorage.getItem('va_demo_unlocked') === 'true' || localStorage.getItem('va_demo_unlocked') === 'true')) {
      setDemoUnlocked(true);
    } else {
      setDemoUnlocked(false);
    }

    return () => {
      window.removeEventListener('app_language_change', handleLangEvt);
      window.removeEventListener('storage', handleLangEvt);
    };
  }, []);

  const handleLangSwitch = (newLang: AppLanguage) => {
    setActiveLanguage(newLang);
    setLang(newLang);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = formData.name.trim();
    const cleanPhone = formData.phone.replace(/[^0-9]/g, '');
    const trimmedAssembly = formData.assembly.trim();

    // 1. Client-side Name validation
    if (!trimmedName || trimmedName.length < 3) {
      setError(lang === 'hi' ? 'कृपया अपना पूरा वास्तविक नाम दर्ज करें (कम से कम 3 अक्षर)।' : 'Please enter your genuine full name (at least 3 characters).');
      return;
    }
    if (/[0-9]/.test(trimmedName)) {
      setError(lang === 'hi' ? 'नाम में अंक (numbers) नहीं हो सकते, कृपया केवल वास्तविक नाम लिखें।' : 'Name cannot contain numbers, please enter your real name.');
      return;
    }
    if (/[!@#$%^&*()_=+{}[\]|;:",.<>?/\\~`-]/.test(trimmedName)) {
      setError(lang === 'hi' ? 'नाम में विशेष चिन्ह नहीं हो सकते, कृपया केवल वास्तविक नाम लिखें।' : 'Name cannot contain special characters.');
      return;
    }
    if (/(.)\1{2,}/i.test(trimmedName)) {
      setError(lang === 'hi' ? 'नाम में अक्षरों का दोहराव अमान्य है, कृपया सही नाम लिखें।' : 'Invalid character repetition in name.');
      return;
    }
    const lowerName = trimmedName.toLowerCase();
    const fakeNames = [
      'test', 'testing', 'demo', 'fake', 'asdf', 'qwerty', 'abc', 'xyz', 'none',
      'admin', 'user', 'null', 'na', 'n/a', 'aaa', 'bbb', 'ccc', 'xxx', 'yyy', 'zzz',
      'फर्जी', 'फ़र्जी', 'टेस्ट', 'डेमो', 'नाम', 'कोई नहीं', 'अबीसी', 'कखग',
      'guest', 'candidate', 'mla', 'mp', 'neta', 'netaji', 'unknown'
    ];
    if (fakeNames.some(f => lowerName === f || lowerName.startsWith(f + ' ') || lowerName.endsWith(' ' + f))) {
      setError(lang === 'hi' ? 'कृपया अपना वास्तविक नाम दर्ज करें (परीक्षण या फर्जी नाम मान्य नहीं है)।' : 'Please enter your genuine name (test/fake names not allowed).');
      return;
    }

    // 2. Client-side Mobile validation
    if (cleanPhone.length !== 10) {
      setError(lang === 'hi' ? 'मोबाइल नंबर ठीक 10 अंकों का होना चाहिए।' : 'Mobile number must be exactly 10 digits.');
      return;
    }
    if (!/^[6-9]/.test(cleanPhone)) {
      setError(lang === 'hi' ? 'कृपया 6, 7, 8 या 9 से शुरू होने वाला मान्य 10-अंकीय भारतीय मोबाइल नंबर दर्ज करें।' : 'Please enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.');
      return;
    }
    if (/^(\d)\1{9}$/.test(cleanPhone)) {
      setError(lang === 'hi' ? 'कृपया अपना वास्तविक मोबाइल नंबर दर्ज करें (एक ही अंक दोहराया नहीं जा सकता)।' : 'Please enter a genuine mobile number (repeated digits not allowed).');
      return;
    }
    if (/(.)\1{5,}/.test(cleanPhone)) {
      setError(lang === 'hi' ? 'कृपया अपना सक्रिय और वास्तविक मोबाइल नंबर दर्ज करें।' : 'Please enter your active, genuine mobile number.');
      return;
    }
    if (/^(\d{2})\1{4}$/.test(cleanPhone) || /^(\d)\1(\d)\2(\d)\3(\d)\4(\d)\5$/.test(cleanPhone)) {
      setError(lang === 'hi' ? 'कृपया अपना सक्रिय व वास्तविक मोबाइल नंबर दर्ज करें।' : 'Please enter your active, genuine mobile number.');
      return;
    }
    const fakePhonePatterns = [
      '0123456789', '1234567890', '2345678901', '3456789012', '4567890123',
      '5678901234', '6789012345', '7890123456', '8901234567', '9012345678',
      '9876543210', '8765432109', '7654321098', '6543210987', '5432109876',
      '4321098765', '3210987654', '2109876543', '1098765432', '0987654321',
      '9123456789', '9876501234', '9876598765', '9876512345', '9000000000',
      '8000000000', '7000000000', '6000000000', '9111111111', '9222222222',
      '9333333333', '9444444444', '9555555555'
    ];
    if (fakePhonePatterns.includes(cleanPhone)) {
      setError(lang === 'hi' ? 'कृपया अपना वास्तविक व सक्रिय 10-अंकीय मोबाइल नंबर दर्ज करें (फर्जी नंबर अमान्य है)।' : 'Please enter a genuine, active 10-digit mobile number.');
      return;
    }

    // 3. Client-side Assembly validation
    if (!trimmedAssembly || trimmedAssembly.length < 3) {
      setError(lang === 'hi' ? 'कृपया विधानसभा या जिले का सही नाम दर्ज करें (कम से कम 3 अक्षर)।' : 'Please enter constituency/district name (at least 3 characters).');
      return;
    }
    if (trimmedAssembly.length > 60) {
      setError(lang === 'hi' ? 'विधानसभा का नाम बहुत लंबा है।' : 'Constituency name is too long.');
      return;
    }
    if (/^\d+$/.test(trimmedAssembly)) {
      setError(lang === 'hi' ? 'विधानसभा केवल संख्या नहीं हो सकती, कृपया विधानसभा क्षेत्र का नाम दर्ज करें।' : 'Constituency cannot be numbers only, please enter its name.');
      return;
    }
    if (/[!@#$%^&*()_=+{}[\]|;:",.<>?/\\~`]/.test(trimmedAssembly)) {
      setError(lang === 'hi' ? 'विधानसभा नाम में विशेष चिन्ह नहीं हो सकते।' : 'Constituency name cannot contain special symbols.');
      return;
    }
    if (/(.)\1{2,}/i.test(trimmedAssembly)) {
      setError(lang === 'hi' ? 'विधानसभा नाम में अक्षरों का दोहराव अमान्य है, कृपया सही नाम लिखें।' : 'Invalid character repetition in constituency name.');
      return;
    }
    const lowerAssembly = trimmedAssembly.toLowerCase();
    const fakeAssemblies = [
      'test', 'testing', 'demo', 'fake', 'asdf', 'qwerty', 'abc', 'xyz', 'none',
      'na', 'n/a', 'up', 'mp', 'bihar', 'delhi', 'विधानसभा', 'जिला', 'xxx', 'yyy', 'zzz',
      'फर्जी', 'फ़र्जी', 'पता नहीं', 'कुछ भी', 'null', 'assembly', 'constituency', 'area',
      'vidhansabha', 'jila', 'my area', 'mera'
    ];
    if (fakeAssemblies.some(f => lowerAssembly === f)) {
      setError(lang === 'hi' ? 'कृपया अपनी वास्तविक विधानसभा क्षेत्र या जिले का नाम दर्ज करें।' : 'Please enter your actual constituency or district name.');
      return;
    }

    setSubmitting(true);

    try {
      let res: { success: boolean; error?: string } | null = null;
      try {
        res = await submitLead({
          name: trimmedName,
          phone: cleanPhone,
          assembly: trimmedAssembly,
          party: 'लाइव डेमो',
          message: 'लाइव डेमो अनलॉक लीड (Verified Demo Access)'
        });
      } catch (actionErr: any) {
        console.warn('Server action failed, falling back to /api/lead:', actionErr);
        const apiRes = await fetch('/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: trimmedName,
            phone: cleanPhone,
            assembly: trimmedAssembly,
            party: 'लाइव डेमो',
            message: 'लाइव डेमो अनलॉक लीड (Verified Demo Access)'
          })
        });
        res = await apiRes.json();
      }

      if (res && res.success) {
        setDemoUnlocked(true);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('va_demo_unlocked', 'true');
          localStorage.setItem('va_demo_unlocked', 'true');
        }
        // Smooth scroll to top of persona section
        setTimeout(() => {
          window.scrollTo({ top: 350, behavior: 'smooth' });
        }, 100);
      } else {
        setError(res?.error || (lang === 'hi' ? 'सबमिट करने में समस्या आई। पुनः प्रयास करें।' : 'Failed to submit. Please try again.'));
      }
    } catch (err: any) {
      setError((lang === 'hi' ? 'त्रुटि: ' : 'Error: ') + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (mobile: string, roleTitle: string) => {
    setLoadingRole(roleTitle);
    try {
      localStorage.removeItem('va_cached_session');
      localStorage.removeItem('effectiveRole');
      localStorage.removeItem('effectiveWorkerType');
      localStorage.removeItem('simulationPersona');
      // Pre-seed demo assembly context so dashboard immediately resolves Assembly 32
      localStorage.setItem('va_active_assembly_id', '32');
      localStorage.setItem('va_active_assembly_name', 'डेमो विधानसभा');
      localStorage.setItem('va_active_assembly_number', '999');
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
        setError(lang === 'hi' ? 'डेमो लॉगिन विफल रहा। कृपया पुनः प्रयास करें।' : 'Demo login failed. Please retry.');
        setLoadingRole(null);
      } else {
        // Verify session is active before navigation to avoid any layout redirect race
        try {
          let check = await fetch('/api/auth/session').then(r => r.json()).catch(() => null);
          if (!check?.user?.role) {
            await new Promise(r => setTimeout(r, 250));
            await fetch('/api/auth/session').catch(() => null);
          }
        } catch {}
        window.location.href = '/dashboard';
      }
    } catch (err: any) {
      setError(err.message || (lang === 'hi' ? 'त्रुटि हुई' : 'An error occurred'));
      setLoadingRole(null);
    }
  };

  const t = {
    hi: {
      badge: '100% लाइव इंटरएक्टिव डेमो',
      title: 'वोटरएक्शन का लाइव डेमो अनुभव करें',
      desc: 'अपनी सुविधा अनुसार किसी भी पद के रूप में लॉगिन करके सम्पूर्ण फीचर्स लाइव टेस्ट करें। किसी पासवर्ड याद रखने की आवश्यकता नहीं है।',

      lockTitle: 'लाइव डेमो तुरंत अनलॉक करें',
      lockDesc: 'कृपया अपना विवरण दर्ज करें, जिसके तुरंत बाद आपके लिए सभी 8 डेमो रोल्स अनलॉक हो जाएंगे।',
      nameLabel: 'आपका नाम *',
      namePlaceholder: 'अपना पूरा नाम दर्ज करें',
      phoneLabel: 'मोबाइल नंबर *',
      phonePlaceholder: '10-अंकीय मोबाइल नंबर',
      assemblyLabel: 'विधानसभा क्षेत्र / जिला *',
      assemblyPlaceholder: 'विधानसभा का नाम',
      btnUnlock: 'डेमो तुरंत अनलॉक करें',

      unlockedTitle: 'बधाई! सभी 8 डेमो रोल्स अनलॉक हो चुके हैं',
      unlockedDesc: 'नीचे से कोई भी पद चुनें और 1-क्लिक में लाइव डैशबोर्ड और मोबाइल व्यू में प्रवेश करें:',
      btnEntering: 'डैशबोर्ड में प्रवेश हो रहा है...',
      btnLoginAs: 'लॉगिन करें',

      waHelp: 'यदि आप अपनी विधानसभा के वास्तविक डेटा के साथ विशेष डेमो चाहते हैं, तो सीधे संपर्क करें:',
      waBtn: 'व्हाट्सएप पर पर्सनल डेमो मांगें'
    },
    en: {
      badge: '100% Live Interactive Demo',
      title: 'Experience VoterAction Live',
      desc: 'Log in as any campaign role and test complete real-time features. No setup required.',

      lockTitle: 'Unlock Live Demo Instantly',
      lockDesc: 'Please enter your basic information to immediately access all 8 interactive demo roles.',
      nameLabel: 'Your Full Name *',
      namePlaceholder: 'Enter your name',
      phoneLabel: 'Mobile Number *',
      phonePlaceholder: '10-digit mobile number',
      assemblyLabel: 'Constituency / District *',
      assemblyPlaceholder: 'Constituency name',
      btnUnlock: 'Unlock Live Demo Now',

      unlockedTitle: 'Congratulations! All 8 Demo Roles are Unlocked',
      unlockedDesc: 'Select any role below to instantly launch the live election dashboard & mobile view:',
      btnEntering: 'Entering Dashboard...',
      btnLoginAs: 'Log In',

      waHelp: 'Need a customized walkthrough with real sample voter data of your constituency?',
      waBtn: 'Request VIP Demo on WhatsApp'
    }
  };

  const cur = t[lang];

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

        .persona-card {
          border-radius: 26px;
          background: #FFFFFF;
          border: 1.5px solid rgba(207, 214, 196, 0.85);
          box-shadow: 0 14px 34px -8px rgba(45, 60, 48, 0.08), inset 0 2px 2px #fff;
          display: flex;
          flex-direction: column;
          justifyContent: space-between;
          padding: 26px 22px 22px;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
        }
        .persona-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 24px 48px -10px rgba(45, 60, 48, 0.16), inset 0 2px 2px #fff;
          border-color: rgba(194, 65, 12, 0.45);
        }

        @media (max-width: 900px) {
          .nav-links-desktop { display: none !important; }
          .demo-hero-padding { padding-top: 90px !important; }
          .persona-grid { grid-template-columns: 1fr !important; gap: 16px !important; }
        }
      `}</style>

      {/* 🧭 Unified Fixed Top Navbar */}
      <LandingNav currentLang={lang} onLangChange={handleLangSwitch} />

      {/* Main Demo Content */}
      <main className="demo-hero-padding" style={{ flex: 1, padding: '115px 5% 70px', maxWidth: '1180px', margin: '0 auto', width: '100%' }}>
        
        {/* Page Hero Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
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
            <Sparkles size={15} /> {cur.badge}
          </div>

          <h1 style={{
            fontSize: 'clamp(28px, 4.2vw, 42px)',
            fontWeight: '950',
            color: '#1E2B20',
            margin: '0 0 12px',
            letterSpacing: '-0.025em',
            lineHeight: 1.2
          }}>
            {cur.title}
          </h1>

          <p style={{
            fontSize: '15.5px',
            color: '#475569',
            maxWidth: '680px',
            margin: '0 auto',
            lineHeight: '1.6',
            fontWeight: '600'
          }}>
            {cur.desc}
          </p>
        </div>

        {error && (
          <div style={{
            maxWidth: '680px',
            margin: '0 auto 24px',
            background: '#FEE2E2',
            border: '1.5px solid #FECACA',
            color: '#991B1B',
            padding: '12px 20px',
            borderRadius: '16px',
            fontSize: '14px',
            fontWeight: '800',
            textAlign: 'center',
            boxShadow: '0 6px 16px rgba(153, 27, 27, 0.08)'
          }}>
            ⚠️ {error}
          </div>
        )}

        {!demoUnlocked ? (
          /* 🔒 Locked State Form */
          <div style={{
            maxWidth: '560px',
            margin: '0 auto',
            background: '#FFFFFF',
            borderRadius: '28px',
            padding: '36px 32px',
            border: '1.5px solid rgba(207, 214, 196, 0.85)',
            boxShadow: '0 20px 48px -10px rgba(45, 60, 48, 0.12), inset 0 2px 2px #fff'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: 'linear-gradient(145deg, #FFEDD5 0%, #FED7AA 100%)',
                color: '#C2410C',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 14px',
                boxShadow: '0 8px 20px rgba(194, 65, 12, 0.2), inset 0 2px 2px #fff',
                border: '1.5px solid rgba(251, 146, 60, 0.4)'
              }}>
                <Lock size={28} />
              </div>
              <h2 style={{ fontSize: '22px', fontWeight: '950', color: '#1E2B20', margin: '0 0 6px' }}>
                {cur.lockTitle}
              </h2>
              <p style={{ fontSize: '13.5px', color: '#657166', margin: 0, fontWeight: '600', lineHeight: '1.5' }}>
                {cur.lockDesc}
              </p>
            </div>

            <form onSubmit={handleUnlockSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  {cur.nameLabel}
                </label>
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
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  {cur.phoneLabel}
                </label>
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
                <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600', marginTop: '4px', paddingLeft: '4px' }}>
                  {lang === 'hi' ? 'ℹ️ 6, 7, 8 या 9 से शुरू होने वाला 10-अंकीय वास्तविक नंबर' : 'ℹ️ 10-digit genuine number starting with 6, 7, 8, or 9'}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#334155', marginBottom: '6px' }}>
                  {cur.assemblyLabel}
                </label>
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
                <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: '600', marginTop: '4px', paddingLeft: '4px' }}>
                  {lang === 'hi' ? 'ℹ️ अपनी वास्तविक विधानसभा का नाम (उदा. वाराणसी कैंट, लखनऊ पूर्व)' : 'ℹ️ Enter your actual assembly constituency name'}
                </div>
              </div>

              {error && (
                <div style={{
                  background: '#FEE2E2',
                  border: '1.5px solid #FECACA',
                  color: '#991B1B',
                  padding: '10px 14px',
                  borderRadius: '14px',
                  fontSize: '13px',
                  fontWeight: '800',
                  textAlign: 'center',
                  boxShadow: '0 4px 12px rgba(153, 27, 27, 0.08)'
                }}>
                  ⚠️ {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="clay-btn-pressable"
                style={{
                  height: '52px',
                  borderRadius: '999px',
                  background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                  color: '#5D2919',
                  border: '1.5px solid rgba(255, 255, 255, 0.85)',
                  borderBottom: '3.5px solid #D89885',
                  fontWeight: '950',
                  fontSize: '15.5px',
                  cursor: submitting ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '10px',
                  boxShadow: '0 8px 20px rgba(194, 65, 12, 0.25)',
                  marginTop: '8px'
                }}
              >
                {submitting ? <Loader2 size={18} className="animate-spin" /> : <Unlock size={18} />} {cur.btnUnlock}
              </button>
            </form>
          </div>
        ) : (
          /* 🔓 Unlocked 8 Personas Grid */
          <div>
            {/* Status Celebration Banner */}
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(145deg, #DCFCE7 0%, #BBF7D0 100%)',
                color: '#166534',
                padding: '8px 24px',
                borderRadius: '999px',
                fontSize: '14px',
                fontWeight: '900',
                marginBottom: '10px',
                border: '1px solid rgba(34, 197, 94, 0.35)',
                boxShadow: '0 6px 18px rgba(22, 101, 52, 0.12)'
              }}>
                <CheckCircle2 size={18} /> {cur.unlockedTitle}
              </div>
              <p style={{ fontSize: '15px', color: '#475569', margin: 0, fontWeight: '700' }}>
                {cur.unlockedDesc}
              </p>
            </div>

            {/* 8 Beautiful Claymorphic Persona Cards Grid */}
            <div
              className="persona-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
                gap: '20px',
                marginBottom: '40px'
              }}
            >
              {DEMO_PERSONAS.map((usr) => {
                const personaText = usr[lang];
                const IconComp = usr.icon;
                const isLoading = loadingRole === personaText.title;

                return (
                  <div
                    key={usr.id}
                    className="persona-card clay-btn-pressable"
                    onClick={() => !loadingRole && handleDemoLogin(usr.mobile, personaText.title)}
                    style={{
                      cursor: loadingRole ? 'wait' : 'pointer',
                      opacity: loadingRole && !isLoading ? 0.6 : 1
                    }}
                  >
                    <div>
                      {/* Top Row: 3D Orb Icon + Badge */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginBottom: '16px'
                      }}>
                        {/* 3D Circular Orb */}
                        <div style={{
                          width: '52px',
                          height: '52px',
                          borderRadius: '16px',
                          background: usr.gradient,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: `0 8px 18px -3px ${usr.color}55, inset 0 2px 2px rgba(255,255,255,0.6)`,
                          border: '1.5px solid rgba(255, 255, 255, 0.7)',
                          flexShrink: 0
                        }}>
                          <IconComp size={25} color="#FFFFFF" strokeWidth={2.4} />
                        </div>

                        {/* Top Badge */}
                        <span style={{
                          background: usr.lightBg,
                          color: usr.color,
                          border: `1px solid ${usr.borderLight}`,
                          padding: '5px 12px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: '900',
                          letterSpacing: '0.3px',
                          textTransform: 'uppercase'
                        }}>
                          {personaText.badge}
                        </span>
                      </div>

                      {/* Title */}
                      <h3 style={{
                        fontSize: '19px',
                        fontWeight: '950',
                        color: '#1E2B20',
                        margin: '0 0 8px',
                        letterSpacing: '-0.02em',
                        lineHeight: 1.25
                      }}>
                        {personaText.title}
                      </h3>

                      {/* Description */}
                      <p style={{
                        fontSize: '12.5px',
                        color: '#64748B',
                        margin: '0 0 14px',
                        lineHeight: '1.5',
                        fontWeight: '600',
                        minHeight: '38px'
                      }}>
                        {personaText.desc}
                      </p>

                      {/* Feature Checklist Bullets */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
                        {personaText.highlights.map((h, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '12px', color: '#334155', fontWeight: '700' }}>
                            <CheckCircle2 size={13} color={usr.color} />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>

                      {/* Credentials Pill */}
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        padding: '4px 10px',
                        borderRadius: '8px',
                        fontSize: '11px',
                        fontWeight: '700',
                        color: '#64748B',
                        marginBottom: '16px'
                      }}>
                        <KeyRound size={11} color="#94A3B8" />
                        <span>{lang === 'hi' ? `मोबाइल: ${usr.mobile} • पिन: demo123` : `Mobile: ${usr.mobile} • PIN: demo123`}</span>
                      </div>
                    </div>

                    {/* Bottom CTA Action Button */}
                    <div style={{
                      width: '100%',
                      height: '46px',
                      borderRadius: '14px',
                      background: isLoading
                        ? '#FFEDD5'
                        : 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                      color: '#5D2919',
                      border: '1.5px solid rgba(255, 255, 255, 0.9)',
                      borderBottom: '3px solid #D89885',
                      boxShadow: '0 6px 14px rgba(194, 65, 12, 0.18)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontSize: '13.5px',
                      fontWeight: '950',
                      transition: 'all 0.2s ease'
                    }}>
                      {isLoading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          <span>{cur.btnEntering}</span>
                        </>
                      ) : (
                        <>
                          <span>{personaText.cta}</span>
                          <ChevronRight size={16} color="#C2410C" />
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* WhatsApp VIP Demo Callout */}
        <div style={{
          marginTop: '32px',
          textAlign: 'center',
          padding: '28px 24px',
          background: '#FFFFFF',
          borderRadius: '26px',
          border: '1.5px solid rgba(207, 214, 196, 0.85)',
          boxShadow: '0 14px 32px -8px rgba(45, 60, 48, 0.08), inset 0 2px 2px #fff'
        }}>
          <p style={{ margin: '0 0 16px', color: '#475569', fontSize: '14.5px', fontWeight: '700' }}>
            {cur.waHelp}
          </p>
          <a
            href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(lang === 'hi' ? 'नमस्ते, मुझे अपनी विधानसभा के लिए VoterAction का विशेष डेमो चाहिए।' : 'Hello, I want a customized VoterAction demo for my assembly.')}`}
            target="_blank"
            rel="noreferrer"
            className="clay-btn-pressable"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'linear-gradient(145deg, #25D366 0%, #128C7E 100%)',
              color: 'white',
              padding: '12px 28px',
              borderRadius: '999px',
              fontWeight: '950',
              fontSize: '14.5px',
              textDecoration: 'none',
              boxShadow: '0 8px 20px rgba(18, 140, 126, 0.35)',
              border: '1.5px solid rgba(255, 255, 255, 0.6)'
            }}
          >
            <MessageSquare size={17} /> {cur.waBtn}
          </a>
        </div>

        {/* Spacer before footer */}
        <div style={{ height: '40px' }} />
      </main>

      {/* Floating WhatsApp (Round Icon Only) */}
      <a
        href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent(lang === 'hi' ? 'नमस्ते, मुझे VoterAction के बारे में जानकारी चाहिए।' : 'Hello, I want to learn more about VoterAction.')}`}
        target="_blank"
        rel="noopener noreferrer"
        title="WhatsApp"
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
