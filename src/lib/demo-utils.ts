/**
 * Demo Assembly & User Utility Helpers
 * Centralized logic for identifying demo assemblies and users,
 * and checking demo-specific restrictions.
 */

export const DEMO_ASSEMBLY_NUMBER = 999;

export const DEMO_USERS = [
    { role: 'प्रत्याशी (Candidate)', mobile: '0000000000', password: 'demo123', badge: 'Candidate' },
    { role: 'इलेक्शन मैनेजर (Manager)', mobile: '0000000001', password: 'demo123', badge: 'Manager' },
    { role: 'बूथ अध्यक्ष (Booth Incharge)', mobile: '0000000002', password: 'demo123', badge: 'Booth' },
    { role: 'पन्ना प्रमुख (Panna Pramukh)', mobile: '0000000003', password: 'demo123', badge: 'Panna' },
    { role: 'ग्राउंड वर्कर (Field Worker)', mobile: '0000000004', password: 'demo123', badge: 'Worker' },
    { role: 'पोलिंग स्टेशन इंचार्ज (Station Incharge)', mobile: '0000000005', password: 'demo123', badge: 'Station' },
    { role: 'सोशल मीडिया इंचार्ज (Social Media)', mobile: '0000000006', password: 'demo123', badge: 'Social Media' },
    { role: 'ट्रांसपोर्ट इंचार्ज (Transport Incharge)', mobile: '0000000007', password: 'demo123', badge: 'Transport' },
];

/**
 * Check if the given assembly or assemblyId corresponds to a demo assembly.
 */
export const DEMO_ASSEMBLY_ID = 32;

export function isDemoAssembly(
    assemblyOrNumberOrId?: { isDemoAssembly?: boolean | null; number?: number | null; id?: number | null; name?: string | null } | number | null
): boolean {
    if (!assemblyOrNumberOrId) {
        if (typeof window !== 'undefined') {
            try {
                const storedNum = localStorage.getItem('va_active_assembly_number');
                const storedId = localStorage.getItem('va_active_assembly_id');
                if (storedNum === '999' || storedId === '32') return true;
            } catch {}
        }
        return false;
    }
    if (typeof assemblyOrNumberOrId === 'number') {
        return assemblyOrNumberOrId === DEMO_ASSEMBLY_NUMBER || assemblyOrNumberOrId === DEMO_ASSEMBLY_ID;
    }
    return Boolean(
        assemblyOrNumberOrId.isDemoAssembly ||
        assemblyOrNumberOrId.number === DEMO_ASSEMBLY_NUMBER ||
        assemblyOrNumberOrId.id === DEMO_ASSEMBLY_ID ||
        (assemblyOrNumberOrId.name && assemblyOrNumberOrId.name.includes('डेमो'))
    );
}

/**
 * Check if the given user is a demo user.
 */
export function isDemoUser(
    user?: { isDemoUser?: boolean | null; mobile?: string | null; username?: string | null } | null
): boolean {
    if (!user) return false;
    if (user.isDemoUser) return true;
    if (user.mobile && /^000000000[0-9]$/.test(user.mobile)) return true;
    if (user.username && user.username.startsWith('demo_')) return true;
    return false;
}

/**
 * Features that are strictly restricted / disabled in Demo Mode:
 * - panna_pramukh_epic: Panna Pramukh with EPIC
 * - superadmin_evm: EVM management / config
 * - voter_list_print / voter_list_export: Voter list export/print
 * - progress_report_print: Progress report print
 */
export const DEMO_RESTRICTED_FEATURES = [
    'panna_pramukh_epic',
    'superadmin_evm',
    'voter_list_export',
    'voter_list_print',
    'progress_report_print',
    'evm_live_monitoring',
] as const;

export function isFeatureRestrictedInDemo(featureKey: string): boolean {
    return DEMO_RESTRICTED_FEATURES.includes(featureKey as any);
}
