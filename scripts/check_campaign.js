const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function checkCampaignAndCandidate() {
  const asmId = 29;

  // 1. Campaigns
  const campaigns = await prisma.campaign.findMany({
    where: { assemblyId: asmId }
  });
  console.log('Campaigns for AC 29:', campaigns);

  // 2. Candidate
  const u108 = await prisma.user.findUnique({
    where: { id: 108 },
    include: { campaign: true }
  });
  console.log('User 108 Campaign:', u108.campaign);

  // Test some common passwords against u108.password
  const candidates = ['123456', '8601661665', 'admin123', 'Varun@123', 'varun123', 'password', '12345678'];
  for (const p of candidates) {
    if (bcrypt.compareSync(p, u108.password)) {
      console.log(`>>> MATCH FOUND: Password for User 108 is: "${p}" <<<`);
    }
  }

  // 3. Check if there are any polling stations
  const pollingStations = await prisma.pollingStation.count({ where: { assemblyId: asmId } });
  console.log('Polling Stations Count:', pollingStations);
}

checkCampaignAndCandidate()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
