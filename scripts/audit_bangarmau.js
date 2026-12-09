const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function auditBangarmau() {
  console.log('====================================================');
  console.log('       BANGARMAU (AC 29 / 162) DETAILED AUDIT       ');
  console.log('====================================================\n');

  const asmId = 29;

  // Trim trailing space from assembly name if present
  const asm = await prisma.assembly.findUnique({ where: { id: asmId } });
  if (asm.name && asm.name !== asm.name.trim()) {
    console.log(`Fixing assembly name trailing space: "${asm.name}" -> "${asm.name.trim()}"`);
    await prisma.assembly.update({
      where: { id: asmId },
      data: { name: asm.name.trim() }
    });
  }

  // Check Election History
  const history = await prisma.electionHistory.findMany({
    where: { assemblyId: asmId },
    orderBy: [{ year: 'desc' }, { votesReceived: 'desc' }]
  });
  console.log('--- ELECTION HISTORY (चुनाव इतिहास) ---');
  console.table(history.map(h => ({
    Year: h.year,
    Candidate: h.candidateName,
    Party: h.partyName,
    Votes: h.votesReceived,
    Percent: h.votePercentage ? `${h.votePercentage}%` : '-',
    Result: h.result,
    Margin: h.margin || '-'
  })));

  // Check Assembly fields
  const updatedAsm = await prisma.assembly.findUnique({ where: { id: asmId } });
  console.log('\n--- ASSEMBLY EXTRA DETAILS ---');
  console.log({
    casteEquation: updatedAsm.casteEquation,
    historicalResults: updatedAsm.historicalResults,
    prevPartyVotes: updatedAsm.prevPartyVotes,
    prevCandidateVotes: updatedAsm.prevCandidateVotes,
    themeColor: updatedAsm.themeColor,
    enabledFeatures: updatedAsm.enabledFeatures
  });

  // Check User 108 login capability
  const candidateUser = await prisma.user.findUnique({
    where: { id: 108 },
    select: {
      id: true,
      name: true,
      mobile: true,
      username: true,
      role: true,
      status: true,
      password: true,
      isDemoUser: true
    }
  });
  console.log('\n--- CANDIDATE USER (8601661665) ---');
  console.log({
    id: candidateUser.id,
    name: candidateUser.name,
    mobile: candidateUser.mobile,
    username: candidateUser.username,
    role: candidateUser.role,
    status: candidateUser.status,
    hasPassword: !!candidateUser.password
  });

  // Check Booths with total voters
  const boothsStats = await prisma.booth.aggregate({
    where: { assemblyId: asmId },
    _sum: { totalVoters: true },
    _avg: { totalVoters: true },
    _min: { totalVoters: true },
    _max: { totalVoters: true },
    _count: { id: true }
  });
  console.log('\n--- BOOTH STATS ---', boothsStats);

  // Check if any booth has 0 voters
  const zeroVoterBooths = await prisma.booth.count({
    where: { assemblyId: asmId, totalVoters: 0 }
  });
  console.log('Booths with 0 voters:', zeroVoterBooths);

  // Check Voter distribution across booths
  const voterBoothMinMax = await prisma.$queryRaw`
    SELECT MIN(cnt) as min_voters, MAX(cnt) as max_voters, AVG(cnt)::int as avg_voters
    FROM (
      SELECT "boothNumber", COUNT(*) as cnt
      FROM "Voter"
      WHERE "assemblyId" = 29
      GROUP BY "boothNumber"
    ) sub
  `;
  console.log('Voter table per booth distribution:', voterBoothMinMax);
}

auditBangarmau()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
