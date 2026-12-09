const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
    const configs = await p.evmConfig.findMany({ include: { assembly: true, candidate: true } });
    console.log('EVM Configs:', JSON.stringify(configs, null, 2));

    const candidates = await p.user.findMany({ where: { role: 'CANDIDATE' }, include: { assembly: true } });
    console.log('Candidates in DB:', JSON.stringify(candidates.map(c => ({ id: c.id, name: c.name, assembly: c.assembly?.name, image: c.image })), null, 2));

    const assemblies = await p.assembly.findMany();
    console.log('Assemblies in DB:', JSON.stringify(assemblies.map(a => ({ id: a.id, name: a.name, candidateName: a.candidateName, party: a.party, logoUrl: a.logoUrl })), null, 2));
}
main().finally(() => p.$disconnect());
