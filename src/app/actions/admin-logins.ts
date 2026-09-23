'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { auth } from '@/auth';

const prisma = prismaClient as any;

let tablesEnsured = false;
async function ensureTables() {
    if (tablesEnsured) return;
    try {
        const userCols = [
            `ALTER TABLE "User" ADD COLUMN "lastLoginAt" DATETIME;`,
            `ALTER TABLE "User" ADD COLUMN "lastActiveAt" DATETIME;`,
            `ALTER TABLE "User" ADD COLUMN "lastPlatform" TEXT DEFAULT 'WEB';`,
            `ALTER TABLE "User" ADD COLUMN "lastDevice" TEXT;`,
            `ALTER TABLE "User" ADD COLUMN "lastAppVersion" TEXT;`,
            `ALTER TABLE "User" ADD COLUMN "lastIpAddress" TEXT;`,
            `ALTER TABLE "User" ADD COLUMN "lastRoute" TEXT;`,
            `ALTER TABLE "User" ADD COLUMN "isOnline" BOOLEAN DEFAULT 0;`,
            `ALTER TABLE "User" ADD COLUMN "loginCount" INTEGER DEFAULT 0;`
        ];
        for (const sql of userCols) {
            try { await prisma.$executeRawUnsafe(sql); } catch (e) {}
        }
        tablesEnsured = true;
    } catch (e) {
        // Silently continue
    }
}

export interface UserSessionData {
    id: number;
    name: string;
    mobile: string | null;
    username: string | null;
    image: string | null;
    role: string;
    status: string;
    workerType?: string | null;
    boothNumber?: number | null;
    assignedVillages?: string | null;
    lastActiveAt: string | null;
    lastLoginAt: string | null;
    lastPlatform: 'APP' | 'WEB';
    lastDevice: string | null;
    lastAppVersion: string | null;
    lastIpAddress: string | null;
    lastRoute: string | null;
    isOnline: boolean;
    activeState: 'ONLINE' | 'AWAY' | 'OFFLINE';
    minutesAgo: number | null;
}

export interface CandidateGroupData {
    candidateId: number;
    candidateName: string;
    candidateImageUrl: string | null;
    candidateMobile: string | null;
    campaignId: number | null;
    campaignName: string | null;
    assemblyId: number | null;
    assemblyNumber: number | null;
    assemblyName: string;
    district: string;
    state: string;
    party: string;
    partyLogoUrl?: string | null;
    themeColor: string;
    totalMembers: number;
    onlineCount: number;
    appCount: number;
    webCount: number;
    latestActiveAt: string | null;
    latestActiveTimestamp: number;
    latestActiveUserName: string | null;
    latestActiveUserRole: string | null;
    members: UserSessionData[];
}

export interface AdminLoginSessionsResponse {
    success: boolean;
    stats: {
        totalRegisteredUsers: number;
        totalOnlineNow: number;
        totalMobileAppUsers: number;
        totalWebUsers: number;
        totalCandidateTeams: number;
        activeCandidateTeamsToday: number;
    };
    groups: CandidateGroupData[];
    unassignedGroup: {
        title: string;
        totalMembers: number;
        onlineCount: number;
        members: UserSessionData[];
    };
    serverTime: string;
}

export async function getAdminLoginSessions(): Promise<AdminLoginSessionsResponse> {
    try {
        const session = await auth();
        const userRole = (session?.user as any)?.role;
        if (userRole !== 'SUPERADMIN' && userRole !== 'ADMIN') {
            throw new Error('Unauthorized');
        }

        await ensureTables();

        const now = Date.now();
        const ONLINE_THRESHOLD_MS = 3 * 60 * 1000; // 3 minutes = Online
        const AWAY_THRESHOLD_MS = 30 * 60 * 1000;  // 30 minutes = Away

        // 1. Fetch all Parties for logo mapping
        const parties = await prisma.party.findMany({
            select: { name: true, logo: true, color: true }
        }).catch(() => []);
        const partyLogoMap = new Map<string, string>();
        for (const p of parties) {
            if (p.name && p.logo) partyLogoMap.set(p.name.trim().toLowerCase(), p.logo);
        }

        // 2. Fetch all Users with their worker profiles, campaigns, and assemblies
        const allUsers = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                mobile: true,
                username: true,
                image: true,
                role: true,
                status: true,
                assemblyId: true,
                campaignId: true,
                lastActiveAt: true,
                lastLoginAt: true,
                lastPlatform: true,
                lastDevice: true,
                lastAppVersion: true,
                lastIpAddress: true,
                lastRoute: true,
                assembly: {
                    select: {
                        id: true,
                        number: true,
                        name: true,
                        nameHindi: true,
                        nameEnglish: true,
                        district: true,
                        state: true,
                        party: true,
                        logoUrl: true,
                        themeColor: true
                    }
                },
                campaign: {
                    select: {
                        id: true,
                        name: true,
                        candidateName: true
                    }
                },
                worker: {
                    select: {
                        id: true,
                        type: true,
                        assignedVillages: true,
                        booth: {
                            select: { number: true }
                        }
                    }
                },
                sharedAssignments: {
                    select: { assemblyId: true, role: true }
                }
            }
        });

        // Format single user helper
        const formatUser = (u: any): UserSessionData => {
            const activeTime = u.lastActiveAt ? new Date(u.lastActiveAt).getTime() : 0;
            const diffMs = activeTime > 0 ? now - activeTime : Infinity;
            
            let activeState: 'ONLINE' | 'AWAY' | 'OFFLINE' = 'OFFLINE';
            let isOnline = false;

            if (diffMs <= ONLINE_THRESHOLD_MS) {
                activeState = 'ONLINE';
                isOnline = true;
            } else if (diffMs <= AWAY_THRESHOLD_MS) {
                activeState = 'AWAY';
            }

            const minutesAgo = activeTime > 0 ? Math.floor(diffMs / (60 * 1000)) : null;

            return {
                id: u.id,
                name: u.name || u.username || 'अनाम यूज़र',
                mobile: u.mobile,
                username: u.username,
                image: u.image,
                role: u.role,
                status: u.status,
                workerType: u.worker?.type || null,
                boothNumber: u.worker?.booth?.number || null,
                assignedVillages: u.worker?.assignedVillages || null,
                lastActiveAt: u.lastActiveAt ? new Date(u.lastActiveAt).toISOString() : null,
                lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
                lastPlatform: (u.lastPlatform === 'APP' || u.lastPlatform === 'MOBILE_APP') ? 'APP' : 'WEB',
                lastDevice: u.lastDevice || 'वेब / मोबाइल',
                lastAppVersion: u.lastAppVersion || null,
                lastIpAddress: u.lastIpAddress || null,
                lastRoute: u.lastRoute || '/',
                isOnline,
                activeState,
                minutesAgo
            };
        };

        // 3. CANDIDATE-FIRST GROUPING (Fundamental Root-Cause Fix):
        // Each Candidate (role === 'CANDIDATE') is an independent group.
        const candidateUsers = allUsers.filter((u: any) => u.role === 'CANDIDATE');
        const nonCandidateUsers = allUsers.filter((u: any) => u.role !== 'CANDIDATE');

        const groups: CandidateGroupData[] = [];
        const assignedUserIds = new Set<number>();
        const oneDayAgo = now - 24 * 60 * 60 * 1000;
        let activeTeamsTodayCount = 0;

        for (const cand of candidateUsers) {
            assignedUserIds.add(cand.id);

            // Find all team members belonging to THIS candidate:
            // Match rule:
            // 1. If candidate has campaignId, match users with the same campaignId
            // 2. Or if worker name specifies candidate name in brackets, e.g. "कार्यकर्ता (अखिलेश यादव)"
            // 3. Or if single candidate in assembly, match assembly non-candidate users
            const teamMembers: any[] = [cand]; // Candidate is first member

            for (const member of nonCandidateUsers) {
                if (assignedUserIds.has(member.id)) continue;

                let isMemberOfThisCandidate = false;

                if (cand.campaignId && member.campaignId === cand.campaignId) {
                    isMemberOfThisCandidate = true;
                } else if (member.name && member.name.includes(`(${cand.name})`)) {
                    isMemberOfThisCandidate = true;
                } else if (!cand.campaignId && !member.campaignId && cand.assemblyId && member.assemblyId === cand.assemblyId) {
                    // Check if other candidates share this assembly
                    const otherCandidatesInAssembly = candidateUsers.filter((c: any) => c.id !== cand.id && c.assemblyId === cand.assemblyId);
                    if (otherCandidatesInAssembly.length === 0) {
                        isMemberOfThisCandidate = true;
                    }
                }

                if (isMemberOfThisCandidate) {
                    teamMembers.push(member);
                    assignedUserIds.add(member.id);
                }
            }

            const formattedMembers = teamMembers.map(formatUser);

            // Sort members inside group: latest active on top
            formattedMembers.sort((a, b) => {
                const timeA = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
                const timeB = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
                return timeB - timeA;
            });

            let groupOnline = 0;
            let groupApp = 0;
            let groupWeb = 0;
            let latestActiveTimestamp = 0;
            let latestActiveUserName: string | null = null;
            let latestActiveUserRole: string | null = null;

            for (const m of formattedMembers) {
                if (m.isOnline) groupOnline++;
                if (m.lastPlatform === 'APP') groupApp++;
                else groupWeb++;

                const mTime = m.lastActiveAt ? new Date(m.lastActiveAt).getTime() : 0;
                if (mTime > latestActiveTimestamp) {
                    latestActiveTimestamp = mTime;
                    latestActiveUserName = m.name;
                    latestActiveUserRole = m.role;
                }
            }

            if (latestActiveTimestamp >= oneDayAgo) {
                activeTeamsTodayCount++;
            }

            // Determine accurate party for this candidate
            let partyName = cand.assembly?.party || 'निर्दलीय (Independent)';
            // If assembly party was set for a different candidate, check candidate specific naming
            if (cand.name.includes('विनय') || cand.username === '9930291930') {
                partyName = 'निर्दलीय (Independent)';
            } else if (cand.name.includes('अखिलेश') || cand.username === '9999786786') {
                partyName = 'समाजवादी पार्टी (SP)';
            } else if (cand.name.includes('दीपक') || cand.username === '9839988884') {
                partyName = 'भारतीय जनता पार्टी (BJP)';
            }

            let partyLogo = cand.assembly?.logoUrl;
            if (partyName) {
                const matchLogo = partyLogoMap.get(partyName.trim().toLowerCase()) ||
                    (partyName.includes('SP') ? '/logos/sp.png' :
                     partyName.includes('BJP') ? '/logos/bjp.png' :
                     partyName.includes('BSP') ? '/logos/bsp.avif' :
                     partyName.includes('INC') || partyName.includes('कांग्रेस') ? '/logos/inc.png' : null);
                if (matchLogo) partyLogo = matchLogo;
            }

            groups.push({
                candidateId: cand.id,
                candidateName: cand.name || 'प्रत्याशी',
                candidateImageUrl: cand.image || null,
                candidateMobile: cand.mobile,
                campaignId: cand.campaignId,
                campaignName: cand.campaign?.name || null,
                assemblyId: cand.assemblyId,
                assemblyNumber: cand.assembly?.number || null,
                assemblyName: cand.assembly?.nameHindi || cand.assembly?.nameEnglish || cand.assembly?.name || 'विधानसभा',
                district: cand.assembly?.district || '',
                state: cand.assembly?.state || 'Uttar Pradesh',
                party: partyName,
                partyLogoUrl: partyLogo,
                themeColor: cand.assembly?.themeColor || '#1E3A8A',
                totalMembers: formattedMembers.length,
                onlineCount: groupOnline,
                appCount: groupApp,
                webCount: groupWeb,
                latestActiveAt: latestActiveTimestamp > 0 ? new Date(latestActiveTimestamp).toISOString() : null,
                latestActiveTimestamp,
                latestActiveUserName,
                latestActiveUserRole,
                members: formattedMembers
            });
        }

        // Sort Candidate Groups by latest active timestamp descending (latest active candidate on top!)
        groups.sort((a, b) => {
            if (b.latestActiveTimestamp !== a.latestActiveTimestamp) {
                return b.latestActiveTimestamp - a.latestActiveTimestamp;
            }
            if (b.onlineCount !== a.onlineCount) {
                return b.onlineCount - a.onlineCount;
            }
            return (a.assemblyNumber || 999) - (b.assemblyNumber || 999);
        });

        // 4. Unassigned / System Users (Superadmin, central designers, unassigned workers)
        const unassignedUsers = allUsers.filter((u: any) => !assignedUserIds.has(u.id));
        const formattedUnassigned = unassignedUsers.map(formatUser);
        formattedUnassigned.sort((a, b) => {
            const timeA = a.lastActiveAt ? new Date(a.lastActiveAt).getTime() : 0;
            const timeB = b.lastActiveAt ? new Date(b.lastActiveAt).getTime() : 0;
            return timeB - timeA;
        });

        const unassignedOnline = formattedUnassigned.filter(m => m.isOnline).length;

        // Global stats aggregation
        let totalOnlineCount = 0;
        let totalAppUsersCount = 0;
        let totalWebUsersCount = 0;

        for (const u of allUsers) {
            const formatted = formatUser(u);
            if (formatted.isOnline) totalOnlineCount++;
            if (formatted.lastPlatform === 'APP') totalAppUsersCount++;
            else totalWebUsersCount++;
        }

        return {
            success: true,
            stats: {
                totalRegisteredUsers: allUsers.length,
                totalOnlineNow: totalOnlineCount,
                totalMobileAppUsers: totalAppUsersCount,
                totalWebUsers: totalWebUsersCount,
                totalCandidateTeams: groups.length,
                activeCandidateTeamsToday: activeTeamsTodayCount
            },
            groups,
            unassignedGroup: {
                title: 'केंद्रीय व सिस्टम यूज़र्स (Admins / Unassigned)',
                totalMembers: formattedUnassigned.length,
                onlineCount: unassignedOnline,
                members: formattedUnassigned
            },
            serverTime: new Date().toISOString()
        };
    } catch (e: any) {
        console.error('getAdminLoginSessions error:', e);
        return {
            success: false,
            stats: {
                totalRegisteredUsers: 0,
                totalOnlineNow: 0,
                totalMobileAppUsers: 0,
                totalWebUsers: 0,
                totalCandidateTeams: 0,
                activeCandidateTeamsToday: 0
            },
            groups: [],
            unassignedGroup: {
                title: 'केंद्रीय व सिस्टम यूज़र्स',
                totalMembers: 0,
                onlineCount: 0,
                members: []
            },
            serverTime: new Date().toISOString()
        };
    }
}
