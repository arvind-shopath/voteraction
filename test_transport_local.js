const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function cleanStationName(rawName, fallbackBoothNum = 1) {
  if (!rawName) return `पोलिंग स्टेशन #${fallbackBoothNum}`;
  let cleaned = rawName.replace(/\s*[\(\[].*?[\)\]]/g, '').trim();
  cleaned = cleaned.replace(/\s*(?:रूम|कक्ष|कमरा|क\.?\s*सं\.?|भाग)\s*(?:नं\.?|संख्या|सं0|न॑)?[\s\-\:\.\d]+$/i, '').trim();
  return cleaned || `पोलिंग स्टेशन #${fallbackBoothNum}`;
}

async function run() {
  const transports = await prisma.boothTransport.findMany({
    where: { assemblyId: 32 }
  });
  console.log(`Transports for assembly 32 (${transports.length}):`);
  transports.forEach(t => {
    console.log(`- ID: ${t.id} | Station: ${t.pollingStationName} | Booths: ${t.boothNumbers} | Vehicle: ${t.vehicleType} | Driver: ${t.driverName}`);
  });

  const booths = await prisma.booth.findMany({
    where: { assemblyId: 32, number: { in: [1, 2, 3, 4, 5] } },
    select: { number: true, name: true, nameHi: true }
  });
  console.log('\nSample Booths 1-5:');
  booths.forEach(b => {
    const raw = b.nameHi || b.name || '';
    const cleaned = cleanStationName(raw, b.number);
    console.log(`- Booth #${b.number}: raw="${raw}" => cleaned="${cleaned}"`);
  });

  await prisma.$disconnect();
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});
