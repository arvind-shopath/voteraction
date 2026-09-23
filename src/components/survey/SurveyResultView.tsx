'use client';

import React from 'react';
import { Share2, CheckCircle2, Award, Users, TrendingUp } from 'lucide-react';

interface ResultItem {
    id: number;
    index: number;
    name: string;
    headline2?: string;
    partyName?: string;
    photoUrl?: string;
    partyLogoUrl?: string;
    color?: string;
    votes: number;
    percentage: number;
}

interface SurveyResultViewProps {
    question: string;
    results: {
        totalVotes: number;
        breakdown: ResultItem[];
    };
    votedOptionIndex?: number | null;
    shareUrl?: string;
    candidateName?: string;
    isAlreadyVoted?: boolean;
}

const PALETTE = ['#EF4444', '#F97316', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899', '#06B6D4', '#EAB308'];

export function getOptionColor(name: string, partyName?: string, index: number = 0, explicitColor?: string): string {
    if (explicitColor && explicitColor.trim().length > 0 && explicitColor.startsWith('#')) {
        return explicitColor.trim();
    }
    const combined = `${name || ''} ${partyName || ''}`.toLowerCase();
    if (combined.includes('सपा') || combined.includes('samajwadi') || combined.includes('akhilesh') || combined.includes('अखिलेश')) return '#EF4444'; // SP Red
    if (combined.includes('भाजपा') || combined.includes('bjp') || combined.includes('modi') || combined.includes('मोदी') || combined.includes('yogi') || combined.includes('योगी')) return '#F97316'; // BJP Saffron
    if (combined.includes('बसपा') || combined.includes('bsp') || combined.includes('mayawati') || combined.includes('मायावती')) return '#3B82F6'; // BSP Blue
    if (combined.includes('कांग्रेस') || combined.includes('inc') || combined.includes('rahul') || combined.includes('गांधी') || combined.includes('congress')) return '#06B6D4'; // Congress Cyan
    if (combined.includes('आप') || combined.includes('aap') || combined.includes('kejriwal') || combined.includes('केजरीवाल')) return '#10B981'; // AAP Green
    return PALETTE[index % PALETTE.length];
}

export const SurveyResultView: React.FC<SurveyResultViewProps> = ({
    question,
    results,
    votedOptionIndex,
    shareUrl,
    candidateName,
    isAlreadyVoted = false
}) => {
    // Safe fallback for breakdown
    const breakdownList: ResultItem[] = Array.isArray(results?.breakdown)
        ? results.breakdown
        : (Array.isArray((results as any)?.options) ? (results as any).options : []);

    const handleShare = () => {
        const text = `📊 *जनमत सर्वे 2026 रिजल्ट*\n\n❓ *सवाल:* ${question}\n\n🏆 *वर्तमान रुझान:*\n${breakdownList.map((r, i) => `${i + 1}. ${r.name} ${r.partyName ? `(${r.partyName})` : ''} - *${r.percentage}%* (${r.votes} वोट)`).join('\n')}\n\n👉 आप भी अपनी राय दें और लाइव रुझान देखें:\n${shareUrl || (typeof window !== 'undefined' ? window.location.href : '')}`;
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
    };

    // Sort by votes descending for ranking
    const sortedBreakdown = [...breakdownList].sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const leader = sortedBreakdown.length > 0 ? sortedBreakdown[0] : null;

    // SVG Donut Calculations
    const radius = 70;
    const strokeWidth = 22;
    const circumference = 2 * Math.PI * radius;
    let accumulatedAngle = 0;

    // Prepare slices with colors and offsets
    const slices = sortedBreakdown.map((item, idx) => {
        const color = getOptionColor(item.name, item.headline2 || item.partyName, item.index, item.color);
        const percent = item.percentage;
        const strokeDasharray = `${(percent / 100) * circumference} ${circumference}`;
        const strokeDashoffset = -accumulatedAngle;
        accumulatedAngle += (percent / 100) * circumference;

        return {
            ...item,
            color,
            strokeDasharray,
            strokeDashoffset
        };
    });

    return (
        <div
            className="w-full max-w-full overflow-hidden"
            style={{
                background: 'linear-gradient(180deg, #1E293B 0%, #0F172A 100%)',
                borderRadius: '20px',
                padding: '16px 12px',
                border: '2px solid rgba(59, 130, 246, 0.4)',
                boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)',
                color: 'white',
                fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
        >
            {/* SUCCESS / ALREADY VOTED BANNER */}
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                background: isAlreadyVoted ? 'rgba(59, 130, 246, 0.2)' : 'rgba(34, 197, 94, 0.15)',
                border: isAlreadyVoted ? '1px solid #3B82F6' : '1px solid #22C55E',
                color: isAlreadyVoted ? '#93C5FD' : '#4ADE80',
                padding: '8px 16px',
                borderRadius: '30px',
                fontWeight: '800',
                fontSize: '13px',
                marginBottom: '16px',
                width: 'fit-content',
                margin: '0 auto 16px',
                textAlign: 'center'
            }}>
                <CheckCircle2 size={16} />
                {isAlreadyVoted
                    ? 'आप पहले ही वोट डाल चुके हैं — आपका मत पहले से गिना जा चुका है!'
                    : 'आपका मत सफलतापूर्वक दर्ज हो गया!'}
            </div>

            {/* QUESTION */}
            <h2 style={{ fontSize: '18px', fontWeight: '900', textAlign: 'center', margin: '0 0 4px', color: '#FFFFFF', lineHeight: 1.4 }}>
                {question}
            </h2>
            <div style={{ textAlign: 'center', fontSize: '12px', color: '#94A3B8', marginBottom: '20px' }}>
                कुल दर्ज मत: <strong style={{ color: '#F8FAFC' }}>{results.totalVotes.toLocaleString()}</strong>
            </div>

            {/* 🍩 DONUT CHART SECTION */}
            <div style={{
                background: 'rgba(15, 23, 42, 0.65)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: '20px',
                padding: '20px 14px',
                marginBottom: '22px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.3)'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '800', color: '#93C5FD', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '16px' }}>
                    <TrendingUp size={14} color="#60A5FA" /> जनमत रुझान (Live Donut Chart)
                </div>

                <div style={{ position: 'relative', width: '190px', height: '190px' }}>
                    <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                        {/* Background Base Ring */}
                        <circle
                            cx="100"
                            cy="100"
                            r={radius}
                            fill="transparent"
                            stroke="rgba(255, 255, 255, 0.06)"
                            strokeWidth={strokeWidth}
                        />

                        {/* Animated Color Slices */}
                        {slices.map((slice, i) => (
                            <circle
                                key={slice.id || i}
                                cx="100"
                                cy="100"
                                r={radius}
                                fill="transparent"
                                stroke={slice.color}
                                strokeWidth={strokeWidth}
                                strokeDasharray={slice.strokeDasharray}
                                strokeDashoffset={slice.strokeDashoffset}
                                strokeLinecap={slices.length === 1 ? 'round' : 'butt'}
                                style={{
                                    transition: 'stroke-dasharray 1s ease-out, stroke-dashoffset 1s ease-out',
                                    filter: slice.index === leader?.index ? 'drop-shadow(0 0 6px rgba(251, 191, 36, 0.4))' : 'none'
                                }}
                            />
                        ))}
                    </svg>

                    {/* Donut Center Info */}
                    <div style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        pointerEvents: 'none'
                    }}>
                        {leader && (
                            <>
                                <span style={{ fontSize: '11px', fontWeight: '800', color: '#FCD34D', textTransform: 'uppercase', letterSpacing: '0.3px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                    👑 आगे हैं
                                </span>
                                <span style={{ fontSize: '24px', fontWeight: '950', color: '#FFFFFF', lineHeight: 1.1, margin: '2px 0' }}>
                                    {leader.percentage}%
                                </span>
                                <span style={{ fontSize: '12px', fontWeight: '800', color: '#E2E8F0', maxWidth: '100px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {leader.name}
                                </span>
                            </>
                        )}
                    </div>
                </div>

                {/* Donut Legend */}
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 14px', marginTop: '16px', width: '100%' }}>
                    {slices.map((slice) => (
                        <div key={slice.index} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700' }}>
                            <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: slice.color, display: 'inline-block', flexShrink: 0, boxShadow: `0 0 6px ${slice.color}80` }} />
                            <span style={{ color: '#E2E8F0' }}>{slice.name}:</span>
                            <span style={{ color: slice.color, fontWeight: '900' }}>{slice.percentage}%</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* RESULTS LIST - SORTED BY VOTES (HIGHEST FIRST) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '24px' }}>
                {slices.map((item, rank) => {
                    const isMyVote = votedOptionIndex === item.index;
                    const isLeader = rank === 0 && results.totalVotes > 0;
                    const hasPhoto = Boolean(item.photoUrl && item.photoUrl.trim().length > 0);
                    const hasLogo = Boolean(item.partyLogoUrl && item.partyLogoUrl.trim().length > 0);
                    const isLogoImage = hasLogo && (
                        item.partyLogoUrl!.startsWith('http') ||
                        item.partyLogoUrl!.startsWith('/') ||
                        item.partyLogoUrl!.startsWith('data:')
                    );

                    const rankEmoji = rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : `${rank + 1}.`;

                    return (
                        <div
                            key={item.index}
                            style={{
                                background: isLeader
                                    ? 'linear-gradient(135deg, rgba(251, 191, 36, 0.12) 0%, rgba(245, 158, 11, 0.08) 100%)'
                                    : isMyVote
                                        ? 'rgba(37, 99, 235, 0.12)'
                                        : 'rgba(255, 255, 255, 0.04)',
                                border: `2px solid ${item.color}`, // Card border in selected option color
                                borderRadius: '16px',
                                padding: isLeader ? '14px 14px' : '11px 14px',
                                position: 'relative',
                                overflow: 'hidden',
                                transform: isLeader ? 'translateY(-2px)' : 'none',
                                boxShadow: isLeader
                                    ? `0 8px 24px ${item.color}40, 0 2px 8px rgba(0,0,0,0.4)`
                                    : `0 2px 10px ${item.color}25`,
                            }}
                        >
                            {/* PROGRESS BAR BACKGROUND FILL */}
                            <div
                                style={{
                                    position: 'absolute',
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: `${item.percentage}%`,
                                    background: `${item.color}22`, // Translucent match with option color
                                    transition: 'width 1s cubic-bezier(0.4, 0, 0.2, 1)',
                                    zIndex: 0
                                }}
                            />

                            {/* CONTENT ON TOP */}
                            <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>

                                    {/* RANK BADGE (FILLED WITH OPTION COLOR) */}
                                    <div style={{
                                        background: item.color,
                                        borderRadius: '12px',
                                        minWidth: isLeader ? '44px' : '38px',
                                        height: isLeader ? '46px' : '40px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: isLeader ? '20px' : '16px',
                                        fontWeight: '900',
                                        color: '#FFFFFF',
                                        flexShrink: 0,
                                        boxShadow: `0 4px 12px ${item.color}80`,
                                        border: '1.5px solid rgba(255, 255, 255, 0.4)',
                                        textShadow: '0 1px 3px rgba(0,0,0,0.6)'
                                    }}>
                                        {rankEmoji}
                                    </div>

                                    {/* PHOTO WITH OPTIONAL CORNER LOGO */}
                                    {hasPhoto && (
                                        <div style={{ position: 'relative', width: isLeader ? '48px' : '42px', height: isLeader ? '48px' : '42px', flexShrink: 0 }}>
                                            <img
                                                src={item.photoUrl}
                                                alt={item.name}
                                                style={{
                                                    width: '100%', height: '100%',
                                                    borderRadius: '10px', objectFit: 'cover',
                                                    border: `2px solid ${item.color}`,
                                                }}
                                            />
                                            {hasLogo && (
                                                <div style={{
                                                    position: 'absolute',
                                                    bottom: '-4px', right: '-4px',
                                                    width: '22px', height: '22px',
                                                    background: '#FFFFFF',
                                                    borderRadius: '50%',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    border: '1.5px solid #0F172A',
                                                    boxShadow: '0 2px 5px rgba(0,0,0,0.6)',
                                                    overflow: 'hidden'
                                                }}>
                                                    {isLogoImage ? (
                                                        <img src={item.partyLogoUrl} alt="logo" style={{ width: '16px', height: '16px', objectFit: 'contain' }} />
                                                    ) : (
                                                        <span style={{ fontSize: '12px' }}>{item.partyLogoUrl}</span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* CANDIDATE/OPTION NAME & VOTE TAG */}
                                    <div style={{ minWidth: 0, flex: '1 1 auto' }}>
                                        <div style={{
                                            fontSize: isLeader ? '15px' : '13.5px',
                                            fontWeight: '800',
                                            color: isLeader ? '#FEF3C7' : '#FFFFFF',
                                            display: 'flex',
                                            alignItems: 'center',
                                            flexWrap: 'wrap',
                                            gap: '4px',
                                            lineHeight: 1.3
                                        }}>
                                            <span>{item.name}</span>
                                            {isMyVote && (
                                                <span style={{ fontSize: '9.5px', background: '#2563EB', color: 'white', padding: '1px 5px', borderRadius: '4px', fontWeight: '800', whiteSpace: 'nowrap' }}>
                                                    आपका मत ✓
                                                </span>
                                            )}
                                            {isLeader && (
                                                <span style={{ fontSize: '9.5px', background: 'rgba(251,191,36,0.2)', color: '#FCD34D', padding: '1px 6px', borderRadius: '4px', fontWeight: '800', border: '1px solid rgba(251,191,36,0.4)', whiteSpace: 'nowrap' }}>
                                                    आगे चल रहे हैं
                                                </span>
                                            )}
                                        </div>
                                        {item.partyName && (
                                            <div style={{ fontSize: '11px', color: item.color, fontWeight: '700', marginTop: '2px' }}>
                                                {item.partyName}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* PERCENTAGE & VOTES */}
                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                    <div style={{
                                        fontSize: isLeader ? '22px' : '18px',
                                        fontWeight: '950',
                                        color: item.color
                                    }}>
                                        {item.percentage}%
                                    </div>
                                    <div style={{ fontSize: '10px', color: '#94A3B8' }}>
                                        {item.votes.toLocaleString()} मत
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* WHATSAPP SHARE ACTION */}
            <button
                onClick={handleShare}
                style={{
                    width: '100%',
                    padding: '14px',
                    background: '#25D366',
                    color: 'white',
                    border: 'none',
                    borderRadius: '14px',
                    fontWeight: '900',
                    fontSize: '15px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 8px 18px rgba(37, 211, 102, 0.35)'
                }}
            >
                <Share2 size={20} />
                व्हाट्सएप पर शेयर करें और रुझान जानें
            </button>
        </div>
    );
};
