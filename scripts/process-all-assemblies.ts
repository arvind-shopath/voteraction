import { runSmartPipeline } from '../src/lib/smart-pipeline';
import { prisma } from '../src/lib/prisma';

const CONCURRENCY = 3;

// CLI flags: --force (re-run all), --ids=14,21,29 (specific assemblies)
const args = process.argv.slice(2);
const forceAll = args.includes('--force');
const idsArg = args.find(a => a.startsWith('--ids='));
const forceIds = idsArg ? idsArg.replace('--ids=', '').split(',').map(Number) : [];

async function main() {
    console.log('================================================================');
    console.log('🚀 MASTER PIPELINE (PARALLEL): PROCESSING ALL REMAINING ASSEMBLIES');
    console.log(`⚡ Concurrency: ${CONCURRENCY} assemblies at a time`);
    if (forceAll) console.log('⚠️  --force: Re-running ALL assemblies regardless of status');
    if (forceIds.length) console.log(`⚠️  --ids: Forcing re-run for assembly IDs: ${forceIds.join(', ')}`);
    console.log('================================================================');

    const assemblies = await (prisma as any).assembly.findMany({
        orderBy: { id: 'asc' }
    });

    // Determine which assemblies actually need processing
    const todo: Array<{ id: number; number: number; name: string; voters: number; reason: string }> = [];

    for (const a of assemblies) {
        const vCount = await (prisma as any).voter.count({ where: { assemblyId: a.id } });
        if (vCount === 0) {
            console.log(`⏭️  Skipping AC #${a.number} - ${a.name} (0 voters)`);
            continue;
        }

        const forced = forceAll || forceIds.includes(a.id);

        const hCount = await (prisma as any).household.count({ where: { assemblyId: a.id } });
        const unknownCaste = await (prisma as any).voter.count({
            where: { assemblyId: a.id, OR: [{ caste: null }, { caste: '' }, { caste: 'अज्ञात' }, { caste: 'अज्ञात / अनिर्धारित' }] }
        });

        if (forced) {
            console.log(`🔁 Queuing AC #${a.number} - ${a.name} (${vCount} voters) [FORCED]`);
            todo.push({ id: a.id, number: a.number, name: a.name, voters: vCount, reason: 'Forced re-run' });
        } else if (hCount === 0) {
            console.log(`❌ Queuing AC #${a.number} - ${a.name} (${vCount} voters, no households yet)`);
            todo.push({ id: a.id, number: a.number, name: a.name, voters: vCount, reason: 'No households' });
        } else if (unknownCaste > 0) {
            console.log(`⚠️  Queuing AC #${a.number} - ${a.name} (${vCount} voters, ${unknownCaste} unknown caste)`);
            todo.push({ id: a.id, number: a.number, name: a.name, voters: vCount, reason: `${unknownCaste} unknown caste` });
        } else {
            console.log(`✅ Skipping AC #${a.number} - ${a.name} (${vCount} voters, ${hCount} households, 0 unknown caste — COMPLETE)`);
        }
    }

    if (todo.length === 0) {
        console.log('\n🎉 All assemblies are already fully processed! Nothing to do.');
        await (prisma as any).$disconnect();
        return;
    }

    console.log(`\n📋 ${todo.length} assemblies to process. Starting parallel workers (concurrency=${CONCURRENCY})...\n`);

    const results: any[] = [];

    // Process in chunks of CONCURRENCY
    for (let i = 0; i < todo.length; i += CONCURRENCY) {
        const chunk = todo.slice(i, i + CONCURRENCY);

        console.log(`\n🔄 Batch ${Math.floor(i / CONCURRENCY) + 1}: Running ${chunk.map(a => a.name).join(' + ')} in parallel...`);

        const chunkResults = await Promise.allSettled(
            chunk.map(async (a) => {
                const t0 = Date.now();
                console.log(`  ▶️  [${a.id}] ${a.name} started (${a.voters} voters)`);
                try {
                    await runSmartPipeline(a.id);
                    const duration = ((Date.now() - t0) / 1000).toFixed(1);
                    console.log(`  ✅ [${a.id}] ${a.name} DONE in ${duration}s`);
                    return { id: a.id, number: a.number, name: a.name, voters: a.voters, duration, status: 'SUCCESS' };
                } catch (err: any) {
                    const duration = ((Date.now() - t0) / 1000).toFixed(1);
                    console.error(`  ❌ [${a.id}] ${a.name} FAILED after ${duration}s: ${err.message}`);
                    return { id: a.id, number: a.number, name: a.name, voters: a.voters, duration, status: 'FAILED', error: err.message };
                }
            })
        );

        for (const r of chunkResults) {
            if (r.status === 'fulfilled') results.push(r.value);
            else results.push({ status: 'REJECTED', error: r.reason });
        }
    }

    console.log('\n================================================================');
    console.log('🏁 ALL ASSEMBLIES PROCESSED!');
    console.log('================================================================');
    console.table(results.map(r => ({
        ID: r.id,
        'AC#': r.number,
        Name: r.name,
        Voters: r.voters,
        'Time(s)': r.duration,
        Status: r.status
    })));

    const failed = results.filter(r => r.status !== 'SUCCESS');
    if (failed.length > 0) {
        console.log('\n⚠️  FAILED ASSEMBLIES:');
        failed.forEach(f => console.log(`  - [${f.id}] ${f.name}: ${f.error}`));
    } else {
        console.log('\n✅ All assemblies completed successfully!');
    }

    await (prisma as any).$disconnect();
}

main().catch(err => {
    console.error('CRITICAL MASTER RUNNER ERROR:', err);
    process.exit(1);
});
