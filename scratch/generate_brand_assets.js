const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

const sourcePath = 'C:\\Users\\creatiAV\\Downloads\\Voteraction\\VoterAction logo.png';

async function generateAll() {
    console.log('--- Generating Brand Assets ---');
    const sourceImg = await sharp(sourcePath).toBuffer();

    // 1. brand-icon.png & icon.png (512x512 with transparent background)
    await sharp(sourceImg)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../public/icon.png'));

    await sharp(sourceImg)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../public/brand-icon.png'));

    await sharp(sourceImg)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(__dirname, '../electron/icon.png'));

    // 2. brand-logo.png (Horizontal Layout: 640x160)
    const canvasH = createCanvas(700, 180);
    const ctxH = canvasH.getContext('2d');
    ctxH.clearRect(0, 0, 700, 180);

    const iconImg = await loadImage(sourcePath);
    // Draw emblem
    ctxH.drawImage(iconImg, 10, 15, 150, 150);

    // Text: VoterAction
    ctxH.font = 'bold 64px system-ui, -apple-system, sans-serif';
    ctxH.fillStyle = '#0F172A'; // Deep Navy
    ctxH.fillText('Voter', 180, 105);

    const voterWidth = ctxH.measureText('Voter').width;
    ctxH.fillStyle = '#C2410C'; // Matching red/orange
    ctxH.fillText('Action', 180 + voterWidth, 105);

    // Subtitle
    ctxH.font = '700 18px system-ui, -apple-system, sans-serif';
    ctxH.fillStyle = '#64748B';
    ctxH.fillText('ELECTION CAMPAIGN OS', 184, 140);

    const bufH = canvasH.toBuffer('image/png');
    fs.writeFileSync(path.join(__dirname, '../public/brand-logo.png'), bufH);
    fs.writeFileSync(path.join(__dirname, '../public/logo.png'), bufH);

    // 3. brand-vertical.png (Emblem on top, text below for sidebar/card: 320x240)
    const canvasV = createCanvas(360, 220);
    const ctxV = canvasV.getContext('2d');
    ctxV.clearRect(0, 0, 360, 220);

    // Center emblem
    ctxV.drawImage(iconImg, (360 - 100) / 2, 10, 100, 100);

    // Text below
    ctxV.font = 'bold 36px system-ui, -apple-system, sans-serif';
    const textV = 'Voter';
    const textA = 'Action';
    const totalW = ctxV.measureText(textV).width + ctxV.measureText(textA).width;
    const startX = (360 - totalW) / 2;

    ctxV.fillStyle = '#0F172A';
    ctxV.fillText(textV, startX, 150);
    ctxV.fillStyle = '#C2410C';
    ctxV.fillText(textA, startX + ctxV.measureText(textV).width, 150);

    // Subtitle
    ctxV.font = '700 13px system-ui, -apple-system, sans-serif';
    ctxV.fillStyle = '#64748B';
    const subText = 'ELECTION CAMPAIGN OS';
    const subW = ctxV.measureText(subText).width;
    ctxV.fillText(subText, (360 - subW) / 2, 180);

    const bufV = canvasV.toBuffer('image/png');
    fs.writeFileSync(path.join(__dirname, '../public/brand-vertical.png'), bufV);

    // 4. Generate multi-size ICO
    const p256 = await sharp(sourceImg).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p48 = await sharp(sourceImg).resize(48, 48, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p32 = await sharp(sourceImg).resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p16 = await sharp(sourceImg).resize(16, 16, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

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

    console.log('✅ Generated brand-logo.png, brand-vertical.png, brand-icon.png, icon.ico, favicon.ico!');
}

generateAll().catch(console.error);
