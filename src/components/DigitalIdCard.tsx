'use client';

import React, { useRef } from 'react';
import { ShieldCheck, Phone, User, CheckCircle2, Printer, Share2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

interface DigitalIdCardProps {
    worker: {
        name: string;
        role?: string;
        type: string;
        mobile?: string;
        image?: string;
        pollingStationName?: string;
        connectedBoothsText?: string;
        booth?: {
            number: number;
            name: string;
        };
        assemblyName?: string;
        id?: number;
    };
    assemblyName?: string;
    assembly?: {
        name?: string;
        nameEnglish?: string;
        number?: number;
        code?: string;
        themeColor?: string;
        candidateName?: string;
        candidateImageUrl?: string;
        party?: string;
        logoUrl?: string;
        id?: number;
    } | null;
}

// Helper to extract 2-letter assembly prefix (e.g., DE for Demo, SI for Sitapur)
function getAssemblyPrefix(name?: string, englishName?: string, code?: string): string {
    if (code && code.trim().length >= 2) {
        const letters = code.replace(/[^A-Za-z]/g, '').toUpperCase();
        if (letters.length >= 2) return letters.slice(0, 2);
    }
    if (englishName && englishName.trim().length >= 2) {
        const letters = englishName.replace(/[^A-Za-z]/g, '').toUpperCase();
        if (letters.length >= 2) return letters.slice(0, 2);
    }
    const cleanName = (name || '').trim();
    const englishLetters = cleanName.replace(/[^A-Za-z]/g, '').toUpperCase();
    if (englishLetters.length >= 2) {
        return englishLetters.slice(0, 2);
    }

    // Common Hindi Assembly sound mappings
    if (cleanName.startsWith('डेमो') || cleanName.startsWith('डे')) return 'DE';
    if (cleanName.startsWith('सीतापुर') || cleanName.startsWith('सी')) return 'SI';
    if (cleanName.startsWith('लखन') || cleanName.startsWith('लखनऊ')) return 'LU';
    if (cleanName.startsWith('अयोध्या') || cleanName.startsWith('अय')) return 'AY';
    if (cleanName.startsWith('वाराणसी') || cleanName.startsWith('वा')) return 'VA';
    if (cleanName.startsWith('कानपुर') || cleanName.startsWith('का')) return 'KA';
    if (cleanName.startsWith('गोरखपुर') || cleanName.startsWith('गो')) return 'GO';
    if (cleanName.startsWith('मथुरा') || cleanName.startsWith('मथ')) return 'MA';
    if (cleanName.startsWith('आगरा') || cleanName.startsWith('आ')) return 'AG';
    if (cleanName.startsWith('प्रयागराज') || cleanName.startsWith('प्र')) return 'PR';
    if (cleanName.startsWith('अमरोहा') || cleanName.startsWith('अम')) return 'AM';
    if (cleanName.startsWith('बरेली') || cleanName.startsWith('बर')) return 'BA';
    if (cleanName.startsWith('मेरठ') || cleanName.startsWith('मे')) return 'ME';
    if (cleanName.startsWith('नोएडा') || cleanName.startsWith('नो')) return 'NO';
    if (cleanName.startsWith('गाजिया') || cleanName.startsWith('गा')) return 'GA';
    if (cleanName.startsWith('मुरादा') || cleanName.startsWith('मु')) return 'MU';
    if (cleanName.startsWith('अलीगढ़') || cleanName.startsWith('अ')) return 'AL';
    if (cleanName.startsWith('झांसी') || cleanName.startsWith('झा')) return 'JH';

    // Transliteration table for Hindi characters
    const hindiMap: Record<string, string> = {
        'क': 'K', 'ख': 'KH', 'ग': 'G', 'घ': 'GH',
        'च': 'CH', 'छ': 'CH', 'ज': 'J', 'झ': 'JH',
        'ट': 'T', 'ठ': 'TH', 'ड': 'D', 'ढ': 'DH', 'ण': 'N',
        'त': 'T', 'थ': 'TH', 'द': 'D', 'ध': 'DH', 'न': 'N',
        'प': 'P', 'फ': 'PH', 'ब': 'B', 'भ': 'BH', 'म': 'M',
        'य': 'Y', 'र': 'R', 'ल': 'L', 'व': 'V',
        'श': 'SH', 'ष': 'SH', 'स': 'S', 'ह': 'H',
        'अ': 'A', 'आ': 'A', 'इ': 'I', 'ई': 'I', 'उ': 'U', 'ऊ': 'U',
        'ए': 'E', 'ऐ': 'AI', 'ओ': 'O', 'औ': 'AU'
    };

    let result = '';
    for (const ch of cleanName) {
        if (hindiMap[ch]) {
            result += hindiMap[ch];
            if (result.length >= 2) return result.slice(0, 2);
        }
    }

    return 'DE'; // Default fallback
}

// Helper to determine standard role code
function getRoleCode(type?: string): string {
    if (!type) return 'VK';
    const t = type.toUpperCase();
    if (t === 'BOOTH_MANAGER' || t.includes('BOOTH')) return 'BI';
    if (t === 'POLLING_STATION_INCHARGE') return 'PSI';
    if (t === 'PANNA_PRAMUKH' || t.includes('PANNA')) return 'PP';
    if (t === 'FIELD' || t.includes('GROUND') || t.includes('FIELD')) return 'GW';
    if (t.includes('SOCIAL_MEDIA')) return 'SM';
    if (t.includes('CALL_CENTER')) return 'CC';
    if (t === 'TRANSPORT_INCHARGE' || t.includes('TRANSPORT')) return 'TI';
    if (t.includes('OFFICE') || t.includes('WAR_ROOM')) return 'WR';
    return 'VK';
}

// Generate user requested custom ID: [Assembly 2 letters][3-digit Assembly Number]-[Role Code]-[3-digit serial]
// e.g. DE009-BI-001
function generateWorkerIdCode(
    worker: { id?: number; type?: string },
    assembly?: { name?: string; nameEnglish?: string; number?: number; code?: string; id?: number } | null,
    assemblyName?: string
): string {
    const prefix = getAssemblyPrefix(assembly?.name || assemblyName, assembly?.nameEnglish, assembly?.code);
    const asmNum = assembly?.number !== undefined && assembly?.number !== null
        ? String(assembly.number).padStart(3, '0')
        : (assembly?.id ? String(assembly.id).padStart(3, '0') : '009');
    const roleCode = getRoleCode(worker.type);
    const serial = String(worker.id || 1).padStart(3, '0');
    return `${prefix}${asmNum}-${roleCode}-${serial}`;
}

// Function to resolve party theme colors, gradients, and logo
function getPartyTheme(partyName?: string, customColor?: string) {
    const p = (partyName || '').toLowerCase();

    if (p.includes('bjp') || p.includes('भाजपा') || p.includes('भारतीय जनता पार्टी')) {
        return {
            primary: '#F97316', // Vibrant Saffron
            dark: '#EA580C',
            gradient: 'linear-gradient(135deg, #FB923C 0%, #EA580C 100%)',
            light: '#FFF7ED',
            border: '#FDBA74',
            textColor: '#C2410C',
            name: 'भारतीय जनता पार्टी (BJP)',
            logo: '/logos/bjp.png'
        };
    }
    if (p.includes('sp') || p.includes('सपा') || p.includes('समाजवादी')) {
        return {
            primary: '#EF4444', // Red
            dark: '#DC2626',
            gradient: 'linear-gradient(135deg, #F87171 0%, #DC2626 100%)',
            light: '#FEF2F2',
            border: '#FCA5A5',
            textColor: '#B91C1C',
            name: 'समाजवादी पार्टी (SP)',
            logo: '/logos/sp.png'
        };
    }
    if (p.includes('bsp') || p.includes('बसपा') || p.includes('बहुजन समाज')) {
        return {
            primary: '#2563EB', // Blue
            dark: '#1D4ED8',
            gradient: 'linear-gradient(135deg, #60A5FA 0%, #1D4ED8 100%)',
            light: '#EFF6FF',
            border: '#93C5FD',
            textColor: '#1E40AF',
            name: 'बहुजन समाज पार्टी (BSP)',
            logo: '/logos/bsp.avif'
        };
    }
    if (p.includes('inc') || p.includes('कांग्रेस') || p.includes('congress')) {
        return {
            primary: '#0284C7', // Tricolor Cyan
            dark: '#0369A1',
            gradient: 'linear-gradient(135deg, #38BDF8 0%, #0369A1 100%)',
            light: '#F0F9FF',
            border: '#7DD3FC',
            textColor: '#075985',
            name: 'भारतीय राष्ट्रीय कांग्रेस (INC)',
            logo: '/logos/inc.png'
        };
    }
    if (p.includes('rld') || p.includes('रालोद')) {
        return {
            primary: '#16A34A', // Green
            dark: '#15803D',
            gradient: 'linear-gradient(135deg, #4ADE80 0%, #15803D 100%)',
            light: '#F0FDF4',
            border: '#86EFAC',
            textColor: '#166534',
            name: 'राष्ट्रीय लोक दल (RLD)',
            logo: '/logos/rld.png'
        };
    }

    // Default / Custom color fallback
    const fallbackColor = customColor && customColor !== '#1E3A8A' ? customColor : '#F97316';
    return {
        primary: fallbackColor,
        dark: fallbackColor,
        gradient: `linear-gradient(135deg, ${fallbackColor} 0%, ${fallbackColor}cc 100%)`,
        light: `${fallbackColor}15`,
        border: `${fallbackColor}40`,
        textColor: fallbackColor,
        name: partyName || 'प्रत्याशी अधिकृत',
        logo: null
    };
}

const DigitalIdCard: React.FC<DigitalIdCardProps> = ({ worker, assemblyName, assembly }) => {
    const cardRef = useRef<HTMLDivElement>(null);

    if (!worker) return null;

    // Resolve Hindi Role Name
    const getRoleDetails = (type?: string) => {
        if (!type) return { name: 'कार्यकर्ता', icon: '🎖️' };
        if (type === 'POLLING_STATION_INCHARGE') return { name: 'पोलिंग स्टेशन प्रभारी', icon: '🏫' };
        if (type === 'BOOTH_MANAGER') return { name: 'बूथ अध्यक्ष / मैनेजर', icon: '🗳️' };
        if (type === 'PANNA_PRAMUKH') return { name: 'पन्ना प्रमुख', icon: '📄' };
        if (type === 'FIELD') return { name: 'ग्राउंड वालंटियर', icon: '🤝' };
        if (type === 'SOCIAL_MEDIA' || type === 'SOCIAL_MEDIA_INCHARGE') return { name: 'सोशल मीडिया प्रभारी', icon: '📱' };
        if (type === 'TRANSPORT_INCHARGE') return { name: 'ट्रांसपोर्ट प्रभारी', icon: '🚙' };
        if (type === 'CALL_CENTER') return { name: 'कॉल सेंटर वालंटियर', icon: '📞' };
        if (type === 'OFFICE_STAFF') return { name: 'वार रूम स्टाफ', icon: '🏢' };
        return { name: 'चुनाव वालंटियर', icon: '🎖️' };
    };

    const roleInfo = getRoleDetails(worker?.type);
    const roleName = worker?.role || roleInfo.name;
    const dateStr = new Date().toLocaleDateString('en-GB');

    // Party & Theme details
    const partyTheme = getPartyTheme(assembly?.party, assembly?.themeColor);
    const candidateName = assembly?.candidateName || 'प्रत्याशी महोदय';
    const candidateImage = assembly?.candidateImageUrl;
    const partyLogoUrl = assembly?.logoUrl || partyTheme.logo;
    const asmName = assemblyName || assembly?.name || 'विधानसभा क्षेत्र';

    // Clean booth name
    const boothNumber = worker?.booth?.number;
    const rawBoothName = worker?.booth?.name || '';
    const cleanedBoothName = typeof rawBoothName === 'string' && boothNumber
        ? rawBoothName.replace(new RegExp(`^बूथ\\s*#?\\s*${boothNumber}\\s*[-:—–]?\\s*`, 'i'), '').trim()
        : (rawBoothName || '');

    const workerIdCode = generateWorkerIdCode(worker, assembly, asmName);
    const qrPayload = JSON.stringify({
        id: workerIdCode,
        name: worker.name,
        role: roleName,
        booth: boothNumber || 'N/A',
        assembly: asmName,
        candidate: candidateName,
        verified: true
    });

    // Handle Print
    const handlePrint = () => {
        window.print();
    };

    // Handle WhatsApp Share
    const handleShare = () => {
        const text = `🪪 *अधिकृत कार्यकर्ता पहचान पत्र (Official Worker ID)*\n` +
            `👤 नाम: ${worker.name}\n` +
            `🎖️ पद: ${roleName}\n` +
            `🗳️ बूथ: #${boothNumber || 'N/A'} ${cleanedBoothName ? '(' + cleanedBoothName + ')' : ''}\n` +
            `📍 विधानसभा: ${asmName}\n` +
            `🆔 आईडी: ${workerIdCode}\n` +
            `🏛️ अधिकृत प्रत्याशी: ${candidateName} (${partyTheme.name})\n` +
            `📅 जारी दिनांक: ${dateStr}`;
        const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank');
    };

    return (
        <div style={{ width: '100%', maxWidth: '370px', margin: '0 auto 24px auto' }}>
            {/* The Badge Container */}
            <div
                ref={cardRef}
                id="digital-id-card-element"
                style={{
                    position: 'relative',
                    width: '100%',
                    background: '#FFFFFF',
                    borderRadius: '26px',
                    overflow: 'hidden',
                    boxShadow: '0 20px 40px -10px rgba(15, 23, 42, 0.22), 0 4px 14px rgba(0, 0, 0, 0.08), inset 0 1.5px 1px #FFFFFF',
                    border: '1px solid rgba(226, 232, 240, 0.8)',
                    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}
            >
                {/* ── TOP SECTION (Matching Template Geometry with Party Color) ── */}
                <div style={{ position: 'relative', width: '100%', height: '220px', background: partyTheme.gradient || partyTheme.primary, overflow: 'hidden' }}>
                    {/* SVG Waves & Universal Ribbon Accent */}
                    <svg
                        viewBox="0 0 360 220"
                        width="100%"
                        height="100%"
                        preserveAspectRatio="none"
                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'block' }}
                    >
                        <defs>
                            <linearGradient id="partyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor={partyTheme.primary} />
                                <stop offset="100%" stopColor={partyTheme.dark} />
                            </linearGradient>
                            <linearGradient id="partyAccentTopRight" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                                <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
                            </linearGradient>
                            <linearGradient id="universalRibbonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor="#FFFFFF" />
                                <stop offset="50%" stopColor="#F8FAFC" />
                                <stop offset="100%" stopColor="#E2E8F0" />
                            </linearGradient>
                            <filter id="ribbonShadow" x="-10%" y="-10%" width="120%" height="140%">
                                <feDropShadow dx="0" dy="2.5" stdDeviation="3" floodColor="#000000" floodOpacity="0.32" />
                            </filter>
                        </defs>

                        {/* 1. Base Party Color Header */}
                        <path
                            d="M 0,0 L 360,0 L 360,170 C 305,195 245,187 185,153 C 125,119 60,143 0,173 Z"
                            fill="url(#partyGrad)"
                        />

                        {/* 2. Top-Right Party Accent Corner Wedge */}
                        <path
                            d="M 160,0 C 195,40 240,85 360,122 L 360,0 Z"
                            fill="url(#partyAccentTopRight)"
                        />

                        {/* 3. Subtle translucent wave accent under the stripe */}
                        <path
                            d="M 100,163 C 150,177 215,197 275,187 C 325,177 345,157 360,147 L 360,183 C 305,203 245,195 185,157 C 145,137 120,153 100,163 Z"
                            fill="rgba(0, 0, 0, 0.16)"
                        />

                        {/* 4. Left Subtle Wave Accent */}
                        <path
                            d="M 0,173 C 25,160 55,153 85,156 C 45,173 20,189 0,199 Z"
                            fill="rgba(0, 0, 0, 0.14)"
                        />

                        {/* 5. Dynamic Universal Ribbon (Crisp White / Platinum with Drop Shadow that works on any party color) */}
                        <path
                            d="M -5,173 C 60,143 125,119 185,153 C 245,187 305,195 365,170"
                            fill="none"
                            stroke="url(#universalRibbonGrad)"
                            strokeWidth="11"
                            strokeLinecap="round"
                            filter="url(#ribbonShadow)"
                        />

                        {/* 6. Subtle Highlight Glow on the stripe */}
                        <path
                            d="M -5,171 C 60,141 125,117 185,151 C 245,185 305,193 365,168"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            opacity="0.95"
                        />
                    </svg>

                    {/* Lanyard Slot Cutout */}
                    <div style={{
                        position: 'absolute',
                        top: '8px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '46px',
                        height: '5px',
                        background: 'rgba(255, 255, 255, 0.22)',
                        borderRadius: '10px',
                        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.4)',
                        zIndex: 25
                    }} />

                    {/* Top-Left Company Area: Candidate Photo + Party Logo */}
                    <div style={{
                        position: 'absolute',
                        top: '16px',
                        left: '16px',
                        zIndex: 20,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                    }}>
                        {/* Candidate Photo Badge */}
                        <div style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '50%',
                            border: `2px solid #FFFFFF`,
                            overflow: 'hidden',
                            background: '#FFFFFF',
                            boxShadow: '0 3px 8px rgba(0,0,0,0.3)',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            {candidateImage ? (
                                <img
                                    src={candidateImage}
                                    alt={candidateName}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            ) : (
                                <User size={22} color="#64748B" />
                            )}
                        </div>

                        {/* Party Logo */}
                        {partyLogoUrl && (
                            <div style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '9px',
                                background: '#FFFFFF',
                                padding: '3px',
                                boxShadow: '0 3px 8px rgba(0,0,0,0.25)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                            }}>
                                <img
                                    src={partyLogoUrl}
                                    alt={partyTheme.name}
                                    style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                />
                            </div>
                        )}

                        {/* Candidate / Assembly Title */}
                        <div style={{ color: 'white', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>
                            <div style={{ fontSize: '13px', fontWeight: '950', lineHeight: 1.2, letterSpacing: '-0.3px' }}>
                                {candidateName}
                            </div>
                            <div style={{ fontSize: '10px', color: '#E2E8F0', fontWeight: '700', opacity: 0.95 }}>
                                प्रत्याशी · {asmName}
                            </div>
                        </div>
                    </div>

                    {/* Official Election Pass Top-Right Badge */}
                    <div style={{
                        position: 'absolute',
                        top: '12px',
                        right: '12px',
                        background: 'rgba(0, 0, 0, 0.35)',
                        backdropFilter: 'blur(6px)',
                        padding: '3px 8px',
                        borderRadius: '12px',
                        fontSize: '9px',
                        fontWeight: '800',
                        color: '#FFFFFF',
                        letterSpacing: '0.8px',
                        textTransform: 'uppercase',
                        zIndex: 20,
                        border: '1px solid rgba(255,255,255,0.2)'
                    }}>
                        ELECTION 2026
                    </div>

                    {/* Central Volunteer Circle Photo (Larger size: 118px) */}
                    <div style={{
                        position: 'absolute',
                        bottom: '2px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        width: '118px',
                        height: '118px',
                        borderRadius: '50%',
                        background: '#FFFFFF',
                        padding: '4px',
                        boxShadow: '0 14px 30px -4px rgba(0, 0, 0, 0.42), 0 4px 12px rgba(0, 0, 0, 0.18)',
                        zIndex: 30,
                        border: '3.5px solid #FFFFFF'
                    }}>
                        <div style={{
                            width: '100%',
                            height: '100%',
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background: 'linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            {worker.image ? (
                                <img
                                    src={worker.image}
                                    alt={worker.name}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            ) : (
                                <User size={58} color="#64748B" />
                            )}
                        </div>
                    </div>
                </div>

                {/* ── CARD BODY (Worker Information) ── */}
                <div style={{ padding: '14px 20px 8px 20px', textAlign: 'center' }}>
                    {/* Worker Name ("Your Name Here") */}
                    <h2 style={{
                        fontSize: '22px',
                        fontWeight: '950',
                        color: '#0F172A',
                        margin: '0 0 6px 0',
                        letterSpacing: '-0.4px',
                        lineHeight: 1.2
                    }}>
                        {worker.name}
                    </h2>

                    {/* Job Position (Role Badge) */}
                    <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '5px 14px',
                        background: partyTheme.light,
                        color: partyTheme.textColor,
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '800',
                        marginBottom: '16px',
                        border: `1.5px solid ${partyTheme.border}`,
                        boxShadow: `0 2px 6px ${partyTheme.primary}15`
                    }}>
                        <span>{roleInfo.icon}</span>
                        <span>{roleName}</span>
                    </div>

                    {/* Aligned Details Grid (Matching reference template layout) */}
                    <div style={{
                        background: 'linear-gradient(150deg, #F8FAFC 0%, #F1F5F9 100%)',
                        borderRadius: '16px',
                        border: '1px solid #E2E8F0',
                        padding: '12px 14px',
                        boxShadow: 'inset 0 1px 2px #FFFFFF, 0 2px 6px rgba(0,0,0,0.02)',
                        textAlign: 'left',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                    }}>
                        {/* ID */}
                        <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'center', fontSize: '13px' }}>
                            <span style={{ color: '#64748B', fontWeight: '800' }}>आईडी (ID)</span>
                            <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                            <span style={{ color: partyTheme.textColor, fontWeight: '950', fontFamily: 'monospace', fontSize: '13.5px' }}>
                                {workerIdCode}
                            </span>
                        </div>

                        {/* Polling Station or Booth Info */}
                        {worker.type === 'POLLING_STATION_INCHARGE' ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'flex-start', fontSize: '13px' }}>
                                <span style={{ color: '#64748B', fontWeight: '800' }}>स्टेशन</span>
                                <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                                <div>
                                    <div style={{ color: '#0F172A', fontWeight: '800', lineHeight: 1.3 }}>
                                        {worker.pollingStationName || 'प्राथमिक विद्यालय सीतापुर'}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#0D9488', fontWeight: '700', marginTop: '2px' }}>
                                        {worker.connectedBoothsText || 'सम्बद्ध बूथ: #1, #2, #3'}
                                    </div>
                                </div>
                            </div>
                        ) : worker.type === 'TRANSPORT_INCHARGE' ? (
                            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'flex-start', fontSize: '13px' }}>
                                <span style={{ color: '#64748B', fontWeight: '800' }}>कार्यक्षेत्र</span>
                                <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                                <div>
                                    <span style={{ color: '#0F172A', fontWeight: '800' }}>
                                        समस्त विधानसभा (वाहन व फ्लीट प्रबंधन)
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'flex-start', fontSize: '13px' }}>
                                <span style={{ color: '#64748B', fontWeight: '800' }}>बूथ (Booth)</span>
                                <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                                <div>
                                    <span style={{ color: '#0F172A', fontWeight: '800' }}>
                                        {boothNumber ? `बूथ #${boothNumber}` : 'समस्त बूथ'}
                                    </span>
                                    {cleanedBoothName && (
                                        <div style={{ fontSize: '11.5px', color: '#475569', fontWeight: '600', lineHeight: 1.3 }}>
                                            {cleanedBoothName}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Assembly */}
                        <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'center', fontSize: '13px' }}>
                            <span style={{ color: '#64748B', fontWeight: '800' }}>विधानसभा</span>
                            <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                            <span style={{ color: '#0F172A', fontWeight: '800' }}>{asmName}</span>
                        </div>

                        {/* Phone */}
                        {worker.mobile && (
                            <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'center', fontSize: '13px' }}>
                                <span style={{ color: '#64748B', fontWeight: '800' }}>मोबाइल</span>
                                <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                                <span style={{ color: '#0F172A', fontWeight: '800' }}>{worker.mobile}</span>
                            </div>
                        )}

                        {/* Issued Date */}
                        <div style={{ display: 'grid', gridTemplateColumns: '85px 12px 1fr', alignItems: 'center', fontSize: '13px' }}>
                            <span style={{ color: '#64748B', fontWeight: '800' }}>दिनांक</span>
                            <span style={{ color: '#94A3B8', fontWeight: '800' }}>:</span>
                            <span style={{ color: '#475569', fontWeight: '700' }}>{dateStr}</span>
                        </div>
                    </div>

                    {/* Candidate Endorsement Banner */}
                    <div style={{
                        marginTop: '12px',
                        padding: '10px 14px',
                        background: partyTheme.light,
                        borderRadius: '12px',
                        border: `1px solid ${partyTheme.border}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px'
                    }}>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontSize: '10.5px', color: partyTheme.textColor, fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                अधिकृत कार्यकर्ता
                            </div>
                            <div style={{ fontSize: '12.5px', fontWeight: '900', color: '#0F172A' }}>
                                {candidateName}
                            </div>
                            <div style={{ fontSize: '10.5px', color: '#64748B', fontWeight: '600' }}>
                                {partyTheme.name}
                            </div>
                        </div>
                        <div style={{
                            width: '32px', height: '32px', borderRadius: '50%',
                            background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.06)', flexShrink: 0
                        }}>
                            <CheckCircle2 size={18} color="#16A34A" />
                        </div>
                    </div>
                </div>

                {/* ── BOTTOM WAVE (Matching Reference Footer Wave) ── */}
                <div style={{ position: 'relative', width: '100%', marginTop: '6px' }}>
                    <svg
                        viewBox="0 0 360 44"
                        width="100%"
                        height="44"
                        preserveAspectRatio="none"
                        style={{ display: 'block' }}
                    >
                        <defs>
                            <linearGradient id="partyGradBottom" x1="0%" y1="0%" x2="100%" y2="100%">
                                <stop offset="0%" stopColor={partyTheme.primary} />
                                <stop offset="100%" stopColor={partyTheme.dark} />
                            </linearGradient>
                        </defs>

                        {/* Dark Base Footer */}
                        <path
                            d="M 0,26 C 70,8 140,32 205,20 C 265,8 315,16 360,8 L 360,44 L 0,44 Z"
                            fill="#0F172A"
                        />

                        {/* Party Accent Wave Stripe */}
                        <path
                            d="M 0,24 C 70,6 140,30 205,18 C 265,6 315,14 360,6"
                            fill="none"
                            stroke="url(#partyGradBottom)"
                            strokeWidth="6.5"
                        />
                    </svg>

                    {/* Dark Footer Bar with QR Code & Watermark */}
                    <div style={{
                        background: '#0F172A',
                        padding: '4px 18px 14px 18px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        color: 'white'
                    }}>
                        <div style={{ textAlign: 'left' }}>
                            <div style={{ fontSize: '9px', opacity: 0.6, letterSpacing: '0.8px', textTransform: 'uppercase' }}>
                                पहचान पत्र संख्या
                            </div>
                            <div style={{ fontSize: '13px', fontWeight: '900', color: partyTheme.primary, fontFamily: 'monospace' }}>
                                {workerIdCode}
                            </div>
                            <div style={{ fontSize: '9px', opacity: 0.5, marginTop: '2px' }}>
                                ECI नियमानुसार मान्य
                            </div>
                        </div>

                        {/* Scannable Real QR Code */}
                        <div style={{
                            background: '#FFFFFF',
                            padding: '4px',
                            borderRadius: '8px',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <QRCodeSVG
                                value={qrPayload}
                                size={44}
                                level="M"
                                includeMargin={false}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Print / Share Action Buttons (Hidden when printing) */}
            <div className="no-print" style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
                <button
                    type="button"
                    onClick={handlePrint}
                    style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: '12px',
                        border: '1px solid #CBD5E1',
                        background: '#FFFFFF',
                        color: '#1E293B',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.04)'
                    }}
                >
                    <Printer size={16} />
                    <span>प्रिंट / PDF</span>
                </button>

                <button
                    type="button"
                    onClick={handleShare}
                    style={{
                        flex: 1.2,
                        padding: '10px 14px',
                        borderRadius: '12px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                        color: 'white',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        boxShadow: '0 3px 10px rgba(16, 185, 129, 0.3)'
                    }}
                >
                    <Share2 size={16} />
                    <span>व्हाट्सएप शेयर</span>
                </button>
            </div>
        </div>
    );
};

export default DigitalIdCard;
