const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const voter = await prisma.voter.findUnique({
    where: { id: 1569089 }
  });
  console.log('Voter 1569089 full record:');
  console.log(voter);
}

main().catch(console.error).finally(() => prisma.$disconnect());
