'use server';

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function getVoiceAppealSettings(assemblyId: number) {
    try {
        const assembly = await (prisma as any).assembly.findUnique({
            where: { id: assemblyId },
            select: {
                id: true,
                number: true,
                name: true,
                candidateName: true,
                candidateImageUrl: true,
                party: true,
                logoUrl: true,
                symbolName: true,
                symbolImageUrl: true,
                candidateVoiceUrl: true,
                voiceMessageTitle: true,
                whatsappTemplateText: true,
                electionDate: true,
            }
        });
        return assembly;
    } catch (error: any) {
        console.error("Error fetching voice appeal settings:", error);
        return null;
    }
}

export async function saveVoiceAppealSettings(data: {
    assemblyId: number;
    candidateVoiceUrl?: string | null;
    voiceMessageTitle?: string | null;
    whatsappTemplateText?: string | null;
    symbolName?: string | null;
    symbolImageUrl?: string | null;
}) {
    try {
        const updated = await (prisma as any).assembly.update({
            where: { id: data.assemblyId },
            data: {
                ...(data.candidateVoiceUrl !== undefined ? { candidateVoiceUrl: data.candidateVoiceUrl } : {}),
                ...(data.voiceMessageTitle !== undefined ? { voiceMessageTitle: data.voiceMessageTitle } : {}),
                ...(data.whatsappTemplateText !== undefined ? { whatsappTemplateText: data.whatsappTemplateText } : {}),
                ...(data.symbolName !== undefined ? { symbolName: data.symbolName } : {}),
                ...(data.symbolImageUrl !== undefined ? { symbolImageUrl: data.symbolImageUrl } : {}),
            }
        });

        revalidatePath('/dashboard');
        revalidatePath('/settings');
        revalidatePath('/voters');
        return { success: true, assembly: updated };
    } catch (error: any) {
        console.error("Error saving voice appeal settings:", error);
        return { success: false, error: error.message };
    }
}

export async function getPublicVoiceAppeal(assemblyId: number) {
    try {
        const assembly = await (prisma as any).assembly.findUnique({
            where: { id: assemblyId },
            select: {
                id: true,
                number: true,
                name: true,
                candidateName: true,
                candidateImageUrl: true,
                party: true,
                logoUrl: true,
                symbolName: true,
                symbolImageUrl: true,
                candidateVoiceUrl: true,
                voiceMessageTitle: true,
                electionDate: true,
                themeColor: true,
            }
        });
        return assembly;
    } catch (error: any) {
        console.error("Error getting public voice appeal:", error);
        return null;
    }
}
