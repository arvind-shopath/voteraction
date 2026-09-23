import { NextRequest, NextResponse } from 'next/server';
import { prisma as prismaClient } from '@/lib/prisma';
import { parseForm20Excel, parseForm20PdfText } from '@/lib/form20-parser';
import { extractTextFromPdf } from '@/lib/pdf-parser';
import { auth } from '@/auth';
import fs from 'fs';
import path from 'path';

const prisma = prismaClient as any;

export async function POST(req: NextRequest) {
    try {
        const session = await auth();
        const user = session?.user as any;
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get('file') as File | null;
        const assemblyIdRaw = formData.get('assemblyId');

        if (!file) {
            return NextResponse.json({ error: 'कृपया एक एक्सेल (.xlsx / .xls) या पीडीएफ (.pdf) फाइल चुनें' }, { status: 400 });
        }

        const assemblyId = parseInt(String(assemblyIdRaw), 10);
        if (isNaN(assemblyId) || assemblyId <= 0) {
            return NextResponse.json({ error: 'मान्य विधानसभा आईडी आवश्यक है' }, { status: 400 });
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Save file to disk for preservation
        let filePath = '';
        try {
            const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'form20', String(assemblyId));
            if (!fs.existsSync(uploadDir)) {
                fs.mkdirSync(uploadDir, { recursive: true });
            }
            filePath = path.join(uploadDir, file.name);
            fs.writeFileSync(filePath, buffer);
        } catch (e) {
            console.error('Error saving form20 file to disk:', e);
        }

        let parseResult: any;
        const isPdf = file.name.toLowerCase().endsWith('.pdf') || buffer.slice(0, 5).toString().includes('%PDF');

        if (isPdf && filePath) {
            try {
                const pdfText = await extractTextFromPdf(filePath);
                parseResult = parseForm20PdfText(pdfText);
            } catch (pdfErr: any) {
                console.error('Error parsing Form 20 PDF:', pdfErr);
                return NextResponse.json({ error: 'पीडीएफ से टेक्स्ट निकालने में त्रुटि: ' + (pdfErr?.message || '') }, { status: 400 });
            }
        } else {
            parseResult = parseForm20Excel(buffer);
        }

        if (!parseResult.success || parseResult.booths.length === 0) {
            return NextResponse.json({ error: parseResult.error || 'फाइल में कोई मान्य बूथ चुनाव परिणाम नहीं मिला' }, { status: 400 });
        }

        let updatedCount = 0;
        let createdCount = 0;
        const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

        for (let i = 0; i < parseResult.booths.length; i++) {
            const b = parseResult.booths[i];

            // 30% CPU throttle yield: pause 40ms every 20 booths
            if (i > 0 && i % 20 === 0) {
                await sleep(40);
            }

            const existing = await prisma.booth.findFirst({
                where: {
                    assemblyId,
                    number: b.boothNumber
                }
            });

            const histJson = JSON.stringify(b);

            if (existing) {
                await prisma.booth.update({
                    where: { id: existing.id },
                    data: {
                        historicalResults: histJson,
                        totalVoters: existing.totalVoters > 0 ? existing.totalVoters : (b.totalElectors || 0),
                        name: existing.name || b.boothName || undefined
                    }
                });
                updatedCount++;
            } else {
                await prisma.booth.create({
                    data: {
                        assemblyId,
                        number: b.boothNumber,
                        name: b.boothName || `बूथ #${b.boothNumber}`,
                        nameHi: b.boothName || `बूथ #${b.boothNumber}`,
                        nameEn: b.boothName || `Booth #${b.boothNumber}`,
                        totalVoters: b.totalElectors || 0,
                        historicalResults: histJson,
                        status: 'Medium'
                    }
                });
                createdCount++;
            }
        }

        // Update assembly total booths
        try {
            const currentBoothsCount = await prisma.booth.count({ where: { assemblyId } });
            await prisma.assembly.update({
                where: { id: assemblyId },
                data: { totalBooths: currentBoothsCount }
            });
        } catch (e) {}

        // Clear in-memory booth history cache so all voter views immediately reflect new Form 20 data
        if (globalThis.__boothHistoryCache) {
            delete globalThis.__boothHistoryCache[assemblyId];
            delete globalThis.__boothHistoryCache[0];
        }

        // Revalidate key pages
        try {
            const { revalidatePath } = await import('next/cache');
            revalidatePath('/dashboard');
            revalidatePath('/booths');
            revalidatePath('/voters');
            revalidatePath('/households');
            revalidatePath('/reports');
        } catch (e) {}

        return NextResponse.json({
            success: true,
            message: `सफलतापूर्वक ${parseResult.booths.length} बूथों का चुनाव परिणाम व पिछला मतदान डेटा तुरंत अपडेट किया गया!`,
            electionName: parseResult.electionName,
            totalParsed: parseResult.booths.length,
            updatedCount,
            createdCount
        });
    } catch (err: any) {
        console.error('Error uploading Form 20:', err);
        return NextResponse.json({ error: err.message || 'फॉर्म 20 अपलोड करने में त्रुटि हुई' }, { status: 500 });
    }
}
