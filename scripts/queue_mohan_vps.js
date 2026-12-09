const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { readdirSync, existsSync } = require('fs');
const { join } = require('path');
const { execSync } = require('child_process');

async function main() {
  console.log('--- Unzipping and Queuing Mohan (164) Files ---');
  
  const assembly = await prisma.assembly.findUnique({
    where: { number: 164 }
  });

  if (!assembly) {
    throw new Error('Assembly 164 not found in database!');
  }

  const targetDir = '/var/www/voteraction/public/uploads/assembly_pdfs/164';
  const zipPath = join(targetDir, 'mohan.zip');

  if (!existsSync(zipPath)) {
    throw new Error(`ZIP file not found at ${zipPath}`);
  }

  console.log(`Extracting ${zipPath} into ${targetDir}...`);
  execSync(`unzip -o "${zipPath}" -d "${targetDir}"`);
  console.log('Extraction complete.');

  // List all xlsx files
  const files = readdirSync(targetDir).filter(f => f.toLowerCase().endsWith('.xlsx'));
  console.log(`Found ${files.length} Excel files in ${targetDir}`);

  // Sort by booth number
  const jobPayloads = files.map(file => {
    let boothNumber = null;
    const boothMatch = file.match(/HIN-(\d+)-WI/i) || file.match(/[\-_](\d+)[^0-9]*\.xlsx$/i) || file.match(/^(\d+)/);
    if (boothMatch) {
      boothNumber = parseInt(boothMatch[1], 10);
    }
    return {
      fileName: file,
      filePath: join(targetDir, file),
      assemblyId: assembly.id,
      boothNumber,
      status: 'PENDING'
    };
  });

  jobPayloads.sort((a, b) => (a.boothNumber || 0) - (b.boothNumber || 0));

  console.log(`Clearing existing ImportJob entries for assembly ${assembly.id}...`);
  await prisma.importJob.deleteMany({
    where: { assemblyId: assembly.id }
  });

  console.log(`Inserting ${jobPayloads.length} ImportJob records...`);
  for (const job of jobPayloads) {
    await prisma.importJob.create({
      data: job
    });
  }

  // Finished queuing


  const count = await prisma.importJob.count({
    where: { assemblyId: assembly.id, status: 'PENDING' }
  });

  console.log(`SUCCESS: ${count} jobs queued with status PENDING for Mohan (164)!`);
  console.log('Sample queued jobs:');
  const sample = await prisma.importJob.findMany({
    where: { assemblyId: assembly.id },
    take: 3,
    orderBy: { boothNumber: 'asc' }
  });
  console.log(sample);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
