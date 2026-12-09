const { PrismaClient } = require('@prisma/client');

async function inspectBackup(dbPath) {
    console.log('=== INSPECTING BACKUP: ' + dbPath + ' ===');
    const p = new PrismaClient({
        datasources: { db: { url: 'file:' + dbPath } }
    });
    try {
        const assemblies = await p.assembly.findMany();
        console.log('Total Assemblies: ' + assemblies.length);
        assemblies.forEach(a => console.log(' - #' + a.number + ' ' + a.name + ' (' + a.district + ', ' + a.state + ') | Cand: ' + a.candidateName + ' | Party: ' + a.party));

        const users = await p.user.findMany();
        console.log('\nTotal Users: ' + users.length);
        users.forEach(u => console.log(' - User: ' + u.name + ' | Mobile: ' + u.mobile + ' | Role: ' + u.role + ' | AsmId: ' + u.assemblyId));

        const voterCount = await p.voter.count();
        console.log('\nTotal Voters in Backup: ' + voterCount);

        const boothsCount = await p.booth.count();
        console.log('Total Booths in Backup: ' + boothsCount);
    } catch (e) {
        console.error('Error reading backup:', e.message);
    } finally {
        await p['']();
    }
}

async function main() {
    await inspectBackup('/var/backups/voteraction/dev_db_locked_20260826.db');
    process.exit(0);
}
main();
