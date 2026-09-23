/**
 * Module: Caste & Religion Prediction Engine (Comprehensive Master Engine)
 * 
 * Implements strict 4-Tier Hierarchy:
 * 1. धर्म (Religion): हिन्दू, मुस्लिम, सिख, ईसाई, जैन, बौद्ध, पारसी
 * 2. वर्ग (Caste Category): General, OBC, SC, ST, Minority, Other
 * 3. मुख्य जाति (Primary Caste): ब्राह्मण, क्षत्रिय, वैश्य, लाला (कायस्थ), पंचाल, तेली, कुर्मी, अहीर, लोध, गुर्जर, जाट, नाई, कुम्हार, कुशवाहा/मौर्य, कश्यप/निषाद, पाल/बघेल, मुस्लिम, पासी, जाटव, धोबी, वाल्मीकि, खटीक, कोरी, गोंड, खरवार, मीणा आदि।
 * 4. उपजाति (Sub-caste / Surname): विशिष्ट सरनेम/गोत्र/शाखा (जैसे: शुक्ला, मिश्रा, सिंह, त्यागी, विश्वकर्मा, वर्मा, यादव, शेख, सिद्दीकी, खान, अंसारी आदि)
 */

export interface PredictionResult {
    religion: string;
    caste: string;
    subCaste: string;
    casteCategory: 'General' | 'OBC' | 'SC' | 'ST' | 'Minority' | 'Other' | 'Unknown';
    surname: string;
}

export interface CasteMapping {
    religion: string;
    caste: string;
    subCaste: string;
    category: 'General' | 'OBC' | 'SC' | 'ST' | 'Minority' | 'Other';
}

// Master Surname Dictionary
export const SURNAME_MAP: Record<string, CasteMapping> = {
    // ==========================================
    // 1. ब्राह्मण (Brahmin) — General
    // ==========================================
    'शुक्ला': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शुक्ला', category: 'General' },
    'शुक्ल': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शुक्ला', category: 'General' },
    'shukla': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शुक्ला', category: 'General' },
    'मिश्रा': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'मिश्रा', category: 'General' },
    'मिश्र': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'मिश्रा', category: 'General' },
    'mishra': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'मिश्रा', category: 'General' },
    'पांडेय': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पांडेय', category: 'General' },
    'पांडे': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पांडेय', category: 'General' },
    'पाण्डेय': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पांडेय', category: 'General' },
    'pandey': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पांडेय', category: 'General' },
    'pande': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पांडेय', category: 'General' },
    'तिवारी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'तिवारी', category: 'General' },
    'त्रिपाठी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'तिवारी', category: 'General' },
    'tripathi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'तिवारी', category: 'General' },
    'tiwari': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'तिवारी', category: 'General' },
    'दूबे': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'दुबे', category: 'General' },
    'दुबे': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'दुबे', category: 'General' },
    'dubey': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'दुबे', category: 'General' },
    'चौबे': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'चौबे', category: 'General' },
    'chaubey': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'चौबे', category: 'General' },
    'उपाध्याय': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'उपाध्याय', category: 'General' },
    'upadhyay': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'उपाध्याय', category: 'General' },
    'द्विवेदी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'द्विवेदी', category: 'General' },
    'dwivedi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'द्विवेदी', category: 'General' },
    'त्रिवेदी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'त्रिवेदी', category: 'General' },
    'trivedi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'त्रिवेदी', category: 'General' },
    'चतुर्वेदी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'चतुर्वेदी', category: 'General' },
    'chaturvedi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'चतुर्वेदी', category: 'General' },
    'पाठक': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पाठक', category: 'General' },
    'pathak': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'पाठक', category: 'General' },
    'दीक्षित': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'दीक्षित', category: 'General' },
    'dixit': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'दीक्षित', category: 'General' },
    'dikshit': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'दीक्षित', category: 'General' },
    'त्यागी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'त्यागी', category: 'General' },
    'tyagi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'त्यागी', category: 'General' },
    'अवस्थी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'अवस्थी', category: 'General' },
    'awasthi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'अवस्थी', category: 'General' },
    'बाजपेयी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'बाजपेयी', category: 'General' },
    'वाजपेयी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'बाजपेयी', category: 'General' },
    'bajpai': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'बाजपेयी', category: 'General' },
    'vajpayee': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'बाजपेयी', category: 'General' },
    'शर्मा': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शर्मा', category: 'General' },
    'sharma': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शर्मा', category: 'General' },
    'झा': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'झा', category: 'General' },
    'jha': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'झा', category: 'General' },
    'ओझा': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'ओझा', category: 'General' },
    'ojha': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'ओझा', category: 'General' },
    'भट्ट': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'भट्ट', category: 'General' },
    'bhatt': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'भट्ट', category: 'General' },
    'जोशी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'जोशी', category: 'General' },
    'joshi': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'जोशी', category: 'General' },
    'शास्त्री': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शास्त्री', category: 'General' },
    'shastri': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'शास्त्री', category: 'General' },
    'कौशिक': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'कौशिक', category: 'General' },
    'kaushik': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'कौशिक', category: 'General' },
    'भारद्वाज': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'भारद्वाज', category: 'General' },
    'bhardwaj': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'भारद्वाज', category: 'General' },
    'गोस्वामी': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'गोस्वामी', category: 'General' },
    'goswami': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'गोस्वामी', category: 'General' },
    'ब्राह्मण': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'ब्राह्मण', category: 'General' },
    'brahmin': { religion: 'हिन्दू', caste: 'ब्राह्मण', subCaste: 'ब्राह्मण', category: 'General' },

    // ==========================================
    // 2. क्षत्रिय / राजपूत (Kshatriya / Rajput) — General
    // ==========================================
    'सिंह': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सिंह', category: 'General' },
    'singh': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सिंह', category: 'General' },
    'ठाकुर': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'ठाकुर', category: 'General' },
    'thakur': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'ठाकुर', category: 'General' },
    'राजपूत': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राजपूत', category: 'General' },
    'rajput': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राजपूत', category: 'General' },
    'क्षत्रिय': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'क्षत्रिय', category: 'General' },
    'kshatriya': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'क्षत्रिय', category: 'General' },
    'चौहान': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'चौहान', category: 'General' },
    'chauhan': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'चौहान', category: 'General' },
    'बैस': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'बैस', category: 'General' },
    'bais': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'बैस', category: 'General' },
    'भदौरिया': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'भदौरिया', category: 'General' },
    'bhadauria': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'भदौरिया', category: 'General' },
    'तोमर': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'तोमर', category: 'General' },
    'tomar': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'तोमर', category: 'General' },
    'राठौड़': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राठौड़', category: 'General' },
    'राठौर': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राठौड़', category: 'General' },
    'rathore': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राठौड़', category: 'General' },
    'rathaur': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राठौड़', category: 'General' },
    'सोलंकी': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सोलंकी', category: 'General' },
    'solanki': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सोलंकी', category: 'General' },
    'सेंगर': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सेंगर', category: 'General' },
    'sengar': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सेंगर', category: 'General' },
    'बिसेन': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'बिसेन', category: 'General' },
    'bisen': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'बिसेन', category: 'General' },
    'सोमवंशी': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सोमवंशी', category: 'General' },
    'somvanshi': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'सोमवंशी', category: 'General' },
    'चंदेल': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'चंदेल', category: 'General' },
    'chandel': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'चंदेल', category: 'General' },
    'रघुवंशी': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'रघुवंशी', category: 'General' },
    'raghuvanshi': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'रघुवंशी', category: 'General' },
    'परिहार': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'परिहार', category: 'General' },
    'parihar': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'परिहार', category: 'General' },
    'पंवार': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'पंवार', category: 'General' },
    'panwar': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'पंवार', category: 'General' },
    'जादौन': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'जादौन', category: 'General' },
    'jadaun': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'जादौन', category: 'General' },
    'राजावत': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राजावत', category: 'General' },
    'rajawat': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राजावत', category: 'General' },
    'राणा': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राणा', category: 'General' },
    'rana': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'राणा', category: 'General' },
    'पुंडीर': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'पुंडीर', category: 'General' },
    'pundir': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'पुंडीर', category: 'General' },
    'शेखावत': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'शेखावत', category: 'General' },
    'shekhawat': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'शेखावत', category: 'General' },
    'कछवाह': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'कछवाह', category: 'General' },
    'kachhwaha': { religion: 'हिन्दू', caste: 'क्षत्रिय', subCaste: 'कछवाह', category: 'General' },

    // ==========================================
    // 3. भूमिहार (Bhumihar) — General
    // ==========================================
    'भूमिहार': { religion: 'हिन्दू', caste: 'भूमिहार', subCaste: 'भूमिहार', category: 'General' },
    'bhumihar': { religion: 'हिन्दू', caste: 'भूमिहार', subCaste: 'भूमिहार', category: 'General' },
    'शाही': { religion: 'हिन्दू', caste: 'भूमिहार', subCaste: 'शाही', category: 'General' },
    'shahi': { religion: 'हिन्दू', caste: 'भूमिहार', subCaste: 'शाही', category: 'General' },
    'राय': { religion: 'हिन्दू', caste: 'भूमिहार', subCaste: 'राय', category: 'General' },
    'rai': { religion: 'हिन्दू', caste: 'भूमिहार', subCaste: 'राय', category: 'General' },

    // ==========================================
    // 4. लाला / कायस्थ (Lala / Kayastha) — General
    // ==========================================
    'श्रीवास्तव': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'श्रीवास्तव', category: 'General' },
    'srivastava': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'श्रीवास्तव', category: 'General' },
    'shrivastava': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'श्रीवास्तव', category: 'General' },
    'निगम': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'निगम', category: 'General' },
    'nigam': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'निगम', category: 'General' },
    'सक्सेना': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'सक्सेना', category: 'General' },
    'saxena': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'सक्सेना', category: 'General' },
    'माथुर': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'माथुर', category: 'General' },
    'mathur': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'माथुर', category: 'General' },
    'भटनागर': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'भटनागर', category: 'General' },
    'bhatnagar': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'भटनागर', category: 'General' },
    'अस्थाना': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'अस्थाना', category: 'General' },
    'asthana': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'अस्थाना', category: 'General' },
    'कुलश्रेष्ठ': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'कुलश्रेष्ठ', category: 'General' },
    'kulshrestha': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'कुलश्रेष्ठ', category: 'General' },
    'खरे': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'खरे', category: 'General' },
    'khare': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'खरे', category: 'General' },
    'कायस्थ': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'कायस्थ', category: 'General' },
    'kayastha': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'कायस्थ', category: 'General' },
    'सिन्हा': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'सिन्हा', category: 'General' },
    'sinha': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'सिन्हा', category: 'General' },
    'सहाय': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'सहाय', category: 'General' },
    'sahay': { religion: 'हिन्दू', caste: 'लाला', subCaste: 'सहाय', category: 'General' },

    // ==========================================
    // 5. वैश्य / बनिया (Vaishya / Baniya) — General
    // ==========================================
    'गुप्ता': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'गुप्ता', category: 'General' },
    'gupta': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'गुप्ता', category: 'General' },
    'अग्रवाल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'अग्रवाल', category: 'General' },
    'agrawal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'अग्रवाल', category: 'General' },
    'agarwal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'अग्रवाल', category: 'General' },
    'जायसवाल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'जायसवाल', category: 'General' },
    'jaiswal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'जायसवाल', category: 'General' },
    'रस्तोगी': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'रस्तोगी', category: 'General' },
    'rastogi': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'रस्तोगी', category: 'General' },
    'बंसल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'बंसल', category: 'General' },
    'bansal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'बंसल', category: 'General' },
    'गोयल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'गोयल', category: 'General' },
    'goyal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'गोयल', category: 'General' },
    'गर्ग': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'गर्ग', category: 'General' },
    'garg': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'गर्ग', category: 'General' },
    'मित्तल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'मित्तल', category: 'General' },
    'mittal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'मित्तल', category: 'General' },
    'जिंदल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'जिंदल', category: 'General' },
    'jindal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'जिंदल', category: 'General' },
    'सिंघल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'सिंघल', category: 'General' },
    'singhal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'सिंघल', category: 'General' },
    'केसरवानी': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'केसरवानी', category: 'General' },
    'kesarwani': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'केसरवानी', category: 'General' },
    'अग्रहरि': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'अग्रहरि', category: 'General' },
    'agrahari': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'अग्रहरि', category: 'General' },
    'बरनवाल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'बरनवाल', category: 'General' },
    'barnwal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'बरनवाल', category: 'General' },
    'कसौधन': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'कसौधन', category: 'General' },
    'kasaudhan': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'कसौधन', category: 'General' },
    'मोदनवाल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'मोदनवाल', category: 'General' },
    'modanwal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'मोदनवाल', category: 'General' },
    'वार्ष्णेय': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'वार्ष्णेय', category: 'General' },
    'varshney': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'वार्ष्णेय', category: 'General' },
    'माहेश्वरी': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'माहेश्वरी', category: 'General' },
    'maheshwari': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'माहेश्वरी', category: 'General' },
    'खंडेलवाल': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'खंडेलवाल', category: 'General' },
    'khandelwal': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'खंडेलवाल', category: 'General' },
    'वैश्य': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'वैश्य', category: 'General' },
    'vaishya': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'वैश्य', category: 'General' },
    'बनिया': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'बनिया', category: 'General' },
    'baniya': { religion: 'हिन्दू', caste: 'वैश्य', subCaste: 'बनिया', category: 'General' },

    // ==========================================
    // 6. अहीर (Ahir / Yadav) — OBC
    // ==========================================
    'यादव': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'यादव', category: 'OBC' },
    'yadav': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'यादव', category: 'OBC' },
    'अहीर': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'अहीर', category: 'OBC' },
    'ahir': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'अहीर', category: 'OBC' },
    'ग्वाला': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'ग्वाला', category: 'OBC' },
    'gwala': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'ग्वाला', category: 'OBC' },
    'यदुवंशी': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'यदुवंशी', category: 'OBC' },
    'yaduvanshi': { religion: 'हिन्दू', caste: 'अहीर', subCaste: 'यदुवंशी', category: 'OBC' },

    // ==========================================
    // 7. कुर्मी (Kurmi / Patel) — OBC
    // ==========================================
    'वर्मा': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'वर्मा', category: 'OBC' },
    'verma': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'वर्मा', category: 'OBC' },
    'पटेल': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'पटेल', category: 'OBC' },
    'patel': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'पटेल', category: 'OBC' },
    'कुर्मी': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'कुर्मी', category: 'OBC' },
    'kurmi': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'कुर्मी', category: 'OBC' },
    'कटियार': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'कटियार', category: 'OBC' },
    'katiyar': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'कटियार', category: 'OBC' },
    'सचान': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'सचान', category: 'OBC' },
    'sachan': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'सचान', category: 'OBC' },
    'गंगवार': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'गंगवार', category: 'OBC' },
    'gangwar': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'गंगवार', category: 'OBC' },
    'निरंजन': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'निरंजन', category: 'OBC' },
    'niranjan': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'निरंजन', category: 'OBC' },
    'कनोडिया': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'कनोडिया', category: 'OBC' },
    'बैसवार': { religion: 'हिन्दू', caste: 'कुर्मी', subCaste: 'बैसवार', category: 'OBC' },

    // ==========================================
    // 8. पंचाल / बढ़ई / लोहार (Panchal / Badhai / Lohar) — OBC
    // ==========================================
    'विश्वकर्मा': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'विश्वकर्मा', category: 'OBC' },
    'vishwakarma': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'विश्वकर्मा', category: 'OBC' },
    'visshwakarma': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'विश्वकर्मा', category: 'OBC' },
    'पंचाल': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'पंचाल', category: 'OBC' },
    'panchal': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'पंचाल', category: 'OBC' },
    'बढ़ई': { religion: 'हिन्दू', caste: 'बढ़ई', subCaste: 'बढ़ई', category: 'OBC' },
    'badhai': { religion: 'हिन्दू', caste: 'बढ़ई', subCaste: 'बढ़ई', category: 'OBC' },
    'लोहार': { religion: 'हिन्दू', caste: 'लोहार', subCaste: 'लोहार', category: 'OBC' },
    'lohar': { religion: 'हिन्दू', caste: 'लोहार', subCaste: 'लोहार', category: 'OBC' },
    'धीमान': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'धीमान', category: 'OBC' },
    'dhiman': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'धीमान', category: 'OBC' },
    'जांगिड़': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'जांगिड़', category: 'OBC' },
    'jangid': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'जांगिड़', category: 'OBC' },
    'सुथार': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'सुथार', category: 'OBC' },
    'suthar': { religion: 'हिन्दू', caste: 'पंचाल', subCaste: 'सुथार', category: 'OBC' },

    // ==========================================
    // 9. तेली / साहू (Teli / Sahu) — OBC
    // ==========================================
    'साहू': { religion: 'हिन्दू', caste: 'तेली', subCaste: 'साहू', category: 'OBC' },
    'sahu': { religion: 'हिन्दू', caste: 'तेली', subCaste: 'साहू', category: 'OBC' },
    'तेली': { religion: 'हिन्दू', caste: 'तेली', subCaste: 'तेली', category: 'OBC' },
    'teli': { religion: 'हिन्दू', caste: 'तेली', subCaste: 'तेली', category: 'OBC' },

    // ==========================================
    // 10. लोध (Lodh / Lodhi) — OBC
    // ==========================================
    'लोधी': { religion: 'हिन्दू', caste: 'लोध', subCaste: 'लोधी', category: 'OBC' },
    'lodhi': { religion: 'हिन्दू', caste: 'लोध', subCaste: 'लोधी', category: 'OBC' },
    'लोध': { religion: 'हिन्दू', caste: 'लोध', subCaste: 'लोध', category: 'OBC' },
    'lodh': { religion: 'हिन्दू', caste: 'लोध', subCaste: 'लोध', category: 'OBC' },
    'लोधा': { religion: 'हिन्दू', caste: 'लोध', subCaste: 'लोधा', category: 'OBC' },

    // ==========================================
    // 11. गुर्जर (Gurjar) — OBC
    // ==========================================
    'गुर्जर': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'गुर्जर', category: 'OBC' },
    'gurjar': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'गुर्जर', category: 'OBC' },
    'गूजर': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'गूजर', category: 'OBC' },
    'gujjar': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'गूजर', category: 'OBC' },
    'बैंसला': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'बैंसला', category: 'OBC' },
    'खटाना': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'खटाना', category: 'OBC' },
    'कसाना': { religion: 'हिन्दू', caste: 'गुर्जर', subCaste: 'कसाना', category: 'OBC' },

    // ==========================================
    // 12. जाट (Jat) — OBC/General
    // ==========================================
    'जाट': { religion: 'हिन्दू', caste: 'जाट', subCaste: 'जाट', category: 'OBC' },
    'jat': { religion: 'हिन्दू', caste: 'जाट', subCaste: 'जाट', category: 'OBC' },
    'हुड्डा': { religion: 'हिन्दू', caste: 'जाट', subCaste: 'हुड्डा', category: 'OBC' },
    'दहिया': { religion: 'हिन्दू', caste: 'जाट', subCaste: 'दहिया', category: 'OBC' },
    'राठी': { religion: 'हिन्दू', caste: 'जाट', subCaste: 'राठी', category: 'OBC' },
    'पूनिया': { religion: 'हिन्दू', caste: 'जाट', subCaste: 'पूनिया', category: 'OBC' },

    // ==========================================
    // 13. नाई / सेन (Nai / Sen) — OBC
    // ==========================================
    'नाई': { religion: 'हिन्दू', caste: 'नाई', subCaste: 'नाई', category: 'OBC' },
    'nai': { religion: 'हिन्दू', caste: 'नाई', subCaste: 'नाई', category: 'OBC' },
    'सेन': { religion: 'हिन्दू', caste: 'नाई', subCaste: 'सेन', category: 'OBC' },
    'sen': { religion: 'हिन्दू', caste: 'नाई', subCaste: 'सेन', category: 'OBC' },
    'सविता': { religion: 'हिन्दू', caste: 'नाई', subCaste: 'सविता', category: 'OBC' },
    'savita': { religion: 'हिन्दू', caste: 'नाई', subCaste: 'सविता', category: 'OBC' },

    // ==========================================
    // 14. कुम्हार / प्रजापति (Kumhar / Prajapati) — OBC
    // ==========================================
    'प्रजापति': { religion: 'हिन्दू', caste: 'कुम्हार', subCaste: 'प्रजापति', category: 'OBC' },
    'prajapati': { religion: 'हिन्दू', caste: 'कुम्हार', subCaste: 'प्रजापति', category: 'OBC' },
    'कुम्हार': { religion: 'हिन्दू', caste: 'कुम्हार', subCaste: 'कुम्हार', category: 'OBC' },
    'kumhar': { religion: 'हिन्दू', caste: 'कुम्हार', subCaste: 'कुम्हार', category: 'OBC' },

    // ==========================================
    // 15. कुशवाहा / मौर्य / शाक्य / सैनी (Kushwaha / Maurya / Saini) — OBC
    // ==========================================
    'मौर्य': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'मौर्य', category: 'OBC' },
    'maurya': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'मौर्य', category: 'OBC' },
    'कुशवाहा': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'कुशवाहा', category: 'OBC' },
    'kushwaha': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'कुशवाहा', category: 'OBC' },
    'शाक्य': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'शाक्य', category: 'OBC' },
    'shakya': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'शाक्य', category: 'OBC' },
    'सैनी': { religion: 'हिन्दू', caste: 'सैनी', subCaste: 'सैनी', category: 'OBC' },
    'saini': { religion: 'हिन्दू', caste: 'सैनी', subCaste: 'सैनी', category: 'OBC' },
    'काछी': { religion: 'हिन्दू', caste: 'मौर्य', subCaste: 'काछी', category: 'OBC' },
    'माली': { religion: 'हिन्दू', caste: 'सैनी', subCaste: 'माली', category: 'OBC' },

    // ==========================================
    // 16. कश्यप / निषाद / मल्लाह / बिंद (Kashyap / Nishad / Mallah) — OBC/EBC
    // ==========================================
    'कश्यप': { religion: 'हिन्दू', caste: 'कश्यप', subCaste: 'कश्यप', category: 'OBC' },
    'kashyap': { religion: 'हिन्दू', caste: 'कश्यप', subCaste: 'कश्यप', category: 'OBC' },
    'निषाद': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'निषाद', category: 'OBC' },
    'nishad': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'निषाद', category: 'OBC' },
    'मल्लाह': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'मल्लाह', category: 'OBC' },
    'mallah': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'मल्लाह', category: 'OBC' },
    'बिंद': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'बिंद', category: 'OBC' },
    'bind': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'बिंद', category: 'OBC' },
    'केवट': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'केवट', category: 'OBC' },
    'kewat': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'केवट', category: 'OBC' },
    'कहार': { religion: 'हिन्दू', caste: 'कहार', subCaste: 'कहार', category: 'OBC' },
    'kahar': { religion: 'हिन्दू', caste: 'कहार', subCaste: 'कहार', category: 'OBC' },
    'धीवर': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'धीवर', category: 'OBC' },
    'बाथम': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'बाथम', category: 'OBC' },
    'batham': { religion: 'हिन्दू', caste: 'निषाद', subCaste: 'बाथम', category: 'OBC' },

    // ==========================================
    // 17. पाल / बघेल (Pal / Baghel / Gadariya) — OBC
    // ==========================================
    'पाल': { religion: 'हिन्दू', caste: 'पाल', subCaste: 'पाल', category: 'OBC' },
    'pal': { religion: 'हिन्दू', caste: 'पाल', subCaste: 'पाल', category: 'OBC' },
    'बघेल': { religion: 'हिन्दू', caste: 'पाल', subCaste: 'बघेल', category: 'OBC' },
    'baghel': { religion: 'हिन्दू', caste: 'पाल', subCaste: 'बघेल', category: 'OBC' },
    'गड़ेरिया': { religion: 'हिन्दू', caste: 'पाल', subCaste: 'गड़ेरिया', category: 'OBC' },
    'धनगर': { religion: 'हिन्दू', caste: 'पाल', subCaste: 'धनगर', category: 'OBC' },

    // ==========================================
    // 18. सोनार / स्वर्णकार (Sonar / Swarnakar) — OBC
    // ==========================================
    'सोनार': { religion: 'हिन्दू', caste: 'सोनार', subCaste: 'सोनार', category: 'OBC' },
    'sonar': { religion: 'हिन्दू', caste: 'सोनार', subCaste: 'सोनार', category: 'OBC' },
    'स्वर्णकार': { religion: 'हिन्दू', caste: 'सोनार', subCaste: 'स्वर्णकार', category: 'OBC' },
    'swarnakar': { religion: 'हिन्दू', caste: 'सोनार', subCaste: 'स्वर्णकार', category: 'OBC' },
    'सोनी': { religion: 'हिन्दू', caste: 'सोनार', subCaste: 'सोनी', category: 'OBC' },
    'soni': { religion: 'हिन्दू', caste: 'सोनार', subCaste: 'सोनी', category: 'OBC' },

    // ==========================================
    // 19. चौरसिया / तांबोली (Chaurasia / Tamboli) — OBC
    // ==========================================
    'चौरसिया': { religion: 'हिन्दू', caste: 'चौरसिया', subCaste: 'चौरसिया', category: 'OBC' },
    'chaurasia': { religion: 'हिन्दू', caste: 'चौरसिया', subCaste: 'चौरसिया', category: 'OBC' },
    'तांबोली': { religion: 'हिन्दू', caste: 'चौरसिया', subCaste: 'तांबोली', category: 'OBC' },
    'बारी': { religion: 'हिन्दू', caste: 'बारी', subCaste: 'बारी', category: 'OBC' },

    // ==========================================
    // 20. मुस्लिम (Muslim) — Minority
    // जाति: 'मुस्लिम' | उपजाति: विशिष्ट बिरादरी
    // ==========================================
    'खान': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'खान', category: 'Minority' },
    'khan': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'खान', category: 'Minority' },
    'शेख': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'शेख', category: 'Minority' },
    'sheikh': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'शेख', category: 'Minority' },
    'shaikh': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'शेख', category: 'Minority' },
    'सिद्दीकी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सिद्दीकी', category: 'Minority' },
    'siddiqui': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सिद्दीकी', category: 'Minority' },
    'siddiki': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सिद्दीकी', category: 'Minority' },
    'सैय्यद': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सैय्यद', category: 'Minority' },
    'सैयद': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सैय्यद', category: 'Minority' },
    'syed': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सैय्यद', category: 'Minority' },
    'sayyad': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सैय्यद', category: 'Minority' },
    'अंसारी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'अंसारी', category: 'Minority' },
    'ansari': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'अंसारी', category: 'Minority' },
    'कुरैशी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'कुरैशी', category: 'Minority' },
    'कुरेशी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'कुरैशी', category: 'Minority' },
    'qureshi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'कुरैशी', category: 'Minority' },
    'qurreshi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'कुरैशी', category: 'Minority' },
    'पठान': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'पठान', category: 'Minority' },
    'pathan': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'पठान', category: 'Minority' },
    'शाह': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'शाह', category: 'Minority' },
    'shah': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'शाह', category: 'Minority' },
    'फकीर': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'फकीर', category: 'Minority' },
    'faqir': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'फकीर', category: 'Minority' },
    'मंसूरी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मंसूरी', category: 'Minority' },
    'mansoori': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मंसूरी', category: 'Minority' },
    'mansuri': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मंसूरी', category: 'Minority' },
    'मलिक': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मलिक', category: 'Minority' },
    'malik': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मलिक', category: 'Minority' },
    'राइन': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'राइन', category: 'Minority' },
    'राईन': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'राइन', category: 'Minority' },
    'raeen': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'राइन', category: 'Minority' },
    'इदरीसी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'इदरीसी', category: 'Minority' },
    'idrisi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'इदरीसी', category: 'Minority' },
    'सैफी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सैफी', category: 'Minority' },
    'saifi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सैफी', category: 'Minority' },
    'अब्बासी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'अब्बासी', category: 'Minority' },
    'abbasi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'अब्बासी', category: 'Minority' },
    'उस्मानी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'उस्मानी', category: 'Minority' },
    'usmani': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'उस्मानी', category: 'Minority' },
    'सलमानी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सलमानी', category: 'Minority' },
    'salmani': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'सलमानी', category: 'Minority' },
    'अल्वी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'अल्वी', category: 'Minority' },
    'alvi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'अल्वी', category: 'Minority' },
    'काजी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'काजी', category: 'Minority' },
    'qazi': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'काजी', category: 'Minority' },
    'चिश्ती': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'चिश्ती', category: 'Minority' },
    'chishti': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'चिश्ती', category: 'Minority' },
    'फारूकी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'फारूकी', category: 'Minority' },
    'farooqui': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'फारूकी', category: 'Minority' },
    'मुगल': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मुगल', category: 'Minority' },
    'mughal': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मुगल', category: 'Minority' },
    'दर्जी': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'दर्जी', category: 'Minority' },
    'मोमिन': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मोमिन', category: 'Minority' },
    'मुस्लिम': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मुस्लिम', category: 'Minority' },
    'muslim': { religion: 'मुस्लिम', caste: 'मुस्लिम', subCaste: 'मुस्लिम', category: 'Minority' },

    // ==========================================
    // 21. पासी (Pasi) — SC
    // ==========================================
    'पासी': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'पासी', category: 'SC' },
    'pasi': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'पासी', category: 'SC' },
    'रावत': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'रावत', category: 'SC' },
    'rawat': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'रावत', category: 'SC' },
    'सरोज': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'सरोज', category: 'SC' },
    'राजपासी': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'राजपासी', category: 'SC' },
    'कुरील': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'कुरील', category: 'SC' },
    'kureel': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'कुरील', category: 'SC' },
    'कुरीले': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'कुरील', category: 'SC' },
    'शंखवार': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'शंखवार', category: 'SC' },
    'shankhwar': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'शंखवार', category: 'SC' },
    'धानुक': { religion: 'हिन्दू', caste: 'धानुक', subCaste: 'धानुक', category: 'SC' },
    'dhanuk': { religion: 'हिन्दू', caste: 'धानुक', subCaste: 'धानुक', category: 'SC' },
    'राजवंशी': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'राजवंशी', category: 'SC' },
    'rajvanshi': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'राजवंशी', category: 'SC' },
    'कैथल': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'कैथल', category: 'SC' },
    'kaithal': { religion: 'हिन्दू', caste: 'पासी', subCaste: 'कैथल', category: 'SC' },
    'भारती': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'भारती', category: 'SC' },
    'bharti': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'भारती', category: 'SC' },
    'बौद्ध': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'बौद्ध', category: 'SC' },
    'bauddh': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'बौद्ध', category: 'SC' },
    'कन्नौजिया': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'कनौजिया', category: 'SC' },
    'kannaujia': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'कनौजिया', category: 'SC' },
    'kannaujiya': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'कनौजिया', category: 'SC' },

    // ==========================================
    // 22. जाटव / चमार / रविदासिया (Jatav / Chamar) — SC
    // ==========================================
    'जाटव': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'जाटव', category: 'SC' },
    'jatav': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'जाटव', category: 'SC' },
    'चमार': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'चमार', category: 'SC' },
    'chamar': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'चमार', category: 'SC' },
    'रविदास': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'रविदास', category: 'SC' },
    'ravidas': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'रविदास', category: 'SC' },
    'गौतम': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'गौतम', category: 'SC' },
    'gautam': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'गौतम', category: 'SC' },
    'अहिरवार': { religion: 'हिन्दू', caste: 'जाटव', subCaste: 'अहिरवार', category: 'SC' },

    // ==========================================
    // 23. धोबी / कनौजिया (Dhobi / Kanojiya) — SC
    // ==========================================
    'धोबी': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'धोबी', category: 'SC' },
    'dhobi': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'धोबी', category: 'SC' },
    'कनौजिया': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'कनौजिया', category: 'SC' },
    'kanaujia': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'कनौजिया', category: 'SC' },
    'kanaujiya': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'कनौजिया', category: 'SC' },
    'दिवाकर': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'दिवाकर', category: 'SC' },
    'diwakar': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'दिवाकर', category: 'SC' },
    'रजक': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'रजक', category: 'SC' },
    'rajak': { religion: 'हिन्दू', caste: 'धोबी', subCaste: 'रजक', category: 'SC' },

    // ==========================================
    // 24. वाल्मीकि (Valmiki) — SC
    // ==========================================
    'वाल्मीकि': { religion: 'हिन्दू', caste: 'वाल्मीकि', subCaste: 'वाल्मीकि', category: 'SC' },
    'valmiki': { religion: 'हिन्दू', caste: 'वाल्मीकि', subCaste: 'वाल्मीकि', category: 'SC' },
    'बाल्मीकि': { religion: 'हिन्दू', caste: 'वाल्मीकि', subCaste: 'बाल्मीकि', category: 'SC' },
    'balmiki': { religion: 'हिन्दू', caste: 'वाल्मीकि', subCaste: 'बाल्मीकि', category: 'SC' },
    'मेहतर': { religion: 'हिन्दू', caste: 'वाल्मीकि', subCaste: 'मेहतर', category: 'SC' },

    // ==========================================
    // 25. खटीक / सोनकर (Khatik / Sonkar) — SC
    // ==========================================
    'खटीक': { religion: 'हिन्दू', caste: 'खटीक', subCaste: 'खटीक', category: 'SC' },
    'khatik': { religion: 'हिन्दू', caste: 'खटीक', subCaste: 'खटीक', category: 'SC' },
    'सोनकर': { religion: 'हिन्दू', caste: 'खटीक', subCaste: 'सोनकर', category: 'SC' },
    'sonkar': { religion: 'हिन्दू', caste: 'खटीक', subCaste: 'सोनकर', category: 'SC' },

    // ==========================================
    // 26. कोरी (Kori) — SC
    // ==========================================
    'कोरी': { religion: 'हिन्दू', caste: 'कोरी', subCaste: 'कोरी', category: 'SC' },
    'kori': { religion: 'हिन्दू', caste: 'कोरी', subCaste: 'कोरी', category: 'SC' },
    'कबीरपंथी': { religion: 'हिन्दू', caste: 'कोरी', subCaste: 'कबीरपंथी', category: 'SC' },

    // ==========================================
    // 27. गोंड / खरवार / मीणा — ST
    // ==========================================
    'गोंड': { religion: 'हिन्दू', caste: 'गोंड', subCaste: 'गोंड', category: 'ST' },
    'gond': { religion: 'हिन्दू', caste: 'गोंड', subCaste: 'गोंड', category: 'ST' },
    'धुरिया': { religion: 'हिन्दू', caste: 'गोंड', subCaste: 'धुरिया', category: 'ST' },
    'खरवार': { religion: 'हिन्दू', caste: 'खरवार', subCaste: 'खरवार', category: 'ST' },
    'kharwar': { religion: 'हिन्दू', caste: 'खरवार', subCaste: 'खरवार', category: 'ST' },
    'मीणा': { religion: 'हिन्दू', caste: 'मीणा', subCaste: 'मीणा', category: 'ST' },
    'मीना': { religion: 'हिन्दू', caste: 'मीणा', subCaste: 'मीना', category: 'ST' },
    'meena': { religion: 'हिन्दू', caste: 'मीणा', subCaste: 'मीणा', category: 'ST' },

    // ==========================================
    // 28. सिख (Sikh) — Minority
    // ==========================================
    'कौर': { religion: 'सिख', caste: 'सिख', subCaste: 'कौर', category: 'Minority' },
    'kaur': { religion: 'सिख', caste: 'सिख', subCaste: 'कौर', category: 'Minority' },
    'बेदी': { religion: 'सिख', caste: 'सिख', subCaste: 'बेदी', category: 'Minority' },
    'bedi': { religion: 'सिख', caste: 'सिख', subCaste: 'बेदी', category: 'Minority' },
    'सोढ़ी': { religion: 'सिख', caste: 'सिख', subCaste: 'सोढ़ी', category: 'Minority' },
    'sodhi': { religion: 'सिख', caste: 'सिख', subCaste: 'सोढ़ी', category: 'Minority' },
    'आहूजा': { religion: 'सिख', caste: 'सिख', subCaste: 'आहूजा', category: 'Minority' },
    'ahuja': { religion: 'सिख', caste: 'सिख', subCaste: 'आहूजा', category: 'Minority' },
    'चावला': { religion: 'सिख', caste: 'सिख', subCaste: 'चावला', category: 'Minority' },
    'chawla': { religion: 'सिख', caste: 'सिख', subCaste: 'चावला', category: 'Minority' },
    'सेठी': { religion: 'सिख', caste: 'सिख', subCaste: 'सेठी', category: 'Minority' },
    'sethi': { religion: 'सिख', caste: 'सिख', subCaste: 'सेठी', category: 'Minority' },
    'साहनी': { religion: 'सिख', caste: 'सिख', subCaste: 'साहनी', category: 'Minority' },
    'sahni': { religion: 'सिख', caste: 'सिख', subCaste: 'साहनी', category: 'Minority' },
    'ग्रोवर': { religion: 'सिख', caste: 'सिख', subCaste: 'ग्रोवर', category: 'Minority' },
    'grover': { religion: 'सिख', caste: 'सिख', subCaste: 'ग्रोवर', category: 'Minority' },
    'मल्होत्रा': { religion: 'सिख', caste: 'सिख', subCaste: 'मल्होत्रा', category: 'Minority' },
    'malhotra': { religion: 'सिख', caste: 'सिख', subCaste: 'मल्होत्रा', category: 'Minority' },
    'सिख': { religion: 'सिख', caste: 'अन्य', subCaste: 'सिख', category: 'Minority' },
    'sikh': { religion: 'सिख', caste: 'अन्य', subCaste: 'सिख', category: 'Minority' },

    // ==========================================
    // 29. ईसाई (Christian) — Minority
    // ==========================================
    'ईसाई': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'ईसाई', category: 'Minority' },
    'christian': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'ईसाई', category: 'Minority' },
    'जोसेफ': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'जोसेफ', category: 'Minority' },
    'joseph': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'जोसेफ', category: 'Minority' },
    'जॉन': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'जॉन', category: 'Minority' },
    'john': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'जॉन', category: 'Minority' },
    'मसीह': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'मसीह', category: 'Minority' },
    'masih': { religion: 'ईसाई', caste: 'अन्य', subCaste: 'मसीह', category: 'Minority' },

    // ==========================================
    // 30. जैन (Jain) — Minority
    // ==========================================
    'जैन': { religion: 'जैन', caste: 'अन्य', subCaste: 'जैन', category: 'Minority' },
    'jain': { religion: 'जैन', caste: 'अन्य', subCaste: 'जैन', category: 'Minority' },
    'ओसवाल': { religion: 'जैन', caste: 'अन्य', subCaste: 'ओसवाल', category: 'Minority' },
    'पोरवाल': { religion: 'जैन', caste: 'अन्य', subCaste: 'पोरवाल', category: 'Minority' }
};

// Muslim Specific Token Identifiers (First names / keywords)
const MUSLIM_FIRST_NAMES = new Set([
    'मोहम्मद', 'मोहम्म्द', 'मो०', 'मो0', 'मोhammad', 'mohammed', 'mohd', 'md',
    'अहमद', 'ahmad', 'ahmed', 'अली', 'ali', 'हुसैन', 'hussain', 'हुसेन', 'husen',
    'हसन', 'hasan', 'अब्दुल', 'abdul', 'रहमान', 'rahman', 'रहमत', 'rahmat',
    'नसीम', 'nasim', 'नदीम', 'nadim', 'कलीम', 'kalim', 'सलीम', 'salim',
    'जावेद', 'javed', 'साजिद', 'sajid', 'आरिफ', 'arif', 'तारिक', 'tariq',
    'शकील', 'shakeel', 'अकील', 'akeel', 'वसीम', 'waseem', 'इरफान', 'irfan',
    'रिजवान', 'rizwan', 'इमरान', 'imran', 'सलमान', 'salman', 'फरहान', 'farhan',
    'शबनम', 'shabnam', 'रुबीना', 'rubina', 'शबाना', 'shabana', 'रुकसाना', 'ruksana',
    'नजमा', 'najma', 'सकीना', 'sakina', 'फरहाना', 'farhana', 'जरीना', 'zarina',
    'परवीन', 'parveen', 'खातून', 'khatoon', 'बेगम', 'begum', 'बीबी', 'bibi',
    'अख्तर', 'akhtar', 'अनवर', 'anwar', 'इकबाल', 'iqbal', 'गुलजार', 'gulzar'
]);

/**
 * Predicts Caste, Sub-Caste, Category, and Religion from a person's name or relative name.
 */
export function predictCaste(name: string, relativeName?: string): PredictionResult {
    const raw = `${name || ''} ${relativeName || ''}`.trim();
    if (!raw) {
        return {
            religion: 'हिन्दू',
            caste: 'अज्ञात',
            subCaste: 'अज्ञात',
            casteCategory: 'Unknown',
            surname: ''
        };
    }

    const tokens = raw.toLowerCase().split(/[\s,\.\/\-_]+/).filter(Boolean);

    // 1. Check exact surname matching in tokens (from last token to first)
    for (let i = tokens.length - 1; i >= 0; i--) {
        const token = tokens[i];
        if (SURNAME_MAP[token]) {
            const mapped = SURNAME_MAP[token];
            return {
                religion: mapped.religion,
                caste: mapped.caste,
                subCaste: mapped.subCaste || token,
                casteCategory: mapped.category,
                surname: token
            };
        }
    }

    // 2. Check if name contains explicit Muslim token
    const isExplicitHinduName = /(शेखर|चन्द्र|दीपक|संदीप|राजेश|महेश|सुरेश|दिनेश|कमलेश|अमरेश|प्रमोद|विनोद|मनोज|राम|कृष्ण|शिव|विष्णु|हनुमान|देवी|प्रसाद|लाल)/i.test(raw);

    for (const token of tokens) {
        if (MUSLIM_FIRST_NAMES.has(token) && !isExplicitHinduName) {
            return {
                religion: 'मुस्लिम',
                caste: 'मुस्लिम',
                subCaste: 'मुस्लिम',
                casteCategory: 'Minority',
                surname: token
            };
        }
    }

    // 3. Check for Sikh identifiers (like 'kaur' or 'singh' in Sikh context)
    if (tokens.includes('kaur') || tokens.includes('कौर')) {
        return {
            religion: 'सिख',
            caste: 'अन्य',
            subCaste: 'कौर',
            casteCategory: 'Minority',
            surname: 'कौर'
        };
    }

    // 4. Default if unrecognized
    return {
        religion: 'हिन्दू',
        caste: 'अज्ञात',
        subCaste: 'अज्ञात',
        casteCategory: 'Unknown',
        surname: ''
    };
}

/**
 * Backward compatibility alias for PDF/Excel processors
 */
export const predictVoterAttributes = predictCaste;
