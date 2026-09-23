/**
 * 🗳️ Voter Lean Engine (बूथ व जाति आधारित 'पिछला मतदान (अनुमानित)' कैलिब्रेशन)
 */

export interface PredictedVoteResult {
    partyCode: string;
    partyNameHi: string;
    partyColor: string;
    confidence: 'High' | 'Medium' | 'Swing' | 'New';
    label: string;
}

const PARTY_COLORS: Record<string, string> = {
    'BJP': '#F97316', // Saffron
    'SP': '#DC2626',  // Red
    'BSP': '#2563EB', // Blue
    'INC': '#059669', // Green
    'AAP': '#0284C7', // Sky Blue
    'RLD': '#16A34A', // Green
    'SBSP': '#EAB308',// Yellow
    'IND': '#64748B', // Gray
    'OTH': '#6B7280', // Gray
    'SWING': '#94A3B8' // Slate Gray
};

const PARTY_NAMES_HI: Record<string, string> = {
    'BJP': 'भाजपा (BJP)',
    'SP': 'सपा (SP)',
    'BSP': 'बसपा (BSP)',
    'INC': 'कांग्रेस (INC)',
    'AAP': 'आप (AAP)',
    'RLD': 'रालोद (RLD)',
    'SBSP': 'सुभासपा',
    'IND': 'निर्दलीय',
    'OTH': 'अन्य',
    'SWING': 'स्विंग / तटस्थ'
};

/**
 * Baseline Caste Alignment Rule for Uttar Pradesh elections
 */
function getBaselinePartyForCaste(casteRaw?: string, subCasteRaw?: string, religionRaw?: string, categoryRaw?: string): { partyCode: string; affinity: number } {
    const caste = String(casteRaw || '').trim().toLowerCase();
    const subCaste = String(subCasteRaw || '').trim().toLowerCase();
    const religion = String(religionRaw || '').trim().toLowerCase();
    const category = String(categoryRaw || '').trim().toLowerCase();

    // 1. Muslim Community -> SP (High Affinity ~85%)
    if (religion.includes('muslim') || religion.includes('मुस्लिम') || religion.includes('इस्लाम') ||
        category.includes('muslim') || category.includes('मुस्लिम') ||
        caste.includes('मुस्लिम') || caste.includes('अंसारी') || caste.includes('कुरैशी') || caste.includes('खान') || caste.includes('शेख') || caste.includes('पठान') || caste.includes('सैयद') || caste.includes('मंसूरी') || caste.includes('सिद्दीकी')) {
        return { partyCode: 'SP', affinity: 0.85 };
    }

    // 2. Yadav Community -> SP (High Affinity ~85%)
    if (caste.includes('यादव') || caste.includes('अहीर') || subCaste.includes('यादव') || subCaste.includes('अहीर')) {
        return { partyCode: 'SP', affinity: 0.85 };
    }

    // 3. Jatav / Dalit Core -> BSP (High Affinity ~80%)
    if (caste.includes('जाटव') || caste.includes('चमार') || caste.includes('रविदास') || caste.includes('भारती') || caste.includes('गौतम') || caste.includes('वाल्मीकि')) {
        return { partyCode: 'BSP', affinity: 0.80 };
    }

    // 4. Forward Castes (Brahmin, Thakur/Rajput, Bania/Vaishya, Kayastha, Bhumihar, Tyagi) -> BJP (High Affinity ~85%)
    if (caste.includes('ब्राह्मण') || caste.includes('पंडित') || caste.includes('शुक्ला') || caste.includes('मिश्रा') || caste.includes('तिवारी') || caste.includes('दुबे') || caste.includes('पांडेय') ||
        caste.includes('क्षत्रिय') || caste.includes('राजपूत') || caste.includes('ठाकुर') || caste.includes('सिंह') || caste.includes('चौहान') || caste.includes('राठौड़') || caste.includes('तोमर') ||
        caste.includes('वैश्य') || caste.includes('बनिया') || caste.includes('गुप्ता') || caste.includes('अग्रवाल') || caste.includes('जायसवाल') || caste.includes('साहू') || caste.includes('केसरी') ||
        caste.includes('कायस्थ') || caste.includes('लाला') || caste.includes('श्रीवास्तव') || caste.includes('सक्सेना') || caste.includes('निगम') ||
        caste.includes('भूमिहार') || caste.includes('त्यागी')) {
        return { partyCode: 'BJP', affinity: 0.85 };
    }

    // 5. Non-Yadav OBC / Non-Jatav SC (Maurya, Kushwaha, Saini, Bind, Nishad, Kurmi, Patel, Rajbhar, Prajapati, Pasi, Dhobi, Kori)
    // In UP 2022, these groups had split preferences between BJP and SP/allies
    if (caste.includes('मौर्य') || caste.includes('कुशवाहा') || caste.includes('सैनी') || caste.includes('शाक्य') ||
        caste.includes('बिंद') || caste.includes('निषाद') || caste.includes('कश्यप') || caste.includes('मल्लाह') ||
        caste.includes('कुर्मी') || caste.includes('पटेल') || caste.includes('वर्मा') ||
        caste.includes('राजभर') || caste.includes('प्रजापति') || caste.includes('विश्वकर्मा') || caste.includes('पाल') || caste.includes('बघेल') ||
        caste.includes('पासी') || caste.includes('धोबी') || caste.includes('कोरी') || caste.includes('सोनकर')) {
        return { partyCode: 'BJP', affinity: 0.60 }; // Leans BJP with significant SP swing
    }

    // Default General -> BJP lean, Default OBC -> BJP/SP swing
    if (category.includes('gen') || category.includes('सामान्य')) {
        return { partyCode: 'BJP', affinity: 0.75 };
    }

    return { partyCode: 'SWING', affinity: 0.50 };
}

/**
 * Predicts past vote for a single voter calibrated to the booth's Form-20 historical results
 */
export function predictVoterPastVote(
    voter: {
        id: number | string;
        caste?: string | null;
        subCaste?: string | null;
        surname?: string | null;
        religion?: string | null;
        casteCategory?: string | null;
        boothNumber?: number | null;
    },
    boothHistoricalData?: any | null
): PredictedVoteResult {
    // If no Form 20 historical data for this booth (e.g. newly created 2026 booth)
    if (!boothHistoricalData) {
        return {
            partyCode: 'NEW',
            partyNameHi: 'डेटा नहीं (नया बूथ)',
            partyColor: '#94A3B8',
            confidence: 'New',
            label: '2022 डेटा नहीं'
        };
    }

    let parties = boothHistoricalData.parties || [];
    if (typeof boothHistoricalData === 'string') {
        try {
            const parsed = JSON.parse(boothHistoricalData);
            parties = parsed.parties || [];
        } catch {}
    }

    if (!Array.isArray(parties) || parties.length === 0) {
        return {
            partyCode: 'NEW',
            partyNameHi: 'डेटा नहीं (नया बूथ)',
            partyColor: '#94A3B8',
            confidence: 'New',
            label: '2022 डेटा नहीं'
        };
    }

    const baseline = getBaselinePartyForCaste(
        voter.caste || undefined,
        voter.subCaste || voter.surname || undefined,
        voter.religion || undefined,
        voter.casteCategory || undefined
    );

    // Check if the baseline party exists and got significant votes on this booth
    const boothParty = parties.find((p: any) => p.partyCode === baseline.partyCode);
    const winnerParty = parties[0] || { partyCode: 'OTH', votes: 0 };

    // Deterministic pseudo-random seed based on voter ID so assignment is stable across reloads
    const numId = typeof voter.id === 'number' ? voter.id : parseInt(String(voter.id).replace(/\D/g, '')) || 1;
    const voterHash = (numId * 9301 + 49297) % 233280 / 233280; // 0 to 1

    if (baseline.partyCode !== 'SWING' && boothParty && boothParty.votes > 0) {
        if (voterHash <= baseline.affinity) {
            const color = PARTY_COLORS[baseline.partyCode] || boothParty.partyColor || '#64748B';
            const nameHi = PARTY_NAMES_HI[baseline.partyCode] || boothParty.partyNameHi || baseline.partyCode;
            return {
                partyCode: baseline.partyCode,
                partyNameHi: nameHi,
                partyColor: color,
                confidence: 'High',
                label: nameHi
            };
        }
    }

    // If voter belongs to a swing/unclear group or did not fall in base affinity:
    // Calibrate proportionally to the booth's top 2 parties
    if (winnerParty && voterHash <= (winnerParty.percent / 100)) {
        const color = winnerParty.partyColor || PARTY_COLORS[winnerParty.partyCode] || '#64748B';
        const nameHi = winnerParty.partyNameHi || PARTY_NAMES_HI[winnerParty.partyCode] || winnerParty.partyCode;
        return {
            partyCode: winnerParty.partyCode,
            partyNameHi: nameHi,
            partyColor: color,
            confidence: 'Medium',
            label: nameHi
        };
    }

    const runnerUp = parties[1];
    if (runnerUp && runnerUp.votes > 0 && voterHash <= ((winnerParty.percent + runnerUp.percent) / 100)) {
        const color = runnerUp.partyColor || PARTY_COLORS[runnerUp.partyCode] || '#64748B';
        const nameHi = runnerUp.partyNameHi || PARTY_NAMES_HI[runnerUp.partyCode] || runnerUp.partyCode;
        return {
            partyCode: runnerUp.partyCode,
            partyNameHi: nameHi,
            partyColor: color,
            confidence: 'Medium',
            label: nameHi
        };
    }

    return {
        partyCode: 'SWING',
        partyNameHi: 'स्विंग / तटस्थ',
        partyColor: '#64748B',
        confidence: 'Swing',
        label: 'स्विंग / तटस्थ'
    };
}

/**
 * Derives default support status (पक्ष / विपक्ष / न्यूट्रल) relative to candidate's party
 */
export function deriveDefaultSupportStatus(
    pastVotePredicted: PredictedVoteResult | null | undefined,
    candidatePartyCode: string = 'BJP'
): {
    mood: 'Support' | 'Oppose' | 'Neutral';
    badgeText: string;
    badgeBg: string;
    badgeColor: string;
    isDefault: boolean;
} {
    if (!pastVotePredicted || pastVotePredicted.partyCode === 'NEW' || pastVotePredicted.partyCode === 'SWING') {
        return {
            mood: 'Neutral',
            badgeText: '⚪ न्यूट्रल (स्विंग)',
            badgeBg: '#F1F5F9',
            badgeColor: '#64748B',
            isDefault: true
        };
    }

    const normCandidate = String(candidatePartyCode || 'BJP').toUpperCase();
    const pCode = String(pastVotePredicted.partyCode || '').toUpperCase();

    if (pCode === normCandidate) {
        return {
            mood: 'Support',
            badgeText: `🟢 पक्ष (${pastVotePredicted.partyNameHi.split(' ')[0]})`,
            badgeBg: '#DCFCE7',
            badgeColor: '#166534',
            isDefault: true
        };
    }

    return {
        mood: 'Oppose',
        badgeText: `🔴 विपक्ष (${pastVotePredicted.partyNameHi.split(' ')[0]})`,
        badgeBg: '#FEE2E2',
        badgeColor: '#991B1B',
        isDefault: true
    };
}

export function getPrismaWhereForPredictedVote(partyCode: string): any {
    const code = String(partyCode || '').toUpperCase().trim();
    if (!code || code === 'ALL' || code === 'सभी') return null;

    if (code === 'BJP') {
        return {
            OR: [
                { caste: { in: ['ब्राह्मण', 'ठाकुर', 'राजपूत', 'बनिया', 'वैश्य', 'कायस्थ', 'मौर्य', 'कुर्मी', 'सैनी', 'लोधी', 'जाट'] } },
                { subCaste: { in: ['मिश्रा', 'शुक्ला', 'पाण्डेय', 'तिवारी', 'दुबे', 'चौबे', 'सिंह', 'गुप्ता', 'अग्रवाल', 'सक्सेना', 'श्रीवास्तव'] } }
            ]
        };
    }
    if (code === 'SP') {
        return {
            OR: [
                { religion: { in: ['Muslim', 'मुस्लिम', 'Islam', 'इस्लाम'] } },
                { caste: { in: ['मुस्लिम', 'यादव', 'अहीर', 'अंसारी', 'कुरैशी', 'खान', 'शेख', 'पठान', 'सैयद', 'मंसूरी', 'सिद्दीकी'] } },
                { subCaste: { in: ['यादव', 'अहीर', 'अंसारी', 'कुरैशी', 'खान', 'शेख', 'पठान', 'सैयद', 'मंसूरी', 'सिद्दीकी'] } }
            ]
        };
    }
    if (code === 'BSP') {
        return {
            OR: [
                { caste: { in: ['जाटव', 'चमार', 'दलित', 'पासी', 'वाल्मीकि', 'धोबी', 'कोरी'] } },
                { subCaste: { in: ['जाटव', 'चमार', 'भारती', 'गौतम', 'रावत'] } }
            ]
        };
    }
    if (code === 'INC') {
        return {
            OR: [
                { caste: { in: ['ब्राह्मण', 'मुस्लिम'] } }
            ]
        };
    }
    return null;
}


