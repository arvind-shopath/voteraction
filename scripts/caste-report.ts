import { prisma } from '../src/lib/prisma';

const db = prisma as any;

async function main() {
    const assemblies = await db.assembly.findMany({ orderBy: { id: 'asc' } });

    console.log('\n📊 ASSEMBLY-WISE CASTE STATUS\n');
    console.log('ID  | AC# | Name                | Voters    | With Caste | Without Caste | HH      | Status');
    console.log('----|-----|---------------------|-----------|------------|---------------|---------|-------');

    let totalVoters = 0, totalWithCaste = 0, totalWithout = 0;

    for (const a of assemblies) {
        const [vTotal, vUnknown, hCount] = await Promise.all([
            db.voter.count({ where: { assemblyId: a.id } }),
            db.voter.count({ where: { assemblyId: a.id, OR: [{ caste: null }, { caste: '' }, { caste: 'अज्ञात' }, { caste: 'अज्ञात / अनिर्धारित' }] } }),
            db.household.count({ where: { assemblyId: a.id } })
        ]);
        if (vTotal === 0) continue;

        const withCaste = vTotal - vUnknown;
        const pct = ((withCaste / vTotal) * 100).toFixed(1);
        const status = vUnknown === 0 ? '✅ DONE' : hCount === 0 ? '🔄 PROCESSING' : '⚠️ PARTIAL';

        totalVoters += vTotal;
        totalWithCaste += withCaste;
        totalWithout += vUnknown;

        const name = a.name.padEnd(20);
        console.log(`${String(a.id).padEnd(3)} | ${String(a.number).padEnd(3)} | ${name} | ${String(vTotal).padEnd(9)} | ${String(withCaste).padEnd(10)} | ${String(vUnknown).padEnd(13)} | ${String(hCount).padEnd(7)} | ${status} (${pct}%)`);
    }

    console.log('-----------------------------------------------------------------------------------------------------');
    const totalPct = ((totalWithCaste / totalVoters) * 100).toFixed(1);
    console.log(`TOTAL                                 | ${totalVoters}   | ${totalWithCaste}      | ${totalWithout}         |         | ${totalPct}%`);
    await db.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });
