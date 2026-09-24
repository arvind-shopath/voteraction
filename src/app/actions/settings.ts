'use server';

import { prisma as prismaClient } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

const prisma = prismaClient as any;

export async function getAssembliesLight() {
    try {
        return await prisma.assembly.findMany({
            select: { id: true, name: true, nameHindi: true, number: true, state: true },
            orderBy: { number: 'asc' }
        });
    } catch (e) {
        console.error('getAssembliesLight error:', e);
        return [];
    }
}

export async function getAssemblySettings(assemblyId: number) {
    try {
        const where = assemblyId ? { id: assemblyId } : {};
        const [settings, dbParties] = await Promise.all([
            prisma.assembly.findFirst({
                where,
                select: {
                    id: true,
                    candidateName: true,
                    candidateImageUrl: true,
                    party: true,
                    themeColor: true,
                    logoUrl: true,
                    facebookUrl: true,
                    instagramUrl: true,
                    twitterUrl: true,
                    state: true,
                    name: true,
                    number: true,
                    prevPartyVotes: true,
                    prevCandidateVotes: true,
                    historicalResults: true,
                    casteEquation: true,
                    electionDate: true,
                    nextElectionDate: true,
                    // Campaign Info
                    importantAreas: true,
                    importantNewspapers: true,
                    campaignTags: true,
                    candidateBusiness: true,
                    importantIssues: true,
                    importantCastes: true,
                    users: {
                        where: { role: 'CANDIDATE', status: 'Active' },
                        select: {
                            id: true,
                            facebookUrl: true,
                            instagramUrl: true,
                            twitterUrl: true
                        },
                        take: 1
                    }
                }
            }),
            prisma.party.findMany({
                orderBy: { sortOrder: 'asc' }
            }).catch(() => [])
        ]);

        let resultSettings: any = settings;
        if (settings && settings.users?.[0]) {
            const user = settings.users[0];
            resultSettings = {
                ...settings,
                facebookUrl: user.facebookUrl || settings.facebookUrl,
                instagramUrl: user.instagramUrl || settings.instagramUrl,
                twitterUrl: user.twitterUrl || settings.twitterUrl,
                candidateUserId: user.id
            };
        }

        return {
            settings: resultSettings,
            parties: (dbParties && dbParties.length > 0) ? dbParties : null
        };
    } catch (error) {
        console.error('Error fetching settings:', error);
        return { settings: null, parties: null };
    }
}

export async function updateAssemblySettings(assemblyId: number | string, data: {
    candidateName?: string,
    candidateImageUrl?: string,
    party?: string,
    themeColor?: string,
    logoUrl?: string,
    facebookUrl?: string,
    instagramUrl?: string,
    twitterUrl?: string,
    prevPartyVotes?: number,
    prevCandidateVotes?: number,
    historicalResults?: string,
    casteEquation?: string,
    electionDate?: string | Date,
    // Campaign Info
    importantAreas?: string,
    importantNewspapers?: string,
    campaignTags?: string,
    candidateBusiness?: string,
    importantIssues?: string,
    importantCastes?: string,
    candidateUserId?: number | string
}) {
    try {
        let numericAssemblyId = parseInt(String(assemblyId), 10);
        if (isNaN(numericAssemblyId) || numericAssemblyId <= 0) {
            const firstAsm = await prisma.assembly.findFirst({ select: { id: true } });
            if (!firstAsm) return { success: false, error: 'विधानसभा नहीं मिली' };
            numericAssemblyId = firstAsm.id;
        }

        const candidateUserId = data.candidateUserId ? parseInt(String(data.candidateUserId), 10) : null;

        // Whitelist only valid fields for Assembly table
        const updateData: any = {};
        if (data.candidateName !== undefined) updateData.candidateName = data.candidateName;
        if (data.candidateImageUrl !== undefined) updateData.candidateImageUrl = data.candidateImageUrl;
        if (data.party !== undefined) updateData.party = data.party;
        if (data.themeColor !== undefined) updateData.themeColor = data.themeColor;
        if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl;
        if (data.facebookUrl !== undefined) updateData.facebookUrl = data.facebookUrl;
        if (data.instagramUrl !== undefined) updateData.instagramUrl = data.instagramUrl;
        if (data.twitterUrl !== undefined) updateData.twitterUrl = data.twitterUrl;
        if (data.prevPartyVotes !== undefined) updateData.prevPartyVotes = parseInt(String(data.prevPartyVotes)) || 0;
        if (data.prevCandidateVotes !== undefined) updateData.prevCandidateVotes = parseInt(String(data.prevCandidateVotes)) || 0;
        if (data.historicalResults !== undefined) updateData.historicalResults = data.historicalResults;
        if (data.casteEquation !== undefined) updateData.casteEquation = data.casteEquation;
        if (data.importantAreas !== undefined) updateData.importantAreas = data.importantAreas;
        if (data.importantNewspapers !== undefined) updateData.importantNewspapers = data.importantNewspapers;
        if (data.campaignTags !== undefined) {
            updateData.campaignTags = data.campaignTags;
            updateData.whatsappTemplateText = data.campaignTags;
        }
        if (data.candidateBusiness !== undefined) updateData.candidateBusiness = data.candidateBusiness;
        if (data.importantIssues !== undefined) updateData.importantIssues = data.importantIssues;
        if (data.importantCastes !== undefined) updateData.importantCastes = data.importantCastes;

        if (data.electionDate !== undefined) {
            let d: Date | null = null;
            if (data.electionDate) {
                const parsed = new Date(data.electionDate);
                if (!isNaN(parsed.getTime())) {
                    d = parsed;
                }
            }
            updateData.electionDate = d;
            updateData.nextElectionDate = d;
        }

        // Update Assembly
        await prisma.assembly.update({
            where: { id: numericAssemblyId },
            data: updateData
        });

        // Clear in-memory filter options cache
        if ((globalThis as any).__filterOptionsCache) {
            delete (globalThis as any).__filterOptionsCache[numericAssemblyId];
            delete (globalThis as any).__filterOptionsCache[0];
        }

        // Update Candidate User(s)
        const userUpdateData: any = {};
        if (updateData.candidateName) userUpdateData.name = updateData.candidateName;
        if (updateData.candidateImageUrl) userUpdateData.image = updateData.candidateImageUrl;
        if (data.facebookUrl !== undefined) userUpdateData.facebookUrl = data.facebookUrl;
        if (data.instagramUrl !== undefined) userUpdateData.instagramUrl = data.instagramUrl;
        if (data.twitterUrl !== undefined) userUpdateData.twitterUrl = data.twitterUrl;

        if (Object.keys(userUpdateData).length > 0) {
            if (candidateUserId && !isNaN(candidateUserId)) {
                await prisma.user.update({
                    where: { id: candidateUserId },
                    data: userUpdateData
                }).catch((e: any) => console.error('User update error:', e));
            } else {
                await prisma.user.updateMany({
                    where: {
                        assemblyId: numericAssemblyId,
                        role: 'CANDIDATE'
                    },
                    data: userUpdateData
                }).catch((e: any) => console.error('Users bulk update error:', e));
            }
        }

        revalidatePath('/settings');
        revalidatePath('/voters');
        revalidatePath('/profile');
        revalidatePath('/dashboard');
        revalidatePath('/', 'layout');
        return { success: true };
    } catch (err: any) {
        console.error('updateAssemblySettings error:', err);
        return { success: false, error: err.message || 'सेव करने में त्रुटि हुई' };
    }
}

export async function calibrateAssemblyDemographicsAction(assemblyId: number, config: {
    mode: 'count' | 'percent';
    benchmarks: Record<string, { count?: number; percent?: number; category: string }>;
}) {
    try {
        const targetId = assemblyId || 1;

        // Save benchmark to Assembly
        await prisma.assembly.update({
            where: { id: targetId },
            data: { casteEquation: JSON.stringify(config) }
        });

        // Revalidate all pages
        revalidatePath('/settings');
        revalidatePath('/dashboard');
        revalidatePath('/campaign-progress');
        revalidatePath('/voters');

        return { success: true, message: 'जातिगत समीकरण सफलतापूर्वक सहेज दिया गया और लागू हो गया!' };
    } catch (error: any) {
        console.error('Error calibrating assembly demographics:', error);
        return { success: false, error: error.message || 'कैलिब्रेशन में त्रुटि आई।' };
    }
}

