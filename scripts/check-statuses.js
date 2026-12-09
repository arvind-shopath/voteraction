const { execSync } = require('child_process');

const remoteScript = `
const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  const statusCounts = await p.voter.groupBy({
    by: ['status'],
    _count: { _all: true }
  });
  console.log('Status counts:', statusCounts);

  const eciCounts = await p.voter.groupBy({
    by: ['eciStatus'],
    _count: { _all: true }
  });
  console.log('ECI Status counts:', eciCounts);
}
main().catch(console.error).finally(() => p.$disconnect());
`;

execSync('ssh voteraction-vps "cd /var/www/voteraction && node -"', {
  input: remoteScript,
  stdio: ['pipe', 'inherit', 'inherit']
});
