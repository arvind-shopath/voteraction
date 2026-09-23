'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ChevronRight, ChevronLeft, X, CheckCircle2, Compass, Bot, Shield, Vote, Users, Activity, BarChart3, Tent } from 'lucide-react';
import { getUserTourStatus, updateUserTourStatus } from '@/app/actions/ai-helper';

interface TourStep {
    id: string;
    title: string;
    description: string;
    icon: any;
    selectors: string[];
}

const LOCAL_STORAGE_TOUR_KEY = 'voteraction_tour_done_v1';

export default function SpotlightAppTour({ currentUser }: { currentUser?: any }) {
    const [isActive, setIsActive] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
    const [isMobile, setIsMobile] = useState(false);

    const userRole = currentUser?.role || 'WORKER';

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    // Role-specific Tour Steps
    const steps: TourStep[] = React.useMemo(() => {
        if (userRole === 'CANDIDATE' || userRole === 'SUPERADMIN' || userRole === 'ADMIN') {
            return [
                {
                    id: 'dashboard-overview',
                    title: '📊 मुख्य चुनावी डैशबोर्ड',
                    description: 'यहाँ आपकी विधानसभा के कुल मतदाता, बूथ, कार्यकर्ता और चुनाव तैयारी का समग्र स्कोर लाइव दिखाई देता है।',
                    icon: BarChart3,
                    selectors: ['#tour-dashboard-stats', '[data-tour="dashboard-stats"]', '.kpi-grid', 'main > div > div:first-child']
                },
                {
                    id: 'voters-list',
                    title: '👥 संपूर्ण मतदाता प्रबंधन',
                    description: 'मतदाताओं को नाम, मकान नंबर, जाति व बूथ से खोजें। समर्थक मार्क करें, परिवार मैपिंग देखें और वोटर पर्ची प्रिंट करें।',
                    icon: Users,
                    selectors: ['a[href="/voters"]', '[data-tour="voters"]', '#tour-nav-voters']
                },
                {
                    id: 'booths-management',
                    title: '🏢 बूथ व पन्ना प्रमुख प्रबंधन',
                    description: 'हर बूथ के अध्यक्ष, पन्ना प्रमुखों की सूची, और पिछले चुनावों के फॉर्म-20 नतीजे एक क्लिक में देखें।',
                    icon: Tent,
                    selectors: ['a[href="/booths"]', '[data-tour="booths"]', '#tour-nav-booths', 'a[href="/surveys"]']
                },
                {
                    id: 'poll-day-war-room',
                    title: '🗳️ मतदान दिवस वॉर रूम',
                    description: 'पोलिंग डे पर हर घंटे का लाइव वोटिंग टर्नआउट ट्रैक करें और कमजोर बूथों पर तुरंत कार्यकर्ताओं को अलर्ट भेजें।',
                    icon: Activity,
                    selectors: ['a[href="/poll-day"]', '[data-tour="poll-day"]', '#tour-nav-poll-day']
                },
                {
                    id: 'ai-helper',
                    title: '🤖 24x7 एआई हेल्पर (AI Guide)',
                    description: 'एप्प का कोई भी फीचर समझने, रणनीति बनाने या मार्गदर्शन के लिए कभी भी इस बटन को दबाकर सवाल पूछें!',
                    icon: Bot,
                    selectors: ['#tour-ai-helper-btn', 'button[title*="एआई"]']
                }
            ];
        } else if (userRole === 'BOOTH_MANAGER') {
            return [
                {
                    id: 'booth-dashboard',
                    title: '🏢 आपका बूथ डैशबोर्ड',
                    description: 'यहाँ आपके बूथ के कुल मतदाता, संपर्क किए गए परिवार और चुनाव तैयारी की प्रगति दिखती है।',
                    icon: BarChart3,
                    selectors: ['#tour-dashboard-stats', 'main > div > div:first-child']
                },
                {
                    id: 'booth-voters',
                    title: '👥 आपके बूथ के मतदाता',
                    description: 'अपने बूथ के वोटर्स की लिस्ट देखें, पन्ना प्रमुखों को मतदाता बांटें और पर्ची वितरण ट्रैक करें।',
                    icon: Users,
                    selectors: ['a[href="/voters"]', '#tour-nav-voters']
                },
                {
                    id: 'booth-poll-day',
                    title: '🗳️ पोल डे लाइव मार्किंग',
                    description: 'मतदान के दिन वोट डालने वाले मतदाताओं को लाइव टिक मार्क करें ताकि वास्तविक टर्नआउट पता चले।',
                    icon: Activity,
                    selectors: ['a[href="/poll-day"]', '#tour-nav-poll-day']
                },
                {
                    id: 'booth-ai-helper',
                    title: '🤖 एआई हेल्पर',
                    description: 'किसी भी समय मार्गदर्शन या मदद के लिए एआई हेल्पर से सीधे सवाल पूछें।',
                    icon: Bot,
                    selectors: ['#tour-ai-helper-btn', 'button[title*="एआई"]']
                }
            ];
        } else {
            // Field Worker / Panna Pramukh
            return [
                {
                    id: 'worker-voters',
                    title: '📄 आपके पन्ने के मतदाता',
                    description: 'आपके जिम्मे सौंपे गए मतदाताओं की सूची देखें, उनसे संपर्क करें और उनका चुनावी रुझान दर्ज करें।',
                    icon: Users,
                    selectors: ['a[href="/voters"]', '#tour-nav-voters', 'main > div > div:first-child']
                },
                {
                    id: 'worker-jansampark',
                    title: '🚶‍♂️ घर-घर जनसंपर्क',
                    description: 'मतदाताओं के घर-घर जाकर प्रत्याशी की नीतियों का प्रचार करें और उनकी समस्याएं दर्ज करें।',
                    icon: Compass,
                    selectors: ['a[href="/jansampark"]', '#tour-nav-jansampark']
                },
                {
                    id: 'worker-ai-helper',
                    title: '🤖 एआई हेल्पर',
                    description: 'कोई भी बात समझ न आने या मदद के लिए एआई हेल्पर से तुरंत पूछें।',
                    icon: Bot,
                    selectors: ['#tour-ai-helper-btn', 'button[title*="एआई"]']
                }
            ];
        }
    }, [userRole]);

    // Check first-time tour status on mount
    useEffect(() => {
        // First check localStorage: if already completed, NEVER trigger again
        if (typeof window !== 'undefined') {
            const localCompleted = localStorage.getItem(LOCAL_STORAGE_TOUR_KEY);
            if (localCompleted === 'true') {
                return;
            }
        }

        async function checkTour() {
            try {
                const res = await getUserTourStatus();
                if (res.success) {
                    if (res.hasCompletedTour) {
                        // Persist to localStorage so we don't query again
                        localStorage.setItem(LOCAL_STORAGE_TOUR_KEY, 'true');
                    } else {
                        // Start tour automatically after 1.5 seconds on first login
                        const timer = setTimeout(() => {
                            setIsActive(true);
                            setCurrentStep(0);
                        }, 1500);
                        return () => clearTimeout(timer);
                    }
                }
            } catch (e) {
                console.error('Tour check error:', e);
            }
        }
        checkTour();

        // Listen for manual trigger (e.g. from Settings "🎯 ऐप टूर दोबारा देखें")
        const handleManualTrigger = () => {
            setIsActive(true);
            setCurrentStep(0);
        };
        window.addEventListener('start-app-tour', handleManualTrigger);
        return () => window.removeEventListener('start-app-tour', handleManualTrigger);
    }, []);

    // Calculate bounding rect of current target element & scroll smoothly
    useEffect(() => {
        if (!isActive) return;

        const currentStepObj = steps[currentStep];
        if (!currentStepObj) return;

        let el: HTMLElement | null = null;
        for (const sel of currentStepObj.selectors) {
            const found = sel.startsWith('#')
                ? document.getElementById(sel.replace('#', ''))
                : document.querySelector(sel);
            if (found && (found as HTMLElement).offsetParent !== null) {
                el = found as HTMLElement;
                break;
            }
        }

        if (el) {
            try {
                el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } catch (e) {}
            const rect = el.getBoundingClientRect();
            setTargetRect(rect);
        } else {
            setTargetRect(null);
        }

        const updateRect = () => {
            if (el) setTargetRect(el.getBoundingClientRect());
        };

        window.addEventListener('resize', updateRect);
        window.addEventListener('scroll', updateRect);
        return () => {
            window.removeEventListener('resize', updateRect);
            window.removeEventListener('scroll', updateRect);
        };
    }, [isActive, currentStep, steps]);

    const handleNext = () => {
        if (currentStep < steps.length - 1) {
            setCurrentStep(prev => prev + 1);
        } else {
            handleComplete();
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setCurrentStep(prev => prev - 1);
        }
    };

    const handleComplete = async () => {
        setIsActive(false);
        try {
            if (typeof window !== 'undefined') {
                localStorage.setItem(LOCAL_STORAGE_TOUR_KEY, 'true');
            }
            await updateUserTourStatus(true);
        } catch (e) {
            console.error('Failed to complete tour status:', e);
        }
    };

    if (!isActive) return null;

    const stepObj = steps[currentStep];
    const isLastStep = currentStep === steps.length - 1;
    const IconComponent = stepObj?.icon || Sparkles;

    return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100000, pointerEvents: 'auto', overflow: 'hidden' }}>
            {/* 🌑 Dark Backdrop Overlay */}
            <div
                onClick={handleComplete}
                style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(15, 23, 42, 0.75)',
                    backdropFilter: 'blur(3px)',
                    transition: 'all 0.3s ease'
                }}
            />

            {/* 🔦 Glowing Spotlight Focus Cutout (if element is visible on screen) */}
            {targetRect && targetRect.width > 0 && targetRect.height > 0 && (
                <div style={{
                    position: 'fixed',
                    top: Math.max(0, targetRect.top - 6),
                    left: Math.max(0, targetRect.left - 6),
                    width: targetRect.width + 12,
                    height: targetRect.height + 12,
                    borderRadius: '16px',
                    boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.78), 0 0 30px rgba(59, 130, 246, 0.9)',
                    border: '3px solid #60A5FA',
                    pointerEvents: 'none',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                    zIndex: 100001
                }} />
            )}

            {/* 📱 Mobile-First Interactive Tour Bottom Sheet / Card */}
            <div style={{
                position: 'fixed',
                bottom: isMobile ? '16px' : (targetRect ? Math.min(window.innerHeight - 280, Math.max(20, targetRect.bottom + 20)) : '24px'),
                left: isMobile ? '16px' : (targetRect ? Math.min(window.innerWidth - 380, Math.max(20, targetRect.left)) : 'auto'),
                right: isMobile ? '16px' : (targetRect ? 'auto' : '24px'),
                maxWidth: isMobile ? 'calc(100vw - 32px)' : '380px',
                width: isMobile ? 'calc(100vw - 32px)' : '380px',
                background: 'white',
                borderRadius: '24px',
                padding: isMobile ? '20px 18px' : '24px 22px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(0,0,0,0.06)',
                zIndex: 100002,
                animation: 'slideUpTour 0.25s ease-out',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
            }}>
                {/* Top header row with Step pill & Close button */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '12px',
                            background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'white',
                            boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)'
                        }}>
                            <IconComponent size={20} />
                        </div>
                        <span style={{
                            fontSize: '12px',
                            fontWeight: '900',
                            color: '#2563EB',
                            background: '#EFF6FF',
                            border: '1px solid #DBEAFE',
                            padding: '3px 10px',
                            borderRadius: '12px'
                        }}>
                            कदम {currentStep + 1} / {steps.length}
                        </span>
                    </div>

                    <button
                        onClick={handleComplete}
                        style={{
                            background: '#F1F5F9',
                            border: 'none',
                            width: '32px',
                            height: '32px',
                            borderRadius: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            color: '#64748B'
                        }}
                        title="टूर बंद करें (Skip)"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Title & Description */}
                <div>
                    <h3 style={{ fontSize: '18px', fontWeight: '950', color: '#0F172A', margin: '0 0 6px 0', letterSpacing: '-0.01em' }}>
                        {stepObj?.title}
                    </h3>
                    <p style={{ fontSize: '13.5px', color: '#475569', lineHeight: '1.55', margin: 0, fontWeight: '600' }}>
                        {stepObj?.description}
                    </p>
                </div>

                {/* Progress dots */}
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', margin: '2px 0' }}>
                    {steps.map((_, i) => (
                        <div
                            key={i}
                            style={{
                                height: '5px',
                                flex: 1,
                                borderRadius: '3px',
                                background: i === currentStep ? '#2563EB' : (i < currentStep ? '#93C5FD' : '#E2E8F0'),
                                transition: 'all 0.3s'
                            }}
                        />
                    ))}
                </div>

                {/* Navigation Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginTop: '2px' }}>
                    <button
                        onClick={handleComplete}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#94A3B8',
                            fontSize: '12.5px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            padding: '6px 0'
                        }}
                    >
                        स्किप करें
                    </button>

                    <div style={{ display: 'flex', gap: '8px' }}>
                        {currentStep > 0 && (
                            <button
                                onClick={handleBack}
                                style={{
                                    padding: '10px 14px',
                                    borderRadius: '12px',
                                    background: '#F1F5F9',
                                    border: '1px solid #CBD5E1',
                                    color: '#475569',
                                    fontWeight: '800',
                                    fontSize: '13px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                }}
                            >
                                <ChevronLeft size={16} /> पिछला
                            </button>
                        )}

                        <button
                            onClick={handleNext}
                            style={{
                                padding: '10px 20px',
                                borderRadius: '12px',
                                background: isLastStep ? 'linear-gradient(135deg, #16A34A 0%, #15803D 100%)' : 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                                color: 'white',
                                border: 'none',
                                fontWeight: '900',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: isLastStep ? '0 4px 12px rgba(22, 163, 74, 0.3)' : '0 4px 12px rgba(37, 99, 235, 0.3)'
                            }}
                        >
                            {isLastStep ? (
                                <>
                                    <CheckCircle2 size={16} /> समझ गए (शुरू करें)
                                </>
                            ) : (
                                <>
                                    अगला <ChevronRight size={16} />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <style jsx>{`
                @keyframes slideUpTour {
                    from { transform: translateY(20px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
            `}</style>
        </div>
    );
}
