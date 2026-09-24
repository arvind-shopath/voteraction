import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';
import { prisma as prismaInstance } from '@/lib/prisma';
import { auth } from '@/auth';
import { LayoutProvider } from '@/context/LayoutContext';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ClientLayout from '@/components/ClientLayout';
import OfflineSyncManager from '@/components/OfflineSyncManager';
import Link from 'next/link';
import WorkerFAB from '@/components/WorkerFAB';
import AiHelperWidget from '@/components/AiHelperWidget';
import SpotlightAppTour from '@/components/SpotlightAppTour';
import ActivityHeartbeat from '@/components/ActivityHeartbeat';
import WorkerBottomAdBanner from '@/components/ads/WorkerBottomAdBanner';
import TicketResolutionCard from '@/components/TicketResolutionCard';
import DemoContactModal from '@/components/DemoContactModal';
import MobileBottomNav from '@/components/MobileBottomNav';
import PageTransitionWrapper from '@/components/PageTransitionWrapper';
import { PARTY_CONFIG } from '@/lib/constants';

export default async function AppLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await auth();
    if (!session?.user) {
        redirect('/login');
    }

    const prisma = prismaInstance as any;

    // Fetch latest user data from DB to ensure we have current assemblyId and name
    let dbUser: any = null;
    const sessionUserId = parseInt((session?.user as any)?.id);
    if (session?.user && !isNaN(sessionUserId)) {
        try {
            dbUser = await prisma.user.findUnique({
                where: { id: sessionUserId }
            });
        } catch (e) {
            console.error('Layout User Fetch Error:', e);
        }
    }

    const userRole = dbUser?.role || (session?.user as any)?.role;
    const assemblyId = dbUser?.assemblyId || (session?.user as any)?.assemblyId;

    // SOURCE OF TRUTH: Database first, then session
    const realUserName = dbUser?.name || session?.user?.name || 'यूजर';
    const realUserImage = dbUser?.image || (session?.user as any)?.image;

    const cookieStore = await cookies();
    const effectiveRoleCookie = cookieStore.get('effectiveRole')?.value;
    const effectiveWorkerType = cookieStore.get('effectiveWorkerType')?.value;
    const personaCookie = cookieStore.get('simulationPersona')?.value;

    // SIMULATION IS SUPERADMIN ONLY — ignore cookies for all other roles
    const isSuperAdmin = userRole === 'SUPERADMIN';
    const effectiveRole = isSuperAdmin ? effectiveRoleCookie : undefined;

    let simulatedPersona = null;
    if (isSuperAdmin && personaCookie) {
        try { simulatedPersona = JSON.parse(decodeURIComponent(personaCookie)); } catch (e) { }
    }

    const isSimulatingActive = isSuperAdmin && ((effectiveRole && effectiveRole !== userRole) || !!simulatedPersona);
    const isGlobalView = (userRole === 'SUPERADMIN') && !isSimulatingActive;

    const isWorker = effectiveRole === 'WORKER' || userRole === 'WORKER';

    let branding = {
        themeColor: '#0F172A',
        candidateName: simulatedPersona?.name || realUserName || 'उम्मीदवार',
        candidateImageUrl: simulatedPersona?.image || realUserImage || null,
        logoUrl: null
    };

    try {
        // If it's a global view for Admin/SuperAdmin (and not simulating), never use party branding
        const shouldFetchBranding = !isGlobalView;

        const assembly = shouldFetchBranding
            ? (assemblyId
                ? await prisma.assembly.findUnique({ where: { id: assemblyId } })
                : await prisma.assembly.findFirst({
                    where: { candidateName: { not: null } },
                    orderBy: { updatedAt: 'desc' }
                }) || await prisma.assembly.findUnique({ where: { id: 21 } }))
            : null;

        if (assembly && !isGlobalView) {
            let logoUrl = assembly.logoUrl;
            let themeColor = assembly.themeColor;
            let candidateParty = assembly.party;

            // Fetch party color & logo from database or constants
            if (candidateParty && candidateParty !== 'Independent' && !candidateParty.includes('निर्दलीय')) {
                try {
                    const party = await prisma.party.findFirst({
                        where: {
                            OR: [
                                { name: candidateParty },
                                { name: { contains: candidateParty.split(' ')[0] } }
                            ]
                        },
                        select: { logo: true, color: true }
                    });
                    if (party) {
                        if (!logoUrl && party.logo) logoUrl = party.logo;
                        // Auto-activate party default color if themeColor is not customized by candidate
                        if ((!themeColor || themeColor === '#1E3A8A' || themeColor === '#0F172A' || themeColor === '') && party.color) {
                            themeColor = party.color;
                        }
                    }
                } catch (e) {
                    console.error('Party lookup error:', e);
                }

                // Fallback to static PARTY_CONFIG if themeColor or logoUrl still default
                if (!themeColor || themeColor === '#1E3A8A' || themeColor === '#0F172A' || themeColor === '' || !logoUrl) {
                    const partyKey = candidateParty.trim();
                    const cfg = (PARTY_CONFIG as any)[partyKey] || Object.entries(PARTY_CONFIG).find(([k]) => partyKey.includes(k) || k.includes(partyKey))?.[1];
                    if (cfg) {
                        if ((!themeColor || themeColor === '#1E3A8A' || themeColor === '#0F172A' || themeColor === '') && cfg.color) {
                            themeColor = cfg.color;
                        }
                        if (!logoUrl && cfg.logo) {
                            logoUrl = cfg.logo;
                        }
                    }
                }
            } else {
                themeColor = '#0F172A';
            }

            // Always prioritize the real candidate's user name and photo
            const nameToUse = (userRole === 'CANDIDATE' || isWorker)
                ? realUserName
                : (simulatedPersona?.name || realUserName || assembly.candidateName);
            const imgToUse = (userRole === 'CANDIDATE' || isWorker)
                ? realUserImage
                : (simulatedPersona?.image || realUserImage || assembly.candidateImageUrl);

            branding = {
                themeColor: themeColor || '#0F172A',
                candidateName: nameToUse,
                candidateImageUrl: imgToUse,
                logoUrl: logoUrl
            };
        }
    } catch (error) {
        console.error('Branding fetch failed:', error);
    }



    return (
        <LayoutProvider>
            <ClientLayout>
                <style dangerouslySetInnerHTML={{
                    __html: `
            :root {
              --primary-bg: ${branding.themeColor};
              --primary-hover: ${branding.themeColor}dd;
              --sidebar-bg: ${branding.themeColor}0f; /* very light shade */
              --sidebar-text: #1E293B;
              --sidebar-active-bg: ${branding.themeColor};
              --sidebar-active-text: #ffffff;
            }
            .sidebar {
              background: rgba(255, 255, 255, 0.96) !important;
              backdrop-filter: blur(16px);
              color: #1E293B !important;
            }
            @media (min-width: 769px) {
              .sidebar {
                top: 14px !important;
                left: 14px !important;
                height: calc(100vh - 28px) !important;
                border-radius: 28px !important;
                border: 1.5px solid rgba(207, 214, 196, 0.75) !important;
                box-shadow: 0 10px 30px -4px rgba(60, 50, 40, 0.1), 0 2px 8px rgba(0, 0, 0, 0.04) !important;
              }
              .main-container {
                margin-left: calc(var(--sidebar-width) + 26px) !important;
              }
              .sidebar-collapsed + .main-container {
                margin-left: calc(var(--sidebar-collapsed-width) + 26px) !important;
              }
            }
            @media (max-width: 768px) {
              .sidebar {
                top: 0 !important;
                left: 0 !important;
                height: 100vh !important;
                border-radius: 0 26px 26px 0 !important;
                border-right: 1.5px solid rgba(207, 214, 196, 0.75) !important;
              }
            }
            .no-sidebar .main-container { margin-left: 0 !important; }
            body { background: linear-gradient(180deg, #DAEBE3 0%, #FDE8D3 35%, #F7F5F0 75%, #DAEBE3 100%) fixed !important; background-attachment: fixed !important; }
            .main-container { background: transparent !important; }
            .content { background: transparent !important; }
          `}} />
                <Sidebar
                    candidateName={branding.candidateName}
                    candidateImageUrl={branding.candidateImageUrl}
                    partyLogoUrl={branding.logoUrl}
                    partyThemeColor={branding.themeColor}
                    realUserName={realUserName}
                    realUserImage={realUserImage}
                    isWorker={isWorker}
                />
                <div className="main-container">
                    <Header
                        candidateName={branding.candidateName}
                        candidateImageUrl={branding.candidateImageUrl}
                        realUserName={realUserName}
                        realUserImage={realUserImage}
                        isWorker={isWorker}
                    />
                    <main className="content">
                        <PageTransitionWrapper>
                            {children}
                        </PageTransitionWrapper>
                    </main>
                    <OfflineSyncManager />
                    <WorkerFAB />
                    <AiHelperWidget currentUser={{
                        id: dbUser?.id || sessionUserId,
                        name: realUserName,
                        role: userRole,
                        assemblyId,
                        mobile: dbUser?.mobile || (session?.user as any)?.mobile,
                        isDemoUser: Boolean(dbUser?.isDemoUser || (session?.user as any)?.isDemoUser || (dbUser?.mobile && /^000000000[0-9]$/.test(dbUser.mobile)) || ((session?.user as any)?.mobile && /^000000000[0-9]$/.test((session?.user as any)?.mobile)))
                    }} />
                    <TicketResolutionCard />
                    <SpotlightAppTour currentUser={{ id: dbUser?.id || sessionUserId, name: realUserName, role: userRole }} />
                    <ActivityHeartbeat />
                    <WorkerBottomAdBanner />
                    <DemoContactModal />
                    <MobileBottomNav />
                </div>
            </ClientLayout>
        </LayoutProvider>
    );
}
