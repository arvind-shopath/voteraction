import type { NextAuthConfig } from "next-auth";

export const authConfig = {
    trustHost: true,
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "voteraction-secret-local-key",
    providers: [], // Defined in auth.ts to avoid Edge issues
    pages: {
        signIn: "/login",
        error: "/login",
    },
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60, // 30 days
        updateAge: 24 * 60 * 60, // 24 hours
    },
    cookies: {
        sessionToken: {
            name: process.env.NODE_ENV === 'production' && !process.env.NEXTAUTH_URL?.startsWith('http://')
                ? '__Secure-authjs.session-token'
                : 'authjs.session-token',
            options: {
                httpOnly: true,
                sameSite: 'lax',
                path: '/',
                secure: process.env.NODE_ENV === 'production' && !process.env.NEXTAUTH_URL?.startsWith('http://'),
                maxAge: 30 * 24 * 60 * 60, // 30 days persistent cookie
            }
        }
    },
    callbacks: {
        async jwt({ token, user, trigger, session }: any) {
            // Initial sign in
            if (user) {
                token.id = user.id;
                token.name = user.name;
                token.mobile = user.mobile;
                token.role = user.role;
                token.status = user.status;
                token.assemblyId = user.assemblyId;
                token.assemblyName = user.assemblyName;
                token.assemblyNumber = user.assemblyNumber;
                token.campaignId = user.campaignId;
                token.party = user.party;
                token.image = user.image;
                token.workerId = user.workerId;
                token.workerType = user.workerType;
                token.boothId = user.boothId;
                token.boothNumber = user.boothNumber;
                token.enabledFeatures = user.enabledFeatures;
                token.isDemoUser = Boolean(user.isDemoUser);
                token.isDemoAssembly = Boolean(user.isDemoAssembly);
                token.lastRefreshed = Date.now();
                return token;
            }

            // If trigger is 'update', update the token (provided by client-side session update)
            if (trigger === "update" && session) {
                token.role = session.role || session.user?.role || token.role;
                token.status = session.status || session.user?.status || token.status;
                token.assemblyId = session.assemblyId || session.user?.assemblyId || token.assemblyId;
                token.assemblyName = session.assemblyName || session.user?.assemblyName || token.assemblyName;
                token.assemblyNumber = session.assemblyNumber || session.user?.assemblyNumber || token.assemblyNumber;
                token.campaignId = session.campaignId || session.user?.campaignId || token.campaignId;
                token.enabledFeatures = session.enabledFeatures || session.user?.enabledFeatures || token.enabledFeatures;
                token.name = session.name || session.user?.name || token.name;
                token.image = session.image || session.user?.image || token.image;
                // Allow workerType to be refreshed via update trigger
                if (session.workerType !== undefined || session.user?.workerType !== undefined) {
                    token.workerType = session.workerType ?? session.user?.workerType;
                }
            }

            return token;
        },
        async session({ session, token }: any) {
            if (token && session.user) {
                session.user.id = token.id as string;
                // Normalize legacy role for transition
                const rawRole = token.role as string;
                // ELECTION_MANAGER sees same view as CANDIDATE
                session.user.role = (rawRole === 'MANAGER' || rawRole === 'ELECTION_MANAGER') ? 'CANDIDATE' : rawRole;
                session.user.realRole = rawRole; // keep the real role for permission checks
                session.user.status = token.status as string;
                session.user.assemblyId = token.assemblyId as number | null;
                session.user.assemblyName = token.assemblyName as string | null | undefined;
                session.user.assemblyNumber = token.assemblyNumber as number | null | undefined;
                session.user.campaignId = token.campaignId as number | null;
                session.user.enabledFeatures = token.enabledFeatures as string | null | undefined;
                session.user.workerId = token.workerId as number | undefined;
                session.user.workerType = token.workerType as string | undefined;
                session.user.boothId = token.boothId as number | undefined;
                session.user.boothNumber = token.boothNumber as number | undefined;
                session.user.image = token.image as string | null | undefined;
                session.user.party = token.party as string | null | undefined;
                session.user.name = token.name as string | null | undefined;
                session.user.mobile = token.mobile as string | null | undefined;
                session.user.isDemoUser = Boolean(token.isDemoUser);
                session.user.isDemoAssembly = Boolean(token.isDemoAssembly || token.assemblyNumber === 999);
            }
            return session;
        },
        authorized() {
            // Handled completely by custom middleware.ts
            return true;
        },
    },
} satisfies NextAuthConfig;
