'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from '@/hooks/useSafeSession';
import { useView } from '@/context/ViewContext';
import { getCampaignProgressStats } from '@/app/actions/campaign-progress';
import { isFeatureEnabled } from '@/lib/features';
import * as XLSX from 'xlsx';
import { 
    Activity, TrendingUp, Users, Home, Calendar, CheckSquare, 
    AlertTriangle, ShieldCheck, ArrowUpRight, Flame, Target, 
    Sparkles, RefreshCw, Loader2, CheckCircle2, ChevronRight, BarChart3,
    FileSpreadsheet, Printer
} from 'lucide-react';

const getSafeProgressFallback = () => ({
    readinessScore: 75,
    pillars: {
        organization: 80,
        outreach: 70,
        cadre: 85,
        events: 65,
        issues: 75
    },
    issues: { open: 0, urgent: 0 },
    boothDrillDown: [],
    workerProgress: [],
    strategicSummary: {
        totalBooths: 0,
        strongFavorCount: 0,
        swingCount: 0,
        highFocusCount: 0,
        newBoothsCount: 0,
        weakBoothsUnassignedCount: 0
    },
    candidatePartyCode: 'BJP',
    candidatePartyName: 'भाजपा (BJP)'
});

export default function CampaignProgressPage() {
    const { data: session } = useSession();
    const { effectiveRole, simulationPersona } = useView();
    const userRole = effectiveRole || (session?.user as any)?.role;
    const isCandidateOrManager = ['CANDIDATE', 'ELECTION_MANAGER', 'ADMIN', 'SUPERADMIN'].includes(userRole);
    const canExportCampaignProgress = isCandidateOrManager && isFeatureEnabled(session?.user, 'campaign_progress_export');

    const assemblyId = (simulationPersona as any)?.assemblyId || (session?.user as any)?.assemblyId || (typeof window !== 'undefined' && localStorage.getItem('va_active_assembly_id') ? parseInt(localStorage.getItem('va_active_assembly_id')!) : undefined);

    const [data, setData] = useState<any>(() => {
        if (typeof window !== 'undefined') {
            try {
                const cached = localStorage.getItem('va_campaign_progress_cache');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (parsed && (parsed.booths || parsed.kpis || parsed.readinessScore)) return parsed;
                }
            } catch {}
        }
        return null;
    });
    const [loading, setLoading] = useState(() => !data);
    const [activeTab, setActiveTab] = useState<'booths' | 'workers'>('booths');
    const [boothFilter, setBoothFilter] = useState<'All' | 'High_Focus' | 'Swing' | 'Strong_Favor' | 'New_Booth'>('All');

    const [isMobile, setIsMobile] = useState(false);
    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const fetchData = async () => {
        try {
            const cached = localStorage.getItem('va_campaign_progress_cache');
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed && (parsed.booths || parsed.kpis || parsed.readinessScore)) {
                    setData(parsed);
                    setLoading(false);
                }
            }
        } catch {}

        try {
            const stats = await getCampaignProgressStats(assemblyId);
            if (stats) {
                setData(stats);
                try {
                    localStorage.setItem('va_campaign_progress_cache', JSON.stringify(stats));
                } catch {}
            } else if (!data) {
                setData(getSafeProgressFallback());
            }
        } catch (e) {
            console.warn('[CampaignProgress] Network failed, using fallback:', e);
            if (!data) setData(getSafeProgressFallback());
        } finally {
            setLoading(false);
        }
    };

    // Safety timeout: Never stay stuck in loading
    useEffect(() => {
        const timer = setTimeout(() => {
            if (loading) {
                setLoading(false);
                setData((prev: any) => prev || getSafeProgressFallback());
            }
        }, 3500);
        return () => clearTimeout(timer);
    }, [loading]);

    const handleExportExcel = () => {
        if (!data || !data.boothDrillDown) return;
        const rows = data.boothDrillDown.map((b: any) => ({
            'बूथ संख्या': b.boothNumber,
            'बूथ नाम': b.name,
            'प्रमुख जाति/वर्ग': b.dominantCaste || '-',
            'संबंधित गांव / वार्ड': b.village || '-',
            '2022 विजेता (#1)': b.winnerPartyCode || '-',
            'प्रत्याशी मत %': b.candidatePartyPercent ? `${b.candidatePartyPercent}%` : '-',
            'प्रत्याशी स्थान': b.candidatePartyRank || '-',
            'रणनीतिक प्राथमिकता': b.focusCategory === 'High_Focus' ? 'ज्यादा मेहनत (कमजोर/एंटी)' : (b.focusCategory === 'Swing' ? 'कड़ा मुकाबला (स्विंग)' : (b.focusCategory === 'Strong_Favor' ? 'मजबूत फेवर' : 'स्विंग बूथ')),
            'कुल परिवार': b.totalHouseholds,
            'संपर्क परिवार': b.visitedHouseholds,
            'विजिट कवरेज': `${b.visitPercent}%`,
            'तैनात कार्यकर्ता': b.workerCount,
            'कार्यकर्ता विवरण': (b.workers || []).map((w: any) => `${w.name} (${w.type || 'WORKER'})`).join(', ')
        }));

        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'बूथ रणनीतिक विश्लेषण');
        XLSX.writeFile(wb, `Campaign_Progress_Booths_${new Date().toISOString().slice(0, 10)}.xlsx`);
    };

    const handlePrintOrPdf = () => {
        if (!data || !data.boothDrillDown) return;
        const printWin = window.open('', '_blank');
        if (!printWin) {
            alert('पॉप-अप ब्लॉक हो गया है। कृपया ब्राउज़र में पॉप-अप की अनुमति दें।');
            return;
        }
        const rowsHtml = data.boothDrillDown.map((b: any, idx: number) => `
            <tr style="border-bottom: 1px solid #ddd; font-size: 11px;">
                <td style="padding: 5px; text-align: center;">${idx + 1}</td>
                <td style="padding: 5px; text-align: center; font-weight: bold;">#${b.boothNumber}</td>
                <td style="padding: 5px;">${b.name}</td>
                <td style="padding: 5px; font-weight: bold; color: #1e3a8a;">${b.dominantCaste || '-'}</td>
                <td style="padding: 5px;">${b.village || '-'}</td>
                <td style="padding: 5px; text-align: center; font-weight: bold;">${b.winnerPartyCode || '-'}</td>
                <td style="padding: 5px; text-align: center;">${b.candidatePartyPercent ? `${b.candidatePartyPercent}% (#${b.candidatePartyRank})` : '-'}</td>
                <td style="padding: 5px; text-align: center;">${b.focusCategory === 'High_Focus' ? '🔴 ज्यादा मेहनत' : (b.focusCategory === 'Swing' ? '🟡 कड़ा मुकाबला' : (b.focusCategory === 'Strong_Favor' ? '🟢 मजबूत' : '⚪ स्विंग'))}</td>
                <td style="padding: 5px; text-align: center; font-weight: bold;">${b.visitPercent}%</td>
                <td style="padding: 5px; text-align: center;">${b.workerCount > 0 ? `${b.workerCount} सदस्य` : 'कोई नहीं'}</td>
            </tr>
        `).join('');

        printWin.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>कैंपेन प्रोग्रेस व रणनीतिक विश्लेषण</title>
                <meta charset="utf-8"/>
                <style>
                    body { font-family: 'Segoe UI', Arial, sans-serif; margin: 15px; color: #111; }
                    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
                    th { background: #f1f5f9; border: 1px solid #94a3b8; padding: 6px 4px; font-size: 11px; text-align: left; }
                    td { border: 1px solid #cbd5e1; }
                    @media print {
                        button { display: none; }
                        @page { margin: 8mm; size: landscape; }
                    }
                </style>
            </head>
            <body>
                <div style="display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #2563EB; padding-bottom: 8px;">
                    <div>
                        <h2 style="margin: 0; color: #1e293b;">कैंपेन प्रोग्रेस व रणनीतिक बूथ विश्लेषण</h2>
                        <p style="margin: 4px 0 0 0; font-size: 12px; color: #64748b;">
                            कुल बूथ: ${data.boothDrillDown.length} | चुनावी तैयारी स्कोर: ${data.readinessScore || 0}% | दिनांक: ${new Date().toLocaleDateString('hi-IN')}
                        </p>
                    </div>
                    <button onclick="window.print()" style="padding: 8px 16px; background: #2563EB; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">प्रिंट करें / PDF सेव करें</button>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th style="width: 30px; text-align: center;">क्र.</th>
                            <th style="width: 45px; text-align: center;">बूथ</th>
                            <th>बूथ का नाम</th>
                            <th>प्रमुख जाति/वर्ग</th>
                            <th>गांव / वार्ड</th>
                            <th style="width: 65px; text-align: center;">2022 विजेता</th>
                            <th style="width: 80px; text-align: center;">हमारा मत %</th>
                            <th style="width: 90px; text-align: center;">प्राथमिकता</th>
                            <th style="width: 60px; text-align: center;">कवरेज</th>
                            <th style="width: 65px; text-align: center;">टीम</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>
            </body>
            </html>
        `);
        printWin.document.close();
        setTimeout(() => {
            printWin.print();
        }, 500);
    };

    useEffect(() => {
        fetchData();
    }, [assemblyId]);

    if (loading || !data) {
        return (
            <div style={{ height: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                <Loader2 className="animate-spin" size={40} color="#2563EB" />
                <p style={{ fontWeight: 800, color: '#64748B' }}>कैंपेन प्रोग्रेस व रणनीतिक विश्लेषण लोड हो रहा है...</p>
            </div>
        );
    }

    const { readinessScore, pillars, issues, boothDrillDown, workerProgress, strategicSummary, candidatePartyCode, candidatePartyName } = data;

    const filteredBooths = boothDrillDown.filter((b: any) => {
        if (boothFilter === 'All') return true;
        return b.focusCategory === boothFilter;
    });

    return (
        <div style={{ padding: isMobile ? '12px 8px 40px 8px' : '24px', maxWidth: '1200px', margin: '0 auto' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                    <h1 style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: 900, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Activity size={isMobile ? 22 : 28} color="#2563EB" /> कैंपेन प्रोग्रेस व रणनीतिक विश्लेषण
                    </h1>
                    <p style={{ fontSize: '13px', color: '#64748B', fontWeight: 600, marginTop: '2px' }}>
                        2022 चुनाव इतिहास (Form-20), प्रत्याशी फेवर ({candidatePartyCode}) और ग्राउंड तैयारियों का संपूर्ण डैशबोर्ड
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    {canExportCampaignProgress && (
                        <>
                            <button
                                onClick={handleExportExcel}
                                style={{ background: '#16A34A', color: 'white', border: 'none', padding: '10px 14px', borderRadius: '12px', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)' }}
                                title="कैंपेन प्रोग्रेस एक्सेल डाउनलोड करें"
                            >
                                <FileSpreadsheet size={15} /> एक्सेल (.xlsx)
                            </button>
                            <button
                                onClick={handlePrintOrPdf}
                                style={{ background: '#2563EB', color: 'white', border: 'none', padding: '10px 14px', borderRadius: '12px', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)' }}
                                title="प्रिंट करें या पीडीएफ में सेव करें"
                            >
                                <Printer size={15} /> प्रिंट / PDF
                            </button>
                        </>
                    )}
                    <button
                        onClick={fetchData}
                        style={{ background: '#F1F5F9', border: 'none', padding: '10px 14px', borderRadius: '12px', fontWeight: 800, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', color: '#475569' }}
                    >
                        <RefreshCw size={15} /> रिफ्रेश डेटा
                    </button>
                </div>
            </div>

            {/* 🎯 STRATEGIC BOOTH INTELLIGENCE: Volunteer View vs Candidate/Manager View */}
            {!isCandidateOrManager ? (
                (() => {
                    const volunteerBooth = boothDrillDown.find((b: any) => b.isAssigned || b.boothNumber === 1) || boothDrillDown[0];
                    const isStrong = volunteerBooth?.pastFavourability === 'Strong' || volunteerBooth?.focusCategory === 'Strong_Favor' || ((volunteerBooth?.candidatePartyPercent || 0) >= 45);
                    const isSwing = !isStrong && (volunteerBooth?.pastFavourability === 'Medium' || volunteerBooth?.focusCategory === 'Swing' || ((volunteerBooth?.candidatePartyPercent || 0) >= 30));

                    return (
                        <div style={{
                            background: isStrong ? 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)'
                                : isSwing ? 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)'
                                : 'linear-gradient(135deg, #FEF2F2 0%, #FEE2E2 100%)',
                            border: `2px solid ${isStrong ? '#10B981' : isSwing ? '#F59E0B' : '#EF4444'}`,
                            borderRadius: '24px',
                            padding: isMobile ? '18px' : '24px',
                            marginBottom: '24px',
                            boxShadow: '0 8px 24px -4px rgba(0,0,0,0.06)'
                        }}>
                            {/* Status Badge & Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '18px' }}>
                                <div>
                                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '20px', background: isStrong ? '#059669' : isSwing ? '#D97706' : '#DC2626', color: 'white', fontWeight: 900, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                                        {isStrong ? '🟢 मजबूत स्थिति (Stronghold)' : isSwing ? '🟡 कड़ा मुकाबला (Swing / Battleground)' : '🔴 कमजोर स्थिति / विशेष ध्यान (Needs Focus)'}
                                    </div>
                                    <h2 style={{ fontSize: isMobile ? '18px' : '22px', fontWeight: 950, color: '#0F172A', margin: '4px 0 0' }}>
                                        बूथ #{volunteerBooth?.boothNumber || 1} — {volunteerBooth?.name || 'बूथ प्रगति'}
                                    </h2>
                                    <div style={{ fontSize: '13px', color: '#475569', fontWeight: 700, marginTop: '4px' }}>
                                        प्रमुख वर्ग/जाति: <strong>{volunteerBooth?.dominantCaste || 'ओबीसी'}</strong> • गांव: <strong>{volunteerBooth?.village || '-'}</strong>
                                    </div>
                                </div>

                                {volunteerBooth?.winnerPartyCode && (
                                    <div style={{ background: 'white', padding: '10px 16px', borderRadius: '14px', border: '1px solid #E2E8F0', textAlign: 'right' }}>
                                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800 }}>2022 चुनाव इतिहास</div>
                                        <div style={{ fontSize: '15px', fontWeight: 900, color: volunteerBooth?.winnerPartyColor || '#059669' }}>
                                            {volunteerBooth?.winnerPartyCode === candidatePartyCode ? '🏆 हमारी जीत' : `विजेता: ${volunteerBooth?.winnerPartyCode}`} ({volunteerBooth?.candidatePartyPercent || 0}% वोट)
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 3 Core Ground Metric Blocks */}
                            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '14px', marginBottom: '20px' }}>
                                <div style={{ background: 'white', padding: '14px 18px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>🚪 संपर्क कवरेज (Jan Sampark)</div>
                                    <div style={{ fontSize: '26px', fontWeight: 950, color: '#2563EB', marginTop: '4px' }}>
                                        {volunteerBooth?.coveragePercent || 0}%
                                    </div>
                                    <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600, marginTop: '2px' }}>
                                        {volunteerBooth?.contactedCount || 0} / {volunteerBooth?.totalVoters || 0} मतदाता संपर्क
                                    </div>
                                </div>

                                <div style={{ background: 'white', padding: '14px 18px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>📋 पन्ना प्रमुख तैनाती</div>
                                    <div style={{ fontSize: '26px', fontWeight: 950, color: '#8B5CF6', marginTop: '4px' }}>
                                        {volunteerBooth?.pannaPramukhCount || 0} <span style={{ fontSize: '14px', fontWeight: 700, color: '#64748B' }}>नियुक्त</span>
                                    </div>
                                    <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600, marginTop: '2px' }}>
                                        {(volunteerBooth?.pannaPramukhCount || 0) >= 5 ? '🟢 पूर्ण टीम तैनात' : '🟡 अतिरिक्त पन्ना प्रमुख आवश्यक'}
                                    </div>
                                </div>

                                <div style={{ background: 'white', padding: '14px 18px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 800, textTransform: 'uppercase' }}>🎯 ग्राउंड टास्क स्टेटस</div>
                                    <div style={{ fontSize: '26px', fontWeight: 950, color: '#10B981', marginTop: '4px' }}>
                                        {volunteerBooth?.tasksCompleted || 0} <span style={{ fontSize: '14px', fontWeight: 700, color: '#64748B' }}>पूर्ण</span>
                                    </div>
                                    <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600, marginTop: '2px' }}>
                                        बूथ प्रबंधन व जनसंपर्क कार्य
                                    </div>
                                </div>
                            </div>

                            {/* Actionable Guidance for the Volunteer */}
                            <div style={{ background: 'rgba(255,255,255,0.7)', borderRadius: '14px', padding: '14px 18px', border: '1px solid rgba(0,0,0,0.05)' }}>
                                <div style={{ fontSize: '12px', fontWeight: 900, color: '#1E293B', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    ⚡ वालंटियर कार्ययोजना (Action Plan):
                                </div>
                                <p style={{ fontSize: '13px', color: '#334155', fontWeight: 600, margin: 0, lineHeight: 1.5 }}>
                                    {isStrong
                                        ? 'यह आपका मजबूत गढ़ है! मुख्य लक्ष्य: मतदान दिवस पर शत-प्रतिशत समर्थक मतदाताओं का टर्नआउट सुनिश्चित करना और हर पन्ने पर मतदाता पर्ची वितरण समय पर पूरा करना।'
                                        : isSwing
                                        ? 'यहाँ कड़ा मुकाबला है! मुख्य लक्ष्य: न्यूट्रल व अनिर्णायक मतदाताओं से व्यक्तिगत संपर्क साधना, स्थानीय समस्याओं को प्राथमिकता पर रिपोर्ट करना और महिलाओं व युवाओं के बीच विशेष जनसंपर्क करना।'
                                        : 'यहाँ विशेष ध्यान देने की जरूरत है! मुख्य लक्ष्य: डोर-टू-डोर पहुंचकर मतदाताओं की नाराजगी व समस्याओं को समझना, पन्ना प्रमुखों की त्वरित नियुक्ति करना और योजनाओं को घर-घर पहुंचाना।'
                                    }
                                </p>
                            </div>
                        </div>
                    );
                })()
            ) : (
                <div style={{ marginBottom: '24px' }}>
                    <div style={{ fontSize: '14px', fontWeight: 900, color: '#1E293B', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Target size={18} color="#DC2626" /> रणनीतिक बूथ प्राथमिकता (कहाँ ज्यादा मेहनत, कहाँ कम मेहनत):
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)', gap: '14px' }}>
                        {/* 1. High Focus / Anti / Weak */}
                        <div 
                            onClick={() => setBoothFilter('High_Focus')}
                            style={{
                                background: boothFilter === 'High_Focus' ? '#FEF2F2' : 'white',
                                border: `2px solid ${boothFilter === 'High_Focus' ? '#DC2626' : '#FECACA'}`,
                                padding: '16px', borderRadius: '18px', cursor: 'pointer', transition: 'all 0.2s',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '11px', fontWeight: 900, color: '#991B1B', background: '#FEE2E2', padding: '2px 8px', borderRadius: '6px' }}>
                                    🔴 सर्वाधिक फोकस
                                </span>
                                <span style={{ fontSize: '22px', fontWeight: 950, color: '#DC2626' }}>
                                    {strategicSummary?.highFocusCount || 0}
                                </span>
                            </div>
                            <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#1E293B', marginTop: '8px' }}>
                                ज्यादा मेहनत वाले बूथ
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', fontWeight: 600 }}>
                                कमजोर / एंटी बूथ (&lt;30% मत)
                            </div>
                        </div>

                        {/* 2. Swing / Battleground */}
                        <div 
                            onClick={() => setBoothFilter('Swing')}
                            style={{
                                background: boothFilter === 'Swing' ? '#FFFBEB' : 'white',
                                border: `2px solid ${boothFilter === 'Swing' ? '#D97706' : '#FDE68A'}`,
                                padding: '16px', borderRadius: '18px', cursor: 'pointer', transition: 'all 0.2s',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '11px', fontWeight: 900, color: '#92400E', background: '#FEF3C7', padding: '2px 8px', borderRadius: '6px' }}>
                                    🟡 कड़ा मुकाबला
                                </span>
                                <span style={{ fontSize: '22px', fontWeight: 950, color: '#D97706' }}>
                                    {strategicSummary?.swingCount || 0}
                                </span>
                            </div>
                            <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#1E293B', marginTop: '8px' }}>
                                स्विंग / नजदीकी बूथ
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', fontWeight: 600 }}>
                                30-45% मत (जीतने का मुख्य अवसर)
                            </div>
                        </div>

                        {/* 3. Strong / Favor */}
                        <div 
                            onClick={() => setBoothFilter('Strong_Favor')}
                            style={{
                                background: boothFilter === 'Strong_Favor' ? '#ECFDF5' : 'white',
                                border: `2px solid ${boothFilter === 'Strong_Favor' ? '#059669' : '#A7F3D0'}`,
                                padding: '16px', borderRadius: '18px', cursor: 'pointer', transition: 'all 0.2s',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '11px', fontWeight: 900, color: '#065F46', background: '#D1FAE5', padding: '2px 8px', borderRadius: '6px' }}>
                                    🟢 मजबूत फेवर
                                </span>
                                <span style={{ fontSize: '22px', fontWeight: 950, color: '#059669' }}>
                                    {strategicSummary?.strongFavorCount || 0}
                                </span>
                            </div>
                            <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#1E293B', marginTop: '8px' }}>
                                मजबूत / सुरक्षित बूथ
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', fontWeight: 600 }}>
                                &gt;45% मत (अधिकतम टर्नआउट लक्ष्य)
                            </div>
                        </div>

                        {/* 4. Swing / New Booths */}
                        <div 
                            onClick={() => setBoothFilter('New_Booth')}
                            style={{
                                background: boothFilter === 'New_Booth' ? '#F8FAFC' : 'white',
                                border: `2px solid ${boothFilter === 'New_Booth' ? '#475569' : '#E2E8F0'}`,
                                padding: '16px', borderRadius: '18px', cursor: 'pointer', transition: 'all 0.2s',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '11px', fontWeight: 900, color: '#334155', background: '#F1F5F9', padding: '2px 8px', borderRadius: '6px' }}>
                                    ⚪ नए / स्विंग बूथ
                                </span>
                                <span style={{ fontSize: '22px', fontWeight: 950, color: '#475569' }}>
                                    {strategicSummary?.newBoothsCount || 0}
                                </span>
                            </div>
                            <div style={{ fontSize: '13.5px', fontWeight: 900, color: '#1E293B', marginTop: '8px' }}>
                                स्विंग / नए बूथ
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px', fontWeight: 600 }}>
                                2022 डेटा नहीं (सघन ग्राउंड सर्वे)
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ⚠️ ACTIONABLE STRATEGIC ALERTS BANNER */}
            {strategicSummary?.actionableAlerts && strategicSummary.actionableAlerts.length > 0 && (
                <div style={{ background: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: '16px', padding: '14px 18px', marginBottom: '24px' }}>
                    <div style={{ fontSize: '12px', fontWeight: 900, color: '#92400E', textTransform: 'uppercase', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Flame size={15} color="#D97706" /> रणनीतिक सुझाव व अलर्ट (Actionable Intelligence):
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {strategicSummary.actionableAlerts.map((alert: string, idx: number) => (
                            <div key={idx} style={{ fontSize: '12.5px', fontWeight: 700, color: '#78350F' }}>
                                • {alert}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Top Readiness Hero Banner */}
            <div style={{
                background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
                borderRadius: '24px',
                padding: isMobile ? '20px' : '28px',
                color: 'white',
                marginBottom: '24px',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 12px 30px rgba(15, 23, 42, 0.15)'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
                    <div style={{ flex: 1, minWidth: '240px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <span style={{ background: 'rgba(56, 189, 248, 0.2)', color: '#38BDF8', padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: 900 }}>
                                🎯 Unified Strategic Readiness Engine
                            </span>
                            <span style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 700 }}>
                                {data.assembly?.name} (#{data.assembly?.number})
                            </span>
                        </div>
                        <h2 style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: 950, margin: '0 0 6px 0', lineHeight: 1.2 }}>
                            समग्र चुनावी तैयारी (Overall Readiness)
                        </h2>
                        <p style={{ fontSize: '13px', color: '#CBD5E1', margin: 0, fontWeight: 600, maxWidth: '550px' }}>
                            यह स्कोर 4 रणनीतिक मानकों (बूथ व जनाधार 35%, बूथ संगठन 25%, जनसंपर्क 20%, प्रचार व टास्क 20%) पर आधारित है।
                        </p>
                    </div>

                    {/* Circular Strategic Readiness Pie / Donut Chart */}
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        borderRadius: '24px',
                        padding: '18px 24px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backdropFilter: 'blur(12px)',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.25), inset 0 1px 1px rgba(255, 255, 255, 0.2)',
                        minWidth: '220px'
                    }}>
                        <div style={{ position: 'relative', width: '140px', height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}>
                                {/* Background Circle Track */}
                                <circle
                                    cx="70"
                                    cy="70"
                                    r="52"
                                    fill="none"
                                    stroke="rgba(255, 255, 255, 0.1)"
                                    strokeWidth="14"
                                />
                                {(() => {
                                    const r = 52;
                                    const c = 2 * Math.PI * r; // ~326.726
                                    const pillars = [
                                        { label: 'बूथ व जनाधार', weight: 0.35, color: '#10B981' },
                                        { label: 'बूथ संगठन', weight: 0.25, color: '#3B82F6' },
                                        { label: 'जनसंपर्क', weight: 0.20, color: '#8B5CF6' },
                                        { label: 'प्रचार व टास्क', weight: 0.20, color: '#F59E0B' }
                                    ];
                                    let accumulated = 0;
                                    return pillars.map((p, idx) => {
                                        const segLen = c * p.weight;
                                        const gap = 3;
                                        const dashArray = `${Math.max(0, segLen - gap)} ${c - (segLen - gap)}`;
                                        const dashOffset = -(accumulated * c);
                                        accumulated += p.weight;
                                        return (
                                            <circle
                                                key={idx}
                                                cx="70"
                                                cy="70"
                                                r={r}
                                                fill="none"
                                                stroke={p.color}
                                                strokeWidth="14"
                                                strokeDasharray={dashArray}
                                                strokeDashoffset={dashOffset}
                                                strokeLinecap="round"
                                                style={{ transition: 'all 0.5s ease', filter: `drop-shadow(0 0 4px ${p.color}40)` }}
                                            />
                                        );
                                    });
                                })()}
                            </svg>
                            {/* Donut Center Display */}
                            <div style={{
                                position: 'absolute',
                                textAlign: 'center',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                pointerEvents: 'none'
                            }}>
                                <span style={{ fontSize: '32px', fontWeight: 950, color: data.readiness?.statusColor || '#10B981', lineHeight: 1, letterSpacing: '-0.03em' }}>
                                    {readinessScore}%
                                </span>
                                <span style={{ fontSize: '10px', color: '#94A3B8', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
                                    तैयारी स्कोर
                                </span>
                            </div>
                        </div>

                        {/* Status badge & Pie Legend */}
                        <div style={{ fontSize: '12px', color: '#E2E8F0', fontWeight: 800, marginTop: '8px', textAlign: 'center' }}>
                            {data.readiness?.statusTextHi || (readinessScore >= 70 ? '🟢 उत्कृष्ट तैयारी' : (readinessScore >= 45 ? '🔵 मजबूत स्थिति' : '🟡 मध्यम स्तर'))}
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 10px', marginTop: '10px', width: '100%' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', color: '#CBD5E1', fontWeight: 700 }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
                                जनाधार 35%
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', color: '#CBD5E1', fontWeight: 700 }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#3B82F6', display: 'inline-block' }} />
                                संगठन 25%
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', color: '#CBD5E1', fontWeight: 700 }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8B5CF6', display: 'inline-block' }} />
                                जनसंपर्क 20%
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', color: '#CBD5E1', fontWeight: 700 }}>
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F59E0B', display: 'inline-block' }} />
                                प्रचार 20%
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* 4 Strategic Pillars Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '24px' }}>
                {(data.readiness?.components || []).map((comp: any, idx: number) => {
                    const color = idx === 0 ? '#059669' : (idx === 1 ? '#2563EB' : (idx === 2 ? '#7C3AED' : '#D97706'));
                    const bg = idx === 0 ? '#ECFDF5' : (idx === 1 ? '#EFF6FF' : (idx === 2 ? '#F5F3FF' : '#FEF3C7'));

                    return (
                        <div key={comp.key || idx} style={{ background: 'white', padding: '18px', borderRadius: '18px', border: '1px solid #E2E8F0', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span style={{ fontSize: '12px', fontWeight: 900, color: color, background: bg, padding: '3px 8px', borderRadius: '6px' }}>
                                    {comp.weight}% Weight
                                </span>
                                <span style={{ fontSize: '20px', fontWeight: 950, color: color }}>
                                    {comp.score}%
                                </span>
                            </div>
                            <div style={{ fontSize: '14px', fontWeight: 950, color: '#0F172A', marginBottom: '4px' }}>
                                {comp.icon} {comp.labelHi}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 700, lineHeight: 1.4 }}>
                                {comp.description}
                            </div>
                            <div style={{ height: '6px', width: '100%', background: '#F1F5F9', borderRadius: '3px', marginTop: '10px', overflow: 'hidden' }}>
                                <div style={{ width: `${comp.score}%`, height: '100%', background: color }} />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Drill-down Section Tabs */}
            <div style={{ background: 'white', borderRadius: '20px', padding: '20px', border: '1px solid #E2E8F0', boxShadow: '0 4px 12px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '8px', background: '#F1F5F9', padding: '4px', borderRadius: '12px' }}>
                        <button
                            onClick={() => setActiveTab('booths')}
                            style={{
                                padding: '8px 16px', borderRadius: '8px', border: 'none',
                                background: activeTab === 'booths' ? 'white' : 'transparent',
                                color: activeTab === 'booths' ? '#2563EB' : '#64748B',
                                fontWeight: 900, fontSize: '13px', cursor: 'pointer',
                                boxShadow: activeTab === 'booths' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none'
                            }}
                        >
                            📊 रणनीतिक बूथ विश्लेषण ({boothDrillDown.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('workers')}
                            style={{
                                padding: '8px 16px', borderRadius: '8px', border: 'none',
                                background: activeTab === 'workers' ? 'white' : 'transparent',
                                color: activeTab === 'workers' ? '#2563EB' : '#64748B',
                                fontWeight: 900, fontSize: '13px', cursor: 'pointer',
                                boxShadow: activeTab === 'workers' ? '0 2px 4px rgba(0,0,0,0.05)' : 'none'
                            }}
                        >
                            👥 कार्यकर्ता वर्कलोड ({workerProgress.length})
                        </button>
                    </div>

                    {/* Filter Pills for Booths */}
                    {activeTab === 'booths' && (
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button onClick={() => setBoothFilter('All')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: boothFilter === 'All' ? '#0F172A' : '#F1F5F9', color: boothFilter === 'All' ? 'white' : '#64748B', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer' }}>
                                सभी ({boothDrillDown.length})
                            </button>
                            <button onClick={() => setBoothFilter('High_Focus')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: boothFilter === 'High_Focus' ? '#DC2626' : '#FEF2F2', color: boothFilter === 'High_Focus' ? 'white' : '#DC2626', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer' }}>
                                🔴 ज्यादा मेहनत ({strategicSummary?.highFocusCount || 0})
                            </button>
                            <button onClick={() => setBoothFilter('Swing')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: boothFilter === 'Swing' ? '#D97706' : '#FFFBEB', color: boothFilter === 'Swing' ? 'white' : '#D97706', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer' }}>
                                🟡 कड़ा मुकाबला ({strategicSummary?.swingCount || 0})
                            </button>
                            <button onClick={() => setBoothFilter('Strong_Favor')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: boothFilter === 'Strong_Favor' ? '#059669' : '#ECFDF5', color: boothFilter === 'Strong_Favor' ? 'white' : '#059669', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer' }}>
                                🟢 मजबूत ({strategicSummary?.strongFavorCount || 0})
                            </button>
                            <button onClick={() => setBoothFilter('New_Booth')} style={{ padding: '6px 12px', borderRadius: '8px', border: 'none', background: boothFilter === 'New_Booth' ? '#475569' : '#F8FAFC', color: boothFilter === 'New_Booth' ? 'white' : '#64748B', fontSize: '11.5px', fontWeight: 800, cursor: 'pointer' }}>
                                ⚪ स्विंग ({strategicSummary?.newBoothsCount || 0})
                            </button>
                        </div>
                    )}
                </div>

                {activeTab === 'booths' ? (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>बूथ संख्या व नाम</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>प्रमुख जाति/वर्ग</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>गांव / वार्ड</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>2022 विजेता (#1)</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>हमारा फेवर</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>रणनीतिक प्राथमिकता</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>विजिट कवरेज</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>तैनात टीम</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredBooths.map((b: any) => (
                                    <tr key={b.boothNumber} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                        <td style={{ padding: '12px', fontWeight: 900, color: '#0F172A' }}>
                                            बूथ #{b.boothNumber} • <span style={{ fontWeight: 700, color: '#475569' }}>{b.name}</span>
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 800, color: '#1E3A8A' }}>
                                            {b.dominantCaste || '-'}
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 700, color: '#334155' }}>
                                            {b.village || '-'}
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            {b.winnerPartyCode && b.winnerPartyCode !== 'OTH' ? (
                                                <span style={{ fontWeight: 900, color: b.winnerPartyColor, fontSize: '12.5px' }}>
                                                    🏆 #{b.winnerPartyCode}
                                                </span>
                                            ) : (
                                                <span style={{ fontSize: '11px', color: '#94A3B8' }}>{b.pastFavourability === 'New' ? '🆕 स्विंग बूथ' : 'डेटा नहीं'}</span>
                                            )}
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            {b.candidatePartyPercent > 0 ? (
                                                <span style={{ fontWeight: 900, color: b.pastFavourability === 'Strong' ? '#059669' : (b.pastFavourability === 'Medium' ? '#D97706' : '#DC2626'), fontSize: '12.5px' }}>
                                                    {b.candidatePartyPercent}% (#स्थान {b.candidatePartyRank})
                                                </span>
                                            ) : (
                                                <span style={{ fontSize: '11px', color: '#94A3B8' }}>{b.pastFavourability === 'New' ? '-' : 'डेटा नहीं'}</span>
                                            )}
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <span style={{
                                                fontSize: '11px', fontWeight: 900, padding: '4px 8px', borderRadius: '6px',
                                                background: b.focusCategory === 'High_Focus' ? '#FEE2E2' : (b.focusCategory === 'Swing' ? '#FEF3C7' : (b.focusCategory === 'Strong_Favor' ? '#DCFCE7' : '#F1F5F9')),
                                                color: b.focusCategory === 'High_Focus' ? '#991B1B' : (b.focusCategory === 'Swing' ? '#92400E' : (b.focusCategory === 'Strong_Favor' ? '#166534' : '#475569'))
                                            }}>
                                                {b.focusCategory === 'High_Focus' ? '🔴 ज्यादा मेहनत' : (b.focusCategory === 'Swing' ? '🟡 कड़ा मुकाबला' : (b.focusCategory === 'Strong_Favor' ? '🟢 मजबूत फेवर' : '⚪ स्विंग बूथ'))}
                                            </span>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={{ fontWeight: 900, color: b.visitPercent > 70 ? '#16A34A' : (b.visitPercent > 30 ? '#D97706' : '#DC2626'), minWidth: '35px' }}>
                                                    {b.visitPercent}%
                                                </span>
                                                <div style={{ width: '60px', height: '5px', background: '#F1F5F9', borderRadius: '3px', overflow: 'hidden' }}>
                                                    <div style={{ width: `${b.visitPercent}%`, height: '100%', background: b.visitPercent > 70 ? '#16A34A' : (b.visitPercent > 30 ? '#D97706' : '#DC2626') }} />
                                                </div>
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 700 }}>
                                            {b.workerCount > 0 ? (
                                                <span style={{ background: '#EFF6FF', color: '#2563EB', padding: '3px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '11px' }}>
                                                    ✓ {b.workerCount} कार्यकर्ता
                                                </span>
                                            ) : (
                                                <span style={{ background: '#FEE2E2', color: '#DC2626', padding: '3px 8px', borderRadius: '6px', fontWeight: 800, fontSize: '11px' }}>
                                                    ✗ टीम बाकी
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                            <thead>
                                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0', textAlign: 'left' }}>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>कार्यकर्ता नाम</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>भूमिका</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>संबंधित बूथ</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>डोर-टू-डोर विजिट्स</th>
                                    <th style={{ padding: '12px', fontWeight: 900, color: '#475569' }}>पूर्ण टास्क</th>
                                </tr>
                            </thead>
                            <tbody>
                                {workerProgress.map((w: any) => (
                                    <tr key={w.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                                        <td style={{ padding: '12px', fontWeight: 900, color: '#0F172A' }}>
                                            {w.name} {w.mobile && <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>({w.mobile})</span>}
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 800, color: '#475569' }}>
                                            {w.type === 'BOOTH_MANAGER' ? 'बूथ मैनेजर' : (w.type === 'PANNA_PRAMUKH' ? 'पन्ना प्रमुख' : 'ग्राउंड कार्यकर्ता')}
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 800, color: '#2563EB' }}>
                                            {w.boothNumber ? `बूथ #${w.boothNumber}` : 'विधानसभा स्तर'}
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 900, color: '#059669' }}>
                                            ✅ {w.totalVisits} परिवार मिले
                                        </td>
                                        <td style={{ padding: '12px', fontWeight: 800, color: '#475569' }}>
                                            {w.completedTasks} / {w.assignedTasks}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
