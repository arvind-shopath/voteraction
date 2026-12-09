const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testFilter(stateOrAssemblyId) {
    let targetState = undefined;

    if (stateOrAssemblyId !== undefined && stateOrAssemblyId !== null) {
        if (typeof stateOrAssemblyId === 'number' || /^\d+$/.test(String(stateOrAssemblyId).trim())) {
            try {
                const asm = await prisma.assembly.findUnique({
                    where: { id: Number(stateOrAssemblyId) },
                    select: { name: true, nameHindi: true, state: true }
                });
                if (asm?.state) {
                    targetState = asm.state;
                    console.log(`Assembly ID ${stateOrAssemblyId} (${asm.nameHindi || asm.name}) -> State: "${asm.state}"`);
                }
            } catch (e) {
                console.error('Error resolving assembly state:', e);
            }
        } else if (typeof stateOrAssemblyId === 'string' && stateOrAssemblyId.trim()) {
            targetState = stateOrAssemblyId.trim();
        }
    }

    let where = {};
    if (targetState && targetState !== 'All' && targetState !== 'ALL') {
        const sLower = targetState.toLowerCase().trim();
        const orConditions = [
            { state: 'National' },
            { state: 'NATIONAL' },
            { state: 'All' },
            { state: targetState }
        ];

        if (sLower.includes('bihar') || sLower.includes('बिहार')) {
            orConditions.push({ state: 'BIHAR' }, { state: 'Bihar' });
        } else if (sLower.includes('uttar pradesh') || sLower.includes('उत्तर प्रदेश') || sLower === 'up') {
            orConditions.push({ state: 'UTTAR PRADESH' }, { state: 'Uttar Pradesh' });
        } else if (sLower.includes('madhya pradesh') || sLower.includes('मध्य प्रदेश') || sLower === 'mp') {
            orConditions.push({ state: 'MADHYA PRADESH' }, { state: 'Madhya Pradesh' });
        } else if (sLower.includes('rajasthan') || sLower.includes('राजस्थान')) {
            orConditions.push({ state: 'RAJASTHAN' }, { state: 'Rajasthan' });
        }

        where = { OR: orConditions };
    }

    const results = await prisma.party.findMany({
        where,
        select: { id: true, name: true, state: true, sortOrder: true },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
    });

    console.log(`\nFiltered Parties for "${targetState || 'All'}" (Total: ${results.length}):`);
    console.table(results);
}

async function main() {
    console.log('--- TEST 1: LUCKNOW CANTT (UP) ---');
    await testFilter(16);

    console.log('\n--- TEST 2: SIKTA (BIHAR) ---');
    await testFilter(18);

    console.log('\n--- TEST 3: ALL PARTIES (ADMIN) ---');
    await testFilter('All');
}

main().catch(console.error).finally(() => prisma.$disconnect());
