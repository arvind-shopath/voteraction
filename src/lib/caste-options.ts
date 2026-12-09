export const BASE_CASTE_OPTIONS: Record<string, string[]> = {
    'सामान्य (General)': ['ब्राह्मण', 'ठाकुर (राजपूत)', 'बनिया', 'लाला (कायस्थ)', 'त्यागी', 'भूमिहार', 'अन्य'],
    'ओबीसी (OBC)': ['यादव', 'कुर्मी', 'कुशवाहा', 'मौर्य', 'लोध', 'जाट', 'गुज्जर', 'सैनी', 'विश्वकर्मा', 'प्रजापति', 'प्रजापति/कुम्हार', 'अन्य'],
    'ईबीसी (EBC)': ['बिंद', 'निषाद', 'मल्लाह', 'कश्यप', 'नाई', 'तेली', 'पाल/गड़ेरिया', 'अन्य'],
    'एससी (SC)': ['जाटव', 'पासी', 'धोबी', 'कोरी', 'वाल्मीकि', 'अन्य'],
    'एसटी (ST)': ['गोंद', 'खरवार', 'सहारिया', 'अन्य'],
    'अल्पसंख्यक (Minority)': ['मुस्लिम', 'ईसाई', 'सिख', 'बौद्ध', 'जैन', 'पारसी', 'अन्य']
};

export function getStoredCustomCastes(): Record<string, string[]> {
    if (typeof window === 'undefined') return {};
    try {
        const saved = localStorage.getItem('va_system_custom_castes');
        return saved ? JSON.parse(saved) : {};
    } catch {
        return {};
    }
}

export function getAllCasteOptions(): Record<string, string[]> {
    const merged: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(BASE_CASTE_OPTIONS)) {
        merged[k] = [...v];
    }
    const custom = getStoredCustomCastes();
    for (const [cat, list] of Object.entries(custom)) {
        if (merged[cat]) {
            const existing = new Set(merged[cat]);
            list.forEach(c => {
                if (!existing.has(c)) {
                    const otherIdx = merged[cat].indexOf('अन्य');
                    if (otherIdx !== -1) {
                        merged[cat].splice(otherIdx, 0, c);
                    } else {
                        merged[cat].push(c);
                    }
                }
            });
        }
    }
    return merged;
}

export function saveSystemCustomCaste(categoryKey: string, newCaste: string): Record<string, string[]> {
    const trimmed = newCaste.trim();
    if (!trimmed || trimmed === 'अन्य' || typeof window === 'undefined') return getAllCasteOptions();

    try {
        const existingSaved = getStoredCustomCastes();
        const catSaved = existingSaved[categoryKey] || [];
        if (!catSaved.includes(trimmed)) {
            catSaved.push(trimmed);
            existingSaved[categoryKey] = catSaved;
            localStorage.setItem('va_system_custom_castes', JSON.stringify(existingSaved));
        }
    } catch (e) {
        console.error('Error saving custom caste:', e);
    }
    return getAllCasteOptions();
}

export const getCategoryKey = (cat?: string | null, casteVal?: string | null) => {
    if (cat) {
        const cUpper = String(cat).trim().toUpperCase();
        if (cUpper === 'OBC' || cat === 'ओबीसी' || cUpper.includes('OBC') || cat.includes('ओबीसी')) return 'ओबीसी (OBC)';
        if (cUpper === 'EBC' || cat === 'ईबीसी' || cUpper.includes('EBC') || cat.includes('ईबीसी')) return 'ईबीसी (EBC)';
        if (cUpper === 'SC' || cat === 'एससी' || cUpper.includes('SC') || cat.includes('एससी')) return 'एससी (SC)';
        if (cUpper === 'ST' || cat === 'एसटी' || cUpper.includes('ST') || cat.includes('एसटी')) return 'एसटी (ST)';
        if (cUpper === 'GENERAL' || cUpper === 'GEN' || cat === 'सामान्य' || cUpper.includes('GEN') || cat.includes('सामान्य')) return 'सामान्य (General)';
        if (cUpper === 'MINORITY' || cUpper === 'MUSLIM' || cat === 'अल्पसंख्यक' || cat === 'मुस्लिम' || cUpper.includes('MINORITY') || cUpper.includes('MUSLIM') || cat.includes('अल्पसंख्यक') || cat.includes('मुस्लिम')) return 'अल्पसंख्यक (Minority)';
    }
    if (casteVal) {
        const cVal = String(casteVal).trim().toLowerCase();
        for (const [key, list] of Object.entries(BASE_CASTE_OPTIONS)) {
            if ((list as string[]).some(item => item.toLowerCase() === cVal || cVal.includes(item.toLowerCase()) || item.toLowerCase().includes(cVal))) {
                return key;
            }
        }
    }
    return '';
};
