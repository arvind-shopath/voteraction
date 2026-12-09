const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const candidates = await prisma.user.findMany({
    where: { role: 'CANDIDATE' },
    select: {
      id: true,
      name: true,
      mobile: true,
      dealPrice: true,
      expiryDate: true,
      isTrial: true,
      trialExpiryDate: true,
      assembly: { select: { id: true, name: true, number: true } }
    },
    orderBy: { id: 'asc' }
  });

  console.log('Total Candidates:', candidates.length);
  candidates.forEach(c => {
    console.log({
      id: c.id,
      name: c.name,
      assembly: c.assembly?.name,
      dealPrice: c.dealPrice,
      expiryDate: c.expiryDate,
      isTrial: c.isTrial,
      trialExpiryDate: c.trialExpiryDate
    });
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
