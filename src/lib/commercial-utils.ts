export const ADMIN_CONTACT_PHONE = '9723338321';
export const DEFAULT_ADMIN_UPI_ID = 'voteraction@slc';

/**
 * Calculates candidate access & validity status:
 * - Trial Mode (isTrial = true):
 *   - 'trial_active': Trial expiry date is in future (NO payment reminder shown)
 *   - 'trial_expired': Trial expiry date passed (Locked out with message to contact admin)
 * - Commercial Mode (isTrial = false):
 *   - 'active': Expiry date is in future, or no expiry set
 *   - 'grace_period': Expiry date passed, but within 7 days
 *   - 'expired': Expiry date passed by more than 7 days
 */
export function calculateValidityStatus(
    expiryDate: Date | string | null | undefined,
    isTrial?: boolean | null,
    trialExpiryDate?: Date | string | null | undefined
) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    // 1. FREE TRIAL MODE
    if (isTrial) {
        if (!trialExpiryDate) {
            return {
                status: 'trial_active',
                isTrial: true,
                daysRemaining: null,
                graceDaysRemaining: null,
                isLocked: false
            };
        }

        const tExp = new Date(trialExpiryDate);
        const tExpDay = new Date(tExp.getFullYear(), tExp.getMonth(), tExp.getDate()).getTime();
        const diffTime = tExpDay - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays >= 0) {
            return {
                status: 'trial_active',
                isTrial: true,
                daysRemaining: diffDays,
                graceDaysRemaining: null,
                isLocked: false
            };
        }

        // Trial has expired
        return {
            status: 'trial_expired',
            isTrial: true,
            daysRemaining: 0,
            graceDaysRemaining: 0,
            isLocked: true
        };
    }

    // 2. COMMERCIAL MODE
    if (!expiryDate) {
        return {
            status: 'active',
            isTrial: false,
            daysRemaining: null,
            graceDaysRemaining: null,
            isLocked: false
        };
    }

    const exp = new Date(expiryDate);
    const expDay = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();

    const diffTime = expDay - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0) {
        return {
            status: 'active',
            isTrial: false,
            daysRemaining: diffDays,
            graceDaysRemaining: null,
            isLocked: false
        };
    }

    // Expiry date has passed
    const daysPast = Math.abs(diffDays);
    if (daysPast <= 7) {
        return {
            status: 'grace_period',
            isTrial: false,
            daysRemaining: 0,
            graceDaysRemaining: Math.max(0, 7 - daysPast),
            isLocked: false
        };
    }

    // More than 7 days passed -> Hard Locked
    return {
        status: 'expired',
        isTrial: false,
        daysRemaining: 0,
        graceDaysRemaining: 0,
        isLocked: true
    };
}
