const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sourcePath = 'C:\\Users\\creatiAV\\Downloads\\Voteraction\\VoterAction logo.png';

async function generateClean() {
    console.log('--- Generating Pure High-Res Emblem Assets ---');
    const sourceBuf = fs.readFileSync(sourcePath);

    // 1. brand-icon.png: exact original PNG
    fs.writeFileSync(path.join(__dirname, '../public/brand-icon.png'), sourceBuf);
    fs.writeFileSync(path.join(__dirname, '../public/logo.png'), sourceBuf);

    // 2. icon.png (Square 512x512 with proper aspect ratio containment)
    await sharp(sourceBuf)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../public/icon.png'));

    await sharp(sourceBuf)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../electron/icon.png'));

    // 3. Multi-size ICO
    const p256 = await sharp(sourceBuf).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p48 = await sharp(sourceBuf).resize(48, 48, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p32 = await sharp(sourceBuf).resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p16 = await sharp(sourceBuf).resize(16, 16, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

    const pngBuffers = [p256, p48, p32, p16];
    const numImages = pngBuffers.length;
    let offset = 6 + (16 * numImages);
    const entries = [];
    for (const buf of pngBuffers) {
        const meta = await sharp(buf).metadata();
        const entry = Buffer.alloc(16);
        entry.writeUInt8(meta.width >= 256 ? 0 : meta.width, 0);
        entry.writeUInt8(meta.height >= 256 ? 0 : meta.height, 1);
        entry.writeUInt8(0, 2);
        entry.writeUInt8(0, 3);
        entry.writeUInt16LE(1, 4);
        entry.writeUInt16LE(32, 6);
        entry.writeUInt32LE(buf.length, 8);
        entry.writeUInt32LE(offset, 12);
        entries.push(entry);
        offset += buf.length;
    }
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0);
    header.writeUInt16LE(1, 2);
    header.writeUInt16LE(numImages, 4);
    const finalIco = Buffer.concat([header, ...entries, ...pngBuffers]);

    fs.writeFileSync(path.join(__dirname, '../public/favicon.ico'), finalIco);
    fs.writeFileSync(path.join(__dirname, '../public/icon.ico'), finalIco);
    fs.writeFileSync(path.join(__dirname, '../electron/icon.ico'), finalIco);

    console.log('✅ Generated clean brand assets successfully!');
}

generateClean().catch(console.error);
