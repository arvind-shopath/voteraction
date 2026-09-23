/**
 * 🎯 Unified Strategic Election Readiness Engine
 * -------------------------------------------------------------
 * Calculates real-world election readiness incorporating:
 * 1. Base Political & Booth Strength (35% weight)
 * 2. Organization & Booth Team Structure (25% weight)
 * 3. Field Outreach & Jan Sampark (20% weight)
 * 4. Campaign Activities & Tasks (20% weight)
 */

export interface ReadinessComponent {
    key: string;
    labelHi: string;
    labelEn: string;
    weight: number;
    score: number;
    icon: string;
    description: string;
    metrics: Record<string, any>;
}

export interface ElectionReadinessResult {
    overallScore: number;
    grade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D';
    statusTextHi: string;
    statusColor: string;
    components: ReadinessComponent[];
    boothBreakdown: {
        strongFavorCount: number; // मजबूत बूथ (#1 / >45%)
        swingCount: number;       // कड़ा मुकाबला (#2 / 30-45%)
        highFocusCount: number;   // ज्यादा मेहनत वाले बूथ (<30%)
        newBoothsCount: number;   // नए बूथ
        totalBooths: number;
    };
}

export function calculateElectionReadiness(data: {
    totalBooths: number;
    strongFavorCount: number;
    swingCount: number;
    highFocusCount: number;
    newBoothsCount?: number;
    assignedBoothsCount: number;
    totalWorkers: number;
    pannaPramukhCount?: number;
    totalVoters: number;
    contactedVotersCount: number;
    totalHouseholds?: number;
    visitedHouseholdsCount?: number;
    totalEvents?: number;
    completedEvents?: number;
    totalTasks?: number;
    completedTasks?: number;
}): ElectionReadinessResult {
    const totalBooths = Math.max(1, data.totalBooths || 1);
    const strong = data.strongFavorCount || 0;
    const swing = data.swingCount || 0;
    const weak = data.highFocusCount || 0;
    const newB = data.newBoothsCount || 0;

    // 1. Base Political & Booth Strength (35% Weight)
    // Strong booths count as 100%, Swing as 65%, Weak as 25%, New as 50%
    const evaluatedBooths = Math.max(1, strong + swing + weak + newB);
    const baseStrengthScore = Math.min(100, Math.round(
        ((strong * 100) + (swing * 65) + (weak * 25) + (newB * 50)) / evaluatedBooths
    ));

    // 2. Organization & Booth Team Structure (25% Weight)
    const assignedBooths = data.assignedBoothsCount || 0;
    const boothManagerCoverage = Math.min(100, Math.round((assignedBooths / totalBooths) * 100));
    const pannaCoverage = data.pannaPramukhCount ? Math.min(100, Math.round((data.pannaPramukhCount / (totalBooths * 5)) * 100)) : boothManagerCoverage;
    const teamScore = Math.min(100, Math.round((boothManagerCoverage * 0.7) + (pannaCoverage * 0.3)));

    // 3. Field Outreach & Jan Sampark (20% Weight)
    const contactedVoters = data.contactedVotersCount || 0;
    const totalV = Math.max(1, data.totalVoters || 1);
    const voterContactRate = (contactedVoters / totalV) * 100;
    
    const totalHH = data.totalHouseholds || 0;
    const visitedHH = data.visitedHouseholdsCount || 0;
    const hhContactRate = totalHH > 0 ? (visitedHH / totalHH) * 100 : 0;

    let outreachScore = 0;
    if (contactedVoters > 0 || visitedHH > 0) {
        outreachScore = Math.min(100, Math.max(1, Math.round(Math.max(voterContactRate * 3.5, hhContactRate * 1.5))));
    }

    // 4. Campaign Activities & Tasks (20% Weight)
    const totalEv = data.totalEvents || 0;
    const compEv = data.completedEvents || 0;
    const evRate = totalEv > 0 ? (compEv / totalEv) * 100 : 0;

    const totalT = data.totalTasks || 0;
    const compT = data.completedTasks || 0;
    const taskRate = totalT > 0 ? (compT / totalT) * 100 : 0;

    let campaignScore = 0;
    if (totalEv > 0 || totalT > 0) {
        campaignScore = Math.min(100, Math.round((evRate * 0.5) + (taskRate * 0.5)));
    }

    // Weighted Overall Score
    const overallScore = Math.min(100, Math.max(1, Math.round(
        (baseStrengthScore * 0.35) +
        (teamScore * 0.25) +
        (outreachScore * 0.20) +
        (campaignScore * 0.20)
    )));

    // Grade & Status Text
    let grade: 'A+' | 'A' | 'B+' | 'B' | 'C' | 'D' = 'B';
    let statusTextHi = 'संतोषजनक तैयारी';
    let statusColor = '#2563EB';

    if (overallScore >= 80) {
        grade = 'A+';
        statusTextHi = 'अति-मजबूत चुनावी स्थिति';
        statusColor = '#059669';
    } else if (overallScore >= 65) {
        grade = 'A';
        statusTextHi = 'मजबूत स्थिति (जीत की ओर)';
        statusColor = '#10B981';
    } else if (overallScore >= 50) {
        grade = 'B+';
        statusTextHi = 'सक्रिय कैंपेन (संतुलित तैयारी)';
        statusColor = '#2563EB';
    } else if (overallScore >= 35) {
        grade = 'B';
        statusTextHi = 'मध्यम तैयारी (फील्ड गति जरूरी)';
        statusColor = '#D97706';
    } else {
        grade = 'C';
        statusTextHi = 'शुरुआती चरण (संगठन विस्तार आवश्यक)';
        statusColor = '#DC2626';
    }

    const components: ReadinessComponent[] = [
        {
            key: 'base_strength',
            labelHi: 'बूथ व राजनीतिक जनाधार',
            labelEn: 'Base & Booth Strength',
            weight: 35,
            score: baseStrengthScore,
            icon: '🏛️',
            description: `${strong} मजबूत बूथ (>45%), ${swing} कड़ा मुकाबला, ${weak} ज्यादा मेहनत वाले बूथ`,
            metrics: { strong, swing, weak, baseStrengthScore }
        },
        {
            key: 'team_structure',
            labelHi: 'बूथ संगठन व टीम गठन',
            labelEn: 'Booth Team Deployment',
            weight: 25,
            score: teamScore,
            icon: '👥',
            description: `${assignedBooths} / ${totalBooths} बूथों पर प्रभारी व कार्यकर्ता तैनात (${boothManagerCoverage}%)`,
            metrics: { assignedBooths, totalBooths, boothManagerCoverage }
        },
        {
            key: 'field_outreach',
            labelHi: 'जनसंपर्क व मतदाता रीच',
            labelEn: 'Ground Jan Sampark',
            weight: 20,
            score: outreachScore,
            icon: '🚪',
            description: `${contactedVoters.toLocaleString('hi-IN')} मतदाताओं से लाइव संपर्क व फीडबैक दर्ज`,
            metrics: { contactedVoters, outreachScore }
        },
        {
            key: 'campaign_activity',
            labelHi: 'प्रचार, कार्यक्रम व टास्क',
            labelEn: 'Campaign & Event Pace',
            weight: 20,
            score: campaignScore,
            icon: '📅',
            description: `${compEv}/${totalEv || 0} चुनावी सभाएं/इवेंट्स व ${compT}/${totalT || 0} फील्ड टास्क संपन्न`,
            metrics: { totalEvents: totalEv, completedEvents: compEv, totalTasks: totalT, completedTasks: compT }
        }
    ];

    return {
        overallScore,
        grade,
        statusTextHi,
        statusColor,
        components,
        boothBreakdown: {
            strongFavorCount: strong,
            swingCount: swing,
            highFocusCount: weak,
            newBoothsCount: newB,
            totalBooths
        }
    };
}
