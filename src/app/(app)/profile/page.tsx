'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSession } from '@/hooks/useSafeSession';
import { User, Camera, Save, Check, Loader2, ChevronRight, Phone, Shield, ExternalLink, Bot, Key, Plus, Trash2, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { updateUserProfile, getUserProfile } from '@/app/actions/user';
import { getSystemGeminiKeys, saveSystemGeminiKeys, testGeminiKeyAction } from '@/app/actions/ai-helper';

export default function ProfilePage() {
    const { data: session, update } = useSession();
    const [name, setName] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [slogan, setSlogan] = useState('');
    const [adminUpiId, setAdminUpiId] = useState('voteraction@slc');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [userData, setUserData] = useState<any>(null);

    // AI API Keys State (for SUPERADMIN & ADMIN)
    const [aiKeys, setAiKeys] = useState<string[]>([]);
    const [newKeyInput, setNewKeyInput] = useState('');
    const [loadingAiKeys, setLoadingAiKeys] = useState(false);
    const [savingAiKeys, setSavingAiKeys] = useState(false);
    const [testingKey, setTestingKey] = useState<string | null>(null);
    const [keyTestResults, setKeyTestResults] = useState<{ [key: string]: any }>({});
    const [showBulkAiKeys, setShowBulkAiKeys] = useState(false);
    const [bulkAiKeysText, setBulkAiKeysText] = useState('');
    const [aiKeysMsg, setAiKeysMsg] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        fetchUserData();
    }, [session]);

    const fetchUserData = async () => {
        try {
            const data = await getUserProfile();
            if (data) {
                setUserData(data);
                setName(data.name || session?.user?.name || '');
                setImage(data.image || session?.user?.image || null);
                setSlogan(data.slogan || '');
                setAdminUpiId(data.adminUpiId || 'voteraction@slc');
                if (data.role === 'SUPERADMIN' || data.role === 'ADMIN' || (session?.user as any)?.role === 'SUPERADMIN' || (session?.user as any)?.role === 'ADMIN') {
                    loadAiKeys();
                }
            } else if (session?.user) {
                const sUser = session.user as any;
                setUserData(sUser);
                setName(sUser.name || '');
                setImage(sUser.image || null);
                setAdminUpiId('voteraction@slc');
                if (sUser.role === 'SUPERADMIN' || sUser.role === 'ADMIN') {
                    loadAiKeys();
                }
            }
        } catch (e) {
            console.error('Failed to fetch profile:', e);
            if (session?.user) {
                const sUser = session.user as any;
                setUserData(sUser);
                setName(sUser.name || '');
                setImage(sUser.image || null);
                if (sUser.role === 'SUPERADMIN' || sUser.role === 'ADMIN') {
                    loadAiKeys();
                }
            }
        } finally {
            setLoading(false);
        }
    };

    const loadAiKeys = async () => {
        setLoadingAiKeys(true);
        try {
            const res = await getSystemGeminiKeys();
            if (res.success && res.keys) {
                setAiKeys(res.keys);
                setBulkAiKeysText(res.keys.join('\n'));
            }
        } catch (e) {
            console.error('Failed to load AI keys:', e);
        } finally {
            setLoadingAiKeys(false);
        }
    };

    const handleAddKey = async () => {
        const k = newKeyInput.trim();
        if (!k) return;
        if (k.length < 10) {
            alert('कृपया एक मान्य API Key दर्ज करें (कम से कम 10 अक्षर)');
            return;
        }
        if (aiKeys.includes(k)) {
            alert('यह Key पहले से सक्रिय सूची में मौजूद है');
            return;
        }

        const updated = [...aiKeys, k];
        setSavingAiKeys(true);
        try {
            const res = await saveSystemGeminiKeys(updated.join('\n'));
            if (res.success) {
                setAiKeys(updated);
                setBulkAiKeysText(updated.join('\n'));
                setNewKeyInput('');
                setAiKeysMsg('✓ नई AI Key सफलतापूर्वक जोड़ी गई व सुरक्षित हुई!');
                setTimeout(() => setAiKeysMsg(''), 4000);
            } else {
                alert(res.error || 'Key सुरक्षित करने में त्रुटि हुई');
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setSavingAiKeys(false);
        }
    };

    const handleDeleteKey = async (keyToDelete: string) => {
        if (!confirm('क्या आप वाकई इस AI Key को हटाना चाहते हैं?')) return;
        const updated = aiKeys.filter(k => k !== keyToDelete);
        setSavingAiKeys(true);
        try {
            const res = await saveSystemGeminiKeys(updated.join('\n'));
            if (res.success) {
                setAiKeys(updated);
                setBulkAiKeysText(updated.join('\n'));
                const newResults = { ...keyTestResults };
                delete newResults[keyToDelete];
                setKeyTestResults(newResults);
                setAiKeysMsg('✓ AI Key सफलतापूर्वक हटा दी गई!');
                setTimeout(() => setAiKeysMsg(''), 4000);
            } else {
                alert(res.error || 'Key हटाने में त्रुटि');
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setSavingAiKeys(false);
        }
    };

    const handleTestKey = async (keyToTest: string) => {
        setTestingKey(keyToTest);
        try {
            const res = await testGeminiKeyAction(keyToTest);
            setKeyTestResults(prev => ({
                ...prev,
                [keyToTest]: res
            }));
        } catch (err: any) {
            setKeyTestResults(prev => ({
                ...prev,
                [keyToTest]: { valid: false, error: err.message }
            }));
        } finally {
            setTestingKey(null);
        }
    };

    const handleSaveBulkKeys = async () => {
        setSavingAiKeys(true);
        try {
            const res = await saveSystemGeminiKeys(bulkAiKeysText);
            if (res.success) {
                const updated = bulkAiKeysText
                    .split(/[,\n]/)
                    .map(k => k.trim())
                    .filter(k => k.length > 5);
                setAiKeys(updated);
                setShowBulkAiKeys(false);
                setAiKeysMsg(`✓ कुल ${updated.length} AI Keys सफलतापूर्वक सुरक्षित की गईं!`);
                setTimeout(() => setAiKeysMsg(''), 4000);
            } else {
                alert(res.error || 'कीज सेव करने में त्रुटि');
            }
        } catch (err: any) {
            alert('त्रुटि: ' + err.message);
        } finally {
            setSavingAiKeys(false);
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
                setImage(data.url);
            }
        } catch (err) {
            alert('फोटो अपलोड करने में त्रुटि हुई');
        } finally {
            setUploading(false);
        }
    };

    const handleSave = async () => {
        if (!name.trim()) return alert('कृपया अपना नाम दर्ज करें');

        setSaving(true);
        try {
            const res = await updateUserProfile({
                name,
                image,
                slogan,
                adminUpiId: adminUpiId.trim()
            });
            if (res.success) {
                await update({ name, image }); // Update client session
                setSaved(true);
                setTimeout(() => setSaved(false), 3000);
            } else {
                alert(res.error || 'अपडेट करने में त्रुटि हुई');
            }
        } catch (error) {
            alert('सिस्टम त्रुटि');
        } finally {
            setSaving(false);
        }
    };

    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    if (loading) {
        return (
            <div style={{
                height: '80vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '16px'
            }}>
                <Loader2 className="animate-spin" size={40} color="#2563EB" />
                <p style={{ fontWeight: 600, color: '#64748B' }}>प्रोफाइल लोड हो रही है...</p>
            </div>
        );
    }

    const roleMap: any = {
        'SUPERADMIN': 'सिस्टम एडमिन / सर्वेसर्वा',
        'ADMIN': 'सिस्टम एडमिन',
        'CANDIDATE': 'प्रत्याशी',
        'ELECTION_MANAGER': 'इलेक्शन मैनेजर',
        'WORKER': 'कार्यकर्ता / वालंटियर'
    };


    return (
        <div style={{ padding: isMobile ? '12px 8px 40px 8px' : '24px', maxWidth: '800px', margin: '0 auto' }}>
            {/* Header Area */}
            <div style={{ marginBottom: isMobile ? '20px' : '32px', textAlign: isMobile ? 'center' : 'left' }}>
                <h1 style={{ fontSize: isMobile ? '22px' : '28px', fontWeight: 900, color: '#1E293B', marginBottom: '6px' }}>
                    मेरी प्रोफाइल
                </h1>
                <p style={{ color: '#64748B', fontSize: isMobile ? '13px' : '15px' }}>अपनी व्यक्तिगत जानकारी और प्रोफाइल फोटो अपडेट करें।</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: isMobile ? '16px' : '24px' }}>
                {/* Profile Card */}
                <div style={{
                    background: 'rgba(255, 255, 255, 0.88)',
                    backdropFilter: 'blur(16px)',
                    borderRadius: isMobile ? '20px' : '24px',
                    padding: isMobile ? '20px 16px' : '32px',
                    boxShadow: '0 8px 32px -4px rgba(0, 0, 0, 0.05)',
                    border: '1.5px solid rgba(255, 255, 255, 0.95)',
                    position: 'relative',
                    overflow: 'hidden'
                }}>
                    {/* Background Decorative Element */}
                    <div style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        width: '160px',
                        height: '160px',
                        background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.05) 0%, rgba(37, 99, 235, 0) 100%)',
                        borderRadius: '0 0 0 160px',
                        zIndex: 0
                    }}></div>

                    <div style={{ position: 'relative', zIndex: 1 }}>
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            flexDirection: isMobile ? 'column' : 'row',
                            textAlign: isMobile ? 'center' : 'left',
                            gap: isMobile ? '18px' : '32px'
                        }}>
                            {/* Image Section */}
                            <div style={{ position: 'relative', margin: '0 auto' }}>
                                <div style={{
                                    width: isMobile ? '120px' : '140px',
                                    height: isMobile ? '120px' : '140px',
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    border: '4px solid white',
                                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                                    background: '#F8FAFC',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    {uploading ? (
                                        <Loader2 className="animate-spin" size={36} color="#2563EB" />
                                    ) : image ? (
                                        <img src={image} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        <User size={50} color="#CBD5E1" />
                                    )}
                                </div>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    style={{
                                        position: 'absolute',
                                        bottom: '2px',
                                        right: '2px',
                                        width: '38px',
                                        height: '38px',
                                        borderRadius: '50%',
                                        background: '#2563EB',
                                        color: 'white',
                                        border: '3px solid white',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)',
                                        transition: 'all 0.2s'
                                    }}
                                    title="फोटो बदलें"
                                >
                                    <Camera size={16} />
                                </button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    onChange={handleFileUpload}
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                />
                            </div>

                            {/* Basic Info */}
                            <div style={{ flex: 1, minWidth: 0, width: '100%' }}>
                                <div style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '5px 12px',
                                    background: '#EFF6FF',
                                    color: '#2563EB',
                                    borderRadius: '100px',
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    textTransform: 'uppercase',
                                    marginBottom: '8px'
                                }}>
                                    <Shield size={13} />
                                    {roleMap[userData?.role] || userData?.role}
                                </div>
                                <h2 style={{ fontSize: isMobile ? '20px' : '24px', fontWeight: 900, color: '#1E293B', marginBottom: '4px', wordBreak: 'break-word' }}>
                                    {userData?.name || 'User'}
                                </h2>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: isMobile ? 'center' : 'flex-start', gap: '6px', color: '#64748B', fontWeight: 600, fontSize: '13px' }}>
                                    <Phone size={15} />
                                    {userData?.mobile}
                                </div>
                            </div>
                        </div>

                        {/* Edit Form */}
                        <div style={{ marginTop: isMobile ? '24px' : '36px', borderTop: '1px solid #F1F5F9', paddingTop: isMobile ? '20px' : '28px' }}>
                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: '800', color: '#475569', marginBottom: '6px' }}>
                                    पूरा नाम
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => { setName(e.target.value); setSaved(false); }}
                                    style={{
                                        width: '100%',
                                        padding: '12px 16px',
                                        borderRadius: '12px',
                                        border: '1px solid #E2E8F0',
                                        fontSize: '15px',
                                        fontWeight: '600',
                                        outline: 'none',
                                        transition: 'all 0.2s',
                                        background: '#F8FAFC'
                                    }}
                                    onFocus={(e) => e.target.style.border = '1px solid #2563EB'}
                                    onBlur={(e) => e.target.style.border = '1px solid #E2E8F0'}
                                />
                            </div>

                            {/* Voter Slip Slogan Box - ONLY for CANDIDATE & ELECTION_MANAGER */}
                            {(userData?.role === 'CANDIDATE' || userData?.role === 'ELECTION_MANAGER') && (
                                <div style={{
                                    marginBottom: '20px',
                                    background: '#F0F9FF',
                                    border: '1.5px solid #38BDF8',
                                    borderRadius: '16px',
                                    padding: '18px 20px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '18px' }}>🚩</span>
                                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '900', color: '#0369A1', margin: 0 }}>
                                            मतदाता पर्ची का नारा (Voter Slip Slogan)
                                        </label>
                                    </div>
                                    <input
                                        type="text"
                                        value={slogan}
                                        onChange={(e) => { setSlogan(e.target.value); setSaved(false); }}
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            borderRadius: '12px',
                                            border: '1.5px solid #0284C7',
                                            fontSize: '15px',
                                            fontWeight: '800',
                                            outline: 'none',
                                            background: 'white',
                                            color: '#0C4A6E'
                                        }}
                                        placeholder="उदा. कृपया अपना बहुमूल्य वोट देकर भारी मतों से विजयी बनाएं"
                                    />
                                    <p style={{ fontSize: '12px', color: '#0284C7', marginTop: '6px', fontWeight: '600', margin: 0 }}>
                                        💡 यह नारा प्रिंट होने वाली मतदाता पर्ची के ऊपर प्रमुखता से छपेगा।
                                    </p>
                                </div>
                            )}

                            {/* Master Receiving UPI ID Box - for SUPERADMIN & ADMIN */}
                            {(userData?.role === 'SUPERADMIN' || userData?.role === 'ADMIN' || (session?.user as any)?.role === 'SUPERADMIN' || (session?.user as any)?.role === 'ADMIN') && (
                                <div style={{

                                    marginBottom: '24px',
                                    background: '#F0FDF4',
                                    border: '1.5px solid #86EFAC',
                                    borderRadius: '16px',
                                    padding: '18px 20px'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                                        <span style={{ fontSize: '18px' }}>📱</span>
                                        <label style={{ display: 'block', fontSize: '14px', fontWeight: '900', color: '#166534', margin: 0 }}>
                                            मास्टर रिसीविंग UPI ID (Master Receiving UPI ID)
                                        </label>
                                    </div>
                                    <input
                                        type="text"
                                        value={adminUpiId}
                                        onChange={(e) => { setAdminUpiId(e.target.value); setSaved(false); }}
                                        style={{
                                            width: '100%',
                                            padding: '12px 16px',
                                            borderRadius: '12px',
                                            border: '1.5px solid #4ADE80',
                                            fontSize: '16px',
                                            fontWeight: '900',
                                            outline: 'none',
                                            background: 'white',
                                            color: '#14532D',
                                            boxShadow: '0 2px 6px rgba(22, 101, 52, 0.08)'
                                        }}
                                        placeholder="voteraction@slc"
                                    />
                                    <p style={{ fontSize: '12px', color: '#15803D', marginTop: '8px', fontWeight: '600', lineHeight: '1.4' }}>
                                        💡 <strong>नोट:</strong> सभी प्रत्याशियों के स्मार्ट QR कोड और 1-क्लिक UPI पेमेंट्स इसी UPI ID पर सीधे आपके बैंक खाते में जमा होंगे।
                                    </p>
                                </div>
                            )}

                            {/* AI API KEYS MANAGEMENT BOX - for SUPERADMIN & ADMIN */}
                            {(userData?.role === 'SUPERADMIN' || userData?.role === 'ADMIN' || (session?.user as any)?.role === 'SUPERADMIN' || (session?.user as any)?.role === 'ADMIN') && (
                                <div style={{
                                    marginBottom: '28px',
                                    background: '#F8FAFC',
                                    border: '1.5px solid #CBD5E1',
                                    borderRadius: '16px',
                                    padding: isMobile ? '16px' : '22px',
                                    boxShadow: '0 4px 12px -2px rgba(0,0,0,0.05)'
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '14px', flexWrap: 'wrap' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{
                                                width: '38px',
                                                height: '38px',
                                                borderRadius: '10px',
                                                background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                                                color: 'white',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                boxShadow: '0 4px 10px rgba(37,99,235,0.25)'
                                            }}>
                                                <Bot size={20} />
                                            </div>
                                            <div>
                                                <h3 style={{ fontSize: '15px', fontWeight: 900, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    गूगल जेमिनी AI API Keys प्रबंधन
                                                    <span style={{
                                                        fontSize: '11px',
                                                        fontWeight: 800,
                                                        padding: '2px 8px',
                                                        borderRadius: '20px',
                                                        background: aiKeys.length > 0 ? '#DCFCE7' : '#FEE2E2',
                                                        color: aiKeys.length > 0 ? '#166534' : '#991B1B',
                                                        border: `1px solid ${aiKeys.length > 0 ? '#86EFAC' : '#FCA5A5'}`
                                                    }}>
                                                        {aiKeys.length} Keys सक्रिय
                                                    </span>
                                                </h3>
                                                <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0', fontWeight: 600 }}>
                                                    वोटर विश्लेषण व AI हेल्पर हेतु ऑटो-रोटेशन व लोड-बैलेंसिंग के साथ
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setShowBulkAiKeys(!showBulkAiKeys)}
                                            style={{
                                                padding: '6px 12px',
                                                borderRadius: '8px',
                                                border: '1px solid #CBD5E1',
                                                background: 'white',
                                                fontSize: '11px',
                                                fontWeight: 800,
                                                color: '#475569',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px'
                                            }}
                                        >
                                            {showBulkAiKeys ? 'सूची देखें' : '📋 बल्क एडिट (सभी Keys)'}
                                        </button>
                                    </div>

                                    {/* Feedback Alert Message */}
                                    {aiKeysMsg && (
                                        <div style={{
                                            padding: '10px 14px',
                                            borderRadius: '10px',
                                            background: '#ECFDF5',
                                            border: '1px solid #A7F3D0',
                                            color: '#065F46',
                                            fontSize: '12px',
                                            fontWeight: 800,
                                            marginBottom: '14px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }}>
                                            <CheckCircle2 size={16} color="#059669" />
                                            {aiKeysMsg}
                                        </div>
                                    )}

                                    {/* Bulk Textarea View */}
                                    {showBulkAiKeys ? (
                                        <div style={{ marginBottom: '14px' }}>
                                            <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#334155', marginBottom: '6px' }}>
                                                सभी AI Keys (प्रत्येक लाइन में एक Key लिखें):
                                            </label>
                                            <textarea
                                                value={bulkAiKeysText}
                                                onChange={(e) => setBulkAiKeysText(e.target.value)}
                                                rows={6}
                                                placeholder="AIzaSy...&#10;AIzaSy..."
                                                style={{
                                                    width: '100%',
                                                    padding: '12px 14px',
                                                    borderRadius: '12px',
                                                    border: '1.5px solid #CBD5E1',
                                                    fontSize: '12px',
                                                    fontFamily: 'monospace',
                                                    fontWeight: '600',
                                                    outline: 'none',
                                                    background: 'white',
                                                    marginBottom: '10px'
                                                }}
                                            />
                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                                <button
                                                    type="button"
                                                    onClick={() => setShowBulkAiKeys(false)}
                                                    style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', background: 'white', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}
                                                >
                                                    रद्द करें
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleSaveBulkKeys}
                                                    disabled={savingAiKeys}
                                                    style={{
                                                        padding: '8px 18px',
                                                        borderRadius: '8px',
                                                        border: 'none',
                                                        background: '#2563EB',
                                                        color: 'white',
                                                        fontSize: '12px',
                                                        fontWeight: 800,
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '6px'
                                                    }}
                                                >
                                                    {savingAiKeys ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                                    सभी Keys सुरक्षित करें
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Add New Key Input Row */}
                                            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                                                <input
                                                    type="text"
                                                    value={newKeyInput}
                                                    onChange={(e) => setNewKeyInput(e.target.value)}
                                                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddKey(); } }}
                                                    placeholder="नई Gemini API Key यहाँ पेस्ट करें (AIzaSy...)"
                                                    style={{
                                                        flex: '1 1 260px',
                                                        padding: '10px 14px',
                                                        borderRadius: '10px',
                                                        border: '1.5px solid #93C5FD',
                                                        fontSize: '13px',
                                                        fontWeight: '600',
                                                        fontFamily: 'monospace',
                                                        outline: 'none',
                                                        background: 'white'
                                                    }}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={handleAddKey}
                                                    disabled={savingAiKeys || !newKeyInput.trim()}
                                                    style={{
                                                        padding: '10px 18px',
                                                        borderRadius: '10px',
                                                        border: 'none',
                                                        background: '#2563EB',
                                                        color: 'white',
                                                        fontSize: '13px',
                                                        fontWeight: 800,
                                                        cursor: savingAiKeys || !newKeyInput.trim() ? 'not-allowed' : 'pointer',
                                                        opacity: savingAiKeys || !newKeyInput.trim() ? 0.6 : 1,
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '6px',
                                                        whiteSpace: 'nowrap'
                                                    }}
                                                >
                                                    {savingAiKeys ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
                                                    + Key जोड़ें
                                                </button>
                                            </div>

                                            {/* Keys List */}
                                            {loadingAiKeys ? (
                                                <div style={{ textAlign: 'center', padding: '20px', color: '#64748B', fontSize: '13px' }}>
                                                    <Loader2 size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
                                                    API Keys लोड हो रही हैं...
                                                </div>
                                            ) : aiKeys.length === 0 ? (
                                                <div style={{
                                                    padding: '16px',
                                                    borderRadius: '12px',
                                                    background: '#FEF2F2',
                                                    border: '1px dashed #FCA5A5',
                                                    textAlign: 'center',
                                                    color: '#991B1B'
                                                }}>
                                                    <p style={{ fontSize: '13px', fontWeight: 800, margin: '0 0 4px' }}>
                                                        ⚠️ कोई भी AI API Key सक्रिय नहीं है!
                                                    </p>
                                                    <p style={{ fontSize: '12px', color: '#B91C1C', margin: 0, fontWeight: 600 }}>
                                                        AI हेल्पर और स्मार्ट वोटर विश्लेषण के लिए ऊपर दिए गए बॉक्स में अपनी Google Gemini API Key जोड़ें।
                                                    </p>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                    {aiKeys.map((k, idx) => {
                                                        const test = keyTestResults[k];
                                                        return (
                                                            <div
                                                                key={idx}
                                                                style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'space-between',
                                                                    padding: '10px 14px',
                                                                    background: 'white',
                                                                    borderRadius: '12px',
                                                                    border: '1px solid #E2E8F0',
                                                                    gap: '10px',
                                                                    flexWrap: 'wrap'
                                                                }}
                                                            >
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '200px' }}>
                                                                    <span style={{
                                                                        fontSize: '11px',
                                                                        fontWeight: 800,
                                                                        color: '#64748B',
                                                                        background: '#F1F5F9',
                                                                        padding: '2px 6px',
                                                                        borderRadius: '6px'
                                                                    }}>
                                                                        #{idx + 1}
                                                                    </span>
                                                                    <span style={{
                                                                        fontSize: '13px',
                                                                        fontFamily: 'monospace',
                                                                        fontWeight: 700,
                                                                        color: '#1E293B'
                                                                    }}>
                                                                        {k.length > 16 ? `${k.substring(0, 10)}••••••••${k.substring(k.length - 6)}` : k}
                                                                    </span>
                                                                    {test && (
                                                                        <span style={{
                                                                            fontSize: '11px',
                                                                            fontWeight: 800,
                                                                            padding: '2px 8px',
                                                                            borderRadius: '20px',
                                                                            background: test.valid ? '#ECFDF5' : '#FEF2F2',
                                                                            color: test.valid ? '#059669' : '#DC2626',
                                                                            border: `1px solid ${test.valid ? '#A7F3D0' : '#FECACA'}`
                                                                        }}>
                                                                            {test.valid ? `✓ सक्रिय (${test.model || 'Gemini'})` : `✗ ${test.error || 'अमान्य'}`}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleTestKey(k)}
                                                                        disabled={testingKey === k}
                                                                        style={{
                                                                            padding: '6px 12px',
                                                                            borderRadius: '8px',
                                                                            border: '1px solid #CBD5E1',
                                                                            background: '#F8FAFC',
                                                                            fontSize: '11px',
                                                                            fontWeight: 800,
                                                                            color: '#1E293B',
                                                                            cursor: 'pointer',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            gap: '4px'
                                                                        }}
                                                                    >
                                                                        {testingKey === k ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                                                                        टेस्ट करें
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDeleteKey(k)}
                                                                        style={{
                                                                            padding: '6px 10px',
                                                                            borderRadius: '8px',
                                                                            border: '1px solid #FEE2E2',
                                                                            background: '#FEF2F2',
                                                                            color: '#DC2626',
                                                                            fontSize: '11px',
                                                                            fontWeight: 800,
                                                                            cursor: 'pointer',
                                                                            display: 'flex',
                                                                            alignItems: 'center',
                                                                            gap: '4px'
                                                                        }}
                                                                    >
                                                                        <Trash2 size={12} />
                                                                        हटाएं
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </>
                                    )}

                                    <p style={{ fontSize: '11px', color: '#64748B', marginTop: '12px', marginBottom: 0, fontWeight: 600 }}>
                                        💡 <strong>टिप:</strong> आप Google AI Studio (<code>aistudio.google.com</code>) से फ्री Gemini API Keys बनाकर यहाँ जोड़ सकते हैं। वोटर एक्शन सभी कीज को ऑटोमैटिक लोड-बैलेंस करता है।
                                    </p>
                                </div>
                            )}

                            <button
                                onClick={handleSave}
                                disabled={saving}
                                style={{
                                    width: '100%',
                                    padding: '14px',
                                    borderRadius: '12px',
                                    background: saved ? '#10B981' : '#2563EB',
                                    color: 'white',
                                    border: 'none',
                                    fontSize: '15px',
                                    fontWeight: '800',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px',
                                    boxShadow: saved ? '0 10px 20px rgba(16, 185, 129, 0.2)' : '0 10px 20px rgba(37, 99, 235, 0.2)',
                                    transition: 'all 0.3s'
                                }}
                            >
                                {saving ? (
                                    <Loader2 className="animate-spin" size={18} />
                                ) : saved ? (
                                    <>
                                        <Check size={18} /> अपडेट हो गया!
                                    </>
                                ) : (
                                    <>
                                        <Save size={18} /> सुरक्षित करें
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Additional Info Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: isMobile ? '12px' : '20px' }}>
                    <div style={{ background: '#F8FAFC', borderRadius: '18px', padding: '16px', border: '1px solid #F1F5F9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                            <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563EB' }}>
                                <Shield size={16} />
                            </div>
                            <span style={{ fontWeight: 800, fontSize: '13px', color: '#1E293B' }}>पहुँच स्तर</span>
                        </div>
                        <p style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, margin: 0 }}>आपकी वर्तमान भूमिका: <span style={{ color: '#2563EB' }}>{roleMap[userData?.role] || userData?.role}</span></p>
                    </div>

                    <div style={{ background: '#F8FAFC', borderRadius: '18px', padding: '16px', border: '1px solid #F1F5F9' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                            <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B' }}>
                                <ExternalLink size={16} />
                            </div>
                            <span style={{ fontWeight: 800, fontSize: '13px', color: '#1E293B' }}>अन्य जानकारी</span>
                        </div>
                        <p style={{ fontSize: '12px', color: '#64748B', fontWeight: 600, margin: 0 }}>यूजर आईडी: <span style={{ color: '#2563EB' }}>#{userData?.id}</span></p>
                    </div>
                </div>
            </div>

            <style jsx>{`
                .spinner {
                    width: 40px;
                    height: 40px;
                    border: 4px solid #f3f3f3;
                    border-top: 4px solid #2563EB;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                @keyframes animate-spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }
                .animate-spin {
                    animation: animate-spin 1s linear infinite;
                }
            `}</style>
        </div>
    );
}
