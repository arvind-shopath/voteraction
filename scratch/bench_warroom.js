const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function run() {
    const t0 = Date.now();
    const asm = await p.assembly.findFirst();
    if (!asm) {
        console.log('No assembly found');
        return;
    }
    console.log('Testing assembly id:', asm.id, asm.name);
    
    const t1 = Date.now();
    const booths = await p.booth.findMany({ where: { assemblyId: asm.id }, orderBy: { number: 'asc' } });
    console.log('Booths query:', Date.now() - t1, 'ms, count:', booths.length);
    
    const t2 = Date.now();
    const g1 = await p.voter.groupBy({
        by: ['boothNumber'],
        _count: { id: true },
        where: { assemblyId: asm.id, isVoted: true, NOT: { boothNumber: null } }
    });
    console.log('GroupBy voted by booth:', Date.now() - t2, 'ms, rows:', g1.length);
    
    const t3 = Date.now();
    const g2 = await p.voter.groupBy({
        by: ['boothNumber', 'supportStatus'],
        _count: { id: true },
        where: { assemblyId: asm.id, NOT: { boothNumber: null } }
    });
    console.log('GroupBy support by booth:', Date.now() - t3, 'ms, rows:', g2.length);
    console.log('Total time:', Date.now() - t0, 'ms');
}

run().finally(() => p.$disconnect());
