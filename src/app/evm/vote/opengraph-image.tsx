import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/jpeg';

export default async function EvmOgImage() {
    try {
        // Serve the pre-generated EVM thumbnail
        const imgPath = path.join(process.cwd(), 'public', 'evm-og-preview.jpg');
        const imgBuffer = fs.readFileSync(imgPath);
        return new Response(imgBuffer, {
            headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400' }
        });
    } catch {
        // Fallback generated image
        return new ImageResponse(
            (
                <div style={{
                    width: 1200, height: 630, display: 'flex',
                    flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    background: 'linear-gradient(135deg, #0F172A, #1E293B)',
                    color: 'white', fontFamily: 'sans-serif',
                }}>
                    <div style={{ fontSize: 80 }}>🗳️</div>
                    <div style={{ fontSize: 42, fontWeight: 800, marginTop: 24 }}>DEMO EVM</div>
                    <div style={{ fontSize: 22, color: '#94A3B8', marginTop: 12 }}>डेमो ईवीएम पर मतदान अभ्यास करें</div>
                    <div style={{ fontSize: 16, color: '#64748B', marginTop: 8 }}>voteraction.thefreelance.in</div>
                </div>
            ),
            { width: 1200, height: 630 }
        );
    }
}
