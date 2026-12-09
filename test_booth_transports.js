const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function cleanStationName(rawName, fallbackBoothNum = 1) {
  if (!rawName) return `पोलिंग स्टेशन #${fallbackBoothNum}`;
  let cleaned = rawName.replace(/\s*[\(\[].*?[\)\]]/g, '').trim();
  cleaned = cleaned.replace(/\s*(?:रूम|कक्ष|कमरा|क\.?\s*सं\.?|भाग)\s*(?:नं\.?|संख्या|सं0|न॑)?[\s\-\:\.\d]+$/i, '').trim();
  return cleaned || `पोलिंग स्टेशन #${fallbackBoothNum}`;
}

async function testGetBoothTransports(assemblyId, boothNumber) {
  const currentBooth = await prisma.booth.findFirst({
    where: { assemblyId, number: Number(boothNumber) },
    select: { name: true, nameHi: true }
  });
  let targetStationName = '';
  let siblingBoothNumbers = [];
  if (currentBooth) {
    targetStationName = cleanStationName(currentBooth.nameHi || currentBooth.name || '', Number(boothNumber));
    const allAssemblyBooths = await prisma.booth.findMany({
      where: { assemblyId },
      select: { number: true, name: true, nameHi: true }
    });
    siblingBoothNumbers = allAssemblyBooths
      .filter(b => cleanStationName(b.nameHi || b.name || '', b.number) === targetStationName)
      .map(b => b.number);
  }

  const where = { assemblyId };
  if (targetStationName) {
    const orConditions = [
      { pollingStationName: targetStationName },
      { pollingStationName: { contains: targetStationName } },
    ];
    if (siblingBoothNumbers.length > 0) {
      orConditions.push({ boothNumber: { in: siblingBoothNumbers } });
      for (const bn of siblingBoothNumbers) {
        orConditions.push({ boothNumbers: { contains: String(bn) } });
      }
    }
    where.OR = orConditions;
  }

  const transports = await prisma.boothTransport.findMany({
    where,
    orderBy: { id: 'desc' }
  });

  const uniqueMap = new Map();
  for (const t of transports) {
    if (!uniqueMap.has(t.id)) uniqueMap.set(t.id, t);
  }
  return Array.from(uniqueMap.values());
}

async function run() {
  for (const bn of [1, 2, 3]) {
    const res = await testGetBoothTransports(32, bn);
    console.log(`\n=== Booth #${bn} Transports (${res.length} vehicles found) ===`);
    res.forEach(t => {
      console.log(`- Vehicle: ${t.vehicleType} | Driver: ${t.driverName} (${t.driverMobile})`);
    });
  }
  await prisma.$disconnect();
}

run();
