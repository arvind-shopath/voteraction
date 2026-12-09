// Available Features in VoterAction App
export type FeatureCategoryKey = 'core' | 'fieldwork' | 'team' | 'user_roles' | 'campaign' | 'analytics' | 'exports';

export interface FeatureConfig {
    key: string;
    name: string;
    description: string;
    icon: string;
    category: FeatureCategoryKey;
    isMandatory?: boolean; // If true, cannot be disabled by Super Admin
    isDefaultOff?: boolean; // If true, off by default until enabled by Super Admin
}

export const FEATURE_CATEGORIES: Record<FeatureCategoryKey, { title: string; icon: string; description: string }> = {
    core: {
        title: 'मतदाता व बूथ आधार (Voter Base & Booths)',
        icon: '🏛️',
        description: 'डैशबोर्ड, मतदाता सूची, बूथ, गांव/वार्ड, ट्रांसपोर्ट व आयोग अपडेट'
    },
    fieldwork: {
        title: 'धरातल व जनसंपर्क (Ground & Fieldwork)',
        icon: '🚶',
        description: 'पदयात्रा, इवेंट्स व सभाएं, समस्याएं, हाउसहोल्ड व मैप दृश्य'
    },
    team: {
        title: 'संगठन व वालंटियर्स (Team & Operations)',
        icon: '👷',
        description: 'कार्यकर्ता प्रबंधन, टास्क असाइनमेंट व पन्ना प्रमुख ऑटो-असाइन'
    },
    user_roles: {
        title: 'यूजर/कार्यकर्ता रोल अनुमति (Allowed User Roles)',
        icon: '👤',
        description: 'तय करें कि प्रत्याशी कौन-कौन से पद/यूजर बना सकेंगे (बूथ मैनेजर, पन्ना प्रमुख, ट्रांसपोर्ट आदि)'
    },
    campaign: {
        title: 'प्रचार व सामग्री (Campaign & Media)',
        icon: '📱',
        description: 'पोस्टर व रील डाउनलोड, प्रचार सामग्री व प्रोग्रेस रिपोर्ट'
    },
    analytics: {
        title: 'सर्वे, ईवीएम व वॉर रूम (Surveys & War Room)',
        icon: '⚡',
        description: 'जनमत सर्वे, ईवीएम मॉक सिमुलेटर, सुपर एडमिन ईवीएम व लाइव वॉर रूम'
    },
    exports: {
        title: 'खर्च, सुरक्षा व एक्सपोर्ट (Finances & Exports)',
        icon: '🔒',
        description: 'चुनावी खर्च, डायरेक्ट कॉलिंग, एक्सेल एक्सपोर्ट व ड्राइव अपलोड'
    }
};

export const APP_FEATURES: Record<string, FeatureConfig> = {
    // 🏛️ 1. मतदाता व बूथ आधार (Voter Base & Booths)
    DASHBOARD: {
        key: 'dashboard',
        name: 'प्रत्याशी डैशबोर्ड व ओवरव्यू',
        description: 'मुख्य चुनावी सारांश, टर्नआउट और लाइव मेट्रिक्स',
        icon: '📊',
        category: 'core'
    },
    VOTER_MANAGEMENT: {
        key: 'voter_management',
        name: 'मेरे मतदाता (मतदाता सूची व खोज)',
        description: 'पूरी विधानसभा की मतदाता सूची, खोज व फिल्टर',
        icon: '👥',
        category: 'core'
    },
    BOOTH_MANAGEMENT: {
        key: 'booth_management',
        name: 'बूथ प्रबंधन',
        description: 'सभी पोलिंग बूथों की सूची, स्थिति व वोटर संख्या',
        icon: '🏢',
        category: 'core'
    },
    VILLAGE_WARD: {
        key: 'village_ward',
        name: 'गांव / वार्ड प्रबंधन',
        description: 'गांव और वार्ड वार मतदाताओं का विश्लेषण व सूची',
        icon: '📍',
        category: 'core'
    },
    TRANSPORT: {
        key: 'transport',
        name: 'ट्रांसपोर्ट (स्टेशन व फ्लीट)',
        description: 'पोलिंग स्टेशन वाहन, बोलेरो/ई-रिक्शा व ड्राइवर मैपिंग',
        icon: '🚗',
        category: 'core'
    },
    ECI_UPDATES: {
        key: 'eci_updates',
        name: 'चुनाव आयोग (ECI) अपडेट',
        description: 'चुनाव आयोग के नियम, अधिसूचनाएं व दिशा-निर्देश',
        icon: '🛡️',
        category: 'core'
    },

    // 🚶 2. धरातल व जनसंपर्क (Ground & Fieldwork)
    JAN_SAMPARK: {
        key: 'jansampark',
        name: 'जनसंपर्क व प्रचार यात्रा',
        description: 'पदयात्रा, जनसंपर्क रूट व घर-घर विज़िट ट्रैकिंग',
        icon: '🚶',
        category: 'fieldwork'
    },
    EVENTS: {
        key: 'events',
        name: 'इवेंट्स, सभाएं व बैठकें',
        description: 'चुनावी रैलियां, नुक्कड़ सभाएं व बैठकों का कैलेंडर',
        icon: '📅',
        category: 'fieldwork'
    },
    ISSUES: {
        key: 'issues',
        name: 'समस्याएं व जनशिकायतें',
        description: 'क्षेत्र की जनसमस्याएं दर्ज करना व निवारण ट्रैकिंग',
        icon: '⚠️',
        category: 'fieldwork'
    },
    HOUSEHOLDS: {
        key: 'households',
        name: 'परिवार / हाउसहोल्ड क्लस्टर',
        description: 'मकान संख्या व परिवार के अनुसार मतदाताओं का ऑटो-समूहीकरण',
        icon: '👨‍👩‍👧‍👦',
        category: 'fieldwork'
    },
    MAP_VIEW: {
        key: 'map_view',
        name: 'मतदाता व बूथ मैप दृश्य',
        description: 'सैटेलाइट मैप पर बूथ और मतदाताओं का भौगोलिक दृश्य',
        icon: '🗺️',
        category: 'fieldwork'
    },

    // 👷 3. संगठन व वालंटियर्स (Team & Volunteers)
    WORKER_MANAGEMENT: {
        key: 'worker_management',
        name: 'कार्यकर्ता प्रबंधन (टीम)',
        description: 'बूथ अध्यक्ष, पन्ना प्रमुख व वालंटियर्स को जोड़ना/प्रबंधित करना',
        icon: '👷',
        category: 'team'
    },
    TASKS: {
        key: 'tasks',
        name: 'कार्य प्रबंधन (Tasks)',
        description: 'कार्यकर्ताओं को कार्य सौंपना और प्रगति ट्रैक करना',
        icon: '✅',
        category: 'team'
    },
    PANNA_PRAMUKH_EPIC_ASSIGN: {
        key: 'panna_pramukh_epic_assign',
        name: 'पन्ना प्रमुख ऑटो-असाइन (EPIC Proximity)',
        description: 'पन्ना प्रमुख के EPIC नंबर के आधार पर निकटतम 50/100 मतदाता ऑटो-असाइन करना',
        icon: '🪪',
        category: 'team',
        isDefaultOff: true
    },

    // 👤 4. यूजर/कार्यकर्ता पद अनुमति (User Roles Permissions)
    ROLE_BOOTH_MANAGER: {
        key: 'role_booth_manager',
        name: 'बूथ मैनेजर (Booth Manager)',
        description: 'प्रत्याशी को बूथ मैनेजर / बूथ अध्यक्ष खाता बनाने की अनुमति',
        icon: '🏢',
        category: 'user_roles'
    },
    ROLE_ELECTION_MANAGER: {
        key: 'role_election_manager',
        name: 'इलेक्शन मैनेजर (Election Manager)',
        description: 'प्रत्याशी को इलेक्शन मैनेजर / चुनाव संचालक खाता बनाने की अनुमति',
        icon: '🗄️',
        category: 'user_roles'
    },
    ROLE_TRANSPORT_MANAGER: {
        key: 'role_transport_manager',
        name: 'ट्रांसपोर्ट मैनेजर (Transport Manager)',
        description: 'प्रत्याशी को पोलिंग स्टेशन वाहन व ट्रांसपोर्ट इंचार्ज खाता बनाने की अनुमति',
        icon: '🚗',
        category: 'user_roles'
    },
    ROLE_PANNA_PRAMUKH: {
        key: 'role_panna_pramukh',
        name: 'पन्ना प्रमुख (Panna Pramukh)',
        description: 'प्रत्याशी को पन्ना प्रमुख (50-100 वोटरों के प्रभारी) खाता बनाने की अनुमति',
        icon: '📄',
        category: 'user_roles'
    },
    ROLE_POLLING_STATION_INCHARGE: {
        key: 'role_polling_station_incharge',
        name: 'पोलिंग स्टेशन इंचार्ज (Polling Station Incharge)',
        description: 'प्रत्याशी को सेक्टर / पोलिंग स्टेशन प्रभारी खाता बनाने की अनुमति',
        icon: '🏫',
        category: 'user_roles'
    },
    ROLE_FIELD_VOLUNTEER: {
        key: 'role_field_volunteer',
        name: 'ग्राउंड वालंटियर (Ground Volunteer)',
        description: 'प्रत्याशी को घर-घर संपर्क व धरातल वालंटियर खाता बनाने की अनुमति',
        icon: '🚶‍♂️',
        category: 'user_roles'
    },
    ROLE_SOCIAL_MEDIA_MANAGER: {
        key: 'role_social_media_manager',
        name: 'सोशल मीडिया मैनेजर (Social Media Manager)',
        description: 'प्रत्याशी को सोशल मीडिया, डिजिटल प्रचार व आईटी प्रभारी खाता बनाने की अनुमति',
        icon: '📱',
        category: 'user_roles'
    },

    // 📱 5. प्रचार व सोशल मीडिया (Campaign & Media)
    POSTERS_REELS: {
        key: 'posters_reels',
        name: 'पोस्टर व रील डाउनलोड',
        description: 'रेडीमेड चुनावी पोस्टर्स, बैनर व प्रचार रील्स',
        icon: '🎨',
        category: 'campaign'
    },
    CAMPAIGN_PROGRESS: {
        key: 'campaign_progress',
        name: 'कैंपेन प्रोग्रेस रिपोर्ट',
        description: 'विधानसभा व बूथ स्तर पर समग्र चुनावी तैयारी चार्ट',
        icon: '📈',
        category: 'campaign'
    },

    // ⚡ 6. सर्वे, ईवीएम व वॉर रूम (Surveys & War Room)
    SURVEYS: {
        key: 'surveys',
        name: 'जनमत सर्वे (Opinion Poll)',
        description: 'पब्लिक व ग्राउंड कार्यकर्ताओं द्वारा ओपिनियन पोल सर्वे',
        icon: '📊',
        category: 'analytics'
    },
    EVM_MOCK: {
        key: 'evm_mock',
        name: 'ईवीएम सिमुलेटर (Voter Training)',
        description: 'डिजिटल मॉक ईवीएम और वीवीपैट वोटिंग जागरूकता',
        icon: '🗳️',
        category: 'analytics'
    },
    EVM_SUPER_ADMIN: {
        key: 'evm_super_admin',
        name: 'सुपर एडमिन ईवीएम (Full Custom)',
        description: 'प्रत्याशी को 16 स्लॉट, सभी उम्मीदवारों के नाम, दल, चुनाव चिन्ह व फोटो कस्टमाइज करने की अनुमति',
        icon: '👑',
        category: 'analytics',
        isDefaultOff: true
    },
    POLL_DAY: {
        key: 'poll_day',
        name: 'मतदान वॉर रूम (LIVE Tracking)',
        description: 'मतदान दिवस पर हर 2 घंटे का लाइव टर्नआउट व अलर्ट्स',
        icon: '⚡',
        category: 'analytics'
    },

    // 🔒 7. खर्च, डेटा सुरक्षा व एक्सपोर्ट (Finances & Exports)
    ECI_EXPENSES: {
        key: 'eci_expenses',
        name: 'चुनावी खर्च (ECI Expenses)',
        description: 'निर्वाचन आयोग की सीमा अनुसार दैनिक प्रचार खर्च का हिसाब',
        icon: '💰',
        category: 'exports'
    },
    DIRECT_CALLING: {
        key: 'direct_calling',
        name: 'सीधी फोन कॉलिंग सुविधा',
        description: 'मतदाता सूची व पन्ना प्रमुख स्क्रीन में सीधा कॉल बटन दिखाना',
        icon: '📞',
        category: 'exports'
    },
    VOTER_LIST_EXPORT: {
        key: 'voter_list_export',
        name: 'मतदाता सूची एक्सेल एक्सपोर्ट व प्रिंट',
        description: 'मतदाता सूची को एक्सेल (.xlsx) और A4 प्रिंट करने की अनुमति',
        icon: '📥',
        category: 'exports',
        isDefaultOff: true
    },
    CAMPAIGN_PROGRESS_EXPORT: {
        key: 'campaign_progress_export',
        name: 'कैंपेन प्रोग्रेस एक्सपोर्ट',
        description: 'कैंपेन प्रोग्रेस रिपोर्ट को एक्सेल, पीडीएफ में एक्सपोर्ट व प्रिंट करने की अनुमति',
        icon: '📊',
        category: 'exports',
        isDefaultOff: true
    },
    FILE_UPLOAD_DRIVE: {
        key: 'file_upload_drive',
        name: 'फाइल ड्राइव अपलोड (Admin Drive)',
        description: 'प्रत्याशी द्वारा जरूरी दस्तावेज/फाइलें ड्राइव पर अपलोड करना',
        icon: '📁',
        category: 'exports',
        isDefaultOff: true
    }
};

// Default features for new candidates (all enabled by default except isDefaultOff)
export const DEFAULT_ENABLED_FEATURES: string[] = Object.values(APP_FEATURES)
    .filter(f => !f.isDefaultOff)
    .map(f => f.key);

export const DEMO_RESTRICTED_FEATURES = [
    'panna_pramukh_epic_assign',
    'evm_super_admin',
    'voter_list_export',
    'campaign_progress_export',
    'file_upload_drive',
];

/**
 * Worker role mapping to feature permission keys
 */
export const WORKER_ROLE_TO_FEATURE_KEY: Record<string, string> = {
    'BOOTH_MANAGER': 'role_booth_manager',
    'BOOTH': 'role_booth_manager',
    'ELECTION_MANAGER': 'role_election_manager',
    'TRANSPORT_INCHARGE': 'role_transport_manager',
    'TRANSPORT_MANAGER': 'role_transport_manager',
    'PANNA_PRAMUKH': 'role_panna_pramukh',
    'PANNA': 'role_panna_pramukh',
    'POLLING_STATION_INCHARGE': 'role_polling_station_incharge',
    'FIELD': 'role_field_volunteer',
    'GROUND': 'role_field_volunteer',
    'SOCIAL_MEDIA_INCHARGE': 'role_social_media_manager'
};

export const WORKER_ROLE_OPTIONS = [
    { value: 'BOOTH_MANAGER', label: '🏢 बूथ मैनेजर (Booth Manager)', featureKey: 'role_booth_manager', roleName: 'बूथ मैनेजर' },
    { value: 'ELECTION_MANAGER', label: '🗄️ इलेक्शन मैनेजर (Election Manager)', featureKey: 'role_election_manager', roleName: 'इलेक्शन मैनेजर' },
    { value: 'TRANSPORT_INCHARGE', label: '🚗 ट्रांसपोर्ट मैनेजर (Transport Manager)', featureKey: 'role_transport_manager', roleName: 'ट्रांसपोर्ट मैनेजर' },
    { value: 'PANNA_PRAMUKH', label: '📄 पन्ना प्रमुख (Panna Pramukh)', featureKey: 'role_panna_pramukh', roleName: 'पन्ना प्रमुख' },
    { value: 'POLLING_STATION_INCHARGE', label: '🏫 पोलिंग स्टेशन इंचार्ज (Polling Station Incharge)', featureKey: 'role_polling_station_incharge', roleName: 'पोलिंग स्टेशन इंचार्ज' },
    { value: 'FIELD', label: '🚶‍♂️ ग्राउंड वालंटियर (Ground Volunteer)', featureKey: 'role_field_volunteer', roleName: 'ग्राउंड वालंटियर' },
    { value: 'SOCIAL_MEDIA_INCHARGE', label: '📱 सोशल मीडिया मैनेजर (Social Media Manager)', featureKey: 'role_social_media_manager', roleName: 'सोशल मीडिया मैनेजर' },
];

/**
 * Check if a feature is enabled for an assembly / candidate.
 * If enabledFeatures is null/undefined, standard features are enabled, but isDefaultOff features remain disabled.
 */
export function isFeatureEnabled(entity: any, featureKey: string): boolean {
    // 🚫 Demo Assembly / User Restrictions: explicitly block special features
    const isDemo = Boolean(
        entity?.isDemoAssembly ||
        entity?.isDemoUser ||
        entity?.assembly?.isDemoAssembly ||
        entity?.number === 999 ||
        entity?.assembly?.number === 999
    );
    if (isDemo && DEMO_RESTRICTED_FEATURES.includes(featureKey)) {
        return false;
    }

    const config = Object.values(APP_FEATURES).find(f => f.key === featureKey);
    if (config?.isMandatory) return true; // Mandatory features are always enabled

    const raw = entity?.enabledFeatures;
    if (!raw) return config?.isDefaultOff ? false : true;

    try {
        const features = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (Array.isArray(features)) {
            return features.includes(featureKey);
        }
        return config?.isDefaultOff ? false : true;
    } catch {
        return config?.isDefaultOff ? false : true;
    }
}

/**
 * Get the list of enabled feature keys for an assembly / candidate.
 */
export function getEnabledFeatures(entity: any): string[] {
    const isDemo = Boolean(
        entity?.isDemoAssembly ||
        entity?.isDemoUser ||
        entity?.assembly?.isDemoAssembly ||
        entity?.number === 999 ||
        entity?.assembly?.number === 999
    );

    const raw = entity?.enabledFeatures;
    let list = DEFAULT_ENABLED_FEATURES;
    if (raw) {
        try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
            if (Array.isArray(parsed)) list = parsed;
        } catch {}
    }

    if (isDemo) {
        list = list.filter(k => !DEMO_RESTRICTED_FEATURES.includes(k));
    }
    return list;
}

// -------------------------------------------------------------
// 🗳️ VoterAction 3-Tier Campaign Plans & Pricing Structure
// -------------------------------------------------------------

export interface CampaignPlanConfig {
    id: 'booth_saarthi' | 'vijay_sankalp' | 'war_room_pro';
    name: string;
    englishName: string;
    tagline: string;
    badge?: string;
    monthlyPrice: number;
    strikethroughPrice: number;
    volunteerLimit: number; // 10, 100, 0 (unlimited)
    volunteerLimitLabel: string;
    features: string[]; // array of feature keys
    allowedRoles: string[]; // array of allowed worker role values
    highlightFeatures: string[]; // key highlights for UI display
    accentColor: string;
    recommended?: boolean;
}

// 🔒 5 विशेष ऐड-ऑन्स (Strictly Excluded Add-Ons - किसी भी मंथली प्लान में शामिल नहीं होंगे)
export const EXCLUDED_ADDONS = [
    {
        key: 'voter_list_export',
        name: 'मतदाता सूची एक्सेल एक्सपोर्ट व प्रिंट',
        description: 'पूरी विधानसभा की वोटर लिस्ट .xlsx डाउनलोड व A4 साइज प्रिंट सुविधा',
        icon: '📥'
    },
    {
        key: 'file_upload_drive',
        name: 'फाइल ड्राइव अपलोड (Admin Drive)',
        description: 'साइडबार से सीधे Google Drive / क्लाउड स्टोरेज पर फाइलें अपलोड व सुरक्षित करना',
        icon: '📁'
    },
    {
        key: 'evm_super_admin',
        name: 'सुपर एडमिन ईवीएम (पूर्ण कस्टमाइजेबल)',
        description: '16 स्लॉट्स, सभी प्रत्याशियों के नाम, दल, चुनाव चिन्ह व फोटो का पूर्ण कस्टमाइज़ेशन',
        icon: '👑'
    },
    {
        key: 'campaign_progress_export',
        name: 'कैंपेन प्रोग्रेस एक्सपोर्ट',
        description: 'चुनावी तैयारी रिपोर्ट और ग्राफिक्स का एक्सेल, पीडीएफ में एक्सपोर्ट व प्रिंट',
        icon: '📊'
    },
    {
        key: 'panna_pramukh_epic_assign',
        name: 'पन्ना प्रमुख ऑटो-असाइन (EPIC Proximity)',
        description: 'पन्ना प्रमुख के EPIC नंबर के आधार पर नजदीकी 50/100 मतदाताओं का ऑटोमैटिक असाइनमेंट',
        icon: '🪪'
    }
];

export const CAMPAIGN_PLANS: Record<string, CampaignPlanConfig> = {
    BOOTH_SAARTHI: {
        id: 'booth_saarthi',
        name: 'बेसिक प्लान',
        englishName: 'Basic Plan',
        tagline: 'बुनियादी मतदाता पर्ची, बूथ प्रबंधन व शुरुआती चुनावी तैयारी',
        monthlyPrice: 5000,
        strikethroughPrice: 8000,
        volunteerLimit: 10,
        volunteerLimitLabel: 'अधिकतम 10 मुख्य कार्यकर्ता',
        accentColor: '#2563EB',
        allowedRoles: ['BOOTH_MANAGER'],
        features: [
            'dashboard',
            'voter_management',
            'booth_management',
            'village_ward',
            'worker_management',
            'eci_updates',
            // User role permission: only Booth Manager
            'role_booth_manager'
        ],
        highlightFeatures: [
            'प्रत्याशी मुख्य डैशबोर्ड व ओवरव्यू',
            'मेरे मतदाता (सूची, त्वरित खोज व फिल्टर)',
            'डिजिटल वोटर पर्ची (PDF व WhatsApp शेयरिंग)',
            'बूथ प्रबंधन (सभी बूथों की स्थिति व वोटर संख्या)',
            'गांव व वार्ड वार मतदाता विश्लेषण',
            'कार्यकर्ता सीमा: अधिकतम 10 कार्यकर्ता',
            'यूजर रोल अनुमति: केवल बूथ मैनेजर (Booth Manager)',
            'चुनाव आयोग (ECI) आवश्यक नियम व अपडेट'
        ]
    },
    VIJAY_SANKALP: {
        id: 'vijay_sankalp',
        name: 'इलेक्शन प्लान',
        englishName: 'Election Plan',
        tagline: 'धरातल पर सक्रिय जनसंपर्क, पदयात्रा, टास्क, प्रचार सामग्री व खर्च हिसाब',
        badge: '⭐ सबसे लोकप्रिय (Most Popular)',
        recommended: true,
        monthlyPrice: 10000,
        strikethroughPrice: 15000,
        volunteerLimit: 100,
        volunteerLimitLabel: '100 कार्यकर्ता',
        accentColor: '#DC2626',
        allowedRoles: ['BOOTH_MANAGER', 'ELECTION_MANAGER', 'TRANSPORT_INCHARGE'],
        features: [
            'dashboard',
            'voter_management',
            'booth_management',
            'village_ward',
            'worker_management',
            'eci_updates',
            'jansampark',
            'events',
            'issues',
            'households',
            'tasks',
            'posters_reels',
            'campaign_progress',
            'eci_expenses',
            // User role permissions: Booth Manager, Election Manager, Transport Manager
            'role_booth_manager',
            'role_election_manager',
            'role_transport_manager'
        ],
        highlightFeatures: [
            'बेसिक प्लान के सभी फीचर्स शामिल',
            'जनसंपर्क व प्रचार यात्रा (पदयात्रा रूट व विज़िट)',
            'इवेंट्स, सभाएं व बैठकें (रैलियों का कैलेंडर)',
            'क्षेत्रीय जनसमस्याएं व शिकायत निवारण ट्रैकिंग',
            'परिवार / हाउसहोल्ड क्लस्टर (मकान अनुसार मैपिंग)',
            'कार्य प्रबंधन (कार्यकर्ताओं को टास्क सौंपना)',
            'पोस्टर व रील डाउनलोड (चुनावी प्रचार सामग्री)',
            'कैंपेन प्रोग्रेस रिपोर्ट (तैयारी पाई चार्ट व ग्राफिक्स)',
            'चुनावी खर्च डायरी (ECI सीमा अनुसार दैनिक हिसाब)',
            'कार्यकर्ता सीमा: 100 कार्यकर्ता',
            'यूजर रोल अनुमति: बूथ मैनेजर, इलेक्शन मैनेजर व ट्रांसपोर्ट मैनेजर'
        ]
    },
    WAR_ROOM_PRO: {
        id: 'war_room_pro',
        name: 'इलेक्शन मैनेजमेंट प्रो',
        englishName: 'Election Management Pro Plan',
        tagline: 'मतदान दिवस लाइव वॉर रूम, ट्रांसपोर्ट फ्लीट, जनमत सर्वे व संपूर्ण कमान केंद्र',
        badge: '👑 ऑल-इन-वन फ्लैगशिप (Full Control)',
        monthlyPrice: 15000,
        strikethroughPrice: 22000,
        volunteerLimit: 0,
        volunteerLimitLabel: 'असीमित कार्यकर्ता (Unlimited)',
        accentColor: '#7C3AED',
        allowedRoles: [
            'BOOTH_MANAGER',
            'ELECTION_MANAGER',
            'TRANSPORT_INCHARGE',
            'PANNA_PRAMUKH',
            'POLLING_STATION_INCHARGE',
            'FIELD',
            'SOCIAL_MEDIA_INCHARGE'
        ],
        features: [
            'dashboard',
            'voter_management',
            'booth_management',
            'village_ward',
            'worker_management',
            'eci_updates',
            'jansampark',
            'events',
            'issues',
            'households',
            'tasks',
            'posters_reels',
            'campaign_progress',
            'eci_expenses',
            'poll_day',
            'transport',
            'surveys',
            'evm_mock',
            'map_view',
            'direct_calling',
            // User role permissions: all 7 roles on
            'role_booth_manager',
            'role_election_manager',
            'role_transport_manager',
            'role_panna_pramukh',
            'role_polling_station_incharge',
            'role_field_volunteer',
            'role_social_media_manager'
        ],
        highlightFeatures: [
            'इलेक्शन प्लान के सभी फीचर्स शामिल',
            'मतदान वॉर रूम - LIVE (2-घंटे का लाइव टर्नआउट)',
            'ट्रांसपोर्ट फ्लीट (वाहन, बोलेरो/रिक्शा व ड्राइवर मैपिंग)',
            'जनमत सर्वे (पब्लिक व कार्यकर्ता ओपिनियन पोल)',
            'डिजिटल ईवीएम व वीवीपैट सिमुलेटर (ट्रेनिंग)',
            'मतदाता व बूथ सैटेलाइट मैप दृश्य (GIS Map)',
            'सीधी फोन कॉलिंग सुविधा (1-क्लिक डायरेक्ट डायल)',
            'कार्यकर्ता सीमा: असीमित (Unlimited Volunteers)',
            'यूजर रोल अनुमति: सभी 7 पद (पन्ना प्रमुख, बूथ, ट्रांसपोर्ट, सोशल, इलेक्शन आदि)',
            '24/7 प्राथमिकता तकनीकी सहायता (VIP Support)'
        ]
    }
};
