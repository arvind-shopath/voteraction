const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');

async function main() {
    const brandIconPath = path.join(__dirname, '../public/brand-icon.png');
    if (!fs.existsSync(brandIconPath)) {
        console.error('brand-icon.png not found at:', brandIconPath);
        process.exit(1);
    }

    const brandImg = await loadImage(brandIconPath);
    console.log('Loaded brand icon:', brandImg.width, 'x', brandImg.height);

    const resDir = path.join(__dirname, '../android/app/src/main/res');

    const densities = [
        { folder: 'mipmap-mdpi', iconSize: 48, fgSize: 108 },
        { folder: 'mipmap-hdpi', iconSize: 72, fgSize: 162 },
        { folder: 'mipmap-xhdpi', iconSize: 96, fgSize: 216 },
        { folder: 'mipmap-xxhdpi', iconSize: 144, fgSize: 324 },
        { folder: 'mipmap-xxxhdpi', iconSize: 192, fgSize: 432 }
    ];

    for (const d of densities) {
        const targetFolder = path.join(resDir, d.folder);
        if (!fs.existsSync(targetFolder)) fs.mkdirSync(targetFolder, { recursive: true });

        // 1. Standard ic_launcher.png (Clean White Square with gentle padding)
        {
            const size = d.iconSize;
            const canvas = createCanvas(size, size);
            const ctx = canvas.getContext('2d');

            // White rounded rect background
            ctx.fillStyle = '#FFFFFF';
            const r = Math.round(size * 0.22);
            ctx.beginPath();
            ctx.moveTo(r, 0);
            ctx.lineTo(size - r, 0);
            ctx.quadraticCurveTo(size, 0, size, r);
            ctx.lineTo(size, size - r);
            ctx.quadraticCurveTo(size, size, size - r, size);
            ctx.lineTo(r, size);
            ctx.quadraticCurveTo(0, size, 0, size - r);
            ctx.lineTo(0, r);
            ctx.quadraticCurveTo(0, 0, r, 0);
            ctx.closePath();
            ctx.fill();

            // Draw brand emblem centered (safe area ~68% of size)
            const safeW = size * 0.68;
            const aspect = brandImg.width / brandImg.height;
            let drawW = safeW;
            let drawH = drawW / aspect;
            if (drawH > safeW) {
                drawH = safeW;
                drawW = drawH * aspect;
            }
            const drawX = (size - drawW) / 2;
            const drawY = (size - drawH) / 2;
            ctx.drawImage(brandImg, drawX, drawY, drawW, drawH);

            const outPath = path.join(targetFolder, 'ic_launcher.png');
            fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
            console.log('Wrote:', outPath);
        }

        // 2. Round ic_launcher_round.png (Clean White Circle with safe area padding)
        {
            const size = d.iconSize;
            const canvas = createCanvas(size, size);
            const ctx = canvas.getContext('2d');

            // White circle background
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
            ctx.fill();

            // Draw brand emblem centered (safe area ~62% of circle)
            const safeW = size * 0.62;
            const aspect = brandImg.width / brandImg.height;
            let drawW = safeW;
            let drawH = drawW / aspect;
            if (drawH > safeW) {
                drawH = safeW;
                drawW = drawH * aspect;
            }
            const drawX = (size - drawW) / 2;
            const drawY = (size - drawH) / 2;
            ctx.drawImage(brandImg, drawX, drawY, drawW, drawH);

            const outPath = path.join(targetFolder, 'ic_launcher_round.png');
            fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
            console.log('Wrote:', outPath);
        }

        // 3. Foreground ic_launcher_foreground.png (108dp canvas with emblem inside 66dp center safe zone)
        {
            const size = d.fgSize;
            const canvas = createCanvas(size, size);
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, size, size);

            // Android Adaptive Icon safe zone is center 66/108 (~61% of total canvas)
            const safeZone = size * 0.58;
            const aspect = brandImg.width / brandImg.height;
            let drawW = safeZone;
            let drawH = drawW / aspect;
            if (drawH > safeZone) {
                drawH = safeZone;
                drawW = drawH * aspect;
            }
            const drawX = (size - drawW) / 2;
            const drawY = (size - drawH) / 2;
            ctx.drawImage(brandImg, drawX, drawY, drawW, drawH);

            const outPath = path.join(targetFolder, 'ic_launcher_foreground.png');
            fs.writeFileSync(outPath, canvas.toBuffer('image/png'));
            console.log('Wrote:', outPath);
        }
    }

    // 4. Update splash drawables
    const splashFolders = [
        'drawable',
        'drawable-land-mdpi', 'drawable-land-hdpi', 'drawable-land-xhdpi', 'drawable-land-xxhdpi', 'drawable-land-xxxhdpi',
        'drawable-port-mdpi', 'drawable-port-hdpi', 'drawable-port-xhdpi', 'drawable-port-xxhdpi', 'drawable-port-xxxhdpi'
    ];

    for (const sf of splashFolders) {
        const folderPath = path.join(resDir, sf);
        if (fs.existsSync(folderPath)) {
            const splashCanvas = createCanvas(512, 512);
            const sCtx = splashCanvas.getContext('2d');
            sCtx.fillStyle = '#FFFFFF';
            sCtx.fillRect(0, 0, 512, 512);

            const aspect = brandImg.width / brandImg.height;
            const drawW = 280;
            const drawH = drawW / aspect;
            sCtx.drawImage(brandImg, (512 - drawW) / 2, (512 - drawH) / 2, drawW, drawH);

            const splashFile = path.join(folderPath, 'splash.png');
            fs.writeFileSync(splashFile, splashCanvas.toBuffer('image/png'));
            console.log('Wrote splash:', splashFile);
        }
    }

    console.log('✅ All Android launcher icons and splash drawables generated successfully!');
}

main().catch(console.error);
