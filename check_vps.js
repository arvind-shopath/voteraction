const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
    const jobs = await p.importJob.groupBy({ by: ['status'], where: { assemblyId: 14 }, _count: true });
    console.log('Status Counts:', JSON.stringify(jobs, null, 2));
    const voterCount = await p.voter.count({ where: { assemblyId: 14 } });
    const boothCount = await p.booth.count({ where: { assemblyId: 14 } });
    console.log(`[DB STATS] Ghazipur (375): Voters=${voterCount}, Booths=${boothCount}`);
    const active = await p.importJob.findMany({ where: { assemblyId: 14, status: 'PROCESSING' }, take: 3 });
    console.log('Currently processing:', JSON.stringify(active.map(a => ({ id: a.id, file: a.fileName, progress: a.progress, total: a.totalVoters })), null, 2));
}
main().finally(() => p.$disconnect());
