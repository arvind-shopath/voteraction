import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { existsSync, mkdirSync, unlinkSync, readdirSync, statSync, renameSync, rmSync, createWriteStream } from 'fs';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import { processImportQueue } from '@/lib/queue-processor';

const execAsync = promisify(exec);
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Helper to recursively find all import files (.xlsx, .xls, .csv, .pdf) in a directory
 */
function collectImportFiles(dir: string): string[] {
    const results: string[] = [];
    if (!existsSync(dir)) return results;

    const items = readdirSync(dir);
    for (const item of items) {
        const fullPath = join(dir, item);
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
            results.push(...collectImportFiles(fullPath));
        } else {
            const lower = item.toLowerCase();
            if (lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv') || lower.endsWith('.pdf')) {
                results.push(fullPath);
            }
        }
    }
    return results;
}

/**
 * POST /api/assembly/upload-zip
 * 
 * Extracts only the files contained in the uploaded ZIP, moves them into targetDir,
 * queues ONLY those specific files for background import, and returns accurate file counts.
 */
export async function POST(req: Request) {
    let tempZipPath = '';
    let stagingDir = '';

    try {
        const { searchParams } = new URL(req.url);
        let assemblyId = searchParams.get('assemblyId');
        let fileName = searchParams.get('fileName') || 'upload.zip';

        const contentType = req.headers.get('content-type') || '';
        let assembly: any = null;

        // 1. Direct binary streaming
        if (assemblyId && (contentType.includes('application/octet-stream') || req.body)) {
            assembly = await (prisma as any).assembly.findUnique({
                where: { id: parseInt(String(assemblyId)) },
                select: { id: true, name: true, number: true }
            });

            if (!assembly) {
                return NextResponse.json({ error: 'Assembly not found' }, { status: 404 });
            }

            const targetDir = join(process.cwd(), 'public', 'uploads', 'assembly_pdfs', String(assembly.number));
            if (!existsSync(targetDir)) {
                mkdirSync(targetDir, { recursive: true });
            }

            tempZipPath = join(targetDir, `upload_${Date.now()}.zip`);

            if (req.body) {
                const nodeStream = Readable.fromWeb(req.body as any);
                const fileStream = createWriteStream(tempZipPath);
                await pipeline(nodeStream, fileStream);
            } else {
                return NextResponse.json({ error: 'No data streamed' }, { status: 400 });
            }

            console.log(`[ZIP UPLOAD] Streamed ZIP file to ${tempZipPath}`);
        } else {
            // FormData Fallback
            const formData = await req.formData();
            const file = formData.get('file') as File;
            assemblyId = formData.get('assemblyId') as string;

            if (!file || !assemblyId) {
                return NextResponse.json({ error: 'file and assemblyId are required' }, { status: 400 });
            }

            assembly = await (prisma as any).assembly.findUnique({
                where: { id: parseInt(String(assemblyId)) },
                select: { id: true, name: true, number: true }
            });

            if (!assembly) {
                return NextResponse.json({ error: 'Assembly not found' }, { status: 404 });
            }

            const targetDir = join(process.cwd(), 'public', 'uploads', 'assembly_pdfs', String(assembly.number));
            if (!existsSync(targetDir)) {
                mkdirSync(targetDir, { recursive: true });
            }

            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
            tempZipPath = join(targetDir, `upload_${Date.now()}.zip`);
            require('fs').writeFileSync(tempZipPath, buffer);
            console.log(`[ZIP UPLOAD] Saved ZIP (${(buffer.length / 1024 / 1024).toFixed(2)} MB) to ${tempZipPath}`);
        }

        const targetDir = join(process.cwd(), 'public', 'uploads', 'assembly_pdfs', String(assembly.number));

        // Check if file is directly a single Excel/CSV/PDF file
        const lowerName = (fileName || '').toLowerCase();
        const isDirectSingleFile = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls') || lowerName.endsWith('.csv') || lowerName.endsWith('.pdf');

        if (isDirectSingleFile) {
            const baseFileName = (fileName || 'voters.xlsx').split(/[\\/]/).pop() || 'voters.xlsx';
            const finalPath = join(targetDir, baseFileName);

            // Rename temp stream file to finalPath
            if (existsSync(finalPath)) {
                unlinkSync(finalPath);
            }
            renameSync(tempZipPath, finalPath);

            // Delete prior jobs with same filename in this assembly
            await (prisma as any).importJob.deleteMany({
                where: {
                    assemblyId: assembly.id,
                    fileName: baseFileName
                }
            }).catch(() => {});

            let boothNumber: number | null = null;
            const boothMatch = baseFileName.match(/HIN-(\d+)-WI/i) || baseFileName.match(/(?:booth|part|b)[_\-\s]?(\d+)/i) || baseFileName.match(/^(\d+)/);
            if (boothMatch) {
                boothNumber = parseInt(boothMatch[1]);
            }

            await (prisma as any).importJob.create({
                data: {
                    fileName: baseFileName,
                    filePath: finalPath,
                    assemblyId: assembly.id,
                    boothNumber: boothNumber,
                    status: 'PENDING'
                }
            });

            await (prisma as any).assembly.update({
                where: { id: assembly.id },
                data: { importStatus: 'PROCESSING' }
            }).catch(() => {});

            processImportQueue().catch(e => console.error("Worker error after single file upload:", e));

            return NextResponse.json({
                success: true,
                message: `फ़ाइल (${baseFileName}) सफलतापूर्वक अपलोड हुई! बैकग्राउंड इंपोर्ट शुरू हो गया!`,
                totalFiles: 1,
                queuedCount: 1
            });
        }

        stagingDir = join(targetDir, `staging_${Date.now()}`);
        mkdirSync(stagingDir, { recursive: true });

        // Extract ZIP into isolated stagingDir
        const isWin = process.platform === 'win32';
        try {
            if (isWin) {
                const cmd = `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${tempZipPath}' -DestinationPath '${stagingDir}' -Force"`;
                console.log('[ZIP EXTRACT] Running:', cmd);
                await execAsync(cmd, { maxBuffer: 1024 * 1024 * 50 });
            } else {
                const cmd = `unzip -o "${tempZipPath}" -d "${stagingDir}"`;
                console.log('[ZIP EXTRACT] Running:', cmd);
                await execAsync(cmd, { maxBuffer: 1024 * 1024 * 50 });
            }
        } catch (extractErr: any) {
            try {
                console.log('[ZIP EXTRACT] Fallback tar command...');
                await execAsync(`tar -xf "${tempZipPath}" -C "${stagingDir}"`);
            } catch (tarErr: any) {
                console.error('[ZIP EXTRACT ERROR]:', extractErr, tarErr);
                throw new Error('ZIP या फ़ाइल एक्सट्रैक्ट नहीं हो सकी। कृपया फ़ाइल जांचें।');
            }
        }

        // Delete the temp ZIP archive
        if (existsSync(tempZipPath)) {
            unlinkSync(tempZipPath);
        }

        // Collect ONLY the files that were inside this uploaded ZIP
        const extractedFilePaths = collectImportFiles(stagingDir);

        if (extractedFilePaths.length === 0) {
            if (existsSync(stagingDir)) {
                rmSync(stagingDir, { recursive: true, force: true });
            }
            return NextResponse.json({
                error: 'ZIP फ़ाइल में कोई Excel (.xlsx, .xls, .csv) या फ़ाइलें नहीं मिलीं।'
            }, { status: 400 });
        }

        // Move ONLY the extracted files into targetDir and queue them
        const newlyUploadedFileNames: string[] = [];

        for (const fullStagingPath of extractedFilePaths) {
            const baseFileName = fullStagingPath.split(/[\\/]/).pop() || 'voters.xlsx';
            const finalPath = join(targetDir, baseFileName);

            try {
                if (existsSync(finalPath)) {
                    unlinkSync(finalPath);
                }
                renameSync(fullStagingPath, finalPath);
                newlyUploadedFileNames.push(baseFileName);
            } catch (e) {
                console.error(`Failed to move ${baseFileName} to ${finalPath}:`, e);
            }
        }

        // Clean up staging directory
        if (existsSync(stagingDir)) {
            rmSync(stagingDir, { recursive: true, force: true });
        }

        let queuedCount = 0;

        for (const file of newlyUploadedFileNames) {
            const finalPath = join(targetDir, file);

            // Delete prior jobs with same filename in this assembly to guarantee clean re-processing
            await (prisma as any).importJob.deleteMany({
                where: {
                    assemblyId: assembly.id,
                    fileName: file
                }
            }).catch(() => {});

            // Extract booth number from filename
            let boothNumber: number | null = null;
            const boothMatch = file.match(/HIN-(\d+)-WI/i) || file.match(/(?:booth|part|b)[_\-\s]?(\d+)/i) || file.match(/^(\d+)/);
            if (boothMatch) {
                boothNumber = parseInt(boothMatch[1]);
            }

            await (prisma as any).importJob.create({
                data: {
                    fileName: file,
                    filePath: finalPath,
                    assemblyId: assembly.id,
                    boothNumber: boothNumber,
                    status: 'PENDING'
                }
            });

            queuedCount++;
        }

        // Update assembly status
        await (prisma as any).assembly.update({
            where: { id: assembly.id },
            data: { importStatus: 'PROCESSING' }
        }).catch(() => { });

        // Trigger background processing worker
        if (queuedCount > 0) {
            processImportQueue().catch(e => console.error("Worker error after ZIP upload:", e));
        }

        return NextResponse.json({
            success: true,
            message: `ZIP सफलतापूर्वक एक्सट्रैक्ट हुई! ${newlyUploadedFileNames.length} वोटर फ़ाइलें मिलीं (${queuedCount} नई क्यू में लगीं)। बैकग्राउंड इंपोर्ट शुरू हो गया!`,
            totalFiles: newlyUploadedFileNames.length,
            queuedCount
        });

    } catch (error: any) {
        console.error('[ZIP UPLOAD ROUTE ERROR]:', error);
        if (tempZipPath && existsSync(tempZipPath)) {
            try { unlinkSync(tempZipPath); } catch (e) { }
        }
        if (stagingDir && existsSync(stagingDir)) {
            try { rmSync(stagingDir, { recursive: true, force: true }); } catch (e) { }
        }
        return NextResponse.json({ error: error.message || 'ZIP अपलोड विफल' }, { status: 500 });
    }
}
