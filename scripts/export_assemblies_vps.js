const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
  const assemblies = await p.assembly.findMany();
  console.log(JSON.stringify(assemblies));
}

run().finally(() => p.$disconnect());
