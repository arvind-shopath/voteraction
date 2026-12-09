const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  const res = await p.voter.updateMany({
    where: { caste: 'अहीर' },
    data: { caste: 'यादव', casteCategory: 'OBC' }
  });
  console.log('Normalized अहीर -> यादव locally:', res.count);
}

run().finally(() => p.$disconnect());
