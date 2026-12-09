const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// English to Hindi phonetic & prefix map for booth names
const ABBREV_MAP = [
    { regex: /\bU\.?P\.?S\.?\b|\bU\.?P\.?V\.?\b/gi, rep: 'उच्च प्राथमिक विद्यालय' },
    { regex: /\bP\.?S\.?\b|\bP\.?V\.?\b/gi, rep: 'प्राथमिक विद्यालय' },
    { regex: /\bS\.?V\.?M\.?\b/gi, rep: 'सरस्वती विद्या मंदिर' },
    { regex: /\bS\.?S\.?M\.?\b/gi, rep: 'सरस्वती शिशु मंदिर' },
    { regex: /\bH\.?\s*S\.?\s*SCHOOL\b|\bH\.?S\.?S\.?\b/gi, rep: 'हायर सेकेंडरी स्कूल' },
    { regex: /\bINTER\s+COLLEGE\b|\bI\.?C\.?\b/gi, rep: 'इण्टर कॉलेज' },
    { regex: /\bPANCHAYAT\s+GHAR\b/gi, rep: 'पंचायत घर' },
    { regex: /\bVIKAS\s+KHAND\b/gi, rep: 'विकास खंड' },
    { regex: /\bBLOCK\b/gi, rep: 'ब्लॉक' },
    { regex: /\bNAGAR\s+PANCHAYAT\b/gi, rep: 'नगर पंचायत' },
    { regex: /\bKANYA\b/gi, rep: 'कन्या' },
    { regex: /\bBALIKA\b/gi, rep: 'बालिका' },
    { regex: /\bJUNIOR\s+HIGH\s+SCHOOL\b|\bJ\.?H\.?S\.?\b/gi, rep: 'जूनियर हाई स्कूल' },
    { regex: /\bR\.?\s*N\.?\s*([0-9]+)/gi, rep: 'क०सं० $1' },
    { regex: /\bROOM\s+NO\.?\s*([0-9]+)/gi, rep: 'क०सं० $1' },
    { regex: /\bK\.?\s*S\.?\s*([0-9]+)/gi, rep: 'क०सं० $1' },
    { regex: /\bEXTRA\s+ROOM\b/gi, rep: 'अतिरिक्त कक्ष' },
    { regex: /\bM\./gi, rep: 'मजरा' }
];

const WORDS_MAP = {
    'GANGA': 'गंगा', 'PRASAD': 'प्रसाद', 'MAHTO': 'महतो', 'KATARI': 'कटरी', 'KATRI': 'कटरी',
    'PIPAR': 'पीपर', 'KHERA': 'खेड़ा', 'KHERI': 'खेड़ी', 'RAVIDAS': 'रविदास', 'NAGAR': 'नगर',
    'DR': 'डॉ.', 'LOHIYA': 'लोहिया', 'JURAKHAN': 'जुराखन', 'RAMCHARAMAU': 'रामचरमऊ',
    'ACHALGANJ': 'अचलगंज', 'PUR': 'पुर', 'GAON': 'गांव', 'SARVAGAR': 'सरवागर',
    'SATAN': 'सातन', 'ASAREKHERA': 'असरेखेड़ा', 'ASREKHERA': 'असरेखेड़ा', 'KALUA': 'कलुआ',
    'KISAKHERA': 'कीसाखेड़ा', 'SWAMI': 'स्वामी', 'SAIDPUR': 'सैदपुर', 'RADHAGANJ': 'राधागंज',
    'SHASTRI': 'शास्त्री', 'RAWATPUR': 'रावतपुर', 'MURATPUR': 'मूरतपुर', 'UDWATPUR': 'उदवतपुर',
    'HADHA': 'हड़हा', 'BRHAMNAGAR': 'बृम्हनगर', 'BRAHMNAGAR': 'बृम्हनगर', 'SAWAIN': 'सवाइन',
    'GANESH': 'गणेश', 'HARPUR': 'हरपुर', 'KALYANPUR': 'कल्याणपुर', 'SHIVPURI': 'शिवपुरी',
    'RAMPUR': 'रामपुर', 'BHAGWANTNAGAR': 'भगवंतनगर', 'BIHAR': 'बिहार', 'PATAN': 'पाटन',
    'SUMERPUR': 'सुमेरपुर', 'BIGHAPUR': 'बीघापुर', 'KHAJURHA': 'खजुरहा', 'MALAUNA': 'मलौना',
    'MAGARWARA': 'मगरवारा', 'KORARI': 'कोरारी', 'KALA': 'कलां', 'KHURD': 'खुर्द',
    'UTTAR': 'उत्तर', 'DAKSHIN': 'दक्षिण', 'PURV': 'पूर्व', 'PASCHIM': 'पश्चिम',
    'MADHYA': 'मध्य', 'BHAG': 'भाग', 'STHIT': 'स्थित', 'BHAWAN': 'भवन', 'SAMUDAIK': 'सामुदायिक'
};

function transliterateBoothName(rawName) {
    if (!rawName) return '';
    let text = rawName.trim();

    // 1. Replace standard prefixes
    for (const item of ABBREV_MAP) {
        text = text.replace(item.regex, item.rep);
    }

    // 2. Replace known words
    const tokens = text.split(/([\s,\.\/\-_]+)/);
    const mapped = tokens.map(token => {
        const clean = token.toUpperCase().trim();
        if (WORDS_MAP[clean]) {
            return WORDS_MAP[clean];
        }
        return token;
    });

    return mapped.join('');
}

function extractVillageFromBooth(rawName, hindiBoothName) {
    // Remove school/college/room terms to extract just the locality
    let v = rawName
        .replace(/\b(P\.?S\.?|P\.?V\.?|U\.?P\.?V\.?|U\.?P\.?S\.?|S\.?V\.?M\.?|S\.?S\.?M\.?|H\.?S\.?S\.?|I\.?C\.?|J\.?H\.?S\.?|SCHOOL|COLLEGE|PANCHAYAT|GHAR|BHAWAN)\b/gi, '')
        .replace(/\b(R\.?N\.?|ROOM|NO\.?|K\.?S\.?|EXTRA|ROOM)\s*[0-9]*/gi, '')
        .replace(/[0-9]+/g, '')
        .trim();

    let vHi = hindiBoothName
        .replace(/(प्राथमिक विद्यालय|उच्च प्राथमिक विद्यालय|सरस्वती विद्या मंदिर|सरस्वती शिशु मंदिर|हायर सेकेंडरी स्कूल|इण्टर कॉलेज|जूनियर हाई स्कूल|पंचायत घर|सामुदायिक भवन|अतिरिक्त कक्ष|क०सं०|[0-9०-९]+)/g, '')
        .replace(/\s+/g, ' ')
        .trim();

    return vHi || transliterateBoothName(v) || 'भगवंतनगर';
}

async function preview() {
    const asm = await prisma.assembly.findFirst({ where: { number: 166 } });
    const booths = await prisma.booth.findMany({
        where: { assemblyId: asm.id },
        orderBy: { number: 'asc' },
        take: 30
    });

    console.log("=== PREVIEW FIRST 30 BOOTHS TRANSFORMATION ===");
    for (const b of booths) {
        const hiName = transliterateBoothName(b.name);
        const village = extractVillageFromBooth(b.name, hiName);
        console.log(`[Booth #${b.number}]`);
        console.log(`  Raw:     ${b.name}`);
        console.log(`  Hindi:   ${hiName}`);
        console.log(`  Village: ${village}\n`);
    }
}

preview().catch(console.error).finally(() => prisma.$disconnect());
