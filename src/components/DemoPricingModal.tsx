'use client';

import React, { useState } from 'react';
import { 
    X, 
    Check, 
    Sparkles, 
    Phone, 
    MessageSquare, 
    ShieldCheck, 
    Zap, 
    HelpCircle,
    Info,
    Calendar,
    Crown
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
    const whatsappTextMonthlyBasic = encodeURIComponent('नमस्ते, मैंने VoterAction डेमो में ₹10,000/माह वाला बेसिक प्लान देखा है और अपनी विधानसभा के लिए बात करना चाहता हूँ।');
    const whatsappTextMonthlyPro = encodeURIComponent('नमस्ते, मैंने VoterAction डेमो में ₹12,000/माह वाला प्रो प्लान देखा है और अपनी विधानसभा के लिए बात करना चाहता हूँ।');
    const whatsappTextAnnualBasic = encodeURIComponent('नमस्ते, मैंने VoterAction डेमो में ₹60,000/साल वाला बेसिक प्लान देखा है और अपनी विधानसभा के लिए बात करना चाहता हूँ।');
    const whatsappTextAnnualPro = encodeURIComponent('नमस्ते, मैंने VoterAction डेमो में ₹80,000/साल वाला प्रो प्लान देखा है और अपनी विधानसभा के लिए बात करना चाहता हूँ।');

    const activeWhatsappText = billingCycle === 'monthly' ? whatsappTextMonthlyPro : whatsappTextAnnualPro;

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 999999,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        }}>
            <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                maxWidth: '960px',
                width: '100%',
                maxHeight: '92vh',
                overflowY: 'auto',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative'
            }}>
                {/* Close Button */}
                <button
                    onClick={onClose}
                    aria-label="Close"
                    style={{
                        position: 'absolute',
                        top: '18px',
                        right: '18px',
                        background: '#F1F5F9',
                        border: 'none',
                        borderRadius: '50%',
                        width: '36px',
                        height: '36px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#64748B',
                        zIndex: 10,
                        transition: 'all 0.2s'
                    }}
                >
                    <X size={20} />
                </button>

                {/* Header Banner */}
                <div style={{
                    padding: '32px 28px 24px',
                    textAlign: 'center',
                    background: 'linear-gradient(180deg, #F8FAFC 0%, #FFFFFF 100%)',
                    borderBottom: '1px solid #E2E8F0'
                }}>
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: 'linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%)',
                        color: '#92400E',
                        padding: '6px 14px',
                        borderRadius: '999px',
                        fontSize: '12px',
                        fontWeight: 800,
                        marginBottom: '12px',
                        border: '1px solid #F59E0B'
                    }}>
                        <Crown size={14} />
                        <span>VoterAction ट्रांसपेरेंट प्राइसिंग (डेमो विशेष)</span>
                    </div>

                    <h2 style={{
                        fontSize: '26px',
                        fontWeight: 900,
                        color: '#0F172A',
                        margin: '0 0 8px 0',
                        letterSpacing: '-0.5px'
                    }}>
                        अपनी विधानसभा के लिए सही प्लान चुनें
                    </h2>
                    <p style={{
                        fontSize: '14px',
                        color: '#64748B',
                        margin: 0,
                        maxWidth: '560px',
                        marginInline: 'auto',
                        lineHeight: 1.5
                    }}>
                        यह सूची केवल आपकी जानकारी के लिए है। अपनी विधानसभा का डेटा लाइव चालू कराने के लिए सीधे एडमिन से संपर्क करें।
                    </p>

                    {/* Billing Cycle Toggle */}
                    <div style={{
                        marginTop: '22px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        background: '#F1F5F9',
                        padding: '4px',
                        borderRadius: '14px',
                        border: '1px solid #E2E8F0'
                    }}>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('monthly')}
                            style={{
                                padding: '8px 20px',
                                borderRadius: '10px',
                                border: 'none',
                                background: billingCycle === 'monthly' ? '#FFFFFF' : 'transparent',
                                color: billingCycle === 'monthly' ? '#0F172A' : '#64748B',
                                fontWeight: 800,
                                fontSize: '13px',
                                cursor: 'pointer',
                                boxShadow: billingCycle === 'monthly' ? '0 2px 4px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.2s'
                            }}
                        >
                            मासिक प्लान (Monthly)
                        </button>
                        <button
                            type="button"
                            onClick={() => setBillingCycle('annual')}
                            style={{
                                padding: '8px 20px',
                                borderRadius: '10px',
                                border: 'none',
                                background: billingCycle === 'annual' ? '#DC2626' : 'transparent',
                                color: billingCycle === 'annual' ? '#FFFFFF' : '#64748B',
                                fontWeight: 800,
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: billingCycle === 'annual' ? '0 2px 8px rgba(220, 38, 38, 0.35)' : 'none',
                                transition: 'all 0.2s'
                            }}
                        >
                            <span>वार्षिक / चुनाव तक</span>
                            <span style={{
                                background: billingCycle === 'annual' ? '#FEE2E2' : '#DC2626',
                                color: billingCycle === 'annual' ? '#991B1B' : '#FFFFFF',
                                fontSize: '10px',
                                fontWeight: 900,
                                padding: '2px 6px',
                                borderRadius: '6px'
                            }}>
                                50% छूट
                            </span>
                        </button>
                    </div>
                </div>

                {/* Pricing Cards Grid */}
                <div style={{
                    padding: '28px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                    gap: '24px'
                }}>
                    {/* PLAN 1: BASIC */}
                    <div style={{
                        border: '2px solid #E2E8F0',
                        borderRadius: '20px',
                        padding: '24px',
                        background: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        transition: 'all 0.2s'
                    }}>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <h3 style={{ fontSize: '20px', fontWeight: 900, color: '#1E293B', margin: 0 }}>
                                    बेसिक प्लान (Basic)
                                </h3>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: 800,
                                    padding: '4px 10px',
                                    borderRadius: '8px',
                                    background: '#F1F5F9',
                                    color: '#475569'
                                }}>
                                    शुरुआती चुनावी टीम
                                </span>
                            </div>

                            <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 16px 0' }}>
                                आवश्यक मतदाता व बूथ प्रबंधन के लिए आवश्यक टूल्स
                            </p>

                            {/* Price */}
                            <div style={{ marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid #F1F5F9' }}>
                                {billingCycle === 'monthly' ? (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                                        <span style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A' }}>₹10,000</span>
                                        <span style={{ fontSize: '14px', color: '#64748B', fontWeight: 700 }}>/ प्रति माह</span>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                            <span style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A' }}>₹60,000</span>
                                            <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 700 }}>/ साल या इलेक्शन तक</span>
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#059669', fontWeight: 800, marginTop: '2px' }}>
                                            ✓ प्रभावी खर्च सिर्फ ₹5,000/माह (₹60,000 की कुल बचत!)
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Features list */}
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', marginBottom: '12px' }}>
                                इस प्लान में शामिल:
                            </div>
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {[
                                    { text: 'मतदाता सूची (डिजिटल सर्च व वोटर मैपिंग)', included: true },
                                    { text: 'मतदाता पर्ची जनरेशन (Voter Slip PDF व शेयरिंग)', included: true },
                                    { text: 'बूथ प्रबंधन (बूथ केंद्र व वोटर्स लिस्टिंग)', included: true },
                                    { text: 'वालंटियर / कार्यकर्ता मैनेजमेंट', included: true },
                                    { text: 'जनसंपर्क मॉड्यूल (डोर-टू-डोर संपर्क)', included: true },
                                    { text: 'समस्याएं व शिकायतें रिपोर्टिंग', included: true },
                                    { text: 'मतदाता सूची एक्सेल एक्सपोर्ट और बल्क प्रिंट', included: false },
                                    { text: 'फाइल अपलोड व डेटा इम्पोर्ट', included: false },
                                    { text: 'सुपर एडमिन ईवीएम व वीवीपैट सिमुलेटर', included: false },
                                    { text: 'कैंपेन प्रोग्रेस एक्सेल/पीडीएफ एक्सपोर्ट व प्रिंट', included: false },
                                    { text: 'एपिक (EPIC) के साथ पन्ना प्रमुख असाइनमेंट', included: false },
                                ].map((item, idx) => (
                                    <li key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '10px',
                                        fontSize: '13px',
                                        color: item.included ? '#1E293B' : '#94A3B8',
                                        fontWeight: item.included ? 600 : 500,
                                        textDecoration: item.included ? 'none' : 'line-through'
                                    }}>
                                        {item.included ? (
                                            <div style={{
                                                background: '#DCFCE7',
                                                color: '#16A34A',
                                                borderRadius: '50%',
                                                width: '18px',
                                                height: '18px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                                marginTop: '2px'
                                            }}>
                                                <Check size={12} strokeWidth={3} />
                                            </div>
                                        ) : (
                                            <div style={{
                                                background: '#F1F5F9',
                                                color: '#94A3B8',
                                                borderRadius: '50%',
                                                width: '18px',
                                                height: '18px',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                flexShrink: 0,
                                                marginTop: '2px'
                                            }}>
                                                <X size={12} strokeWidth={2.5} />
                                            </div>
                                        )}
                                        <span>{item.text}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <a
                            href={`https://wa.me/91${contactPhone}?text=${billingCycle === 'monthly' ? whatsappTextMonthlyBasic : whatsappTextAnnualBasic}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: '#F8FAFC',
                                color: '#1E293B',
                                border: '1.5px solid #CBD5E1',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                fontSize: '13px',
                                fontWeight: 800,
                                textDecoration: 'none',
                                transition: 'all 0.2s',
                                textAlign: 'center'
                            }}
                        >
                            <MessageSquare size={16} color="#059669" />
                            <span>बेसिक प्लान की जानकारी लें</span>
                        </a>
                    </div>

                    {/* PLAN 2: PRO / ALL-INCLUSIVE (HIGHLIGHTED) */}
                    <div style={{
                        border: '2px solid #DC2626',
                        borderRadius: '20px',
                        padding: '24px',
                        background: 'linear-gradient(180deg, #FFFDFD 0%, #FFFFFF 100%)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: '0 12px 30px -8px rgba(220, 38, 38, 0.15)',
                        position: 'relative'
                    }}>
                        {/* Top Badge */}
                        <div style={{
                            position: 'absolute',
                            top: '-13px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            background: 'linear-gradient(90deg, #DC2626 0%, #EA580C 100%)',
                            color: '#FFFFFF',
                            fontSize: '11px',
                            fontWeight: 900,
                            padding: '4px 14px',
                            borderRadius: '999px',
                            letterSpacing: '0.3px',
                            boxShadow: '0 4px 10px rgba(220, 38, 38, 0.3)',
                            whiteSpace: 'nowrap'
                        }}>
                            ⭐ सबसे लोकप्रिय व सम्पूर्ण (Recommended)
                        </div>

                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', marginTop: '6px' }}>
                                <h3 style={{ fontSize: '20px', fontWeight: 900, color: '#991B1B', margin: 0 }}>
                                    प्रो प्लान (All-In-One Pro)
                                </h3>
                                <span style={{
                                    fontSize: '11px',
                                    fontWeight: 900,
                                    padding: '4px 10px',
                                    borderRadius: '8px',
                                    background: '#FEE2E2',
                                    color: '#DC2626'
                                }}>
                                    सभी फीचर्स अनलॉक
                                </span>
                            </div>

                            <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 16px 0' }}>
                                जीत की पुख्ता रणनीति के लिए संपूर्ण चुनावी वॉर रूम
                            </p>

                            {/* Price */}
                            <div style={{ marginBottom: '20px', paddingBottom: '18px', borderBottom: '1px solid #FEE2E2' }}>
                                {billingCycle === 'monthly' ? (
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                                        <span style={{ fontSize: '32px', fontWeight: 900, color: '#DC2626' }}>₹12,000</span>
                                        <span style={{ fontSize: '14px', color: '#64748B', fontWeight: 700 }}>/ प्रति माह</span>
                                    </div>
                                ) : (
                                    <div>
                                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                            <span style={{ fontSize: '32px', fontWeight: 900, color: '#DC2626' }}>₹80,000</span>
                                            <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 700 }}>/ साल या इलेक्शन तक</span>
                                        </div>
                                        <div style={{ fontSize: '11px', color: '#059669', fontWeight: 800, marginTop: '2px' }}>
                                            ✓ प्रभावी खर्च सिर्फ ₹6,666/माह (₹64,000 की भारी बचत!)
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Features list */}
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A', marginBottom: '12px' }}>
                                इस प्लान में सारे 100% फीचर्स शामिल:
                            </div>
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px 0', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                                {[
                                    'बेसिक प्लान के सभी 6 फीचर्स शामिल',
                                    'मतदाता सूची एक्सेल एक्सपोर्ट और प्रिंट (Excel Export & Print)',
                                    'फाइल अपलोड व बल्क डेटा इम्पोर्ट सुविधा',
                                    'सुपर एडमिन ईवीएम (EVM वोटिंग व वीवीपैट सिमुलेटर)',
                                    'कैंपेन प्रोग्रेस एक्सेल व पीडीएफ एक्सपोर्ट व प्रिंट',
                                    'एपिक (EPIC) नंबर के साथ पन्ना प्रमुख असाइनमेंट',
                                    'सटीक जातिगत समीकरण व परिवार मैपिंग',
                                    'लाइव सैटेलाइट पोलिंग स्टेशन मैप',
                                    'पोल-डे लाइव टर्नआउट वॉर रूम',
                                    'प्राथमिकता तकनीकी सपोर्ट (Priority VIP Support)'
                                ].map((feature, idx) => (
                                    <li key={idx} style={{
                                        display: 'flex',
                                        alignItems: 'flex-start',
                                        gap: '10px',
                                        fontSize: '13px',
                                        color: '#0F172A',
                                        fontWeight: idx === 0 ? 800 : 600
                                    }}>
                                        <div style={{
                                            background: '#DC2626',
                                            color: '#FFFFFF',
                                            borderRadius: '50%',
                                            width: '18px',
                                            height: '18px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                            marginTop: '2px'
                                        }}>
                                            <Check size={12} strokeWidth={3} />
                                        </div>
                                        <span>{feature}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <a
                            href={`https://wa.me/91${contactPhone}?text=${billingCycle === 'monthly' ? whatsappTextMonthlyPro : whatsappTextAnnualPro}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
                                color: '#FFFFFF',
                                border: 'none',
                                padding: '13px 16px',
                                borderRadius: '12px',
                                fontSize: '13px',
                                fontWeight: 900,
                                textDecoration: 'none',
                                boxShadow: '0 4px 14px rgba(220, 38, 38, 0.35)',
                                transition: 'all 0.2s',
                                textAlign: 'center'
                            }}
                        >
                            <MessageSquare size={16} />
                            <span>प्रो प्लान चालू करवाएं (WhatsApp)</span>
                        </a>
                    </div>
                </div>

                {/* Direct Contact Footer Notice */}
                <div style={{
                    padding: '18px 28px 24px',
                    background: '#F8FAFC',
                    borderTop: '1px solid #E2E8F0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            background: '#EFF6FF',
                            color: '#2563EB',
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
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#0F172A' }}>
                                किसी भी सवाल या डेमो कस्टमाइजेशन के लिए
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B' }}>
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
                                color: '#0F172A',
                                border: '1.5px solid #CBD5E1',
                                padding: '9px 16px',
                                borderRadius: '10px',
                                fontSize: '12px',
                                fontWeight: 800,
                                textDecoration: 'none'
                            }}
                        >
                            <Phone size={14} color="#2563EB" />
                            <span>+91 {contactPhone}</span>
                        </a>

                        <a
                            href={`https://wa.me/91${contactPhone}?text=${activeWhatsappText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                background: '#25D366',
                                color: '#FFFFFF',
                                border: 'none',
                                padding: '9px 16px',
                                borderRadius: '10px',
                                fontSize: '12px',
                                fontWeight: 800,
                                textDecoration: 'none'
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
