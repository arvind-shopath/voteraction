import { NextRequest, NextResponse } from 'next/server';
import { writeFile } from 'fs/promises';
import { join, extname } from 'path';
import { auth } from '@/auth';
// @ts-ignore
import heicConvert from 'heic-convert';

export async function POST(request: NextRequest) {
    try {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
        }

        const data = await request.formData();
        const file: File | null = data.get('file') as unknown as File;

        if (!file) {
            return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        let buffer = Buffer.from(bytes);

        // Build a unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        let cleanName = file.name.replace(/\s+/g, '-');
        const ext = extname(cleanName).toLowerCase();

        // Convert HEIC/HEIF (iPhone photos) to standard JPEG
        if (ext === '.heic' || ext === '.heif') {
            try {
                const convertedBuffer = await heicConvert({
                    buffer: buffer,
                    format: 'JPEG',
                    quality: 0.9
                });
                buffer = Buffer.from(convertedBuffer);
                cleanName = cleanName.replace(/\.(heic|heif)$/i, '.jpg');
            } catch (convErr) {
                console.error('HEIC Conversion warning:', convErr);
            }
        }

        const uniqueFilename = `${uniqueSuffix}-${cleanName}`;

        // Save to public/uploads directory
        const uploadDir = join(process.cwd(), 'public', 'uploads');
        const path = join(uploadDir, uniqueFilename);

        await writeFile(path, buffer);
        console.log(`Saved to ${path}`);

        // Return the public URL
        const url = `/uploads/${uniqueFilename}`;

        return NextResponse.json({ success: true, url });
    } catch (error) {
        console.error('Upload Error:', error);
        return NextResponse.json({ success: false, error: 'Upload failed' }, { status: 500 });
    }
}
