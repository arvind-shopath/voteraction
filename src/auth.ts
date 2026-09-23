import NextAuth from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { authConfig } from "./auth.config";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

const REFRESH_INTERVAL = 5 * 60 * 1000; // 5 minutes

export const { handlers, signIn, signOut, auth } = NextAuth({
    ...authConfig,
    adapter: PrismaAdapter(prisma as any),
    providers: [
        Credentials({
            name: "Credentials",
            credentials: {
                mobile: { label: "Mobile", type: "text" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.mobile || !credentials?.password) return null;

                const rawMobile = String(credentials.mobile || '').trim();
                const cleanDigits = rawMobile.replace(/[^0-9]/g, '');
                const tenDigitMobile = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : cleanDigits;

                const user = await prisma.user.findFirst({
                    where: {
                        OR: [
                            { mobile: rawMobile },
                            { username: rawMobile },
                            { mobile: tenDigitMobile },
                            { username: tenDigitMobile }
                        ]
                    },
                    include: { assembly: true }
                });

                if (!user || !user.password) return null;

                const isValid = await bcrypt.compare(credentials.password as string, user.password);

                if (isValid) {
                    // Fetch worker details if the user is a worker
                    const worker = await prisma.worker.findUnique({
                        where: { userId: user.id },
                        include: { booth: true }
                    });

                    return {
                        id: user.id.toString(),
                        role: user.role,
                        status: user.status,
                        assemblyId: user.assemblyId,
                        assemblyName: user.assembly?.nameHindi || user.assembly?.name || null,
                        assemblyNumber: user.assembly?.number || null,
                        enabledFeatures: user.assembly?.enabledFeatures || user.enabledFeatures || null,
                        campaignId: user.campaignId,
                        name: user.name,
                        mobile: user.mobile,
                        image: user.image,
                        party: (user as any).party || user.assembly?.party || (user as any).campaign?.party || null,
                        workerId: worker?.id,
                        workerType: worker?.type,
                        boothId: worker?.boothId,
                        boothNumber: worker?.booth?.number,
                        isDemoUser: Boolean(user.isDemoUser || (user.mobile && /^000000000[0-9]$/.test(user.mobile))),
                        isDemoAssembly: Boolean(user.assembly?.isDemoAssembly || user.assembly?.number === 999)
                    } as any;
                }
                return null;
            }
        })
    ],
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60, // 30 days
        updateAge: 24 * 60 * 60, // 24 hours
    },
    trustHost: true,
    callbacks: {
        ...authConfig.callbacks,
        async jwt({ token, user, trigger, session }: any) {
            // Run base config jwt first
            const baseResult = await (authConfig.callbacks as any).jwt({ token, user, trigger, session });

            if (baseResult.assemblyId && !baseResult.assemblyName) {
                try {
                    const assembly = await prisma.assembly.findUnique({
                        where: { id: baseResult.assemblyId },
                        select: { name: true, nameHindi: true, number: true, enabledFeatures: true }
                    });
                    if (assembly) {
                        baseResult.assemblyName = assembly.nameHindi || assembly.name;
                        baseResult.assemblyNumber = assembly.number;
                        // Also refresh enabledFeatures if not already set from login
                        if (!baseResult.enabledFeatures && assembly.enabledFeatures) {
                            baseResult.enabledFeatures = assembly.enabledFeatures;
                        }
                    }
                } catch (e) {
                    // Silently fail
                }
            }

            // Periodic DB refresh for WORKERs to catch role changes (every 5 min)
            // This runs in Node.js context (auth.ts), so Prisma is safe here
            const now = Date.now();
            const lastRefreshed = baseResult.lastRefreshed || 0;
            const shouldRefresh = !user && (now - lastRefreshed) > REFRESH_INTERVAL;

            if (shouldRefresh && baseResult.role === 'WORKER' && baseResult.id) {
                try {
                    const worker = await prisma.worker.findUnique({
                        where: { userId: parseInt(baseResult.id as string) },
                        include: { booth: true }
                    });
                    if (worker) {
                        baseResult.workerId = worker.id;
                        baseResult.workerType = worker.type;
                        baseResult.boothId = worker.boothId;
                        baseResult.boothNumber = worker.booth?.number;
                    }
                    baseResult.lastRefreshed = now;
                } catch (e) {
                    // Silently fail — use cached token data
                }
            }

            // Periodic enabledFeatures refresh for CANDIDATE / ELECTION_MANAGER (every 15s)
            // so that SuperAdmin feature changes reflect without re-login
            const FEATURES_REFRESH_INTERVAL = 15 * 1000; // 15 seconds
            const shouldRefreshFeatures = !user && (now - lastRefreshed) > FEATURES_REFRESH_INTERVAL;

            if (shouldRefreshFeatures && ['CANDIDATE', 'ELECTION_MANAGER', 'MANAGER'].includes(baseResult.role) && baseResult.id) {
                try {
                    const dbUser = await prisma.user.findUnique({
                        where: { id: parseInt(baseResult.id as string) },
                        include: { assembly: true }
                    });
                    if (dbUser) {
                        baseResult.enabledFeatures = dbUser.assembly?.enabledFeatures || dbUser.enabledFeatures || null;
                        if (dbUser.assemblyId) {
                            baseResult.assemblyId = dbUser.assemblyId;
                            baseResult.assemblyName = dbUser.assembly?.nameHindi || dbUser.assembly?.name || null;
                            baseResult.assemblyNumber = dbUser.assembly?.number || null;
                        }
                    }
                    baseResult.lastRefreshed = now;
                } catch (e) {
                    // Silently fail — use cached token data
                }
            }

            return baseResult;
        }
    }
});
