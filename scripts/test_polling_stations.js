const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  const firstAsm = await prisma.assembly.findFirst({
    where: { totalVoters: { gt: 0 } },
    select: { id: true, name: true, nameHindi: true }
  });
  console.log('Active assembly:', firstAsm);
  const assemblyId = firstAsm?.id || 14;

  const booths = await prisma.booth.findMany({
    where: { assemblyId },
    select: { number: true, name: true, nameHi: true, totalVoters: true },
    orderBy: { number: 'asc' }
  });
  console.log('Total booths:', booths.length);
  const stations = new Map();
  for (const b of booths) {
    let raw = (b.nameHi || b.name || '').replace(/\s*[\(\[].*?[\)\]]/g, '').trim();
    // Strip room / section suffixes
    raw = raw.replace(/\s*(?:रूम|कक्ष|कमरा|क\.?\s*सं\.?|भाग)\s*(?:नं\.?|संख्या|सं0|न॑)?[\s\-\:\.\d]+$/i, '').trim();
    const stationName = raw || ('स्टेशन #' + b.number);
    if (!stations.has(stationName)) {
      stations.set(stationName, []);
    }
    stations.get(stationName).push(b.number);
  }
  console.log('Unique polling stations:', stations.size);
  let count = 0;
  for (const [st, bList] of stations.entries()) {
    if (count++ < 10) console.log(st, '-> Booths:', bList.join(', '));
  }
}

test().catch(console.error).finally(() => prisma.$disconnect());
