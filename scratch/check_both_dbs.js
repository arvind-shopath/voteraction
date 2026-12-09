const { PrismaClient } = require('@prisma/client');

async function check(dbUrl, label) {
    console.log('=== ' + label + ' (' + dbUrl + ') ===');
    const p = new PrismaClient({
        datasources: { db: { url: dbUrl } }
    });
    try {
        const assemblies = await p.assembly.findMany();
        console.log('Assemblies (' + assemblies.length + '):');
        assemblies.forEach(a => {
            console.log(' - ID: ' + a.id + ' | No: ' + a.number + ' | ' + a.name + ' (' + a.district + ', ' + a.state + ') | Cand: ' + a.candidateName);
        });
        const voters = await p.voter.count();
        console.log('Total Voters: ' + voters);
    } catch (e) {
        console.error('Error in ' + label + ':', e.message);
    } finally {
        await p['$disconnect']();
    }

}

async function main() {
    await check('file:/var/www/voteraction/prisma/dev.db.backup', 'PRISMA_DEV_DB_BACKUP');
    await check('file:/var/www/voteraction/prisma/prisma/dev.db', 'PRISMA_PRISMA_DEV_DB');
    await check('file:/var/www/voteraction/prisma/dev.db', 'PRISMA_DEV_DB');
    process.exit(0);
}


main();
