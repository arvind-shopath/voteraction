const { PrismaClient } = require('@prisma/client');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const asmNumber = 176;
const asmId = 26;
const targetDir = '/var/www/voteraction/public/uploads/assembly_pdfs/' + asmNumber;

async function run() {
    console.log('1. Extracting ZIP on VPS into:', targetDir);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
    execSync('unzip -o /tmp/mohanlalganj_booths_only.zip -d ' + targetDir);

    console.log('2. Queueing import jobs for Assembly', asmId);
    const files = fs.readdirSync(targetDir).filter(f => f.endsWith('.xlsx') || f.endsWith('.csv') || f.endsWith('.xls'));
    console.log('Found ' + files.length + ' booth files on VPS in targetDir.');

    // Clean old jobs for asmId
    await prisma.importJob.deleteMany({ where: { assemblyId: asmId } });

    for (const f of files) {
        let boothNumber = null;
        const m = f.match(/HIN-(\d+)-WI/i) || f.match(/([\-_])(\d+)[^0-9]*\.(xlsx|xls|csv)$/i) || f.match(/^(\d+)/);
        if (m) boothNumber = parseInt(m[1] || m[2]);

        await prisma.importJob.create({
            data: {
                fileName: f,
                filePath: path.join(targetDir, f),
                assemblyId: asmId,
                boothNumber: boothNumber,
                status: 'PENDING'
            }
        });
    }

    await prisma.assembly.update({
        where: { id: asmId },
        data: { importStatus: 'PROCESSING' }
    });

    console.log('✓ Successfully queued ' + files.length + ' import jobs on VPS!');
    await prisma.$disconnect();
}

run().catch(e => { console.error(e); process.exit(1); });
