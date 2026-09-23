// Available Features in VoterAction App
export interface FeatureConfig {
    key: string;
    name: string;
    description: string;
    icon: string;
    category: 'core' | 'communication' | 'fieldwork' | 'analytics' | 'campaign';
    isMandatory?: boolean; // If true, cannot be disabled by Super Admin
    isDefaultOff?: boolean; // If true, off by default until enabled by Super Admin
}

export const APP_FEATURES: Record<string, FeatureConfig> = {
    // 🏛️ CORE FEATURES (ON/OFF TOGGLEABLE BY SUPER ADMIN)
    VOTER_MANAGEMENT: {
        key: 'voter_management',
        name: 'मेरे मतदाता (मतदाता सूची व प्रबंधन)',
        description: 'मतदाताओं की सूची देखना, खोजना और विवरण प्रबंधित करना',
        icon: '👥',
        category: 'core'
    },
    BOOTH_MANAGEMENT: {
        key: 'booth_management',
        name: 'बूथ प्रबंधन',
        description: 'बूथ-वार मतदाता और प्रबंधन',
        icon: '🏢',
        category: 'core'
    },
    VILLAGE_WARD: {
        key: 'village_ward',
        name: 'गांव / वार्ड विश्लेषण व प्रबंधन',
        description: 'गांव और वार्ड वार मतदाता विश्लेषण व प्रबंधन',
        icon: '📍',
        category: 'core'
    },
    WORKER_MANAGEMENT: {
        key: 'worker_management',
        name: 'वालंटियर्स और टीम (कार्यकर्ता प्रबंधन)',
        description: 'बूथ अध्यक्ष और पन्ना प्रमुखों को जोड़ना व प्रबंधित करना',
        icon: '👷',
        category: 'core'
    },
    DASHBOARD: {
        key: 'dashboard',
        name: 'प्रत्याशी डैशबोर्ड व ओवरव्यू',
        description: 'मुख्य कैंपेन डैशबोर्ड और सारांश',
        icon: '📊',
        category: 'core'
    },

    // 📞 COMMUNICATION & VOTER INTERACTION (TOGGLEABLE)
    DIRECT_CALLING: {
        key: 'direct_calling',
        name: 'मतदाता सूची से सीधे फोन कॉलिंग',
        description: 'मतदाता सूची व पन्ना प्रमुख स्क्रीन में सीधा कॉल बटन दिखाना',
        icon: '📞',
        category: 'communication'
    },


    // 🗺️ ADVANCED FIELD & GEOGRAPHIC FEATURES (TOGGLEABLE)
    MAP_VIEW: {
        key: 'map_view',
        name: 'मतदाता और बूथ मैप व्यू',
        description: 'मतदाताओं और बूथों का भौगोलिक सैटेलाइट मैप दृश्य',
        icon: '🗺️',
        category: 'fieldwork'
    },
    HOUSEHOLDS: {
        key: 'households',
        name: 'हाउसहोल्ड / परिवार क्लस्टर',
        description: 'मकान संख्या व परिवार के अनुसार मतदाताओं का ऑटो-समूहीकरण',
        icon: '👨‍👩‍👧‍👦',
        category: 'fieldwork'
    },
    JAN_SAMPARK: {
        key: 'jansampark',
        name: 'जनसंपर्क व प्रचार यात्रा',
        description: 'गाँव-गाँव जनसंपर्क विज़िट्स और फीडबैक रिकॉर्डिंग',
        icon: '🚶',
        category: 'fieldwork'
    },
    EVENTS: {
        key: 'events',
        name: 'इवेंट्स, सभाएं व बैठकें',
        description: 'नुक्कड़ सभाएं, रैली और चुनावी कार्यक्रमों का कैलेंडर',
        icon: '📅',
        category: 'fieldwork'
    },

    // 📋 TEAM OPERATIONS & ISSUES (TOGGLEABLE)
    TASKS: {
        key: 'tasks',
        name: 'कार्य प्रबंधन (Task Management)',
        description: 'कार्यकर्ताओं को काम सौंपना और उनकी प्रगति ट्रैक करना',
        icon: '✅',
        category: 'fieldwork'
    },
    ISSUES: {
        key: 'issues',
        name: 'समस्याएं व जनशिकायतें',
        description: 'क्षेत्र की समस्याओं की रिपोर्टिंग और समाधान ट्रैकिंग',
        icon: '⚠️',
        category: 'fieldwork'
    },

    // 🗳️ INTELLIGENCE, SURVEYS & WAR ROOM (TOGGLEABLE)
    EVM_MOCK: {
        key: 'evm_mock',
        name: 'ईवीएम सिमुलेटर व वोटर ट्रेनिंग',
        description: 'डिजिटल मॉक ईवीएम और वीवीपैट वोटिंग जागरूकता',
        icon: '🗳️',
        category: 'analytics'
    },
    SURVEYS: {
        key: 'surveys',
        name: 'जनमत सर्वे (Poll Survey Engine)',
        description: 'पब्लिक व ग्राउंड कार्यकर्ताओं द्वारा ओपिनियन पोल सर्वे',
        icon: '📊',
        category: 'analytics'
    },
    POLL_DAY: {
        key: 'poll_day',
        name: 'मतदान दिवस वार रूम (Live War Room)',
        description: 'मतदान के दिन लाइव वोटिंग प्रतिशत और टर्नआउट ट्रैकिंग',
        icon: '⚡',
        category: 'analytics'
    },
    ECI_EXPENSES: {
        key: 'eci_expenses',
        name: 'चुनावी खर्च प्रबंधन (ECI Limits)',
        description: 'निर्वाचन आयोग की सीमा अनुसार दैनिक प्रचार खर्च का हिसाब',
        icon: '💰',
        category: 'campaign'
    },
    CAMPAIGN_PROGRESS: {
        key: 'campaign_progress',
        name: 'कैंपेन प्रोग्रेस',
        description: 'बूथ और विधानसभा स्तर पर कैंपेन की प्रगति ट्रैकिंग',
        icon: '📈',
        category: 'campaign'
    },
    ECI_UPDATES: {
        key: 'eci_updates',
        name: 'चुनाव आयोग अपडेट',
        description: 'ECI की गाइडलाइंस, अधिसूचनाएं और नियम',
        icon: '🛡️',
        category: 'campaign'
    },
    SOCIAL_SENA: {
        key: 'social_sena',
        name: 'सोशल मीडिया प्रबंधन (सोशल सेना)',
        description: 'डिजिटल पोस्टर, वीडियो एडिटर और सोशल मीडिया टीम',
        icon: '📱',
        category: 'campaign'
    },
    EVM_SUPER_ADMIN: {
        key: 'evm_super_admin',
        name: 'सुपर एडमिन ईवीएम (पूर्ण कस्टमाइजेबल ईवीएम)',
        description: 'प्रत्याशी को 16 स्लॉट, सभी उम्मीदवारों के नाम, दल, चुनाव चिन्ह व फोटो कस्टमाइज करने की अनुमति',
        icon: '👑',
        category: 'analytics',
        isDefaultOff: true
    },

    // 🔒 ADVANCED RESTRICTED FEATURES (DEFAULT OFF)
    CAMPAIGN_PROGRESS_EXPORT: {
        key: 'campaign_progress_export',
        name: 'कैंपेन प्रोग्रेस एक्सेल/पीडीएफ एक्सपोर्ट व प्रिंट',
        description: 'कैंपेन प्रोग्रेस रिपोर्ट को एक्सेल, पीडीएफ में एक्सपोर्ट व प्रिंट करने की अनुमति',
        icon: '📊',
        category: 'analytics',
        isDefaultOff: true
    },
    VOTER_LIST_EXPORT: {
        key: 'voter_list_export',
        name: 'मतदाता सूची एक्सेल एक्सपोर्ट व प्रिंट',
        description: 'मतदाता सूची को एक्सेल (.xlsx) और प्रिंट करने की अनुमति',
        icon: '📥',
        category: 'core',
        isDefaultOff: true
    },
    FILE_UPLOAD_DRIVE: {
        key: 'file_upload_drive',
        name: 'साइडबार फाइल अपलोड (Google Drive)',
        description: 'कैंडिडेट व मैनेजर द्वारा जरूरी फाइलें अपलोड करना व सुपरएडमिन द्वारा डाउनलोड करना',
        icon: '📁',
        category: 'campaign',
        isDefaultOff: true
    },
    PANNA_PRAMUKH_EPIC_ASSIGN: {
        key: 'panna_pramukh_epic_assign',
        name: 'एपिक के साथ पन्ना प्रमुख असाइन (EPIC Proximity)',
        description: 'पन्ना प्रमुख के EPIC नंबर के आधार पर निकटतम 50/100 मतदाता ऑटो-असाइन करना',
        icon: '🪪',
        category: 'fieldwork',
        isDefaultOff: true
    }
};

// Default features for new candidates (all enabled by default except isDefaultOff)
export const DEFAULT_ENABLED_FEATURES: string[] = Object.values(APP_FEATURES)
    .filter(f => !f.isDefaultOff)
    .map(f => f.key);

// Feature categories for grouping in UI
export const FEATURE_CATEGORIES = {
    core: 'अनिवार्य मुख्य सुविधाएं (Core)',
    communication: 'संवाद व कॉलिंग सुविधाएं (Communication)',
    fieldwork: 'फील्ड वर्क व मैपिंग (Field Operations)',
    analytics: 'इंटेलीजेंस व सर्वे (Intelligence & Survey)',
    campaign: 'अभियान व खर्चे (Campaign & ECI)'
};

export const DEMO_RESTRICTED_FEATURES = [
    'panna_pramukh_epic_assign',
    'evm_super_admin',
    'voter_list_export',
    'campaign_progress_export',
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
