'use client';

import React, { useState } from 'react';
import { 
    X, 
    Check, 
    Phone, 
    MessageSquare, 
    Info, 
    Crown, 
    Users,
    Flame,
    ShieldCheck
} from 'lucide-react';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';

interface DemoPricingModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function DemoPricingModal({ isOpen, onClose }: DemoPricingModalProps) {
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

    if (!isOpen) return null;

    const contactPhone = ADMIN_CONTACT_PHONE || '9723338321';

    const getWhatsAppUrl = (planName: string) => {
        const text = encodeURIComponent(
            billingCycle === 'monthly'
                ? `नमस्ते, मैंने VoterAction डेमो में "${planName}" मासिक प्लान देखा है और अपनी विधानसभा के लिए बात करना चाहता हूँ।`
                : `नमस्ते, मुझे अपनी विधानसभा के लिए "${planName}" के वार्षिक/चुनाव तक के पैकेज की प्राइस जाननी है।`
        );
        return `https://wa.me/91${contactPhone}?text=${text}`;
    };

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            backgroundColor: 'rgba(15, 23, 42, 0.78)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        }}>
            <div style={{
                backgroundColor: '#F7F5F0',
                borderRadius: '32px',
                maxWidth: '1080px',
                width: '100%',
                maxHeight: '92vh',
                overflowY: 'auto',
                boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                border: '2px solid rgba(207, 214, 196, 0.8)'
            }}>
                {/* Close Button */}
                <button
                    onClick={onClose}
                    aria-label="Close"
                    style={{
                        position: 'absolute',
                        top: '18px',
                        right: '18px',
                        background: '#EDF0EC',
                        border: '1.5px solid rgba(207, 214, 196, 0.6)',
                        borderRadius: '50%',
                        width: '38px',
                        height: '38px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#657166',
                        zIndex: 10,
                        transition: 'all 0.2s',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                    }}
                >
                    <X size={20} />
                </button>

                {/* Minimalist Header */}
                <div style={{
                    padding: '28px 24px 18px',
                    textAlign: 'center',
                    background: '#F7F5F0',
                    borderBottom: '1px solid rgba(207, 214, 196, 0.6)'
                }}>
                    {/* Billing Cycle Toggle */}
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        background: '#EDF0EC',
                        padding: '5px',
                        borderRadius: '999px',
                        border: '1.5px solid rgba(207, 214, 196, 0.65)',
                        boxShadow: 'inset 4px 5px 9px rgba(101, 113, 102, 0.2), inset -4px -4px 8px #FFFFFF'
                    }}>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('monthly')}
                            style={{
                                padding: '9px 24px',
                                borderRadius: '999px',
                                border: billingCycle === 'monthly' ? '1.5px solid rgba(255, 255, 255, 0.85)' : 'none',
                                borderBottom: billingCycle === 'monthly' ? '3.5px solid #BAC4B2' : 'none',
                                background: billingCycle === 'monthly' ? 'linear-gradient(145deg, #FFFFFF 0%, #F5F3ED 100%)' : 'transparent',
                                color: billingCycle === 'monthly' ? '#1E2B20' : '#657166',
                                fontWeight: 900,
                                fontSize: '13px',
                                cursor: 'pointer',
                                boxShadow: billingCycle === 'monthly' ? '0 8px 16px -2px rgba(45, 55, 45, 0.18), inset 0 1.5px 2px #fff' : 'none',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            मासिक प्लान (Monthly)
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('annual')}
                            style={{
                                padding: '9px 24px',
                                borderRadius: '999px',
                                border: billingCycle === 'annual' ? '1.5px solid rgba(255, 255, 255, 0.85)' : 'none',
                                borderBottom: billingCycle === 'annual' ? '3.5px solid #D89885' : 'none',
                                background: billingCycle === 'annual' ? 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)' : 'transparent',
                                color: billingCycle === 'annual' ? '#5D2919' : '#657166',
                                fontWeight: 900,
                                fontSize: '13px',
                                cursor: 'pointer',
                                boxShadow: billingCycle === 'annual' ? '0 8px 16px -2px rgba(110, 45, 25, 0.28), inset 0 1.5px 2px #fff' : 'none',
                                transition: 'all 0.2s',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            वार्षिक / पूरे चुनाव तक (Custom)
                        </button>
                    </div>
                </div>

                {/* 3 Pricing Cards Grid */}
                <div style={{
                    padding: '24px 20px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                    gap: '20px',
                    alignItems: 'stretch'
                }}>
                    {/* ======================================================== */}
                    {/* PLAN 1: BASIC PLAN (बेसिक प्लान) */}
                    {/* ======================================================== */}
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '32px',
                        padding: '28px 22px 24px',
                        border: '2px solid rgba(255, 255, 255, 0.95)',
                        boxShadow: '0 20px 40px -10px rgba(45, 55, 45, 0.14), inset 0 2px 2px #FFFFFF, inset 0 -3px 5px rgba(207, 214, 196, 0.3)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative'
                    }}>
                        <div>
                            {/* Header Badge */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <span style={{
                                    fontSize: '11.5px',
                                    fontWeight: 900,
                                    padding: '4px 12px',
                                    borderRadius: '999px',
                                    background: 'linear-gradient(145deg, #DCFCE7 0%, #BBF7D0 100%)',
                                    color: '#166534',
                                    border: '1.5px solid rgba(255, 255, 255, 0.85)',
                                    borderBottom: '2.5px solid #86EFAC',
                                    boxShadow: '0 4px 10px rgba(22, 101, 52, 0.12), inset 0 1px 1px #fff'
                                }}>
                                    🔵 बेसिक प्लान
                                </span>
                            </div>

                            <h3 style={{ fontSize: '22px', fontWeight: 950, color: '#1E2B20', margin: '0 0 5px 0', letterSpacing: '-0.3px' }}>
                                बेसिक प्लान (Basic)
                            </h3>
                            <p style={{ fontSize: '12.5px', color: '#657166', margin: '0 0 14px 0', lineHeight: 1.4, fontWeight: 600 }}>
                                मतदाता सूची, बूथ प्रबंधन व डिजिटल पर्ची
                            </p>

                            {/* Minimalist Price Display */}
                            <div style={{ marginBottom: '14px', paddingBottom: '12px', borderBottom: '1.5px solid #F1F5F9' }}>
                                {billingCycle === 'monthly' ? (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                        <span style={{ fontSize: '17px', fontWeight: 800, color: '#94A3B8', textDecoration: 'line-through' }}>
                                            ₹8,000
                                        </span>
                                        <span style={{ fontSize: '34px', fontWeight: 950, color: '#1E2B20', letterSpacing: '-1px' }}>
                                            ₹5,000
                                        </span>
                                        <span style={{ fontSize: '13px', color: '#657166', fontWeight: 800 }}>
                                            / माह
                                        </span>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ fontSize: '24px', fontWeight: 950, color: '#1E2B20', letterSpacing: '-0.3px' }}>
                                            कस्टम कोटेशन
                                        </div>
                                        <div style={{ fontSize: '11.5px', color: '#657166', fontWeight: 700, marginTop: '2px' }}>
                                            विधानसभा व चुनाव अवधि अनुसार विशेष दर
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Essential Inset Capsule */}
                            <div style={{
                                background: '#EDF0EC',
                                borderRadius: '14px',
                                padding: '9px 12px',
                                border: '1.5px solid rgba(207, 214, 196, 0.55)',
                                boxShadow: 'inset 3px 4px 7px rgba(101, 113, 102, 0.15), inset -3px -3px 6px #FFFFFF',
                                marginBottom: '14px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '5px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                color: '#1E2B20'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                                    <Users size={14} color="#166534" />
                                    <span>कार्यकर्ता सीमा: <strong>अधिकतम 10 मुख्य कार्यकर्ता</strong></span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#166534' }}>
                                    <span>🔑 अनुमत पद: <strong>केवल बूथ मैनेजर</strong></span>
                                </div>
                            </div>

                            {/* Minimalist Feature List */}
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {[
                                    'डिजिटल वोटर पर्ची (PDF व WhatsApp शेयरिंग)',
                                    'मेरे मतदाता (सूची, त्वरित खोज व फिल्टर)',
                                    'बूथ प्रबंधन व वोटर संख्या विश्लेषण',
                                    'गांव व वार्ड वार मतदाता विश्लेषण',
                                    'चुनाव आयोग (ECI) आवश्यक नियम व अपडेट्स'
                                ].map((text, idx) => (
                                    <li key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        fontSize: '12px',
                                        color: '#2D372E',
                                        fontWeight: 700
                                    }}>
                                        <div style={{
                                            background: '#DCFCE7',
                                            color: '#166534',
                                            borderRadius: '50%',
                                            width: '16px',
                                            height: '16px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0
                                        }}>
                                            <Check size={10} strokeWidth={3} />
                                        </div>
                                        <span>{text}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Button (White Clay) */}
                        <a
                            href={getWhatsAppUrl('बेसिक प्लान')}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F5EE 100%)',
                                color: '#2D372E',
                                border: '1.5px solid rgba(207, 214, 196, 0.9)',
                                borderBottom: '4.5px solid #BAC4B2',
                                padding: '12px 18px',
                                borderRadius: '18px',
                                fontSize: '13px',
                                fontWeight: 950,
                                textDecoration: 'none',
                                textAlign: 'center',
                                boxShadow: '0 10px 20px -3px rgba(45, 55, 45, 0.16), inset 0 2px 2px #FFFFFF'
                            }}
                        >
                            <MessageSquare size={15} color="#166534" />
                            <span>{billingCycle === 'monthly' ? 'बेसिक प्लान चुनें' : 'ईयरली प्राइस के लिए संपर्क करें'}</span>
                        </a>
                    </div>

                    {/* ======================================================== */}
                    {/* PLAN 2: ELECTION PLAN (इलेक्शन प्लान - ⭐ सबसे लोकप्रिय) */}
                    {/* ======================================================== */}
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '32px',
                        padding: '28px 22px 24px',
                        border: '2px solid rgba(243, 195, 178, 0.85)',
                        boxShadow: '0 20px 40px -10px rgba(110, 45, 25, 0.18), inset 0 2px 2px #FFFFFF, inset 0 -3px 5px rgba(243, 195, 178, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative'
                    }}>
                        <div>
                            {/* Header Badge */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <span style={{
                                    fontSize: '11.5px',
                                    fontWeight: 950,
                                    padding: '4px 12px',
                                    borderRadius: '999px',
                                    background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                                    color: '#5D2919',
                                    border: '1.5px solid rgba(255, 255, 255, 0.85)',
                                    borderBottom: '2.5px solid #D89885',
                                    boxShadow: '0 4px 10px rgba(110, 45, 25, 0.18), inset 0 1px 1px #fff'
                                }}>
                                    ⭐ सबसे लोकप्रिय • इलेक्शन प्लान
                                </span>
                            </div>

                            <h3 style={{ fontSize: '22px', fontWeight: 950, color: '#9A3412', margin: '0 0 5px 0', letterSpacing: '-0.3px' }}>
                                🚩 इलेक्शन प्लान (Election)
                            </h3>
                            <p style={{ fontSize: '12.5px', color: '#657166', margin: '0 0 14px 0', lineHeight: 1.4, fontWeight: 600 }}>
                                जनसंपर्क, पदयात्रा, टास्क व संपूर्ण प्रचार हिसाब
                            </p>

                            {/* Minimalist Price Display */}
                            <div style={{ marginBottom: '14px', paddingBottom: '12px', borderBottom: '1.5px solid #FDF2E9' }}>
                                {billingCycle === 'monthly' ? (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                        <span style={{ fontSize: '17px', fontWeight: 800, color: '#94A3B8', textDecoration: 'line-through' }}>
                                            ₹15,000
                                        </span>
                                        <span style={{ fontSize: '34px', fontWeight: 950, color: '#C2410C', letterSpacing: '-1px' }}>
                                            ₹10,000
                                        </span>
                                        <span style={{ fontSize: '13px', color: '#657166', fontWeight: 800 }}>
                                            / माह
                                        </span>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ fontSize: '24px', fontWeight: 950, color: '#C2410C', letterSpacing: '-0.3px' }}>
                                            कस्टम कोटेशन
                                        </div>
                                        <div style={{ fontSize: '11.5px', color: '#657166', fontWeight: 700, marginTop: '2px' }}>
                                            विधानसभा व चुनाव अवधि अनुसार विशेष दर
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Essential Inset Capsule */}
                            <div style={{
                                background: '#EDF0EC',
                                borderRadius: '14px',
                                padding: '9px 12px',
                                border: '1.5px solid rgba(207, 214, 196, 0.55)',
                                boxShadow: 'inset 3px 4px 7px rgba(101, 113, 102, 0.15), inset -3px -3px 6px #FFFFFF',
                                marginBottom: '14px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '5px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                color: '#1E2B20'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                                    <Users size={14} color="#C2410C" />
                                    <span>कार्यकर्ता सीमा: <strong>100 कार्यकर्ता</strong></span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#9A3412' }}>
                                    <span>🔑 अनुमत पद: <strong>बूथ, इलेक्शन व ट्रांसपोर्ट मैनेजर</strong></span>
                                </div>
                            </div>

                            {/* Minimalist Feature List */}
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {[
                                    'बेसिक प्लान के सभी फीचर्स शामिल',
                                    'जनसंपर्क व प्रचार यात्रा (पदयात्रा रूट ट्रैकिंग)',
                                    'इवेंट्स, सभाएं व बैठकों का कैलेंडर',
                                    'कार्य प्रबंधन (Tasks) व कार्यकर्ता निगरानी',
                                    'चुनावी खर्च डायरी (ECI दैनिक हिसाब)',
                                    'कैंपेन प्रोग्रेस रिपोर्ट (तैयारी पाई चार्ट)'
                                ].map((text, idx) => (
                                    <li key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        fontSize: '12px',
                                        color: '#2D372E',
                                        fontWeight: 700
                                    }}>
                                        <div style={{
                                            background: '#FFEDD5',
                                            color: '#C2410C',
                                            borderRadius: '50%',
                                            width: '16px',
                                            height: '16px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0
                                        }}>
                                            <Check size={10} strokeWidth={3} />
                                        </div>
                                        <span>{text}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Button (Terracotta) */}
                        <a
                            href={getWhatsAppUrl('इलेक्शन प्लान')}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: 'linear-gradient(145deg, #FDE8D3 0%, #F3C3B2 100%)',
                                color: '#5D2919',
                                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                                borderBottom: '4.5px solid #D89885',
                                padding: '12px 18px',
                                borderRadius: '18px',
                                fontSize: '13px',
                                fontWeight: 950,
                                textDecoration: 'none',
                                textAlign: 'center',
                                boxShadow: '0 12px 24px -3px rgba(110, 45, 25, 0.3), inset 0 2px 2px #FFFFFF'
                            }}
                        >
                            <MessageSquare size={15} />
                            <span>{billingCycle === 'monthly' ? 'इलेक्शन प्लान चुनें' : 'ईयरली प्राइस के लिए संपर्क करें'}</span>
                        </a>
                    </div>

                    {/* ======================================================== */}
                    {/* PLAN 3: PRO PLAN (इलेक्शन मैनेजमेंट प्रो) */}
                    {/* ======================================================== */}
                    <div style={{
                        background: '#FFFFFF',
                        borderRadius: '32px',
                        padding: '28px 22px 24px',
                        border: '2px solid rgba(168, 216, 226, 0.85)',
                        boxShadow: '0 20px 40px -10px rgba(20, 75, 90, 0.18), inset 0 2px 2px #FFFFFF, inset 0 -3px 5px rgba(168, 216, 226, 0.35)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative'
                    }}>
                        <div>
                            {/* Header Badge */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <span style={{
                                    fontSize: '11.5px',
                                    fontWeight: 950,
                                    padding: '4px 12px',
                                    borderRadius: '999px',
                                    background: 'linear-gradient(145deg, #A8D8E2 0%, #76B4C4 100%)',
                                    color: '#0E333C',
                                    border: '1.5px solid rgba(255, 255, 255, 0.85)',
                                    borderBottom: '2.5px solid #4D8F9E',
                                    boxShadow: '0 4px 10px rgba(20, 75, 90, 0.18), inset 0 1px 1px #fff'
                                }}>
                                    👑 इलेक्शन मैनेजमेंट प्रो
                                </span>
                            </div>

                            <h3 style={{ fontSize: '22px', fontWeight: 950, color: '#0E333C', margin: '0 0 5px 0', letterSpacing: '-0.3px' }}>
                                ⚡ इलेक्शन मैनेजमेंट प्रो (Pro)
                            </h3>
                            <p style={{ fontSize: '12.5px', color: '#657166', margin: '0 0 14px 0', lineHeight: 1.4, fontWeight: 600 }}>
                                मतदान दिवस लाइव वॉर रूम, फ्लीट व संपूर्ण कमान
                            </p>

                            {/* Minimalist Price Display */}
                            <div style={{ marginBottom: '14px', paddingBottom: '12px', borderBottom: '1.5px solid #E0F2FE' }}>
                                {billingCycle === 'monthly' ? (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                        <span style={{ fontSize: '17px', fontWeight: 800, color: '#94A3B8', textDecoration: 'line-through' }}>
                                            ₹22,000
                                        </span>
                                        <span style={{ fontSize: '34px', fontWeight: 950, color: '#0E333C', letterSpacing: '-1px' }}>
                                            ₹15,000
                                        </span>
                                        <span style={{ fontSize: '13px', color: '#657166', fontWeight: 800 }}>
                                            / माह
                                        </span>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ fontSize: '24px', fontWeight: 950, color: '#0E333C', letterSpacing: '-0.3px' }}>
                                            कस्टम कोटेशन
                                        </div>
                                        <div style={{ fontSize: '11.5px', color: '#657166', fontWeight: 700, marginTop: '2px' }}>
                                            विधानसभा व चुनाव अवधि अनुसार विशेष दर
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Essential Inset Capsule */}
                            <div style={{
                                background: '#EDF0EC',
                                borderRadius: '14px',
                                padding: '9px 12px',
                                border: '1.5px solid rgba(207, 214, 196, 0.55)',
                                boxShadow: 'inset 3px 4px 7px rgba(101, 113, 102, 0.15), inset -3px -3px 6px #FFFFFF',
                                marginBottom: '14px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '5px',
                                fontSize: '11.5px',
                                fontWeight: 800,
                                color: '#1E2B20'
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                                    <Users size={14} color="#0E333C" />
                                    <span>कार्यकर्ता सीमा: <strong>असीमित (Unlimited)</strong></span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', color: '#0E333C' }}>
                                    <span>🔑 अनुमत पद: <strong>सभी 7 पद (पन्ना प्रमुख, बूथ आदि)</strong></span>
                                </div>
                            </div>

                            {/* Minimalist Feature List */}
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 20px 0', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {[
                                    'इलेक्शन प्लान के सभी फीचर्स शामिल',
                                    'मतदान वॉर रूम - LIVE (लाइव टर्नआउट ट्रैकिंग)',
                                    'ट्रांसपोर्ट फ्लीट व वाहन/ड्राइवर मैनेजमेंट',
                                    'जनमत सर्वे (पब्लिक व कार्यकर्ता ओपिनियन पोल)',
                                    'डिजिटल ईवीएम व वीवीपैट सिमुलेटर',
                                    'मतदाता व बूथ सैटेलाइट मैप (GIS)',
                                    '24/7 प्राथमिकता वीआईपी टेक्निकल सहायता'
                                ].map((text, idx) => (
                                    <li key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        fontSize: '12px',
                                        color: '#2D372E',
                                        fontWeight: 700
                                    }}>
                                        <div style={{
                                            background: '#E0F2FE',
                                            color: '#0369A1',
                                            borderRadius: '50%',
                                            width: '16px',
                                            height: '16px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0
                                        }}>
                                            <Check size={10} strokeWidth={3} />
                                        </div>
                                        <span>{text}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Button (Ocean Teal) */}
                        <a
                            href={getWhatsAppUrl('इलेक्शन मैनेजमेंट प्रो')}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: 'linear-gradient(145deg, #A8D8E2 0%, #76B4C4 100%)',
                                color: '#0E333C',
                                border: '1.5px solid rgba(255, 255, 255, 0.8)',
                                borderBottom: '4.5px solid #4D8F9E',
                                padding: '12px 18px',
                                borderRadius: '18px',
                                fontSize: '13px',
                                fontWeight: 950,
                                textDecoration: 'none',
                                textAlign: 'center',
                                boxShadow: '0 12px 24px -3px rgba(20, 75, 90, 0.3), inset 0 2px 2px #FFFFFF'
                            }}
                        >
                            <MessageSquare size={15} />
                            <span>{billingCycle === 'monthly' ? 'प्रो प्लान चुनें' : 'ईयरली प्राइस के लिए संपर्क करें'}</span>
                        </a>
                    </div>
                </div>

                {/* Direct Contact Footer Notice */}
                <div style={{
                    padding: '18px 28px 24px',
                    background: '#EDF0EC',
                    borderTop: '1px solid rgba(207, 214, 196, 0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px',
                    borderBottomLeftRadius: '30px',
                    borderBottomRightRadius: '30px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            background: '#DAEBE3',
                            color: '#166534',
                            borderRadius: '50%',
                            width: '36px',
                            height: '36px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                        }}>
                            <Info size={18} />
                        </div>
                        <div>
                            <div style={{ fontSize: '13px', fontWeight: 900, color: '#1E2B20' }}>
                                किसी भी सवाल या डेमो कस्टमाइजेशन के लिए
                            </div>
                            <div style={{ fontSize: '12px', color: '#657166', fontWeight: 600 }}>
                                सीधे एडमिन से कॉल या व्हाट्सएप पर 24/7 संपर्क करें
                            </div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <a
                            href={`tel:+91${contactPhone}`}
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: '#FFFFFF',
                                color: '#1E2B20',
                                border: '1.5px solid rgba(207, 214, 196, 0.8)',
                                borderBottom: '3px solid #BAC4B2',
                                padding: '9px 16px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: 800,
                                textDecoration: 'none'
                            }}
                        >
                            <Phone size={14} color="#166534" />
                            <span>+91 {contactPhone}</span>
                        </a>

                        <a
                            href={`https://wa.me/91${contactPhone}?text=${encodeURIComponent('नमस्ते, मुझे VoterAction के प्लान व कस्टमाइजेशन के बारे में जानकारी चाहिए।')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: '#25D366',
                                color: '#FFFFFF',
                                border: 'none',
                                borderBottom: '3px solid #1E9E4B',
                                padding: '9px 16px',
                                borderRadius: '12px',
                                fontSize: '12px',
                                fontWeight: 900,
                                textDecoration: 'none',
                                boxShadow: '0 4px 12px rgba(37, 211, 102, 0.35)'
                            }}
                        >
                            <MessageSquare size={14} />
                            <span>व्हाट्सएप पर बात करें</span>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
}
