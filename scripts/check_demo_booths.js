const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  const booths = await p.booth.findMany({
    where: { assemblyId: 32 },
    orderBy: { number: 'asc' },
    select: { id: true, number: true, name: true, nameHi: true, villageNameHi: true }
  });
  console.log('Booths in Assembly 32:');
  console.log(JSON.stringify(booths, null, 2));

  const workers = await p.worker.findMany({
    where: { assemblyId: 32 },
    select: { id: true, name: true, mobile: true, type: true, pollingStationName: true, pollingStationCode: true, boothId: true }
  });
  console.log('Workers in Assembly 32:');
  console.log(JSON.stringify(workers, null, 2));
}
main().finally(() => process.exit(0));
