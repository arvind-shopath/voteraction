const { getWorkersInAssembly, checkCreativeTeamStatus, getAssemblyVillages } = require('./src/app/actions/worker');
const { getBoothsWithAssignment, getBoothCoverageStats } = require('./src/app/actions/booth');
const { getAssemblyInfo } = require('./src/app/actions/admin');

async function test() {
    const asmId = 14;
    console.log('Testing actions for assembly', asmId);
    
    console.time('getWorkersInAssembly');
    try { const w = await getWorkersInAssembly(asmId); console.log('Workers count:', w?.length); } catch(e) { console.error('getWorkersInAssembly err:', e); }
    console.timeEnd('getWorkersInAssembly');

    console.time('getBoothsWithAssignment');
    try { const b = await getBoothsWithAssignment(asmId); console.log('Booths count:', b?.length); } catch(e) { console.error('getBoothsWithAssignment err:', e); }
    console.timeEnd('getBoothsWithAssignment');

    console.time('getBoothCoverageStats');
    try { const c = await getBoothCoverageStats(asmId); console.log('Coverage stats:', !!c); } catch(e) { console.error('getBoothCoverageStats err:', e); }
    console.timeEnd('getBoothCoverageStats');

    console.time('getAssemblyInfo');
    try { const a = await getAssemblyInfo(asmId); console.log('Assembly info:', a?.name); } catch(e) { console.error('getAssemblyInfo err:', e); }
    console.timeEnd('getAssemblyInfo');

    console.time('checkCreativeTeamStatus');
    try { const t = await checkCreativeTeamStatus(asmId); console.log('Creative status:', t); } catch(e) { console.error('checkCreativeTeamStatus err:', e); }
    console.timeEnd('checkCreativeTeamStatus');

    console.time('getAssemblyVillages');
    try { const v = await getAssemblyVillages(asmId); console.log('Villages count:', v?.length); } catch(e) { console.error('getAssemblyVillages err:', e); }
    console.timeEnd('getAssemblyVillages');
}

test().catch(console.error);
