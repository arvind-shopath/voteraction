import { ImageResponse } from 'next/og';
import { prisma as prismaClient } from '@/lib/prisma';

const prisma = prismaClient as any;

export const runtime = 'nodejs';
export const revalidate = 60; // regenerate every 60 seconds
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PIE_COLORS = [
    '#FF6B35', '#4CAF50', '#2196F3', '#9C27B0',
    '#FF9800', '#00BCD4', '#E91E63', '#8BC34A'
];

// Helper: generate SVG pie chart path data
function getPieSlices(breakdown: { name: string; percentage: number; votes: number }[]) {
    const total = breakdown.reduce((s, b) => s + b.votes, 0);
    if (total === 0) return [];

    const slices: { path: string; color: string; name: string; pct: number; midAngle: number }[] = [];
    let startAngle = -Math.PI / 2; // start from top
    const cx = 180, cy = 180, r = 160;

    for (let i = 0; i < breakdown.length; i++) {
        const item = breakdown[i];
        if (item.votes === 0) continue;

        const sliceAngle = (item.votes / total) * 2 * Math.PI;
        const endAngle = startAngle + sliceAngle;
        const midAngle = startAngle + sliceAngle / 2;

        const x1 = cx + r * Math.cos(startAngle);
        const y1 = cy + r * Math.sin(startAngle);
        const x2 = cx + r * Math.cos(endAngle);
        const y2 = cy + r * Math.sin(endAngle);
        const largeArc = sliceAngle > Math.PI ? 1 : 0;

        const path = `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;

        slices.push({
            path,
            color: PIE_COLORS[i % PIE_COLORS.length],
            name: item.name || `विकल्प ${i + 1}`,
            pct: Math.round((item.votes / total) * 100),
            midAngle
        });

        startAngle = endAngle;
    }

    return slices;
}

export default async function SurveyOgImage(props: { params: Promise<{ id: string }> }) {
    const params = await props.params;
    const surveyId = parseInt(params.id);

    try {
        const survey = await prisma.pollSurvey.findUnique({
            where: { id: surveyId },
            include: { assembly: true }
        });

        if (!survey) throw new Error('not found');

        let options: any[] = [];
        try { options = JSON.parse(survey.options || '[]'); } catch { options = []; }

        // Get vote counts
        const totalVotes = await prisma.pollSurveyVote.count({ where: { surveyId } });
        const voteCounts = await prisma.pollSurveyVote.groupBy({
            by: ['selectedOptionIndex'],
            where: { surveyId },
            _count: { id: true }
        });

        const countsMap: Record<number, number> = {};
        voteCounts.forEach((v: any) => { countsMap[v.selectedOptionIndex] = v._count.id; });

        const breakdown = options.map((opt: any, idx: number) => ({
            name: opt.name || `विकल्प ${idx + 1}`,
            votes: countsMap[idx] || 0,
            percentage: totalVotes > 0 ? Math.round(((countsMap[idx] || 0) / totalVotes) * 100) : 0
        })).filter((b: any) => b.name);

        const slices = getPieSlices(breakdown);
        const assemblyName = survey.assembly?.nameHindi || survey.assembly?.name || 'विधानसभा';
        const question = survey.question || 'जनमत सर्वे';

        // Truncate question for display
        const shortQuestion = question.length > 70 ? question.slice(0, 67) + '...' : question;

        return new ImageResponse(
            (
                <div
                    style={{
                        width: 1200, height: 630,
                        display: 'flex', flexDirection: 'column',
                        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #0F172A 100%)',
                        fontFamily: 'sans-serif', padding: 0, position: 'relative'
                    }}
                >
                    {/* Header Bar */}
                    <div style={{
                        display: 'flex', alignItems: 'center',
                        background: 'linear-gradient(90deg, #6366F1, #8B5CF6)',
                        padding: '18px 36px', gap: 16
                    }}>
                        <div style={{ fontSize: 36 }}>📊</div>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <div style={{ color: '#E2E8F0', fontSize: 14, fontWeight: 600, letterSpacing: 2 }}>
                                VOTERACTION • {assemblyName.toUpperCase()}
                            </div>
                            <div style={{ color: 'white', fontSize: 22, fontWeight: 800, marginTop: 2 }}>
                                {shortQuestion}
                            </div>
                        </div>
                    </div>

                    {/* Main Content */}
                    <div style={{ display: 'flex', flex: 1, padding: '24px 36px', gap: 32 }}>

                        {/* PIE CHART (SVG) */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 380 }}>
                            {totalVotes > 0 ? (
                                <svg width="360" height="360" viewBox="0 0 360 360">
                                    {slices.map((slice, i) => (
                                        <path key={i} d={slice.path} fill={slice.color} stroke="#1E293B" strokeWidth="2" />
                                    ))}
                                    {/* Center circle overlay */}
                                    <circle cx="180" cy="180" r="70" fill="#1E293B" />
                                    <text x="180" y="168" textAnchor="middle" fill="white" fontSize="28" fontWeight="800">
                                        {totalVotes}
                                    </text>
                                    <text x="180" y="192" textAnchor="middle" fill="#94A3B8" fontSize="14">
                                        कुल वोट
                                    </text>
                                </svg>
                            ) : (
                                <div style={{
                                    display: 'flex', flexDirection: 'column',
                                    alignItems: 'center', justifyContent: 'center',
                                    width: 300, height: 300,
                                    borderRadius: '50%',
                                    border: '6px dashed #334155',
                                    color: '#64748B', fontSize: 18, textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: 48 }}>🗳️</div>
                                    <div style={{ marginTop: 12 }}>अभी वोट नहीं</div>
                                </div>
                            )}
                        </div>

                        {/* LEGEND */}
                        <div style={{
                            display: 'flex', flexDirection: 'column',
                            justifyContent: 'center', flex: 1, gap: 10
                        }}>
                            {breakdown.slice(0, 6).map((item: any, i: number) => (
                                <div key={i} style={{
                                    display: 'flex', alignItems: 'center', gap: 12,
                                    background: 'rgba(255,255,255,0.05)',
                                    borderRadius: 12, padding: '10px 16px',
                                    border: `2px solid ${PIE_COLORS[i % PIE_COLORS.length]}40`
                                }}>
                                    {/* Color dot */}
                                    <div style={{
                                        width: 18, height: 18, borderRadius: '50%',
                                        background: PIE_COLORS[i % PIE_COLORS.length],
                                        flexShrink: 0
                                    }} />
                                    {/* Name */}
                                    <div style={{ flex: 1, color: 'white', fontSize: 17, fontWeight: 700 }}>
                                        {item.name.length > 22 ? item.name.slice(0, 20) + '...' : item.name}
                                    </div>
                                    {/* Bar */}
                                    <div style={{ width: 120, height: 10, background: '#334155', borderRadius: 6, overflow: 'hidden' }}>
                                        <div style={{
                                            width: `${item.percentage}%`, height: '100%',
                                            background: PIE_COLORS[i % PIE_COLORS.length],
                                            borderRadius: 6
                                        }} />
                                    </div>
                                    {/* Percentage */}
                                    <div style={{
                                        color: PIE_COLORS[i % PIE_COLORS.length],
                                        fontSize: 18, fontWeight: 900, width: 52, textAlign: 'right'
                                    }}>
                                        {item.percentage}%
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Footer */}
                    <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        background: 'rgba(99,102,241,0.15)',
                        padding: '12px 36px',
                        borderTop: '1px solid rgba(99,102,241,0.3)'
                    }}>
                        <div style={{ color: '#94A3B8', fontSize: 15 }}>
                            🔗 voteraction.thefreelance.in
                        </div>
                        <div style={{
                            color: 'white', fontSize: 15, fontWeight: 700,
                            background: 'linear-gradient(90deg, #6366F1, #8B5CF6)',
                            padding: '6px 18px', borderRadius: 20
                        }}>
                            अभी वोट करें →
                        </div>
                    </div>
                </div>
            ),
            { width: 1200, height: 630 }
        );
    } catch {
        // Fallback plain image
        return new ImageResponse(
            (
                <div style={{
                    width: 1200, height: 630, display: 'flex',
                    flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    background: 'linear-gradient(135deg, #0F172A, #1E293B)',
                    color: 'white', fontFamily: 'sans-serif'
                }}>
                    <div style={{ fontSize: 80 }}>📊</div>
                    <div style={{ fontSize: 42, fontWeight: 800, marginTop: 24 }}>जनमत सर्वे</div>
                    <div style={{ fontSize: 22, color: '#94A3B8', marginTop: 12 }}>voteraction.thefreelance.in</div>
                </div>
            ),
            { width: 1200, height: 630 }
        );
    }
}
