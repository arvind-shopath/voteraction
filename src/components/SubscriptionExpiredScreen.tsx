'use client';

import React from 'react';
import { signOut } from '@/hooks/useSafeSession';
import { Lock, Phone, MessageSquare, LogOut, Gift, Clock } from 'lucide-react';
import { ADMIN_CONTACT_PHONE } from '@/lib/commercial-utils';

interface SubscriptionExpiredScreenProps {
    isTrial?: boolean;
}

export default function SubscriptionExpiredScreen({ isTrial }: SubscriptionExpiredScreenProps) {
    const adminPhone = ADMIN_CONTACT_PHONE || '9723338321';

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999999,
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            color: 'white',
            userSelect: 'none'
        }}>
            <div style={{
                maxWidth: '480px',
                width: '100%',
                background: 'rgba(30, 41, 59, 0.85)',
                backdropFilter: 'blur(20px)',
                borderRadius: '28px',
                border: isTrial ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)',
                padding: '36px 28px',
                textAlign: 'center',
                boxShadow: isTrial ? '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(245, 158, 11, 0.15)' : '0 25px 50px -12px rgba(0, 0, 0, 0.5), 0 0 40px rgba(239, 68, 68, 0.15)'
            }}>
                {/* Icon */}
                <div style={{
                    width: '72px',
                    height: '72px',
                    borderRadius: '50%',
                    background: isTrial ? 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)' : 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 20px',
                    boxShadow: isTrial ? '0 10px 25px rgba(245, 158, 11, 0.4)' : '0 10px 25px rgba(239, 68, 68, 0.4)'
                }}>
                    {isTrial ? <Gift size={36} color="white" /> : <Lock size={36} color="white" />}
                </div>

                {/* Title */}
                <h1 style={{
                    fontSize: '22px',
                    fontWeight: '900',
                    color: 'white',
                    marginBottom: '10px',
                    letterSpacing: '-0.5px'
                }}>
                    {isTrial ? '🎁 आपका फ्री ट्रायल समाप्त हो गया है' : 'खाते की वैधता समाप्त (Plan Expired)'}
                </h1>

                {/* Subtitle */}
                <p style={{
                    fontSize: '14px',
                    color: '#94A3B8',
                    lineHeight: '1.6',
                    marginBottom: '24px'
                }}>
                    {isTrial
                        ? 'आपका फ्री ट्रायल समाप्त हो गया है। वोटरएक्शन का इस्तेमाल जारी रखने के लिए कृपया एडमिन से संपर्क करें और अपना खाता एक्टिवेट करवाएं।'
                        : 'आपके खाते की निर्धारित वैलिडिटी और 7 दिन का ग्रेस पीरियड समाप्त हो चुका है। डेटा सुरक्षा के दृष्टिगत एक्सेस अस्थायी रूप से लॉक कर दिया गया है।'}
                </p>

                {/* Contact Box */}
                <div style={{
                    background: 'rgba(15, 23, 42, 0.7)',
                    borderRadius: '18px',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    padding: '20px',
                    marginBottom: '24px'
                }}>
                    <div style={{
                        fontSize: '12px',
                        fontWeight: '800',
                        color: '#38BDF8',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        marginBottom: '8px'
                    }}>
                        सेवाएं पुनः सक्रिय (Renew) कराने हेतु संपर्क करें
                    </div>

                    <div style={{
                        fontSize: '20px',
                        fontWeight: '900',
                        color: '#F8FAFC',
                        marginBottom: '16px',
                        letterSpacing: '0.5px'
                    }}>
                        Contact Admin: {adminPhone}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <a
                            href={`tel:${adminPhone}`}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: '#2563EB',
                                color: 'white',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                textDecoration: 'none',
                                fontWeight: '800',
                                fontSize: '13px'
                            }}
                        >
                            <Phone size={16} /> कॉल करें
                        </a>
                        <a
                            href={`https://wa.me/91${adminPhone}?text=${encodeURIComponent('नमस्ते एडमिन, कृपया वोटरएक्शन प्लान रिन्यू करने में सहायता करें।')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                background: '#16A34A',
                                color: 'white',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                textDecoration: 'none',
                                fontWeight: '800',
                                fontSize: '13px'
                            }}
                        >
                            <MessageSquare size={16} /> व्हाट्सएप
                        </a>
                    </div>
                </div>

                {/* Logout Button */}
                <button
                    onClick={() => signOut({ callbackUrl: '/login' })}
                    style={{
                        background: 'transparent',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        color: '#94A3B8',
                        padding: '10px 20px',
                        borderRadius: '12px',
                        fontWeight: '700',
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'all 0.2s'
                    }}
                >
                    <LogOut size={14} /> लॉगआउट करें
                </button>
            </div>
        </div>
    );
}
