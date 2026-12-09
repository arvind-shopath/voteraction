const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const CASTE_EQUATION = [
  { name: 'पासी/रावत', count: 75000, percent: 23.4, category: 'SC' },
  { name: 'लोधी', count: 42000, percent: 13.1, category: 'OBC' },
  { name: 'ब्राह्मण', count: 36000, percent: 11.3, category: 'General' },
  { name: 'जाटव', count: 32000, percent: 10.0, category: 'SC' },
  { name: 'मुस्लिम', count: 31000, percent: 9.7, category: 'Muslim' },
  { name: 'यादव', count: 25000, percent: 7.8, category: 'OBC' },
  { name: 'क्षत्रिय/ठाकुर', count: 22000, percent: 6.9, category: 'General' },
  { name: 'कुर्मी/पटेल', count: 15000, percent: 4.7, category: 'OBC' },
  { name: 'कश्यप/निषाद/पाल', count: 14000, percent: 4.4, category: 'OBC' },
  { name: 'वैश्य/लाला', count: 12000, percent: 3.8, category: 'General' },
  { name: 'धोबी/कोरी/अन्य', count: 8000, percent: 2.5, category: 'SC' },
  { name: 'अन्य', count: 8000, percent: 2.4, category: 'General' }
];

const ELECTION_HISTORY = [
  // 2022 Assembly Election
  {
    year: 2022,
    candidateName: 'बृजेश कुमार रावत',
    partyName: 'भाजपा (BJP)',
    votesReceived: 113291,
    votePercentage: 53.45,
    totalVotes: 211940,
    result: 'WON',
    margin: 43179
  },
  {
    year: 2022,
    candidateName: 'डॉ. आंचल',
    partyName: 'सपा (SP)',
    votesReceived: 70112,
    votePercentage: 33.08,
    totalVotes: 211940,
    result: 'LOST',
    margin: -43179
  },
  {
    year: 2022,
    candidateName: 'विनय कुमार',
    partyName: 'बसपा (BSP)',
    votesReceived: 20683,
    votePercentage: 9.76,
    totalVotes: 211940,
    result: 'LOST',
    margin: -92608
  },
  {
    year: 2022,
    candidateName: 'राधे लाल',
    partyName: 'कांग्रेस (INC)',
    votesReceived: 3374,
    votePercentage: 1.59,
    totalVotes: 211940,
    result: 'LOST',
    margin: -109917
  },
  // 2017 Assembly Election
  {
    year: 2017,
    candidateName: 'बृजेश कुमार रावत',
    partyName: 'भाजपा (BJP)',
    votesReceived: 104884,
    votePercentage: 52.36,
    totalVotes: 200313,
    result: 'WON',
    margin: 54095
  },
  {
    year: 2017,
    candidateName: 'राधे लाल रावत',
    partyName: 'बसपा (BSP)',
    votesReceived: 50789,
    votePercentage: 25.36,
    totalVotes: 200313,
    result: 'LOST',
    margin: -54095
  },
  {
    year: 2017,
    candidateName: 'सेवक लाल रावत',
    partyName: 'सपा (SP)',
    votesReceived: 34710,
    votePercentage: 17.33,
    totalVotes: 200313,
    result: 'LOST',
    margin: -70174
  }
];

async function main() {
  console.log('--- Setting up Mohan (164) Assembly ---');
  
  let assembly = await prisma.assembly.findUnique({
    where: { number: 164 }
  });

  const payload = {
    number: 164,
    code: 'up-ac-164',
    name: 'मोहान',
    nameHindi: 'मोहान',
    nameEnglish: 'Mohan',
    state: 'Uttar Pradesh',
    district: 'उन्नाव',
    districtHindi: 'उन्नाव',
    districtEnglish: 'Unnao',
    totalBooths: 425,
    casteEquation: JSON.stringify(CASTE_EQUATION)
  };

  if (!assembly) {
    assembly = await prisma.assembly.create({
      data: payload
    });
    console.log(`Created Assembly 164 with ID: ${assembly.id}`);
  } else {
    assembly = await prisma.assembly.update({
      where: { id: assembly.id },
      data: payload
    });
    console.log(`Updated existing Assembly 164 with ID: ${assembly.id}`);
  }

  // Insert election history
  await prisma.electionHistory.deleteMany({
    where: { assemblyId: assembly.id }
  });

  for (const hist of ELECTION_HISTORY) {
    await prisma.electionHistory.create({
      data: {
        ...hist,
        assemblyId: assembly.id
      }
    });
  }
  console.log(`Inserted ${ELECTION_HISTORY.length} ElectionHistory records.`);

  const finalCheck = await prisma.assembly.findUnique({
    where: { id: assembly.id },
    include: { electionHistory: true }
  });

  console.log('SUCCESS: Mohan Assembly Ready:');
  console.log({
    id: finalCheck.id,
    number: finalCheck.number,
    name: finalCheck.name,
    nameEnglish: finalCheck.nameEnglish,
    district: finalCheck.district,
    totalBooths: finalCheck.totalBooths,
    electionHistoryCount: finalCheck.electionHistory.length
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
