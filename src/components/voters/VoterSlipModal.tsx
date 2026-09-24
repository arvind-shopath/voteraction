'use client';

import React, { useState, useEffect } from 'react';
import {
    Printer,
    X,
    Users,
    User,
    Check,
    Bluetooth,
    Edit3,
    Share2,
    CheckCircle2,
    AlertCircle,
    Loader2
} from 'lucide-react';
import { generateWhatsAppVoterSlipText, getWhatsAppShareUrl } from '@/lib/whatsapp-slip';
import { getBoothName } from '@/app/actions/booth';

interface VoterSlipModalProps {
    isOpen: boolean;
    onClose: () => void;
    voter: any;
    familyMembers?: any[];
    assemblyName?: string;
    candidateName?: string;
    candidatePhoto?: string;
    partyName?: string;
    partyLogo?: string;
    defaultSlogan?: string;
    assemblyId?: number;
    onSloganChange?: (newSlogan: string) => void;
}

export default function VoterSlipModal({
    isOpen,
    onClose,
    voter,
    familyMembers = [],
    assemblyName = '',
    candidateName = 'प्रत्याशी नाम',
    candidatePhoto = '',
    partyName = 'निर्दलीय',
    partyLogo = '',
    defaultSlogan = 'कृपया अपना बहुमूल्य वोट देकर भारी मतों से विजयी बनाएं',
    assemblyId,
    onSloganChange
}: VoterSlipModalProps) {
    const [printMode, setPrintMode] = useState<'single' | 'family'>('single');
    const [formatMode, setFormatMode] = useState<'thermal' | 'a4'>('thermal');
    const [slogan, setSlogan] = useState<string>(defaultSlogan);
    const [isEditingSlogan, setIsEditingSlogan] = useState(false);
    const [isSavingSlogan, setIsSavingSlogan] = useState(false);

    // Bluetooth Thermal Printer state
    const [btConnecting, setBtConnecting] = useState(false);
    const [btDevice, setBtDevice] = useState<any>(null);
    const [btCharacteristic, setBtCharacteristic] = useState<any>(null);
    const [btStatus, setBtStatus] = useState<string>('');
    const [btSuccess, setBtSuccess] = useState(false);
    const [boothNamesMap, setBoothNamesMap] = useState<Record<number, string>>({});

    useEffect(() => {
        setSlogan(defaultSlogan);
    }, [defaultSlogan]);

    // Determine list of voters to print (moved before early return check so hooks run consistently)
    let votersToPrint: any[] = [];
    if (voter) {
        if (printMode === 'single') {
            votersToPrint = [voter];
        } else {
            const uniqueMap = new Map<number, any>();
            uniqueMap.set(voter.id, voter);
            if (Array.isArray(familyMembers)) {
                for (const m of familyMembers) {
                    if (m && m.id) uniqueMap.set(m.id, m);
                }
            }
            votersToPrint = Array.from(uniqueMap.values());
        }
    }

    // 🏛️ Resolve accurate booth names in Hindi for all voters in slip
    useEffect(() => {
        if (!isOpen || !votersToPrint.length) return;
        const targetAssemblyId = assemblyId || voter?.assemblyId;
        if (!targetAssemblyId) return;

        const boothsToFetch = votersToPrint
            .map(v => v.boothNumber)
            .filter((num): num is number => Boolean(num && !boothNamesMap[num]));

        const uniqueBooths = [...new Set(boothsToFetch)];
        for (const bNum of uniqueBooths) {
            getBoothName(targetAssemblyId, bNum).then(name => {
                if (name) {
                    setBoothNamesMap(prev => ({ ...prev, [bNum]: name }));
                }
            }).catch(() => {});
        }
    }, [isOpen, votersToPrint.length, assemblyId, voter?.assemblyId]);

    const resolveBoothName = (v: any) => {
        const bNum = v.boothNumber || 1;
        const fromMap = boothNamesMap[bNum];
        const raw = fromMap || v.boothName || v.booth?.nameHi || v.booth?.name;
        if (raw && !/^booth\s*\d+$/i.test(raw.trim()) && !/^बूथ\s*\d+$/i.test(raw.trim())) {
            return raw;
        }
        return v.villageHi || v.village || `बूथ #${bNum}`;
    };

    if (!isOpen || !voter) return null;

    const pName = (partyName || '').toLowerCase();
    let activePartyLogo = partyLogo;
    if (!activePartyLogo || activePartyLogo === '/uploads/1769944379318_sp.png') {
        if (pName.includes('bjp') || pName.includes('भाजपा') || pName.includes('भारतीय जनता')) {
            activePartyLogo = '/uploads/1787486034973-592846785-bjp.png';
        } else if (pName.includes('sp') || pName.includes('सपा') || pName.includes('समाजवादी')) {
            activePartyLogo = '/uploads/1769944379318_sp.png';
        } else if (pName.includes('bsp') || pName.includes('बसपा') || pName.includes('बहुजन')) {
            activePartyLogo = '/uploads/1769944397756_bsp.avif';
        } else if (pName.includes('inc') || pName.includes('कांग्रेस')) {
            activePartyLogo = '/uploads/1769868136432_congress_party_logo_png_images__thumbnail_1665114830.png';
        }
    }

    const handleStandardPrint = () => {
        window.print();
    };

    /**
     * 🔵 Direct Web Bluetooth Thermal Printer Connection & Print
     */
    const handleBluetoothPrint = async () => {
        if (typeof navigator === 'undefined' || !(navigator as any).bluetooth) {
            alert('इस ब्राउज़र में ब्लूटूथ प्रिंटर सपोर्ट नहीं है। कृपया Chrome/Edge ब्राउज़र का उपयोग करें या नीचे दिए गए "प्रिंट / PDF सेव" बटन से प्रिंट करें।');
            return;
        }

        setBtConnecting(true);
        setBtStatus('ब्लूटूथ प्रिंटर खोजा जा रहा है...');

        try {
            let characteristic = btCharacteristic;

            // If not connected yet, request device
            if (!characteristic || !btDevice?.gatt?.connected) {
                const device = await (navigator as any).bluetooth.requestDevice({
                    acceptAllDevices: true,
                    optionalServices: [
                        '000018f0-0000-1000-8000-00805f9b34fb', // Standard Printer service
                        'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
                        '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC
                        0xFFE0,
                        0xFF00,
                        0x18f0
                    ]
                });

                setBtDevice(device);
                setBtStatus('प्रिंटर से कनेक्ट हो रहा है...');

                const server = await device.gatt.connect();
                const services = await server.getPrimaryServices();

                for (const s of services) {
                    const chars = await s.getCharacteristics();
                    for (const c of chars) {
                        if (c.properties.write || c.properties.writeWithoutResponse) {
                            characteristic = c;
                            break;
                        }
                    }
                    if (characteristic) break;
                }

                if (!characteristic) {
                    throw new Error('प्रिंटर की राइट सर्विस नहीं मिली।');
                }

                setBtCharacteristic(characteristic);
            }

            setBtStatus('पर्ची प्रिंट की जा रही है...');

            // Generate ESC/POS text data
            const encoder = new TextEncoder();

            // ESC/POS Initialization Commands
            const ESC = '\x1B';
            const GS = '\x1D';
            const init = `${ESC}@`; // Initialize
            const center = `${ESC}a\x01`; // Center Align
            const left = `${ESC}a\x00`; // Left Align
            const boldOn = `${ESC}E\x01`;
            const boldOff = `${ESC}E\x00`;
            const doubleSize = `${GS}!\x11`; // 2x Width + Height
            const normalSize = `${GS}!\x00`;
            const lineFeed = '\n';
            const divider = '--------------------------------\n';
            const cut = `${ESC}d\x03${GS}V\x41\x00`; // Feed 3 lines and cut

            for (const v of votersToPrint) {
                const name = v.nameHi || v.name || 'Voter';
                const relName = v.relativeNameHi || v.relativeName || '';
                const relation = v.relationType === 'Father' ? 'पिता' : (v.relationType === 'Husband' ? 'पति' : 'संरक्षक');
                const boothNo = v.boothNumber || 1;
                const serialNo = v.serialNumber || v.serialNo || '-';
                const epic = v.epic || 'N/A';
                const houseNo = v.houseNumber || '-';
                const village = v.villageHi || v.village || '';
                const boothName = resolveBoothName(v);

                let raw = '';
                raw += init;
                raw += center;
                raw += `${boldOn}${doubleSize}${candidateName}${normalSize}${boldOff}${lineFeed}`;
                raw += `${boldOn}(${partyName})${boldOff}${lineFeed}`;
                raw += `${assemblyName}${lineFeed}`;
                if (slogan) {
                    raw += `"${slogan}"${lineFeed}`;
                }
                raw += divider;
                raw += `${boldOn}मतदाता सूचना पर्ची (VOTER SLIP)${boldOff}${lineFeed}`;
                raw += divider;
                raw += left;
                raw += `भाग/बूथ सं.  : #${boothNo}${lineFeed}`;
                raw += `बूथ का नाम   : ${boothName}${lineFeed}`;
                raw += `${boldOn}क्रम संख्या   : #${serialNo}${boldOff}${lineFeed}`;
                raw += `EPIC / पहचान : ${boldOn}${epic}${boldOff}${lineFeed}`;
                raw += `मतदाता नाम   : ${boldOn}${name}${boldOff}${lineFeed}`;
                if (relName) {
                    raw += `${relation} का नाम  : ${relName}${lineFeed}`;
                }
                raw += `मकान/गांव/वार्ड: #${houseNo}, ${village}${lineFeed}`;
                raw += divider;
                raw += center;
                raw += `${boldOn}कृपया अपना बहुमूल्य वोट देकर विजयी बनाएं${boldOff}${lineFeed}`;
                raw += divider;
                raw += cut;

                // Send in chunks of 512 bytes
                const bytes = encoder.encode(raw);
                const chunkSize = 512;
                for (let i = 0; i < bytes.length; i += chunkSize) {
                    const chunk = bytes.slice(i, i + chunkSize);
                    if (characteristic.writeValueWithoutResponse) {
                        await characteristic.writeValueWithoutResponse(chunk);
                    } else {
                        await characteristic.writeValue(chunk);
                    }
                    await new Promise(r => setTimeout(r, 50));
                }
            }

            setBtSuccess(true);
            setBtStatus('पर्ची सफलतापूर्वक प्रिंट हो गई!');
            setTimeout(() => {
                setBtSuccess(false);
                setBtStatus('');
            }, 3000);
        } catch (err: any) {
            console.error('Bluetooth Print Error:', err);
            setBtStatus(err.message || 'प्रिंटर कनेक्ट नहीं हो सका।');
            setTimeout(() => setBtStatus(''), 4000);
        } finally {
            setBtConnecting(false);
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                inset: 0,
                backgroundColor: 'rgba(15, 23, 42, 0.8)',
                backdropFilter: 'blur(6px)',
                zIndex: 200000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px'
            }}
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <style>{`
                @media print {
                    * {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    body * {
                        visibility: hidden !important;
                    }
                    #voter-slip-print-area, #voter-slip-print-area * {
                        visibility: visible !important;
                    }
                    #voter-slip-print-area {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        margin: 0 !important;
                        padding: 0 !important;
                        background: white !important;
                    }
                    #voter-slip-print-area img {
                        visibility: visible !important;
                        display: inline-block !important;
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    .no-print {
                        display: none !important;
                    }
                    .thermal-slip-card {
                        width: 58mm !important;
                        max-width: 58mm !important;
                        margin: 0 auto 15px auto !important;
                        padding: 8px !important;
                        border: 1px dashed #000 !important;
                        page-break-inside: avoid !important;
                        break-inside: avoid !important;
                    }
                    .a4-slip-card {
                        width: 100% !important;
                        margin-bottom: 20px !important;
                        padding: 16px !important;
                        border: 2px solid #000 !important;
                        page-break-inside: avoid !important;
                        break-inside: avoid !important;
                    }
                }
            `}</style>

            <div
                style={{
                    background: 'white',
                    borderRadius: '20px',
                    width: '100%',
                    maxWidth: '850px',
                    maxHeight: '92vh',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    overflow: 'hidden'
                }}
            >
                {/* 🌟 HEADER (NO PRINT) */}
                <div
                    className="no-print"
                    style={{
                        padding: '16px 20px',
                        borderBottom: '1px solid #E2E8F0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'linear-gradient(135deg, #1E293B, #0F172A)',
                        color: 'white'
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ background: '#2563EB', padding: '8px', borderRadius: '10px', display: 'flex' }}>
                            <Printer size={20} color="white" />
                        </div>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '900' }}>
                                मतदाता सूचना पर्ची (Voter Slip Printer)
                            </h3>
                            <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#94A3B8' }}>
                                {candidateName} ({partyName}) • {assemblyName}
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#CBD5E1', padding: '6px', borderRadius: '50%', cursor: 'pointer' }}
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* 🎛️ CONTROLS & SLOGAN BAR (NO PRINT) */}
                <div
                    className="no-print"
                    style={{
                        padding: '12px 20px',
                        background: '#F8FAFC',
                        borderBottom: '1px solid #E2E8F0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px'
                    }}
                >
                    {/* TOP CONTROLS: SINGLE VS FAMILY + FORMAT */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        {/* Print Mode Selector */}
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                                type="button"
                                onClick={() => setPrintMode('single')}
                                style={{
                                    padding: '8px 14px',
                                    borderRadius: '10px',
                                    border: printMode === 'single' ? '2px solid #2563EB' : '1px solid #CBD5E1',
                                    background: printMode === 'single' ? '#EFF6FF' : 'white',
                                    color: printMode === 'single' ? '#1D4ED8' : '#475569',
                                    fontWeight: '800',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                <User size={15} />
                                <span>केवल यह मतदाता (1)</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setPrintMode('family')}
                                style={{
                                    padding: '8px 14px',
                                    borderRadius: '10px',
                                    border: printMode === 'family' ? '2px solid #059669' : '1px solid #CBD5E1',
                                    background: printMode === 'family' ? '#ECFDF5' : 'white',
                                    color: printMode === 'family' ? '#047857' : '#475569',
                                    fontWeight: '800',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px'
                                }}
                            >
                                <Users size={15} />
                                <span>पूरे परिवार की पर्चियां ({familyMembers.length > 0 ? familyMembers.length : 1})</span>
                            </button>
                        </div>

                        {/* Format Mode: Thermal vs A4 */}
                        <div style={{ display: 'flex', gap: '6px', background: '#E2E8F0', padding: '3px', borderRadius: '10px' }}>
                            <button
                                type="button"
                                onClick={() => setFormatMode('thermal')}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: formatMode === 'thermal' ? '#FFFFFF' : 'transparent',
                                    color: formatMode === 'thermal' ? '#0F172A' : '#64748B',
                                    fontWeight: '900',
                                    fontSize: '11.5px',
                                    cursor: 'pointer',
                                    boxShadow: formatMode === 'thermal' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                }}
                            >
                                🧾 58mm/80mm थर्मल पर्ची
                            </button>
                            <button
                                type="button"
                                onClick={() => setFormatMode('a4')}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: formatMode === 'a4' ? '#FFFFFF' : 'transparent',
                                    color: formatMode === 'a4' ? '#0F172A' : '#64748B',
                                    fontWeight: '900',
                                    fontSize: '11.5px',
                                    cursor: 'pointer',
                                    boxShadow: formatMode === 'a4' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
                                }}
                            >
                                📄 A4 स्टैंडर्ड
                            </button>
                        </div>
                    </div>

                    {/* SLOGAN EDIT BAR */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#FFFFFF', border: '1px solid #CBD5E1', padding: '6px 12px', borderRadius: '10px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '900', color: '#D97706', whiteSpace: 'nowrap' }}>
                            🚩 पर्ची का नारा:
                        </span>
                        {isEditingSlogan ? (
                            <input
                                type="text"
                                value={slogan}
                                onChange={(e) => setSlogan(e.target.value)}
                                autoFocus
                                style={{ flex: 1, padding: '4px 8px', border: '1px solid #3B82F6', borderRadius: '6px', fontSize: '12px', fontWeight: '800' }}
                            />
                        ) : (
                            <span style={{ flex: 1, fontSize: '12px', fontWeight: '800', color: '#1E293B', fontStyle: 'italic' }}>
                                "{slogan || 'कोई नारा नहीं'}"
                            </span>
                        )}
                        <button
                            type="button"
                            disabled={isSavingSlogan}
                            onClick={async () => {
                                if (isEditingSlogan) {
                                    setIsSavingSlogan(true);
                                    try {
                                        if (assemblyId) {
                                            const { updateAssemblySettings } = await import('@/app/actions/settings');
                                            await updateAssemblySettings(assemblyId, { campaignTags: slogan.trim() });
                                        }
                                        if (onSloganChange) onSloganChange(slogan.trim());
                                    } catch (e) {
                                        console.error('Failed to save slogan:', e);
                                    } finally {
                                        setIsSavingSlogan(false);
                                        setIsEditingSlogan(false);
                                    }
                                } else {
                                    setIsEditingSlogan(true);
                                }
                            }}
                            style={{ background: '#EFF6FF', color: '#2563EB', border: '1px solid #BFDBFE', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                        >
                            {isSavingSlogan ? <Loader2 size={12} className="animate-spin" /> : <Edit3 size={12} />}
                            {isSavingSlogan ? 'सेव हो रहा है...' : (isEditingSlogan ? 'सुरक्षित करें' : 'नारा बदलें')}
                        </button>
                    </div>

                    {/* BLUETOOTH STATUS BANNER (IF CONNECTING/PRINTING) */}
                    {btStatus && (
                        <div style={{ padding: '8px 12px', borderRadius: '8px', background: btSuccess ? '#DCFCE7' : '#EFF6FF', border: btSuccess ? '1px solid #86EFAC' : '1px solid #BFDBFE', color: btSuccess ? '#166534' : '#1D4ED8', fontSize: '12px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {btConnecting ? <Loader2 size={14} className="animate-spin" /> : (btSuccess ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />)}
                            <span>{btStatus}</span>
                        </div>
                    )}
                </div>

                {/* 🖨️ PRINTABLE SLIPS AREA */}
                <div
                    id="voter-slip-print-area"
                    style={{
                        padding: formatMode === 'thermal' ? '16px 8px' : '20px',
                        overflowY: 'auto',
                        flex: 1,
                        background: '#E2E8F0',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '16px'
                    }}
                >
                    {votersToPrint.map((v, idx) => {
                        const nameHi = v.nameHi || v.name || 'Unknown';
                        const nameEn = v.nameEn || v.name || '';
                        const relNameHi = v.relativeNameHi || v.relativeName || '';
                        const relNameEn = v.relativeNameEn || v.relativeName || '';
                        const relation = v.relationType === 'Father' ? 'पिता' : (v.relationType === 'Husband' ? 'पति' : 'संरक्षक');
                        const boothNum = v.boothNumber || 1;
                        const boothNm = resolveBoothName(v);
                        const epicNo = v.epic || 'N/A';
                        const houseNo = v.houseNumber || '-';
                        const village = v.villageHi || v.village || '';
                        const age = v.age || '-';
                        const gender = v.gender === 'F' ? 'महिला' : 'पुरुष';
                        const serialNo = v.serialNumber || v.serialNo || (idx + 1);

                        // 🧾 THERMAL RECEIPT SLIP VIEW (58mm/80mm)
                        if (formatMode === 'thermal') {
                            return (
                                <div
                                    key={v.id || idx}
                                    className="thermal-slip-card"
                                    style={{
                                        width: '320px',
                                        maxWidth: '100%',
                                        background: '#FFFFFF',
                                        border: '1.5px dashed #0F172A',
                                        borderRadius: '8px',
                                        padding: '14px 12px',
                                        fontFamily: 'monospace, system-ui, sans-serif',
                                        color: '#000000',
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                    }}
                                >
                                    {/* CANDIDATE HEADER WITH PHOTO & LOGO */}
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                        {candidatePhoto ? (
                                             <img src={candidatePhoto} alt="Candidate" style={{ width: '46px', height: '46px', borderRadius: '8px', objectFit: 'cover', border: '1px solid #000' }} />
                                        ) : <div style={{ width: '46px', height: '46px', border: '1px dashed #000' }} />}

                                        <div style={{ textAlign: 'center', flex: 1, padding: '0 6px' }}>
                                            <div style={{ fontSize: '15px', fontWeight: '950', lineHeight: 1.1 }}>
                                                {candidateName}
                                            </div>
                                            <div style={{ fontSize: '11px', fontWeight: '800', marginTop: '2px' }}>
                                                {partyName}
                                            </div>
                                            <div style={{ fontSize: '9.5px', color: '#444' }}>
                                                {assemblyName}
                                            </div>
                                        </div>

                                        {activePartyLogo ? (
                                            <img src={activePartyLogo} alt="Symbol" style={{ width: '44px', height: '44px', objectFit: 'contain' }} />
                                        ) : <div style={{ width: '44px', height: '44px' }} />}
                                    </div>

                                    {/* SLOGAN */}
                                    {slogan && (
                                        <div style={{ textAlign: 'center', fontSize: '11px', fontWeight: '900', borderTop: '1px solid #000', borderBottom: '1px solid #000', padding: '4px 0', margin: '6px 0', fontStyle: 'italic' }}>
                                            "{slogan}"
                                        </div>
                                    )}

                                    {/* SLIP TITLE */}
                                    <div style={{ textAlign: 'center', fontSize: '12px', fontWeight: '900', margin: '6px 0 8px' }}>
                                        ★ मतदाता सूचना पर्ची ★
                                    </div>

                                    {/* VOTER DETAILS */}
                                    <div style={{ fontSize: '12px', lineHeight: 1.4, borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '8px 0' }}>
                                        {/* 🏛️ PROMINENT BOOTH NUMBER & BOOTH NAME */}
                                        <div style={{ background: '#F8FAFC', border: '1.5px solid #0F172A', borderRadius: '6px', padding: '6px 8px', marginBottom: '8px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: '#0F172A' }}>भाग / बूथ संख्या:</span>
                                                <span style={{ fontWeight: '950', fontSize: '15px', color: '#0F172A' }}>#{boothNum}</span>
                                            </div>
                                            <div style={{ marginTop: '3px', fontSize: '12px', borderTop: '1px dashed #94A3B8', paddingTop: '3px', lineHeight: 1.3 }}>
                                                <span style={{ color: '#475569', fontSize: '10.5px', fontWeight: 'bold', display: 'block' }}>बूथ / मतदान केंद्र का नाम:</span>
                                                <b style={{ color: '#0F172A', fontSize: '12px' }}>{boothNm}</b>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', margin: '2px 0' }}>
                                            <span><b>क्रम संख्या (Sr.):</b></span>
                                            <span style={{ fontWeight: '950', fontSize: '15px' }}>#{serialNo}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span>पहचान पत्र (EPIC):</span>
                                            <span style={{ fontWeight: '900' }}>{epicNo}</span>
                                        </div>
                                        <div style={{ marginTop: '4px', borderTop: '1px dotted #ccc', paddingTop: '4px' }}>
                                            <div>मतदाता: <b>{nameHi}</b> {nameEn && nameEn !== nameHi ? `(${nameEn})` : ''}</div>
                                            {relNameHi && <div>{relation}: {relNameHi}</div>}
                                            {v.fullAddressHi ? (
                                                <div style={{ fontSize: '11px', margin: '2px 0' }}>पता: <b>{v.fullAddressHi}</b></div>
                                            ) : (
                                                <div>मकान/गांव/वार्ड: #{houseNo}, {village}</div>
                                            )}
                                            <div>आयु/लिंग: {age} वर्ष / {gender}</div>
                                        </div>
                                    </div>

                                    {/* FOOTER APPEAL */}
                                    <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '11px', fontWeight: '900' }}>
                                        ★ कृपया अपना बहुमूल्य वोट देकर {candidateName} ({partyName}) को भारी मतों से विजयी बनाएं ★
                                    </div>
                                </div>
                            );
                        }

                        // 📄 A4 STANDARD CARD VIEW
                        return (
                            <div
                                key={v.id || idx}
                                className="a4-slip-card"
                                style={{
                                    width: '100%',
                                    maxWidth: '680px',
                                    background: 'white',
                                    border: '2px solid #1E293B',
                                    borderRadius: '14px',
                                    padding: '16px 20px',
                                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                                }}
                            >
                                {/* HEADER WITH BRANDING */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #0F172A', paddingBottom: '10px', marginBottom: '12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        {candidatePhoto && (
                                            <img src={candidatePhoto} alt="Candidate" style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', border: '1.5px solid #0F172A' }} />
                                        )}
                                        <div>
                                            <div style={{ fontSize: '16px', fontWeight: '950', color: '#0F172A' }}>
                                                {candidateName}
                                            </div>
                                            <div style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB' }}>
                                                {partyName} • {assemblyName}
                                            </div>
                                        </div>
                                    </div>

                                    {activePartyLogo && (
                                        <img src={activePartyLogo} alt="Party Logo" style={{ width: '46px', height: '46px', objectFit: 'contain' }} />
                                    )}
                                </div>

                                {slogan && (
                                    <div style={{ textAlign: 'center', fontSize: '12px', fontWeight: '800', color: '#B45309', background: '#FEF3C7', padding: '4px 10px', borderRadius: '6px', marginBottom: '10px' }}>
                                        🚩 "{slogan}"
                                    </div>
                                )}

                                {/* VOTER DETAILS GRID */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: '12px', fontSize: '13px' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                        <div>मतदाता: <b style={{ color: '#0F172A' }}>{nameHi}</b> {nameEn && nameEn !== nameHi ? `(${nameEn})` : ''}</div>
                                        <div>{relation}: <b>{relNameHi}</b></div>
                                        {v.fullAddressHi ? (
                                            <div style={{ wordBreak: 'break-word', color: '#1E293B' }}>पता: <b>{v.fullAddressHi}</b></div>
                                        ) : (
                                            <div>मकान/गांव/वार्ड: <b>#{houseNo}, {village}</b></div>
                                        )}
                                        <div style={{ color: '#475569', fontSize: '12px' }}>आयु / लिंग: <b>{age} वर्ष / {gender}</b></div>
                                    </div>

                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', padding: '6px 8px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontSize: '11px', color: '#1E40AF', fontWeight: '700' }}>EPIC सं.:</span>
                                            <span style={{ fontWeight: '900', color: '#1D4ED8' }}>{epicNo}</span>
                                        </div>
                                        <div style={{ background: '#F8FAFC', border: '1.5px solid #1E293B', borderRadius: '6px', padding: '6px 8px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <span style={{ fontSize: '12px', color: '#1E293B', fontWeight: '800' }}>भाग / बूथ संख्या:</span>
                                                <b style={{ fontSize: '15px', color: '#1E293B' }}>#{boothNum}</b>
                                            </div>
                                            <div style={{ marginTop: '3px', fontSize: '12px', borderTop: '1px dashed #CBD5E1', paddingTop: '3px', lineHeight: 1.3 }}>
                                                <span style={{ fontSize: '10.5px', color: '#64748B', fontWeight: '700', display: 'block' }}>बूथ का नाम (मतदान स्थल):</span>
                                                <b style={{ color: '#0F172A' }}>{boothNm}</b>
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#FEF2F2', border: '1px solid #FECACA', padding: '4px 8px', borderRadius: '6px' }}>
                                            <span style={{ fontSize: '12px', fontWeight: '800', color: '#991B1B' }}>क्रम संख्या:</span>
                                            <b style={{ fontSize: '16px', color: '#DC2626' }}>#{serialNo}</b>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ borderTop: '1px dashed #CBD5E1', marginTop: '10px', paddingTop: '6px', fontSize: '11px', color: '#059669', fontWeight: '900', textAlign: 'center' }}>
                                    ★ कृपया अपना बहुमूल्य वोट देकर {candidateName} ({partyName}) को भारी मतों से विजयी बनाएं ★
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* 🔘 FOOTER ACTIONS (NO PRINT) */}
                <div
                    className="no-print"
                    style={{
                        padding: '14px 20px',
                        borderTop: '1px solid #E2E8F0',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        background: 'white',
                        flexWrap: 'wrap',
                        gap: '10px'
                    }}
                >
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '800' }}>
                        कुल <b>{votersToPrint.length}</b> पर्ची प्रिंट के लिए तैयार हैं
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{
                                padding: '9px 16px',
                                borderRadius: '10px',
                                border: '1px solid #CBD5E1',
                                background: '#F8FAFC',
                                color: '#475569',
                                fontWeight: '800',
                                fontSize: '12px',
                                cursor: 'pointer'
                            }}
                        >
                            रद्द करें
                        </button>

                        {/* 🔵 DIRECT BLUETOOTH THERMAL PRINTER BUTTON */}
                        <button
                            type="button"
                            disabled={btConnecting}
                            onClick={handleBluetoothPrint}
                            style={{
                                padding: '9px 18px',
                                borderRadius: '10px',
                                border: 'none',
                                background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                                color: 'white',
                                fontWeight: '900',
                                fontSize: '13px',
                                cursor: btConnecting ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: '0 3px 10px rgba(2, 132, 199, 0.3)'
                            }}
                        >
                            <Bluetooth size={16} />
                            <span>{btConnecting ? 'कनेक्ट हो रहा...' : '🔵 ब्लूटूथ थर्मल प्रिंट'}</span>
                        </button>

                        {/* 🖨️ SYSTEM PRINT / PDF BUTTON */}
                        <button
                            type="button"
                            onClick={handleStandardPrint}
                            style={{
                                padding: '9px 18px',
                                borderRadius: '10px',
                                border: 'none',
                                background: 'linear-gradient(135deg, #2563EB, #1D4ED8)',
                                color: 'white',
                                fontWeight: '900',
                                fontSize: '13px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                boxShadow: '0 3px 10px rgba(37, 99, 235, 0.3)'
                            }}
                        >
                            <Printer size={16} />
                            <span>प्रिंट / PDF सेव</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
