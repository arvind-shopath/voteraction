const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testFamilyClustering() {
  const assemblyId = 18;
  console.log('Testing family clustering on Sikta (AC 9)...');

  // Let's sample Booth 1
  const voters = await prisma.voter.findMany({
    where: { assemblyId, boothNumber: 1 },
    select: { id: true, name: true, nameHi: true, relativeName: true, houseNumber: true, serialNo: true },
    orderBy: { serialNo: 'asc' }
  });

  console.log(`Found ${voters.length} voters in Booth 1.`);

  function cleanText(str) {
    if (!str) return '';
    return str
      .replace(/^(निर्वाचक का नाम\s*:\s*|कक का नाम\s*:\s*|नाम\s*:\s*)/g, '')
      .replace(/^(पिता का नाम\s*:\s*|पति का नाम\s*:\s*|माता का नाम\s*:\s*|अन्य\s*:\s*)/g, '')
      .replace(/(मक्कान संख्या\s*:.*|मकान संख्या\s*:.*|पित्ना का नाम.*)/g, '')
      .trim();
  }

  function extractSurname(name, relName) {
    const cleanN = cleanText(name);
    const cleanR = cleanText(relName);

    const generic = new Set(['कुमार', 'कुमारी', 'देवी', 'प्रसाद', 'लाल', 'सिंह', 'दास', 'राम', 'शाह', 'आलम', 'खातून', 'बेगम', 'बीबी']);
    
    // Check voter name tokens
    const nParts = cleanN.split(/\s+/);
    const lastN = nParts[nParts.length - 1];

    // Check relative name tokens
    const rParts = cleanR.split(/\s+/);
    const lastR = rParts[rParts.length - 1];

    if (lastN && !generic.has(lastN) && lastN.length >= 2) return lastN;
    if (lastR && !generic.has(lastR) && lastR.length >= 2) return lastR;
    if (lastN && lastN.length >= 2) return lastN;
    if (lastR && lastR.length >= 2) return lastR;
    return 'UNKNOWN';
  }

  function extractRelativeRoot(relName) {
    const cleanR = cleanText(relName);
    const parts = cleanR.split(/\s+/);
    return parts[0] || 'NONE';
  }

  const families = new Map();

  for (const v of voters) {
    const cleanN = cleanText(v.nameHi || v.name);
    const cleanR = cleanText(v.relativeName);
    const surname = extractSurname(cleanN, cleanR);
    const relRoot = extractRelativeRoot(cleanR);
    const rawH = String(v.houseNumber || '0').replace(/[^0-9a-zA-Z]/g, '') || '0';
    const isZeroHouse = rawH === '0' || rawH === '1';

    let famKey = '';
    if (!isZeroHouse) {
      famKey = `H_${rawH}_${surname}`;
    } else {
      // In zero house: group by relative root + surname
      famKey = `REL_${relRoot}_${surname}`;
    }

    if (!families.has(famKey)) families.set(famKey, []);
    families.get(famKey).push({ ...v, cleanN, cleanR, surname });
  }

  console.log(`\nCreated ${families.size} distinct family clusters in Booth 1!`);
  const sizes = Array.from(families.values()).map(f => f.length);
  const avgSize = (sizes.reduce((a, b) => a + b, 0) / sizes.length).toFixed(1);
  const maxSize = Math.max(...sizes);
  console.log(`Average family size: ${avgSize} voters | Max family size: ${maxSize}`);

  console.log('\nSample family clusters:');
  let count = 0;
  for (const [key, mems] of families.entries()) {
    if (mems.length >= 2 && count < 5) {
      console.log(`Family: [${key}] (${mems.length} members):`);
      mems.forEach(m => console.log(`   - ${m.cleanN} (सम्बन्ध: ${m.cleanR}, सरनेम: ${m.surname}, मकान: ${m.houseNumber})`));
      count++;
    }
  }
}

testFamilyClustering().catch(console.error).finally(() => prisma.$disconnect());
