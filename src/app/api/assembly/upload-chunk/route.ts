import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { existsSync, mkdirSync, unlinkSync, readdirSync, statSync, renameSync, writeFileSync, readFileSync, appendFileSync, rmSync } from 'fs';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { processImportQueue } from '@/lib/queue-processor';

const execAsync = promisify(exec);
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Helper to recursively find and move all .pdf files from nested subdirectories to targetDir
 */
function flattenImportFiles(dir: string, targetDir: string) {
    const items = readdirSync(dir);
    for (const item of items) {
        const fullPath = join(dir, item);
        const stat = statSync(fullPath);
        if (stat.isDirectory()) {
            flattenImportFiles(fullPath, targetDir);
        } else {
            const lower = item.toLowerCase();
            if (lower.endsWith('.pdf') || lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv')) {
                const destPath = join(targetDir, item);
                if (fullPath !== destPath && !existsSync(destPath)) {
                    try {
                        renameSync(fullPath, destPath);
                    } catch (e) {
                        console.error('Failed to move file:', e);
                    }
                }
            }
        }
    }
}

/**
 * POST /api/assembly/upload-chunk
 * 
 * Handles chunk uploads with atomic part files and automatically unzips
 * and creates OCR queue jobs when all chunks are assembled.
 */
export async function POST(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const assemblyId = searchParams.get('assemblyId');
        const uploadId = searchParams.get('uploadId') || 'default';
        const chunkIndex = parseInt(searchParams.get('chunkIndex') || '0', 10);
        const totalChunks = parseInt(searchParams.get('totalChunks') || '1', 10);
        const fileName = searchParams.get('fileName') || 'electoral_rolls.zip';

        if (!assemblyId) {
            return NextResponse.json({ error: 'assemblyId is required' }, { status: 400 });
        }

        const assembly = await (prisma as any).assembly.findUnique({
            where: { id: parseInt(assemblyId, 10) },
            select: { id: true, name: true, number: true }
        });

        if (!assembly) {
            return NextResponse.json({ error: 'Assembly not found' }, { status: 404 });
        }

        const targetDir = join(process.cwd(), 'public', 'uploads', 'assembly_pdfs', String(assembly.number));
        const chunksDir = join(targetDir, `.chunks_${uploadId}`);

        if (!existsSync(chunksDir)) {
            mkdirSync(chunksDir, { recursive: true });
        }

        const chunkBuffer = Buffer.from(await req.arrayBuffer());
        const partFile = join(chunksDir, `part_${chunkIndex}.tmp`);
        writeFileSync(partFile, chunkBuffer);

        console.log(`[CHUNK UPLOAD] Assembly ${assembly.number} - Saved Part ${chunkIndex + 1}/${totalChunks} (${(chunkBuffer.length / 1024 / 1024).toFixed(2)} MB)`);

        // Check how many parts are saved
        const savedParts = readdirSync(chunksDir).filter(f => f.startsWith('part_') && f.endsWith('.tmp'));

        // If not all chunks are saved yet, return success
        if (savedParts.length < totalChunks) {
            return NextResponse.json({
                success: true,
                chunkIndex,
                totalChunks,
                receivedCount: savedParts.length,
                isFinal: false
            });
        }

        // --- ALL CHUNKS RECEIVED: Reassemble in exact sequential order ---
        console.log(`[ZIP ASSEMBLE] All ${totalChunks} chunks received. Reassembling in exact order...`);
        const finalZipPath = join(targetDir, `assembly_${assembly.number}_${uploadId}.zip`);

        // Clean any existing zip
        if (existsSync(finalZipPath)) {
            try { unlinkSync(finalZipPath); } catch {}
        }

        // Merge parts sequentially
        for (let i = 0; i < totalChunks; i++) {
            const currentPart = join(chunksDir, `part_${i}.tmp`);
            if (existsSync(currentPart)) {
                const data = readFileSync(currentPart);
                appendFileSync(finalZipPath, data);
            } else {
                throw new Error(`Part ${i} is missing during ZIP reassembly.`);
            }
        }

        // Remove temporary chunks directory
        try { rmSync(chunksDir, { recursive: true, force: true }); } catch {}

        console.log(`[ZIP EXTRACT] Extracting ${finalZipPath} to ${targetDir}...`);
        try {
            const cmd = `unzip -o "${finalZipPath}" -d "${targetDir}"`;
            await execAsync(cmd, { maxBuffer: 1024 * 1024 * 100 });
        } catch (extractErr: any) {
            try {
                await execAsync(`tar -xf "${finalZipPath}" -C "${targetDir}"`);
            } catch (tarErr: any) {
                console.error('[ZIP EXTRACT ERROR]:', extractErr, tarErr);
                throw new Error('ZIP एक्सट्रैक्ट नहीं हो सकी। कृपया ZIP फ़ाइल जांचें।');
            }
        }

        // Delete the combined ZIP file to save disk space
        if (existsSync(finalZipPath)) {
            try { unlinkSync(finalZipPath); } catch (e) { }
        }

        // Flatten any nested subfolders so all .pdf, .xlsx, .xls, .csv files are directly in targetDir
        flattenImportFiles(targetDir, targetDir);

        const files = readdirSync(targetDir);
        const importFiles = files.filter(f => {
            const lower = f.toLowerCase();
            return lower.endsWith('.pdf') || lower.endsWith('.xlsx') || lower.endsWith('.xls') || lower.endsWith('.csv');
        });

        if (importFiles.length === 0) {
            return NextResponse.json({
                error: 'ZIP फ़ाइल में कोई PDF या Excel/CSV फ़ाइलें नहीं मिलीं।'
            }, { status: 400 });
        }

        console.log(`[QUEUE ENQUEUE] Found ${importFiles.length} voter files. Enqueuing for processing...`);

        // Enqueue each file as an ImportJob in the DB
        const createdJobs = [];
        for (const file of importFiles) {
            const fullFilePath = join(targetDir, file);

            // Extract booth number from filename (e.g., "...-HIN-105-WI.pdf", "1.xlsx", "booth-5.xlsx")
            let boothNumber: number | null = null;
            const match = file.match(/[\-_](\d+)[^0-9]*\.(pdf|xlsx|xls|csv)$/i) || file.match(/booth[_\-\s]*(\d+)/i) || file.match(/^(\d+)\.(pdf|xlsx|xls|csv)$/i);
            if (match) {
                boothNumber = parseInt(match[1], 10);
            }

            const isExcel = file.toLowerCase().endsWith('.xlsx') || file.toLowerCase().endsWith('.xls') || file.toLowerCase().endsWith('.csv');

            // Delete prior jobs with same filename in this assembly to guarantee clean re-processing
            await (prisma as any).importJob.deleteMany({
                where: {
                    assemblyId: assembly.id,
                    fileName: file
                }
            }).catch(() => {});

            const job = await (prisma as any).importJob.create({
                data: {
                    assemblyId: assembly.id,
                    fileName: file,
                    filePath: fullFilePath,
                    status: 'PENDING',
                    progress: 0,
                    totalVoters: 0,
                    boothNumber: boothNumber,
                    boothName: boothNumber ? `बूथ नंबर ${boothNumber}` : 'अज्ञात बूथ',
                    logs: isExcel ? 'Queued for Instant Excel Import' : 'Queued via Dual-Engine Hybrid ZIP upload'
                }
            });
            createdJobs.push(job);
        }

        // Trigger queue processor in background (non-blocking)
        processImportQueue().catch(err => console.error('[QUEUE PROCESSOR BACKGROUND ERROR]:', err));

        return NextResponse.json({
            success: true,
            isFinal: true,
            totalFiles: importFiles.length,
            enqueuedJobs: createdJobs.length,
            message: `${importFiles.length} वोटर फ़ाइलें (PDF / Excel) एक्सट्रैक्ट हुईं और ऑटो-इंपोर्ट कतार में जोड़ दी गईं।`
        });

    } catch (error: any) {
        console.error('[UPLOAD CHUNK ERROR]:', error);
        return NextResponse.json({ error: error.message || 'फ़ाइल अपलोड में त्रुटि' }, { status: 500 });
    }
}
