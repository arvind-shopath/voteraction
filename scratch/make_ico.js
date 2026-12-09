const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const sourcePath = 'C:\\Users\\creatiAV\\Downloads\\Voteraction\\VoterAction logo.png';

async function createIco(pngBuffers, outputPath) {
    const numImages = pngBuffers.length;
    const headerLen = 6;
    const entryLen = 16;
    let offset = headerLen + (entryLen * numImages);

    const entries = [];
    for (const buf of pngBuffers) {
        const meta = await sharp(buf).metadata();
        const width = meta.width >= 256 ? 0 : meta.width;
        const height = meta.height >= 256 ? 0 : meta.height;

        const entry = Buffer.alloc(16);
        entry.writeUInt8(width, 0); // width
        entry.writeUInt8(height, 1); // height
        entry.writeUInt8(0, 2); // color count
        entry.writeUInt8(0, 3); // reserved
        entry.writeUInt16LE(1, 4); // color planes
        entry.writeUInt16LE(32, 6); // bpp
        entry.writeUInt32LE(buf.length, 8); // size
        entry.writeUInt32LE(offset, 12); // offset

        entries.push(entry);
        offset += buf.length;
    }

    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0); // reserved
    header.writeUInt16LE(1, 2); // icon type
    header.writeUInt16LE(numImages, 4); // count

    const finalIco = Buffer.concat([header, ...entries, ...pngBuffers]);
    fs.writeFileSync(outputPath, finalIco);
    console.log(`Generated valid ICO at ${outputPath} (${finalIco.length} bytes)`);
}

async function main() {
    const p256 = await sharp(sourcePath).resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p48 = await sharp(sourcePath).resize(48, 48, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p32 = await sharp(sourcePath).resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const p16 = await sharp(sourcePath).resize(16, 16, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();

    const buffers = [p256, p48, p32, p16];

    await createIco(buffers, path.join(__dirname, '../public/icon.ico'));
    await createIco(buffers, path.join(__dirname, '../public/favicon.ico'));
    await createIco(buffers, path.join(__dirname, '../electron/icon.ico'));
}

main().catch(console.error);
