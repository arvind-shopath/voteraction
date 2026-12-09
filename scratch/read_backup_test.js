const { PrismaClient } = require('@prisma/client');

async function main() {
    console.log('=== INSPECTING /tmp/backup_test.db ===');
    const p = new PrismaClient({
        datasources: { db: { url: 'file:/tmp/backup_test.db' } }
    });
    try {
        const assemblies = await p.assembly.findMany();
        console.log('Assemblies in Backup (' + assemblies.length + '):');
        assemblies.forEach(a => {
            console.log(' - ID: ' + a.id + ' | #' + a.number + ' ' + a.name + ' (' + a.district + ', ' + a.state + ') | Cand: ' + a.candidateName + ' | Party: ' + a.party + ' | HistResults length: ' + (a.historicalResults ? a.historicalResults.length : 0));
        });

        const users = await p.user.findMany();
        console.log('\nUsers in Backup (' + users.length + '):');
        users.forEach(u => console.log(' - ' + u.name + ' (' + u.mobile + ') | ' + u.role + ' | AsmId: ' + u.assemblyId));

        const voterCount = await p.voter.count();
        console.log('\nTotal Voters in Backup: ' + voterCount);

        const boothsCount = await p.booth.count();
        console.log('Total Booths in Backup: ' + boothsCount);

        const form20 = await p.form20Entry ? await p.form20Entry.count().catch(() => 0) : 0;
        console.log('Form20 entries: ' + form20);
    } catch (e) {
        console.error('Error:', e);
    } finally {
        await p['']();
    }
    process.exit(0);
}
main();
