'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAssemblies, getUsers, updateAssembly, updateCandidateFeatures } from '@/app/actions/admin';
import { ArrowLeft, Save, Loader, ShieldCheck, Sliders, Lock, Sparkles } from 'lucide-react';
import { APP_FEATURES, DEFAULT_ENABLED_FEATURES } from '@/lib/features';

export default function CandidateSettingsPage() {
    const params = useParams();
    const router = useRouter();
    const rawParamId = params.id as string;

    const [assembly, setAssembly] = useState<any>(null);
    const [candidateUser, setCandidateUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Feature Toggles State
    const [enabledFeatures, setEnabledFeatures] = useState<string[]>(DEFAULT_ENABLED_FEATURES);

    // Security Settings
    const [proxyEnabled, setProxyEnabled] = useState(false);
    const [proxyHost, setProxyHost] = useState('');
    const [proxyPort, setProxyPort] = useState('');
    const [proxyUsername, setProxyUsername] = useState('');
    const [proxyPassword, setProxyPassword] = useState('');

    useEffect(() => {
        fetchData();
    }, [rawParamId]);

    async function fetchData() {
        setLoading(true);
        try {
            const [assemblyData, userData] = await Promise.all([
                getAssemblies(),
                getUsers()
            ]);

            const rawId = parseInt(rawParamId, 10);
            let foundUser = userData.find((u: any) => u.id === rawId);
            let currentAssembly: any = null;

            if (foundUser) {
                setCandidateUser(foundUser);
                if (foundUser.assemblyId) {
                    currentAssembly = assemblyData.find((a: any) => a.id === foundUser.assemblyId);
                }
            } else {
                currentAssembly = assemblyData.find((a: any) => a.id === rawId);
                if (currentAssembly) {
                    foundUser = userData.find((u: any) => u.role === 'CANDIDATE' && u.assemblyId === currentAssembly.id);
                    setCandidateUser(foundUser || null);
                }
            }

            if (currentAssembly) {
                setAssembly(currentAssembly);

                // Enabled Features
                const featuresStr = foundUser?.enabledFeatures || currentAssembly.enabledFeatures;
                if (featuresStr) {
                    try {
                        const parsed = JSON.parse(featuresStr);
                        if (Array.isArray(parsed)) {
                            setEnabledFeatures(parsed);
                        }
                    } catch {
                        setEnabledFeatures(DEFAULT_ENABLED_FEATURES);
                    }
                } else {
                    setEnabledFeatures(DEFAULT_ENABLED_FEATURES);
                }

                // Security
                setProxyEnabled(currentAssembly.proxyEnabled || false);
                setProxyHost(currentAssembly.proxyHost || '');
                setProxyPort(currentAssembly.proxyPort || '');
                setProxyUsername(currentAssembly.proxyUsername || '');
                setProxyPassword(currentAssembly.proxyPassword || '');
            } else if (foundUser) {
                setAssembly({
                    id: 0,
                    number: '-',
                    name: 'अनिर्धारित विधानसभा',
                    candidateName: foundUser.name
                });
            }
        } catch (err) {
            console.error('fetchData error:', err);
        } finally {
            setLoading(false);
        }
    }

    const toggleFeature = (featureKey: string) => {
        const feat = Object.values(APP_FEATURES).find(f => f.key === featureKey);
        if (feat?.isMandatory) return; // Cannot toggle mandatory features

        if (enabledFeatures.includes(featureKey)) {
            setEnabledFeatures(enabledFeatures.filter(k => k !== featureKey));
        } else {
            setEnabledFeatures([...enabledFeatures, featureKey]);
        }
    };

    const handleEnableAll = () => {
        setEnabledFeatures(DEFAULT_ENABLED_FEATURES);
    };

    const handleResetToBasic = () => {
        // Basic core election features only
        setEnabledFeatures(['dashboard', 'voter_management', 'booth_management', 'worker_management']);
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const featStr = JSON.stringify(enabledFeatures);
            const targetAssemblyId = assembly?.id;
            if (targetAssemblyId && targetAssemblyId > 0) {
                await updateAssembly(targetAssemblyId, {
                    enabledFeatures: featStr,
                    // Security
                    proxyEnabled,
                    proxyHost,
                    proxyPort,
                    proxyUsername,
                    proxyPassword
                } as any);
            }
            if (candidateUser?.id) {
                await updateCandidateFeatures(candidateUser.id, featStr);
            }

            alert('✅ फीचर परमिशन व सेटिंग्स सफलतापूर्वक सुरक्षित हो गई!');
            router.push('/admin/candidates');
        } catch (error: any) {
            alert('❌ Error saving settings: ' + (error?.message || error));
            console.error(error);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div style={{ height: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                    <Loader className="animate-spin" size={40} color="#3B82F6" />
                    <p style={{ marginTop: '16px', color: '#64748B', fontWeight: 600 }}>सेटिंग्स लोड हो रही हैं...</p>
                </div>
            </div>
        );
    }

    const categories = [
        { id: 'core', title: '🏛️ मुख्य चुनाव प्रबंधन (Core Features)', subtitle: 'प्रत्याशी डैशबोर्ड, मतदाता सूची, बूथ व कार्यकर्ता' },
        { id: 'campaign', title: '📢 अभियान, प्रचार व आयोग (Campaign & ECI)', subtitle: 'सोशल मीडिया, कैंपेन प्रोग्रेस, चुनाव आयोग अपडेट व खर्चे' },
        { id: 'analytics', title: '🗳️ ईवीएम सिमुलेटर व वॉर रूम (EVM & War Room)', subtitle: 'ईवीएम सिमुलेटर, सुपर एडमिन ईवीएम व लाइव वॉर रूम' },
        { id: 'fieldwork', title: '🗺️ फील्ड ऑपरेशंस व टास्क (Fieldwork & Tasks)', subtitle: 'मैप, परिवार क्लस्टर, जनसंपर्क, इवेंट्स, टास्क व जनशिकायतें' },
        { id: 'communication', title: '📞 संवाद व कॉलिंग (Communication)', subtitle: 'सीधी फोन कॉलिंग व संवाद सुविधाएं' }
    ];

    return (
        <div style={{ paddingBottom: '60px', maxWidth: '1100px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                <button
                    onClick={() => router.push('/admin/candidates')}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        color: '#64748B',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '14px'
                    }}
                >
                    <ArrowLeft size={18} /> वापस प्रत्याशी पेज पर जाएं
                </button>

                <button
                    onClick={handleSave}
                    disabled={saving}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        background: '#2563EB',
                        color: 'white',
                        border: 'none',
                        padding: '12px 24px',
                        borderRadius: '12px',
                        cursor: saving ? 'not-allowed' : 'pointer',
                        fontWeight: '800',
                        fontSize: '14px',
                        boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
                    }}
                >
                    {saving ? <Loader className="animate-spin" size={18} /> : <Save size={18} />}
                    {saving ? 'सुरक्षित हो रहा है...' : 'सेटिंग्स सेव करें'}
                </button>
            </div>

            {/* Page Title & Candidate Meta */}
            <div style={{
                background: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(12px)',
                padding: '24px',
                borderRadius: '20px',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                marginBottom: '24px',
                boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
                        <Sliders size={22} />
                    </div>
                    <div>
                        <h1 style={{ fontSize: '22px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                            ⚙️ प्रत्याशी सेटिंग्स व <span style={{ color: '#2563EB' }}>फीचर परमिशन कंट्रोल</span>
                        </h1>
                        <p style={{ color: '#64748B', fontSize: '13px', margin: 0, marginTop: '2px' }}>
                            विधानसभा: <strong>{assembly ? `${assembly.number} - ${assembly.nameHindi || assembly.name}` : '-'}</strong> | प्रत्याशी: <strong>{candidateUser?.name || assembly?.candidateName || 'अनिर्धारित'}</strong> ({assembly?.party || 'निर्दलीय'})
                        </p>
                    </div>
                </div>
            </div>

            {/* 🎛️ SECTION 1: FEATURE PERMISSION MATRIX */}
            <div style={{
                background: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(12px)',
                padding: '28px',
                borderRadius: '20px',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                marginBottom: '24px',
                boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Sparkles size={20} color="#2563EB" />
                            <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0 }}>
                                फीचर परमिशन व ऑन/ऑफ कंट्रोल (Feature Permissions)
                            </h2>
                        </div>
                        <p style={{ color: '#64748B', fontSize: '13px', margin: '4px 0 0 0' }}>
                            सुपर एडमिन द्वारा नियंत्रित: प्रत्याशी और उनकी टीम के लिए कौन से फीचर्स चालू या बंद रहेंगे।
                        </p>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            type="button"
                            onClick={handleEnableAll}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                background: '#ECFDF5',
                                border: '1px solid #A7F3D0',
                                color: '#059669',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                        >
                            ✓ सभी ऑन करें
                        </button>
                        <button
                            type="button"
                            onClick={handleResetToBasic}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                background: '#F8FAFC',
                                border: '1px solid #E2E8F0',
                                color: '#64748B',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer'
                            }}
                        >
                            केवल बेसिक ऑन
                        </button>
                    </div>
                </div>

                {/* Grouped Feature Categories */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
                    {categories.map(cat => {
                        const catFeatures = Object.values(APP_FEATURES).filter(f => f.category === cat.id);
                        if (catFeatures.length === 0) return null;

                        return (
                            <div key={cat.id}>
                                <div style={{ marginBottom: '12px', borderBottom: '1.5px solid #F1F5F9', paddingBottom: '8px' }}>
                                    <h3 style={{ fontSize: '14px', fontWeight: '900', color: '#1E293B', margin: 0 }}>
                                        {cat.title}
                                    </h3>
                                    <p style={{ fontSize: '11px', color: '#64748B', margin: '2px 0 0 0' }}>
                                        {cat.subtitle}
                                    </p>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
                                    {catFeatures.map(feat => {
                                        const isEnabled = enabledFeatures.includes(feat.key);
                                        const isSpecialSuperEvm = feat.key === 'evm_super_admin';

                                        return (
                                            <div
                                                key={feat.key}
                                                onClick={() => toggleFeature(feat.key)}
                                                style={{
                                                    padding: '14px 16px',
                                                    background: isSpecialSuperEvm
                                                        ? (isEnabled ? '#FFFBEB' : 'rgba(255, 255, 255, 0.7)')
                                                        : (isEnabled ? '#F0FDF4' : 'rgba(255, 255, 255, 0.7)'),
                                                    borderRadius: '14px',
                                                    border: isSpecialSuperEvm
                                                        ? (isEnabled ? '2px solid #F59E0B' : '1.5px dashed #CBD5E1')
                                                        : (isEnabled ? '1.5px solid #86EFAC' : '1.5px solid rgba(226, 232, 240, 0.8)'),
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s',
                                                    boxShadow: isSpecialSuperEvm && isEnabled
                                                        ? '0 4px 14px rgba(245, 158, 11, 0.15)'
                                                        : (isEnabled ? '0 2px 8px rgba(34, 197, 94, 0.08)' : 'none')
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, paddingRight: '10px' }}>
                                                    <div style={{
                                                        width: '38px',
                                                        height: '38px',
                                                        borderRadius: '10px',
                                                        background: isSpecialSuperEvm
                                                            ? (isEnabled ? '#FEF3C7' : '#F1F5F9')
                                                            : (isEnabled ? '#DCFCE7' : '#F1F5F9'),
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        fontSize: '18px',
                                                        flexShrink: 0
                                                    }}>
                                                        {feat.icon}
                                                    </div>
                                                    <div>
                                                        <div style={{
                                                            fontWeight: '800',
                                                            fontSize: '13px',
                                                            color: isSpecialSuperEvm && isEnabled
                                                                ? '#B45309'
                                                                : (isEnabled ? '#15803D' : '#334155'),
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '6px'
                                                        }}>
                                                            {feat.name}
                                                            {isSpecialSuperEvm && (
                                                                <span style={{ fontSize: '10px', background: '#FEF3C7', color: '#92400E', padding: '1px 6px', borderRadius: '6px', fontWeight: '900', border: '1px solid #FCD34D' }}>
                                                                    विशेष अधिकार
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', lineHeight: '1.3' }}>
                                                            {feat.description}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Switch Toggle */}
                                                <div
                                                    style={{
                                                        width: '44px',
                                                        height: '24px',
                                                        background: isSpecialSuperEvm
                                                            ? (isEnabled ? '#F59E0B' : '#CBD5E1')
                                                            : (isEnabled ? '#22C55E' : '#CBD5E1'),
                                                        borderRadius: '12px',
                                                        position: 'relative',
                                                        transition: 'all 0.2s',
                                                        flexShrink: 0
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            width: '18px',
                                                            height: '18px',
                                                            background: 'white',
                                                            borderRadius: '50%',
                                                            position: 'absolute',
                                                            top: '3px',
                                                            left: isEnabled ? '23px' : '3px',
                                                            transition: 'all 0.2s',
                                                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* 🔒 SECTION 3: PROXY & SECURITY SETTINGS */}
            <div style={{
                background: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(12px)',
                padding: '28px',
                borderRadius: '20px',
                border: '1.5px solid rgba(255, 255, 255, 0.9)',
                boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <div>
                        <h2 style={{ fontSize: '18px', fontWeight: '900', color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <ShieldCheck size={20} color="#6366F1" /> नेटवर्क व प्रॉक्सी सुरक्षा (Proxy Settings)
                        </h2>
                        <p style={{ color: '#64748B', fontSize: '13px', marginTop: '4px', margin: 0 }}>
                            सुरक्षित बाहरी अनुरोध व व्हाट्सएप वेबहुक रूटिंग के लिए प्रॉक्सी सर्वर कॉन्फ़िगरेशन।
                        </p>
                    </div>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '800', fontSize: '13px', color: proxyEnabled ? '#4F46E5' : '#64748B' }}>
                        <input
                            type="checkbox"
                            checked={proxyEnabled}
                            onChange={(e) => setProxyEnabled(e.target.checked)}
                            style={{ width: '18px', height: '18px', accentColor: '#4F46E5', cursor: 'pointer' }}
                        />
                        {proxyEnabled ? 'प्रॉक्सी सक्रिय' : 'प्रॉक्सी बंद'}
                    </label>
                </div>

                {proxyEnabled && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginTop: '16px', animation: 'fadeIn 0.3s ease' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Proxy Host / IP</label>
                            <input
                                type="text"
                                value={proxyHost}
                                onChange={(e) => setProxyHost(e.target.value)}
                                placeholder="उदा. 127.0.0.1"
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Port</label>
                            <input
                                type="text"
                                value={proxyPort}
                                onChange={(e) => setProxyPort(e.target.value)}
                                placeholder="8080"
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Username (Optional)</label>
                            <input
                                type="text"
                                value={proxyUsername}
                                onChange={(e) => setProxyUsername(e.target.value)}
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '12px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Password (Optional)</label>
                            <input
                                type="password"
                                value={proxyPassword}
                                onChange={(e) => setProxyPassword(e.target.value)}
                                style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1px solid #CBD5E1', fontSize: '13px' }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
