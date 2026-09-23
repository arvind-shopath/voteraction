/**
 * Google AdMob & Monetization Configuration for VoterAction Mobile App
 * Strictly scoped for Worker / Volunteer / Panna Pramukh accounts only.
 */

export interface AdMobConfig {
    enabled: boolean;
    appIdAndroid?: string;
    appIdIos?: string;
    bannerUnitIdAndroid?: string;
    bannerUnitIdIos?: string;
    bannerUnitIdWebTest?: string;
    adSize: 'BANNER' | 'LARGE_BANNER' | 'SMART_BANNER' | 'ADAPTIVE_BANNER';
    allowedRoles: string[];
}

export const ADMOB_CONFIG: AdMobConfig = {
    // Enabled by default for worker tier; can be toggled via env variable
    enabled: process.env.NEXT_PUBLIC_ADMOB_ENABLED !== 'false',

    // Google AdMob Official App IDs (User will provide or fill from .env)
    appIdAndroid: process.env.NEXT_PUBLIC_ADMOB_APP_ID_ANDROID || '',
    appIdIos: process.env.NEXT_PUBLIC_ADMOB_APP_ID_IOS || '',

    // Google AdMob Banner Ad Unit IDs (User will provide or fill from .env)
    // Default fallback to Google official test banner unit ID for safety during development
    bannerUnitIdAndroid: process.env.NEXT_PUBLIC_ADMOB_BANNER_ID_ANDROID || 'ca-app-pub-3940256099942544/6300978111',
    bannerUnitIdIos: process.env.NEXT_PUBLIC_ADMOB_BANNER_ID_IOS || 'ca-app-pub-3940256099942544/2934735716',
    bannerUnitIdWebTest: 'ca-app-pub-3940256099942544/6300978111',

    adSize: 'SMART_BANNER',

    // Strictly limited to field workers and volunteers
    allowedRoles: ['WORKER', 'VOLUNTEER', 'PANNA_PRAMUKH', 'FIELD']
};

/**
 * Check if the given role is eligible to see ads
 */
export function isEligibleForAds(role?: string | null): boolean {
    if (!role) return false;
    const upper = role.toUpperCase();
    // Strictly exclude Candidates, Admins, Election Managers, Campaign Managers
    if (
        upper === 'CANDIDATE' ||
        upper === 'ADMIN' ||
        upper === 'SUPERADMIN' ||
        upper === 'ELECTION_MANAGER' ||
        upper === 'CAMPAIGN_MANAGER'
    ) {
        return false;
    }
    return ADMOB_CONFIG.allowedRoles.includes(upper);
}
