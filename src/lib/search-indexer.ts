/**
 * 🔍 Bilingual Search & Transliteration Indexer
 * Enables bidirectional phonetic search between Hindi (Devanagari) and English (Roman)
 * for Wards, Villages, Mohallas, and Booths.
 */

// Common Assembly 171 (Lucknow West) Ward & Village Dictionary
const KNOWN_WARD_MAP: Record<string, string> = {
    'alamnagar': 'आलमनगर',
    'rajajipuram': 'राजाजीपुरम',
    'rajaji puram': 'राजाजीपुरम',
    'saadatganj': 'सआदतगंज',
    'sadatganj': 'सआदतगंज',
    'balaganj': 'बालागंज',
    'mehndiganj': 'मेहदीगंज',
    'mehndiganj ward': 'मेहदीगंज',
    'chowk': 'चौक',
    'daulatganj': 'दौलतगंज',
    'amberganj': 'अम्बरगंज',
    'ambarganj': 'अम्बरगंज',
    'talkatora': 'तालकटोरा',
    'tikaitganj': 'टिकैतगंज',
    'barawan': 'बरावन',
    'barawan kala': 'बरावन कला',
    'barawan khurd': 'बरावन खुर्द',
    'peernagar': 'पीरनगर',
    'peer nagar': 'पीर नगर',
    'amrapali': 'आम्रपाली',
    'vasantkunj': 'बसंत कुंज',
    'basantkunj': 'बसंत कुंज',
    'vasant kunj': 'बसंत कुंज',
    'basant kunj': 'बसंत कुंज',
    'dubagga': 'दुबग्गा',
    'kanhaiyamadhavpur': 'कन्हैया माधवपुर',
    'kanhaiya madhavpur': 'कन्हैया माधवपुर',
    'kanhaiya madhopur': 'कन्हैया माधोपुर',
    'malviyanagar': 'मालवीय नगर',
    'malviya nagar': 'मालवीय नगर',
    'bazarjhau': 'बाजार झाऊ',
    'kashmirimohalla': 'कश्मीरी मोहल्ला',
    'kashmiri mohalla': 'कश्मीरी मोहल्ला',
    'sheetladevi': 'शीतला देवी',
    'sheetla devi': 'शीतला देवी',
    'radhagovind': 'राधा गोविन्द',
    'radha govind': 'राधा गोविन्द',
    'ashrafabad': 'अशरफाबाद',
    'kundari': 'कुण्डरी',
    'kundari rakabganj': 'कुण्डरी रकाबगंज',
    'rakabganj': 'रकाबगंज',
    'garhi peer khan': 'गढ़ी पीर खां',
    'new hyderabad': 'न्यू हैदराबाद',
    'campbell road': 'कैम्पबेल रोड',
    'hardoi road': 'हरदोई रोड',
    'kanpur road': 'कानपुर रोड',
    'shekhpur': 'शेखपुर',
    'bhadruk': 'भादरुक',
    'hasanganj': 'हसनगंज',
    'yahiyaganj': 'यहियागंज',
    'mashakganj': 'मशकगंज',
    'wazirganj': 'वजीरगंज',
    'moti nagar': 'मोती नगर',
    'motinagar': 'मोती नगर'
};

// Inverted map for Hindi -> English
const INVERTED_WARD_MAP: Record<string, string> = {};
for (const [en, hi] of Object.entries(KNOWN_WARD_MAP)) {
    if (!INVERTED_WARD_MAP[hi]) {
        INVERTED_WARD_MAP[hi] = en;
    }
}

/**
 * Strips common administrative suffixes from search terms
 * e.g. "राजाजीपुरम वार्ड" -> "राजाजीपुरम"
 * e.g. "Alamnagar Ward" -> "Alamnagar"
 */
export function cleanAdministrativeSuffix(term: string): string {
    if (!term) return '';
    return term
        .replace(/\s*(?:वार्ड|वार्ड\s*नं\.?|Ward|ward|ग्राम|गांव|गाँव|Village|village|मकान|House|house).*$/i, '')
        .trim();
}

/**
 * Extracts a booth number from queries like:
 * "Booth 12", "बूथ 12", "बूथ संख्या 12", "b-12", "12"
 */
export function extractBoothNumber(term: string): number | null {
    if (!term) return null;
    const clean = term.trim();
    // Direct number
    if (/^\d{1,4}$/.test(clean)) {
        return parseInt(clean, 10);
    }
    // "booth 12" or "बूथ 12" or "बूथ नं 12"
    const match = clean.match(/(?:booth|बूथ|b|room|कक्ष|कमरा)\s*(?:no\.?|संख्या|नं\.?)?\s*[:\-–]?\s*(\d{1,4})/i);
    if (match && match[1]) {
        return parseInt(match[1], 10);
    }
    return null;
}

/**
 * Returns all potential search variations/aliases for a given query:
 * e.g. "Alamnagar" -> ["Alamnagar", "alamnagar", "आलमनगर"]
 * e.g. "राजाजीपुरम वार्ड" -> ["राजाजीपुरम वार्ड", "राजाजीपुरम", "rajajipuram"]
 */
export function getSearchAliases(query: string): string[] {
    if (!query) return [];
    const trimmed = query.trim();
    const cleaned = cleanAdministrativeSuffix(trimmed);
    const lower = trimmed.toLowerCase();
    const lowerClean = cleaned.toLowerCase();

    const aliases = new Set<string>();
    aliases.add(trimmed);
    if (cleaned && cleaned !== trimmed) {
        aliases.add(cleaned);
    }
    aliases.add(lower);
    if (lowerClean) {
        aliases.add(lowerClean);
    }

    // Check English to Hindi dictionary
    if (KNOWN_WARD_MAP[lowerClean]) {
        aliases.add(KNOWN_WARD_MAP[lowerClean]);
    }
    if (KNOWN_WARD_MAP[lower]) {
        aliases.add(KNOWN_WARD_MAP[lower]);
    }

    // Check Hindi to English dictionary
    if (INVERTED_WARD_MAP[cleaned]) {
        aliases.add(INVERTED_WARD_MAP[cleaned]);
    }
    if (INVERTED_WARD_MAP[trimmed]) {
        aliases.add(INVERTED_WARD_MAP[trimmed]);
    }

    // Partial key matching in dictionary
    for (const [enKey, hiVal] of Object.entries(KNOWN_WARD_MAP)) {
        if (enKey.includes(lowerClean) || lowerClean.includes(enKey)) {
            aliases.add(hiVal);
            aliases.add(enKey);
        }
        if (hiVal.includes(cleaned) || cleaned.includes(hiVal)) {
            aliases.add(hiVal);
            aliases.add(enKey);
        }
    }

    return Array.from(aliases).filter(Boolean);
}

/**
 * Matches a query against a target string bilingually
 */
export function matchesBilingual(query: string, targetHindi?: string | null, targetEnglish?: string | null): boolean {
    if (!query || (!targetHindi && !targetEnglish)) return false;
    const aliases = getSearchAliases(query);
    const targetHiLower = (targetHindi || '').toLowerCase();
    const targetEnLower = (targetEnglish || '').toLowerCase();

    for (const alias of aliases) {
        const aLower = alias.toLowerCase();
        if (targetHiLower.includes(aLower)) return true;
        if (targetEnLower.includes(aLower)) return true;
    }
    return false;
}
