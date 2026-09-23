'use client';

/**
 * Safe wrapper around next-auth useSession that handles SSR gracefully.
 * In NextAuth v5 beta + Next.js App Router, useSession() throws during SSR
 * if the component renders before the SessionProvider context is available.
 * This hook catches that error and returns a loading state on SSR.
 */

import { useSession as useNextAuthSession } from 'next-auth/react';

// Re-export SessionProvider, signIn, signOut for convenience
export { SessionProvider, signIn, signOut } from 'next-auth/react';

const EMPTY_SESSION_RESULT = {
    data: null,
    status: 'loading' as const,
    update: async () => null,
};

export function useSession(): ReturnType<typeof useNextAuthSession> {
    try {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        return useNextAuthSession();
    } catch (e) {
        // During SSR / before SessionProvider is mounted, return loading state
        return EMPTY_SESSION_RESULT as any;
    }
}

export default useSession;
