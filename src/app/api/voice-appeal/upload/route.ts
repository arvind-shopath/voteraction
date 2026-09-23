import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get("file") as File | null;
        const assemblyIdStr = formData.get("assemblyId") as string | null;

        if (!file) {
            return NextResponse.json({ error: "No audio file provided" }, { status: 400 });
        }

        const assemblyId = assemblyIdStr ? parseInt(assemblyIdStr) : null;
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        const uploadDir = join(process.cwd(), "public", "uploads", "audio");
        await mkdir(uploadDir, { recursive: true });

        // Generate clean filename
        const ext = file.name.split('.').pop() || 'mp3';
        const safeExt = ['mp3', 'wav', 'm4a', 'ogg', 'webm', 'aac'].includes(ext.toLowerCase()) ? ext.toLowerCase() : 'mp3';
        const fileName = `voice-appeal-${assemblyId || 'general'}-${Date.now()}.${safeExt}`;
        const filePath = join(uploadDir, fileName);

        await writeFile(filePath, buffer);
        const publicUrl = `/uploads/audio/${fileName}`;

        // If assemblyId provided, update the assembly record
        if (assemblyId) {
            await (prisma as any).assembly.update({
                where: { id: assemblyId },
                data: { candidateVoiceUrl: publicUrl }
            });
        }

        return NextResponse.json({
            success: true,
            url: publicUrl,
            fileName
        });
    } catch (error: any) {
        console.error("Audio upload error:", error);
        return NextResponse.json({ error: error.message || "Failed to upload audio" }, { status: 500 });
    }
}
