const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

const sourcePath = 'C:\\Users\\creatiAV\\Downloads\\Voteraction\\VoterAction logo.png';

async function main() {
    console.log('--- Step 1: Inspect Source Image ---');
    const metadata = await sharp(sourcePath).metadata();
    console.log('Source Metadata:', metadata);

    // 1. Create standard square icon (512x512)
    console.log('--- Step 2: Creating public/icon.png & electron/icon.png (512x512) ---');
    await sharp(sourcePath)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../public/icon.png'));

    await sharp(sourcePath)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../electron/icon.png'));

    // 2. Create favicon sizes: 16x16, 32x32, 48x48, 64x64, 128x128, 256x256
    console.log('--- Step 3: Creating Favicon & ICO ---');
    const ico256 = await sharp(sourcePath).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const ico64 = await sharp(sourcePath).resize(64, 64, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const ico32 = await sharp(sourcePath).resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const ico16 = await sharp(sourcePath).resize(16, 16, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

    // Write PNGs as ico fallback
    fs.writeFileSync(path.join(__dirname, '../public/favicon.ico'), ico32);
    fs.writeFileSync(path.join(__dirname, '../public/icon.ico'), ico256);
    fs.writeFileSync(path.join(__dirname, '../electron/icon.ico'), ico256);

    // 3. Create full Brand Logo with Icon + "VoterAction" Text
    console.log('--- Step 4: Creating public/logo.png with VoterAction Typography ---');
    const width = 800;
    const height = 240;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Transparent background
    ctx.clearRect(0, 0, width, height);

    // Draw logo mark on the left
    const iconImg = await loadImage(sourcePath);
    const iconSize = 200;
    ctx.drawImage(iconImg, 20, 20, iconSize, iconSize);

    // Draw "VoterAction" typography
    ctx.font = 'bold 76px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#1E3A8A'; // Primary Navy Blue
    ctx.fillText('Voter', 240, 140);

    const voterWidth = ctx.measureText('Voter').width;
    ctx.fillStyle = '#2563EB'; // Vibrant Saffron / Royal Blue accent
    ctx.fillText('Action', 240 + voterWidth, 140);

    // Tagline
    ctx.font = '600 24px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText('ELECTION CAMPAIGN OS', 244, 182);

    const logoBuffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(__dirname, '../public/logo.png'), logoBuffer);
    console.log('public/logo.png created successfully!');

    // 4. Android Mipmap Drawables
    console.log('--- Step 5: Generating Android Mipmap Icons ---');
    const androidRes = path.join(__dirname, '../android/app/src/main/res');
    const mipmaps = [
        { folder: 'mipmap-mdpi', size: 48 },
        { folder: 'mipmap-hdpi', size: 72 },
        { folder: 'mipmap-xhdpi', size: 96 },
        { folder: 'mipmap-xxhdpi', size: 144 },
        { folder: 'mipmap-xxxhdpi', size: 192 }
    ];

    for (const m of mipmaps) {
        const dir = path.join(androidRes, m.folder);
        if (fs.existsSync(dir)) {
            await sharp(sourcePath)
                .resize(m.size, m.size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
                .png()
                .toFile(path.join(dir, 'ic_launcher.png'));

            await sharp(sourcePath)
                .resize(m.size, m.size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
                .png()
                .toFile(path.join(dir, 'ic_launcher_round.png'));

            await sharp(sourcePath)
                .resize(m.size, m.size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 1 } })
                .png()
                .toFile(path.join(dir, 'ic_launcher_foreground.png'));
            console.log(`Generated icons for ${m.folder} (${m.size}x${m.size})`);
        }
    }

    console.log('✅ ALL LOGOS AND ICONS GENERATED SUCCESSFULLY!');
}

main().catch(console.error);
