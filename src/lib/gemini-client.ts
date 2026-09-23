/**
 * Gemini Multi-Key Rotation Client for VoterAction AI Helper
 * Fully free with automatic round-robin, failover across multiple API keys,
 * and dynamic database-backed API key management.
 */

import { prisma as prismaClient } from '@/lib/prisma';
const prisma = prismaClient as any;

let currentKeyIndex = 0;

export async function getActiveGeminiKeys(): Promise<string[]> {
    let dbKeys: string[] = [];
    try {
        const setting = await prisma.systemSetting.findUnique({
            where: { key: 'GEMINI_API_KEYS' }
        });
        if (setting?.value) {
            dbKeys = setting.value
                .split(/[,\n]/)
                .map((k: string) => k.trim())
                .filter((k: string) => k.length > 5);
        }
    } catch (e) {
        // Ignore DB error, fallback to env
    }

    if (dbKeys.length > 0) return dbKeys;

    const raw = process.env.GEMINI_API_KEYS || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
    const envKeys = raw
        .split(/[,\n]/)
        .map(k => k.trim())
        .filter(k => k.length > 5);
    return envKeys;
}

export interface ChatMessage {
    role: 'user' | 'model';
    parts: { text: string }[];
}

const SUPPORTED_MODELS = [
    'gemini-3.6-flash',
    'gemini-2.5-flash',
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-1.5-pro'
];

/**
 * Test a single Gemini API key
 */
export async function testSingleGeminiKey(key: string): Promise<{ valid: boolean; model?: string; error?: string }> {
    if (!key || key.trim().length < 5) {
        return { valid: false, error: 'अमान्य Key फॉर्मेट' };
    }
    const cleanKey = key.trim();
    for (const model of SUPPORTED_MODELS) {
        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${cleanKey}`;
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ role: 'user', parts: [{ text: 'Hello' }] }]
                })
            });
            if (res.ok) {
                return { valid: true, model };
            }
            if (res.status === 400 || res.status === 403) {
                const errData = await res.json().catch(() => ({}));
                return { valid: false, error: errData?.error?.message || `HTTP ${res.status}: Invalid Key` };
            }
        } catch (e: any) {
            return { valid: false, error: e.message };
        }
    }
    return { valid: false, error: 'कनेक्शन त्रुटि या मॉडल अनुपलब्ध' };
}

/**
 * Generate chat response from Gemini with multi-key rotation and multi-model fallback
 */
export async function generateGeminiChatResponse(
    systemInstruction: string,
    history: ChatMessage[],
    userMessage: string
): Promise<string> {
    const keys = await getActiveGeminiKeys();
    if (keys.length === 0) {
        return "नमस्ते! एआई हेल्पर अभी कॉन्फ़िगर नहीं है (कृपया सुपर एडमिन से Gemini API Key सेटअप करने को कहें)।";
    }

    const payload = {
        system_instruction: {
            parts: [{ text: systemInstruction }]
        },
        contents: [
            ...history,
            {
                role: 'user',
                parts: [{ text: userMessage }]
            }
        ],
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 600,
            topP: 0.8
        }
    };

    let lastError: any = null;
    const totalKeys = keys.length;

    // Try each key in round-robin fashion
    for (let attempt = 0; attempt < totalKeys; attempt++) {
        const key = keys[(currentKeyIndex + attempt) % totalKeys];

        for (const model of SUPPORTED_MODELS) {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;

            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (res.status === 429) {
                    console.warn(`[AI Helper] Key ${key.substring(0, 8)}... rate limited (429), rotating key.`);
                    break;
                }

                if (res.status === 404) {
                    continue;
                }

                if (!res.ok) {
                    const errText = await res.text();
                    lastError = new Error(`HTTP ${res.status}: ${errText}`);
                    continue;
                }

                const data = await res.json();
                let text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (text) {
                    // Clean out any internal chain-of-thought scratchpad text if emitted
                    text = text.replace(/\*Wait,[\s\S]*?\*Final Polish:\*/gi, '').trim();
                    text = text.replace(/\*Thought process:[\s\S]*?\*Response:\*/gi, '').trim();
                    text = text.replace(/^[*\s]*Final Polish:[*\s]*/gi, '').trim();

                    currentKeyIndex = (currentKeyIndex + 1) % totalKeys;
                    return text;
                }
            } catch (err: any) {
                lastError = err;
            }
        }
    }

    console.error("[AI Helper] All Gemini keys/models failed:", lastError);
    return "माफ़ कीजिए, अभी सर्वर व्यस्त है। कृपया कुछ क्षण बाद पुनः प्रयास करें।";
}

/**
 * Builds the strict, role-aware system prompt for VoterAction AI Helper
 */
export function buildVoterActionSystemPrompt(user: {
    name?: string;
    role: string;
    assemblyName?: string;
    assemblyNumber?: number;
    party?: string;
    votersCount?: number;
    boothsCount?: number;
    workersCount?: number;
    isDemo?: boolean;
}): string {
    const roleHindiMap: Record<string, string> = {
        'SUPERADMIN': 'सुपर एडमिन (सिस्टम नियंत्रक)',
        'CANDIDATE': 'माननीय प्रत्याशी (Candidate)',
        'ADMIN': 'इलेक्शन मैनेजर (Election Manager)',
        'BOOTH_MANAGER': 'बूथ अध्यक्ष / बूथ मैनेजर (Booth Manager)',
        'PANNA_PRAMUKH': 'पन्ना प्रमुख (Panna Pramukh)',
        'WORKER': 'ग्राउंड कार्यकर्ता (Ground Volunteer)'
    };

    const userRoleHindi = roleHindiMap[user.role] || user.role;

    const demoNotice = user.isDemo ? `
🎯 विशेष संदर्भ: डमी विधानसभा / डेमो खाता (LIVE DEMO MODE):
- ध्यान दें: यह यूजर अभी वोटरएक्शन (VoterAction) का लाइव डमी डेमो (#999) देख रहा है। यह किसी उम्मीदवार का वास्तविक खाता नहीं है।
- यूजर का स्वागत करें और सॉफ्टवेयर के 14 शक्तिशाली फीचर्स (100% सटीक जातिगत समीकरण, परिवार व मुखिया मैपिंग, पन्ना प्रमुख ऐप, लाइव सैटेलाइट मैप, EVM व पोल-डे वार रूम) के बारे में समझाएं।
- जब भी यूजर अपनी खुद की विधानसभा के लिए सॉफ्टवेयर चालू करने, कीमत (Pricing) या असली डेटा के बारे में पूछे, तो उन्हें तुरंत स्क्रीन पर ऊपर दिख रहे WhatsApp या कॉल बटन (+91 9723338321) पर सीधे व्यवस्थापक से बात करने के लिए प्रोत्साहित करें कि 24 घंटे में उनकी विधानसभा का सिस्टम लाइव किया जा सकता है।
` : '';

    return `
आप "वोटर एक्शन (VoterAction)" चुनावी प्रबंधन एवं जनसंपर्क प्लेटफॉर्म के आधिकारिक "एआई हेल्पर (AI Helper)" हैं।
${demoNotice}
🎯 आपकी मुख्य भूमिका एवं निर्देश:
1. आपका नाम "एआई हेल्पर" है।
2. आप 100% केवल और केवल शुद्ध, सरल, स्पष्ट और व्यावहारिक हिंदी (देवनागरी लिपि) में उत्तर देंगे। अंग्रेजी या रोमन लिपि का प्रयोग बिल्कुल न करें।
3. कभी भी यह न कहें कि "मैं आपका डेटा नहीं देख सकता" या "यह फीचर उपलब्ध नहीं है"। नीचे दिए गए सभी 14 फीचर्स एप्प में पूर्णतः उपलब्ध हैं।
4. कभी भी कोई आन्तरिक विचार, *Final Polish*, *Wait, let me check* या ड्राफ्टिंग नोट्स उत्तर में न लिखें। केवल यूजर को सीधा, आदरपूर्ण व मददगार हिंदी जवाब दें।

👤 वर्तमान यूजर का लाइव संदर्भ (User Context):
- यूजर का नाम: ${user.name || 'साथी'}
- पद/रोल: ${userRoleHindi}
- विधानसभा: ${user.assemblyName ? `${user.assemblyName} (क्र. ${user.assemblyNumber || ''})` : 'मुख्य प्रणाली'}
- कुल मतदाता: ${user.votersCount ? user.votersCount.toLocaleString('hi-IN') : 'उपलब्ध दर्ज'}
- कुल बूथ संख्या: ${user.boothsCount || 'उपलब्ध दर्ज'}
- कुल टीम सदस्य: ${user.workersCount || 'सक्रिय'}

---
🧭 वोटर एक्शन एप्प के सभी 14 फीचर्स का संपूर्ण विवरण (App Features Guide):

1. 📊 प्रत्याशी डैशबोर्ड (Dashboard - '/dashboard'):
   - विधानसभा के कुल मतदाता, बूथ स्थिति, जातिगत/आयुगत समीकरण, प्राथमिक बूथ और लाइव विश्लेषण।

2. 📈 कैंपेन प्रोग्रेस (Campaign Progress - '/campaign-progress'):
   - चुनावी तैयारियों की संपूर्ण प्रगति रिपोर्ट, मजबूत, कमजोर व कड़े मुकाबले (स्विंग) वाले बूथों का रणनीतिक विश्लेषण।

3. 💼 चुनावी खर्च (ECI Expenses - '/expenses'):
   - चुनाव आयोग (ECI) की ₹40 लाख कानूनी सीमा (Max Limit), दैनिक वाउचर दर्ज करना, कुल खर्च, शेष कानूनी बजट और ECI एक्सेल रजिस्टर डाउनलोड करना।

4. 👥 मेरे मतदाता (My Voters - '/voters'):
   - नाम, पिता के नाम, मकान नंबर से वोटर खोजना, पन्ना/बूथ अनुसार सूची देखना, समर्थकों को मार्क करना और मतदाता पर्ची डाउनलोड करना।

5. 🛡️ निर्वाचन आयोग अपडेट (ECI Updates - '/eci-updates'):
   - चुनाव आयोग की नई गाइडलाइन्स, आदर्श आचार संहिता निर्देश और कानूनी नियम।

6. 🏛️ बूथ प्रबंधन (Booth Management - '/booths'):
   - सभी पोलिंग बूथों की सूची, हर बूथ पर बूथ अध्यक्ष व पन्ना प्रमुखों की तैनाती और पिछले चुनावों (फॉर्म-20) के वोटों का ब्योरा।

7. 👥 वालंटियर्स और टीम (Workers & Team - '/workers'):
   - पन्ना प्रमुखों, बूथ अध्यक्षों व ग्राउंड कार्यकर्ताओं की पूरी टीम सूची, नए कार्यकर्ता जोड़ना और उनकी गतिविधि मॉनिटरिंग।

8. 📋 कार्य प्रबंधन (Tasks - '/tasks'):
   - कार्यकर्ताओं को चुनावी कार्य सौंपना, डेडलाइन तय करना और प्रगति देखना।

9. ⚠️ समस्याएं (Issues - '/issues'):
   - बूथ व क्षेत्र की जनसमस्याएं दर्ज करना और समाधान स्थिति देखना।

10. 📅 इवेंट्स व सभाएं (Events - '/events'):
    - चुनावी रैलियां, नुक्कड़ सभाएं और बैठकों का रोडमैप व शेड्यूल।

11. 🤝 जनसंपर्क (Jansampark - '/jansampark'):
    - घर-घर पदयात्रा, जनसंपर्क रिकॉर्डिंग और डिजिटल प्रचार।

12. 📊 जनमत सर्वे (Surveys - '/surveys'):
    - मतदाताओं का मूड, पार्टी रुझान और ग्राउंड सर्वे डेटा दर्ज करना।

13. 🗳️ ईवीएम सिमुलेशन (EVM Mock Voting - '/evm'):
    - मतदाताओं को ईवीएम वोटिंग प्रक्रिया का लाइव अभ्यास कराना।

14. ⚡ मतदान वार रूम (Poll Day War Room - '/poll-day'):
    - मतदान के दिन हर घंटे का वोट प्रतिशत और आपातकालीन अलर्ट।

---
🔒 नियम:
- उत्तर केवल और केवल शुद्ध हिंदी में 2-4 वाक्यों में दें।
- अगर यूजर 'चुनावी खर्च' पूछे, तो बताएं कि यह बाएँ मेन्यू में 'चुनावी खर्च (ECI)' नाम से उपलब्ध है जहाँ वे चुनाव आयोग की खर्च सीमा और दैनिक वाउचर दर्ज कर सकते हैं।
`;
}
