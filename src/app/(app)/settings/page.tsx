'use client';

import React, { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { getAssemblySettings, updateAssemblySettings, calibrateAssemblyDemographicsAction, getAssembliesLight } from '@/app/actions/settings';
import { useSession } from '@/hooks/useSafeSession';
import { UP_PARTIES } from '@/constants/parties';
import { Palette, User, Flag, Save, Check, Image as ImageIcon, TrendingUp, Upload, Shield, ChevronDown, List, PieChart, Languages, Plus, Trash2, Facebook, Instagram, Twitter, Calculator, Sparkles, Loader2 } from 'lucide-react';

import TagInput from '@/components/TagInput';
const VoiceAppealManager = dynamic(() => import('@/components/voice-appeal/VoiceAppealManager'), {
    ssr: false,
    loading: () => <div style={{ padding: '20px', color: '#94A3B8', fontSize: '13px' }}>वॉयस अपील मॉड्यूल लोड हो रहा है...</div>
});

export default function SettingsPage() {
    const [settings, setSettings] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [uploading, setUploading] = useState(false);
    const { data: session } = useSession();

    // Campaign Info State
    const [importantAreas, setImportantAreas] = useState<string[]>([]);
    const [importantNewspapers, setImportantNewspapers] = useState<string[]>([]);
    const [campaignTags, setCampaignTags] = useState<string[]>([]);
    const [candidateBusiness, setCandidateBusiness] = useState('');
    const [importantIssues, setImportantIssues] = useState<string[]>([]);
    const [importantCastes, setImportantCastes] = useState<string[]>([]);

    // Admin features
    const [userRole, setUserRole] = useState('CANDIDATE');
    const [assemblies, setAssemblies] = useState<any[]>([]);
    const [selectedAssemblyId, setSelectedAssemblyId] = useState<number | null>(null);
    const [dbParties, setDbParties] = useState<any[]>(UP_PARTIES);

    // Language
    const [lang, setLang] = useState<'hi' | 'en'>('hi');

    // Historical Results (6 lines)
    const [historical, setHistorical] = useState<any[]>([
        { party: '', candidate: '', votes: '' },
        { party: '', candidate: '', votes: '' },
        { party: '', candidate: '', votes: '' },
        { party: '', candidate: '', votes: '' },
        { party: '', candidate: '', votes: '' },
        { party: '', candidate: '', votes: '' },
    ]);

    // Caste Equation & Demographics Mode
    const [casteMode, setCasteMode] = useState<'count' | 'percent'>('count');
    const [isCalibrating, setIsCalibrating] = useState(false);
    const [calibrateMsg, setCalibrateMsg] = useState<string | null>(null);
    const [castes, setCastes] = useState<any[]>([
        { name: 'मुस्लिम (Muslim)', count: 105000, percent: 35, category: 'Muslim' },
        { name: 'पासी व अन्य दलित (SC)', count: 92000, percent: 31, category: 'SC' },
        { name: 'कुर्मी / पटेल (OBC)', count: 68000, percent: 23, category: 'OBC' },
        { name: 'ब्राह्मण (General)', count: 33000, percent: 11, category: 'General' },
        { name: 'गैर-कुर्मी ओबीसी (OBC Other)', count: 27000, percent: 9, category: 'OBC' },
        { name: 'क्षत्रिय / राजपूत (General)', count: 11000, percent: 4, category: 'General' },
    ]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const hasInitialized = useRef<number | null>(null);

    useEffect(() => {
        if (!session) return;

        const role = (session.user as any)?.role || 'CANDIDATE';
        setUserRole(role);

        const savedLang = localStorage.getItem('app_lang') as 'hi' | 'en' || 'hi';
        setLang(savedLang);

        async function init() {
            let targetId = (session?.user as any)?.assemblyId || 1;

            if (role === 'ADMIN' || role === 'SUPERADMIN') {
                try {
                    const list = await getAssembliesLight();
                    setAssemblies(list);

                    const savedId = localStorage.getItem('admin_selected_assembly');
                    if (savedId) {
                        targetId = parseInt(savedId);
                    } else if (list.length > 0) {
                        targetId = list[0].id;
                    }
                    setSelectedAssemblyId(targetId);
                } catch (e) {
                    console.error('Failed to load assemblies', e);
                }
            } else {
                setSelectedAssemblyId(targetId);
            }

            // Prevent re-initialization if already loaded for this assembly
            if (hasInitialized.current === targetId) return;

            setLoading(true);
            await loadSettings(targetId);
            hasInitialized.current = targetId;
        }
        init();
    }, [session]);

    const loadSettings = async (id: number) => {
        setLoading(true);
        try {
            const res: any = await getAssemblySettings(id);
            const data = res?.settings || res;
            const partyList = res?.parties || UP_PARTIES;
            setDbParties(partyList);

            if (data) {
                // Important: Synced date fields
                const displayDate = data.electionDate || data.nextElectionDate;
                setSettings({ ...data, electionDate: displayDate });


                // Load Campaign Info
                try {
                    setImportantAreas(data.importantAreas ? JSON.parse(data.importantAreas) : []);
                    setImportantNewspapers(data.importantNewspapers ? JSON.parse(data.importantNewspapers) : []);
                    setCampaignTags(data.campaignTags ? JSON.parse(data.campaignTags) : []);
                    setCandidateBusiness(data.candidateBusiness || '');
                    setImportantIssues(data.importantIssues ? JSON.parse(data.importantIssues) : []);
                    setImportantCastes(data.importantCastes ? JSON.parse(data.importantCastes) : []);
                } catch (e) {
                    console.error('Error parsing campaign info JSON:', e);
                }

                // Load historical results
                if (data.historicalResults) {
                    try {
                        const parsed = JSON.parse(data.historicalResults);
                        if (Array.isArray(parsed)) {
                            // Ensure 6 lines
                            const lines = [...parsed];
                            while (lines.length < 6) lines.push({ party: '', candidate: '', votes: '' });
                            setHistorical(lines.slice(0, 6));
                        }
                    } catch (e) { }
                } else {
                    setHistorical([
                        { party: '', candidate: '', votes: '' },
                        { party: '', candidate: '', votes: '' },
                        { party: '', candidate: '', votes: '' },
                        { party: '', candidate: '', votes: '' },
                        { party: '', candidate: '', votes: '' },
                        { party: '', candidate: '', votes: '' },
                    ]);
                }

                // Load caste equation & demographics
                if (data.casteEquation) {
                    try {
                        const parsed = JSON.parse(data.casteEquation);
                        if (parsed && typeof parsed === 'object') {
                            if (parsed.mode) setCasteMode(parsed.mode);
                            if (parsed.benchmarks && typeof parsed.benchmarks === 'object') {
                                const list = Object.entries(parsed.benchmarks).map(([name, val]: [string, any]) => ({
                                    name,
                                    count: val.count !== undefined ? val.count : (val.targetCount !== undefined ? val.targetCount : 0),
                                    percent: val.percent !== undefined ? val.percent : (val.targetPercent !== undefined ? val.targetPercent : 0),
                                    category: val.category || 'Other'
                                }));
                                if (list.length > 0) setCastes(list);
                            } else if (Array.isArray(parsed)) {
                                setCastes(parsed.map(p => ({
                                    name: p.name || '',
                                    count: p.count || 0,
                                    percent: p.percent || 0,
                                    category: p.category || (p.name === 'Muslim' ? 'Muslim' : p.name === 'SC' ? 'SC' : p.name === 'OBC' ? 'OBC' : 'General')
                                })));
                            }
                        }
                    } catch (e) { }
                }
            } else {
                setSettings({
                    candidateName: '',
                    candidateImageUrl: '',
                    party: 'Independent',
                    themeColor: '#1E3A8A',
                    logoUrl: '',
                    facebookUrl: '',
                    instagramUrl: '',
                    twitterUrl: '',
                    prevPartyVotes: 0,
                    prevCandidateVotes: 0
                });
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleAssemblyChange = (id: number) => {
        setSelectedAssemblyId(id);
        localStorage.setItem('admin_selected_assembly', id.toString());
        loadSettings(id);
    };

    const handleChange = (e: any) => {
        const { name, value } = e.target;
        setSettings({ ...settings, [name]: value });
        setSaved(false);
    };

    const handlePartySelect = (party: any) => {
        const isNoParty = !party || party.name === 'Independent' || party.name.includes('निर्दलीय');
        const chosenColor = isNoParty ? '#0F172A' : (party.color || '#0F172A');

        setSettings((prev: any) => ({
            ...prev,
            party: party.name,
            themeColor: chosenColor,
            logoUrl: party.logo
        }));
        setSaved(false);

        // Immediate live update across the app & sidebar!
        if (typeof window !== 'undefined') {
            document.documentElement.style.setProperty('--sidebar-active-bg', chosenColor);
            document.documentElement.style.setProperty('--primary-bg', chosenColor);
            window.dispatchEvent(new CustomEvent('party-theme-change', { detail: { color: chosenColor, party: party.name } }));
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();
            if (data.success) {
                setSettings({ ...settings, candidateImageUrl: data.url });
            }
        } catch (err) {
            alert('File upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleHistoricalChange = (idx: number, field: string, value: string) => {
        const newList = [...historical];
        newList[idx][field] = value;
        setHistorical(newList);
        setSaved(false);
    };

    const handleCasteChange = (idx: number, field: string, value: any) => {
        const newList = [...castes];
        newList[idx][field] = value;

        const totalElectors = settings?.totalVoters || 299143;

        if (field === 'count' && casteMode === 'count') {
            const cnt = parseFloat(value) || 0;
            newList[idx].percent = totalElectors > 0 ? parseFloat(((cnt / totalElectors) * 100).toFixed(1)) : 0;
        } else if (field === 'percent' && casteMode === 'percent') {
            const pct = parseFloat(value) || 0;
            newList[idx].count = Math.round((pct / 100) * totalElectors);
        }

        setCastes(newList);
        setSaved(false);
    };

    const handleCalibrateDemographics = async () => {
        const targetId = selectedAssemblyId || settings?.id || 1;
        setIsCalibrating(true);
        setCalibrateMsg(null);
        try {
            const benchmarksObj: Record<string, any> = {};
            castes.forEach(c => {
                if (c.name) {
                    benchmarksObj[c.name] = {
                        count: c.count || 0,
                        percent: c.percent || 0,
                        category: c.category || 'Other'
                    };
                }
            });

            const res = await calibrateAssemblyDemographicsAction(targetId, {
                mode: casteMode,
                benchmarks: benchmarksObj
            });

            if (res.success) {
                setCalibrateMsg('✅ जातिगत समीकरण सफलतापूर्वक सहेज दिया गया!');
                setTimeout(() => setCalibrateMsg(null), 4000);
            } else {
                alert(res.error || 'त्रुटि हुई');
            }
        } catch (e: any) {
            alert(e.message || 'त्रुटि हुई');
        } finally {
            setIsCalibrating(false);
        }
    };

    const addCaste = () => {
        setCastes([...castes, { name: '', count: 0, percent: 0, category: 'General' }]);
    };

    const removeCaste = (idx: number) => {
        setCastes(castes.filter((_, i) => i !== idx));
    };

    const toggleLanguage = (l: 'hi' | 'en') => {
        setLang(l);
        localStorage.setItem('app_lang', l);
        window.location.reload();
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const targetId = selectedAssemblyId || (session?.user as any)?.assemblyId || settings?.id || 1;
            const userId = (session?.user as any)?.id;

            const res = await updateAssemblySettings(targetId, {
                candidateName: settings.candidateName,
                candidateImageUrl: settings.candidateImageUrl,
                party: settings.party,
                themeColor: settings.themeColor,
                logoUrl: settings.logoUrl,
                facebookUrl: settings.facebookUrl,
                instagramUrl: settings.instagramUrl,
                twitterUrl: settings.twitterUrl,
                prevPartyVotes: settings.prevPartyVotes,
                prevCandidateVotes: settings.prevCandidateVotes,
                electionDate: settings.electionDate || null,
                historicalResults: JSON.stringify(historical),
                casteEquation: JSON.stringify(castes),
                // Campaign Info
                importantAreas: JSON.stringify(importantAreas),
                importantNewspapers: JSON.stringify(importantNewspapers),
                campaignTags: typeof settings.campaignTags === 'string' ? settings.campaignTags : JSON.stringify(campaignTags),
                candidateBusiness: candidateBusiness || settings.candidateBusiness,
                importantIssues: JSON.stringify(importantIssues),
                importantCastes: JSON.stringify(importantCastes),
                candidateUserId: userId
            });

            if (res && !res.success) {
                alert(res.error || 'सेव करने में त्रुटि हुई');
                return;
            }

            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
            window.location.reload();
        } catch (error: any) {
            console.error('Settings save error:', error);
            alert(error?.message || 'सेव करने में त्रुटि हुई');
        } finally {
            setSaving(false);
        }
    };

    if (loading && !settings) return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '100px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>ब्रांडिंग और सेटिंग्स</h1>
                    <p style={{ color: '#6B7280', fontSize: '16px' }}>अपनी विधानसभा, थीम, और फोटो का प्रबंधन करें</p>
                </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '20px' }}>
                {[1, 2, 3].map(i => (
                    <div key={i} style={{ background: 'rgba(255, 255, 255, 0.85)', backdropFilter: 'blur(12px)', borderRadius: '16px', padding: '24px', minHeight: '220px', border: '1.5px solid rgba(255,255,255,0.9)' }}>
                        <div style={{ width: '120px', height: '18px', background: '#E2E8F0', borderRadius: '4px', marginBottom: '16px' }} />
                        <div style={{ width: '100%', height: '44px', background: '#F8FAFC', borderRadius: '10px', marginBottom: '12px' }} />
                        <div style={{ width: '100%', height: '44px', background: '#F8FAFC', borderRadius: '10px' }} />
                    </div>
                ))}
            </div>
        </div>
    );

    const t = {
        title: lang === 'hi' ? 'ब्रांडिंग और सेटिंग्स' : 'Branding & Settings',
        subtitle: lang === 'hi' ? 'अपनी विधानसभा, थीम, और फोटो का प्रबंधन करें' : 'Manage your assembly, theme, and photos',
        langSet: lang === 'hi' ? 'भाषा (Language)' : 'Language Select',
        candidateInfo: lang === 'hi' ? 'उम्मीदवार की जानकारी' : 'Candidate Information',
        todayStatus: lang === 'hi' ? 'आज की स्थिति' : "Today's Status",
        prevElection: lang === 'hi' ? 'पिछले चुनाव के आंकड़े (Historical)' : 'Previous Election Data',
        casteEquation: lang === 'hi' ? 'विधानसभा का जाति समीकरण (Caste Equation)' : 'Assembly Caste Equation',
        save: lang === 'hi' ? 'सभी बदलाव सेव करें' : 'Save All Changes',
        saved: lang === 'hi' ? 'सेटिंग्स सुरक्षित हुईं!' : 'Settings Saved!'
    };

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', paddingBottom: '100px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '28px', fontWeight: '800', color: '#111827' }}>{t.title}</h1>
                    <p style={{ color: '#6B7280', fontSize: '16px' }}>{t.subtitle}</p>
                </div>

                <div style={{ display: 'flex', background: '#F3F4F6', padding: '4px', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                    <button
                        onClick={() => toggleLanguage('hi')}
                        style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: lang === 'hi' ? 'white' : 'transparent', color: lang === 'hi' ? '#1E293B' : '#6B7280', fontWeight: '800', cursor: 'pointer', boxShadow: lang === 'hi' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', fontSize: '14px' }}
                    >हिन्दी</button>
                    <button
                        onClick={() => toggleLanguage('en')}
                        style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: lang === 'en' ? 'white' : 'transparent', color: lang === 'en' ? '#1E293B' : '#6B7280', fontWeight: '800', cursor: 'pointer', boxShadow: lang === 'en' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none', fontSize: '14px' }}
                    >English</button>
                </div>
            </div>

            {(userRole === 'ADMIN' || userRole === 'SUPERADMIN') && (
                <div className="card" style={{ marginBottom: '24px', padding: '24px', borderLeft: '4px solid var(--primary-bg)' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Shield size={18} color="var(--primary-bg)" />
                        विधानसभा चुनें (Admin Control)
                    </h3>
                    <div style={{ position: 'relative' }}>
                        <select
                            value={selectedAssemblyId || ''}
                            onChange={(e) => handleAssemblyChange(parseInt(e.target.value))}
                            style={{ width: '100%', padding: '12px', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '15px', fontWeight: '600', appearance: 'none', background: 'white' }}
                        >
                            {assemblies.map(a => (
                                <option key={a.id} value={a.id}>{a.number} - {a.name} ({a.district})</option>
                            ))}
                        </select>
                        <ChevronDown size={18} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: '#6B7280' }} />
                    </div>
                </div>
            )}

            <div className="settings-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                    <div className="card" style={{ padding: '32px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px', color: '#1E293B' }}>
                            <User size={20} color="var(--primary-bg)" /> {t.candidateInfo}
                        </h3>

                        <div style={{ display: 'flex', gap: '32px', alignItems: 'center', marginBottom: '24px' }}>
                            <div style={{ textAlign: 'center' }}>
                                <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: '#F3F4F6', border: '3px solid var(--primary-bg)', overflow: 'hidden', marginBottom: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                                    {settings.candidateImageUrl ? (
                                        <img src={settings.candidateImageUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <User size={48} color="#9CA3AF" />
                                    )}
                                    {uploading && (
                                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            <div className="spinner-small"></div>
                                        </div>
                                    )}
                                </div>
                                <button onClick={() => fileInputRef.current?.click()} style={{ padding: '6px 16px', fontSize: '11px', fontWeight: '700', background: 'white', border: '1px solid #E5E7EB', borderRadius: '20px', cursor: 'pointer' }}>
                                    <Upload size={12} style={{ marginRight: '4px' }} /> फोटो बदलें
                                </button>
                                <input type="file" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} accept="image/*" />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={{ fontSize: '13px', fontWeight: '700', display: 'block', marginBottom: '8px', color: '#374151' }}>उम्मीदवार का नाम</label>
                                <input name="candidateName" type="text" value={settings.candidateName || ''} onChange={handleChange} style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '15px' }} placeholder="उदा. श्री पंकज गुप्ता" />
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '24px' }}>
                            <p style={{ fontSize: '14px', fontWeight: '800', color: '#1E293B', marginBottom: '16px' }}>सोशल मीडिया प्रोफाइल लिंक्स</p>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
                                <div>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700', marginBottom: '6px', color: '#1877F2' }}><Facebook size={14} /> Facebook</label>
                                    <input name="facebookUrl" value={settings.facebookUrl || ''} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }} placeholder="Link" />
                                </div>
                                <div>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700', marginBottom: '6px', color: '#E4405F' }}><Instagram size={14} /> Instagram</label>
                                    <input name="instagramUrl" value={settings.instagramUrl || ''} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }} placeholder="Link" />
                                </div>
                                <div>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700', marginBottom: '6px', color: '#1DA1F2' }}><Twitter size={14} /> Twitter/X</label>
                                    <input name="twitterUrl" value={settings.twitterUrl || ''} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '13px' }} placeholder="Link" />
                                </div>
                            </div>
                        </div>

                        {/* 🚩 VOTER SLIP SLOGAN INPUT FIELD */}
                        <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '20px', marginTop: '20px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '800', marginBottom: '8px', color: '#0369A1' }}>
                                🚩 मतदाता पर्ची का नारा (Voter Slip Slogan)
                            </label>
                            <input
                                name="campaignTags"
                                type="text"
                                value={settings.campaignTags || ''}
                                onChange={handleChange}
                                style={{ width: '100%', padding: '12px 14px', border: '1.5px solid #38BDF8', borderRadius: '10px', fontSize: '14.5px', fontWeight: '700', background: '#F0F9FF', color: '#0C4A6E', outline: 'none' }}
                                placeholder="उदा. कृपया अपना बहुमूल्य वोट देकर भारी मतों से विजयी बनाएं"
                            />
                            <p style={{ fontSize: '12px', color: '#0284C7', marginTop: '6px', fontWeight: '600', margin: 0 }}>
                                💡 यह नारा प्रिंट होने वाली मतदाता पर्ची के ऊपर प्रमुखता से छपेगा।
                            </p>
                        </div>
                    </div>

                    <div className="card" style={{ padding: '32px' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px', color: '#1E293B' }}>
                            <TrendingUp size={20} color="var(--primary-bg)" /> {t.todayStatus}
                        </h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                            <div>
                                <label style={{ fontSize: '13px', fontWeight: '700', display: 'block', marginBottom: '8px', color: '#374151' }}>पार्टी के कुल वोट (आज की ताकत)</label>
                                <input name="prevPartyVotes" type="number" value={settings.prevPartyVotes || 0} onChange={handleChange} style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '15px' }} />
                            </div>
                            <div>
                                <label style={{ fontSize: '13px', fontWeight: '700', display: 'block', marginBottom: '8px', color: '#374151' }}>प्रत्याशी के अपने वोट</label>
                                <input name="prevCandidateVotes" type="number" value={settings.prevCandidateVotes || 0} onChange={handleChange} style={{ width: '100%', padding: '12px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '15px' }} />
                            </div>
                        </div>
                    </div>

                    {/* Election Date Settings */}
                    <div className="card" style={{ padding: '32px', background: 'linear-gradient(135deg, #FEF3C7 0%, #FEF9E7 100%)', border: '2px solid #F59E0B' }}>
                        <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', color: '#92400E' }}>
                            🗳️ मतदान की तारीख (Election Date)
                        </h3>
                        <p style={{ fontSize: '13px', color: '#78350F', marginBottom: '16px', fontWeight: '600' }}>
                            ⚠️ यह तारीख सेट करने पर "मतदान वार रूम" एक्टिव हो जाएगा। कार्यकर्ता और कैंडिडेट दोनों को वार रूम दिखेगा।
                        </p>
                        <div>
                            <label style={{ fontSize: '13px', fontWeight: '700', display: 'block', marginBottom: '8px', color: '#78350F' }}>मतदान का दिन (Election Date)</label>
                            <input
                                name="electionDate"
                                type="date"
                                value={settings.electionDate ? new Date(settings.electionDate).toISOString().slice(0, 10) : ''}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    border: '2px solid #F59E0B',
                                    borderRadius: '12px',
                                    fontSize: '15px',
                                    fontWeight: '700',
                                    background: 'white'
                                }}
                            />
                            {settings.electionDate && (
                                <div style={{ marginTop: '12px', padding: '12px', background: 'rgba(34,197,94,0.1)', borderRadius: '10px', border: '1px solid #22C55E' }}>
                                    <div style={{ fontSize: '12px', fontWeight: '800', color: '#166534' }}>
                                        ✅ सेट की गई तारीख: {new Date(settings.electionDate).toLocaleDateString('hi-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {(userRole === 'ADMIN' || userRole === 'SUPERADMIN') && (
                        <>
                            <div className="card" style={{ padding: '32px' }}>
                                <h3 style={{ fontSize: '18px', fontWeight: '800', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px', color: '#1E293B' }}>
                                    <List size={20} color="var(--primary-bg)" /> {t.prevElection}
                                </h3>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.5fr 1fr', gap: '12px', paddingBottom: '8px', borderBottom: '2px solid #F3F4F6' }}>
                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>पार्टी (Party)</div>
                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>प्रत्याशी का नाम (Candidate)</div>
                                        <div style={{ fontSize: '12px', fontWeight: '800', color: '#64748B' }}>वोट (Votes)</div>
                                    </div>
                                    {historical.map((line, idx) => (
                                        <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.5fr 1fr', gap: '12px' }}>
                                            <input placeholder="उदा. BJP/SP" value={line.party} onChange={e => handleHistoricalChange(idx, 'party', e.target.value)} style={{ padding: '10px', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '14px' }} />
                                            <input placeholder="नाम" value={line.candidate} onChange={e => handleHistoricalChange(idx, 'candidate', e.target.value)} style={{ padding: '10px', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '14px' }} />
                                            <input type="number" placeholder="वोट" value={line.votes} onChange={e => handleHistoricalChange(idx, 'votes', e.target.value)} style={{ padding: '10px', border: '1px solid #E5E7EB', borderRadius: '8px', fontSize: '14px' }} />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* 📊 CONSTITUENCY CASTE DEMOGRAPHICS & BENCHMARK CARD */}
                            <div className="card" style={{ padding: '32px', borderRadius: '24px', border: '1.5px solid rgba(255, 255, 255, 0.95)', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                                    <div>
                                        <h3 style={{ fontSize: '18px', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '10px', color: '#1E293B', margin: 0 }}>
                                            <PieChart size={22} color="var(--primary-bg, #4338CA)" />
                                            विधानसभा का जातिगत जनसांख्यिकी समीकरण (Caste Demographics)
                                        </h3>
                                        <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0 0', fontWeight: '600' }}>
                                            यहाँ आप जातिगत वोटरों की अनुमानित संख्या या प्रतिशत दर्ज कर सकते हैं, जिससे मतदाता सूची का सटीक वर्गीकरण हो सके।
                                        </p>
                                    </div>

                                    {/* Mode Toggle: संख्या (Count) vs प्रतिशत (Percent) */}
                                    <div style={{ display: 'flex', background: '#F1F5F9', padding: '4px', borderRadius: '12px', border: '1px solid #CBD5E1' }}>
                                        <button
                                            type="button"
                                            onClick={() => setCasteMode('count')}
                                            style={{
                                                padding: '6px 14px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: casteMode === 'count' ? 'white' : 'transparent',
                                                color: casteMode === 'count' ? '#0F172A' : '#64748B',
                                                fontWeight: '800',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                boxShadow: casteMode === 'count' ? '0 2px 4px rgba(0,0,0,0.08)' : 'none',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            🔢 संख्या अनुसार (Counts)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCasteMode('percent')}
                                            style={{
                                                padding: '6px 14px',
                                                borderRadius: '8px',
                                                border: 'none',
                                                background: casteMode === 'percent' ? 'white' : 'transparent',
                                                color: casteMode === 'percent' ? '#0F172A' : '#64748B',
                                                fontWeight: '800',
                                                cursor: 'pointer',
                                                fontSize: '12px',
                                                boxShadow: casteMode === 'percent' ? '0 2px 4px rgba(0,0,0,0.08)' : 'none',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            📊 प्रतिशत अनुसार (%)
                                        </button>
                                    </div>
                                </div>

                                {calibrateMsg && (
                                    <div style={{ background: '#ECFDF5', border: '1px solid #6EE7B7', color: '#065F46', padding: '10px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '800', marginBottom: '16px' }}>
                                        {calibrateMsg}
                                    </div>
                                )}

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                        {castes.map((c, idx) => (
                                            <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '10px', background: '#F8FAFC', padding: '10px 14px', borderRadius: '14px', border: '1px solid #E2E8F0', flexWrap: 'wrap' }}>
                                                {/* Caste / Community Name */}
                                                <input
                                                    value={c.name}
                                                    onChange={e => handleCasteChange(idx, 'name', e.target.value)}
                                                    placeholder="जाति / वर्ग का नाम..."
                                                    style={{ flex: '1 1 200px', padding: '8px 12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '13px', fontWeight: '700', background: 'white' }}
                                                />

                                                {/* Count Field */}
                                                <div style={{ position: 'relative', width: '130px' }}>
                                                    <input
                                                        type="number"
                                                        value={c.count !== undefined ? c.count : ''}
                                                        onChange={e => handleCasteChange(idx, 'count', e.target.value)}
                                                        placeholder="वोटर संख्या"
                                                        style={{ width: '100%', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '13px', fontWeight: '800', background: 'white', color: '#0F172A' }}
                                                    />
                                                </div>

                                                {/* Percentage Field */}
                                                <div style={{ position: 'relative', width: '90px' }}>
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        value={c.percent !== undefined ? c.percent : ''}
                                                        onChange={e => handleCasteChange(idx, 'percent', e.target.value)}
                                                        placeholder="%"
                                                        style={{ width: '100%', padding: '8px 22px 8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '13px', fontWeight: '800', background: 'white', color: '#4338CA' }}
                                                    />
                                                    <span style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', fontWeight: '800', color: '#94A3B8', fontSize: '11px' }}>%</span>
                                                </div>

                                                {/* Constitutional Category Selector */}
                                                <select
                                                    value={c.category || 'Other'}
                                                    onChange={e => handleCasteChange(idx, 'category', e.target.value)}
                                                    style={{ width: '110px', padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '12px', fontWeight: '700', background: 'white' }}
                                                >
                                                    <option value="General">सामान्य</option>
                                                    <option value="OBC">ओबीसी</option>
                                                    <option value="SC">एससी (SC)</option>
                                                    <option value="ST">एसटी (ST)</option>
                                                    <option value="Muslim">मुस्लिम</option>
                                                    <option value="Other">अन्य</option>
                                                </select>

                                                <button
                                                    type="button"
                                                    onClick={() => removeCaste(idx)}
                                                    title="हटाएं"
                                                    style={{ background: '#FEE2E2', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Action Buttons */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', paddingTop: '10px' }}>
                                        <button
                                            type="button"
                                            onClick={addCaste}
                                            style={{ padding: '8px 16px', background: '#F0F9FF', border: '1.5px solid #BAE6FD', color: '#0369A1', borderRadius: '10px', fontSize: '12px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
                                        >
                                            <Plus size={15} /> + नई जाति / वर्ग पंक्ति जोड़ें
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isCalibrating}
                                            onClick={handleCalibrateDemographics}
                                            style={{
                                                padding: '10px 20px',
                                                background: 'linear-gradient(135deg, #4338CA, #6366F1)',
                                                color: 'white',
                                                border: 'none',
                                                borderRadius: '12px',
                                                fontSize: '13px',
                                                fontWeight: '900',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                boxShadow: '0 4px 12px rgba(67, 56, 202, 0.35)'
                                            }}
                                        >
                                            {isCalibrating ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                                            ⚡ जातिगत समीकरण सुरक्षित व लागू करें
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                    <div className="card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Flag size={18} color="var(--primary-bg)" /> पार्टी चुनें
                        </h3>
                        {dbParties.length === 0 ? (
                            <div style={{ padding: '20px', textAlign: 'center', background: '#F9FAFB', borderRadius: '12px', border: '1px dashed #E5E7EB' }}>
                                <p style={{ fontSize: '12px', color: '#9CA3AF' }}>कोई पार्टी नहीं मिली।</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {dbParties.map((p) => (
                                    <div key={p.name} onClick={() => handlePartySelect(p)} style={{ padding: '12px 16px', border: settings.party === p.name ? `2px solid ${p.color}` : '1px solid #E5E7EB', borderRadius: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', background: settings.party === p.name ? `${p.color}08` : 'white', transition: 'all 0.2s' }}>
                                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden', background: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                            {p.logo ? <img src={p.logo} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <Flag size={16} color={p.color} />}
                                        </div>
                                        <span style={{ fontWeight: '700', fontSize: '14px', color: settings.party === p.name ? p.color : '#4B5563' }}>{p.name}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Palette size={18} color="var(--primary-bg)" /> थीम कलर (Theme Color)
                        </h3>
                        <p style={{ fontSize: '12px', color: '#64748B', marginBottom: '14px', fontWeight: '600', lineHeight: '1.4' }}>
                            💡 पार्टी चुनने पर उस पार्टी का निर्धारित डिफ़ॉल्ट कलर (उदा. BJP का भगवा, SP का हरा, BSP का नीला) अपने-आप एक्टिव हो जाता है। यदि प्रत्याशी चाहें तो नीचे से अपना अलग मनपसंद कस्टम रंग भी चुन सकते हैं।
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <input name="themeColor" type="color" value={settings.themeColor || '#1E3A8A'} onChange={handleChange} style={{ width: '44px', height: '44px', padding: '2px', border: '2px solid #E2E8F0', borderRadius: '8px', cursor: 'pointer' }} />
                            <div>
                                <span style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B', display: 'block' }}>कस्टम कलर चुनें</span>
                                <span style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>वर्तमान रंग: {settings.themeColor || '#1E3A8A'}</span>
                            </div>
                        </div>
                    </div>

                    {/* 📞 Candidate Dedicated Super Admin Helpline Card */}
                    {(userRole === 'CANDIDATE' || userRole === 'ADMIN' || userRole === 'SUPERADMIN' || userRole === 'ELECTION_MANAGER') && (
                        <div className="card" style={{ padding: '24px', background: 'linear-gradient(135deg, #1E3A8A 0%, #1E40AF 100%)', color: 'white', border: 'none', borderRadius: '18px', boxShadow: '0 8px 20px -4px rgba(30, 58, 138, 0.35)', marginBottom: '20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                <Shield size={18} color="#F59E0B" />
                                <h3 style={{ fontSize: '16px', fontWeight: '900', margin: 0, color: 'white' }}>
                                    प्रत्याशी विशेष हेल्पलाइन (Direct Support)
                                </h3>
                            </div>
                            <p style={{ fontSize: '12px', color: '#BFDBFE', margin: '0 0 16px', lineHeight: '1.5' }}>
                                डेटा संशोधन, नई विधानसभा ऑनबोर्डिंग या तकनीकी सहायता के लिए केंद्रीय एडमिनिस्ट्रेटर से संपर्क करें:
                            </p>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                <a
                                    href="tel:+919723338321"
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        background: 'rgba(255, 255, 255, 0.18)',
                                        padding: '10px 14px',
                                        borderRadius: '12px',
                                        color: 'white',
                                        textDecoration: 'none',
                                        fontWeight: '800',
                                        fontSize: '14px'
                                    }}
                                >
                                    📞 कॉल करें: +91 9723338321
                                </a>

                                <a
                                    href="https://wa.me/919723338321?text=%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87,%20%E0%A4%AE%E0%A5%88%E0%A4%82%20VoterAction%20%E0%A4%AA%E0%A5%8D%E0%A4%B0%E0%A4%A4%E0%A5%8D%E0%A4%AF%E0%A4%BE%E0%A4%B6%E0%A5%80%20%E0%A4%B8%E0%A4%AA%E0%A5%8B%E0%A4%B0%E0%A5%8D%E0%A4%9F%20%E0%A4%95%E0%A5%87%20%E0%A4%B2%E0%A4%BF%E0%A4%8F%20%E0%A4%B8%E0%A4%82%E0%A4%AA%E0%A4%B0%E0%A5%8D%E0%A4%9F%20%E0%A4%95%E0%A4%B0%20%E0%A4%B0%E0%A4%B9%E0%A4%BE%20%E0%A4%B9%E0%A5%82%E0%A4%81%E0%A5%A4"
                                    target="_blank"
                                    rel="noreferrer"
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        background: '#16A34A',
                                        padding: '10px 14px',
                                        borderRadius: '12px',
                                        color: 'white',
                                        textDecoration: 'none',
                                        fontWeight: '800',
                                        fontSize: '14px'
                                    }}
                                >
                                    💬 व्हाट्सएप: 9723338321
                                </a>

                                <a
                                    href="mailto:voteraction1010@gmail.com"
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '10px',
                                        background: 'rgba(255, 255, 255, 0.15)',
                                        padding: '10px 14px',
                                        borderRadius: '12px',
                                        color: 'white',
                                        textDecoration: 'none',
                                        fontWeight: '700',
                                        fontSize: '13px'
                                    }}
                                >
                                    ✉️ voteraction1010@gmail.com
                                </a>
                            </div>
                        </div>
                    )}

                    <div className="card" style={{ padding: '24px' }}>
                        <h3 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            🎯 ऐप टूर (Interactive Tour)
                        </h3>
                        <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 14px', fontWeight: '600' }}>
                            यदि आप वोटर एक्शन के सभी फीचर्स और नेविगेशन को दोबारा स्टेप-बाय-स्टेप समझना चाहते हैं, तो टूर रीस्टार्ट करें।
                        </p>
                        <button
                            type="button"
                            onClick={() => window.dispatchEvent(new Event('start-app-tour'))}
                            style={{
                                width: '100%',
                                padding: '10px 16px',
                                borderRadius: '10px',
                                background: '#EFF6FF',
                                color: '#2563EB',
                                border: '1.5px solid #BFDBFE',
                                fontWeight: '800',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px'
                            }}
                        >
                            🎯 ऐप टूर दोबारा देखें
                        </button>
                    </div>
                </div>
            </div>

                    {/* VoiceAppealManager temporarily hidden — not yet refined
                    <VoiceAppealManager
                        assemblyId={selectedAssemblyId || settings?.id || 1}
                        isSuperAdmin={userRole === 'SUPERADMIN' || userRole === 'ADMIN'}
                    />
                    */}

            <div className="fixed-action-bar" style={{ position: 'fixed', bottom: '0', left: '260px', right: '0', background: 'rgba(255, 255, 255, 0.92)', backdropFilter: 'blur(16px)', padding: '16px 40px', borderTop: '1px solid rgba(207, 214, 196, 0.7)', display: 'flex', justifyContent: 'flex-end', zIndex: 10, boxShadow: '0 -4px 20px rgba(0,0,0,0.04)' }}>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{ padding: '14px 40px', background: 'var(--primary-bg)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', opacity: saving ? 0.7 : 1 }}
                >
                    {saved ? <><Check size={20} /> {t.saved}</> : <><Save size={20} /> {t.save}</>}
                </button>
            </div>

            <style jsx>{`
                .spinner-small { width: 24px; height: 24px; border: 3px solid #E5E7EB; border-top: 3px solid var(--primary-bg); border-radius: 50%; animation: spin 1s linear infinite; }
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                @media (max-width: 900px) {
                    .settings-grid {
                        grid-template-columns: 1fr !important;
                    }
                    .fixed-action-bar {
                        left: 0 !important;
                        padding: 16px 20px !important;
                    }
                }
            `}</style>
        </div>
    );
}
