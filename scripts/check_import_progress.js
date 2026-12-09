const { spawn } = require('child_process');

const remoteScript = `
const { Client } = require('pg');
const os = require('os');

async function run() {
  const client = new Client({ connectionString: 'postgresql://voteraction_user:VoterAction_Secure_PgPass_2026@localhost:5432/voteraction_db' });
  await client.connect();
  
  // Check ImportJob status for assembly 20 (Lucknow West)
  const jobStats = await client.query(\`
    SELECT status, count(*) as count 
    FROM "ImportJob" 
    WHERE "assemblyId" = 20 
    GROUP BY status
  \`);
  
  // Check recent failed jobs
  const failedJobs = await client.query(\`
    SELECT id, "fileName", status, "errorMessage", "updatedAt"
    FROM "ImportJob"
    WHERE "assemblyId" = 20 AND status = 'FAILED'
    ORDER BY "updatedAt" DESC
    LIMIT 5
  \`);

  // Check recent completed jobs
  const recentCompleted = await client.query(\`
    SELECT id, "fileName", status, "updatedAt"
    FROM "ImportJob"
    WHERE "assemblyId" = 20 AND status = 'COMPLETED'
    ORDER BY "updatedAt" DESC
    LIMIT 5
  \`);

  // Check Lucknow West caste counts to ensure data safety
  const kayasthaCount = await client.query(\`
    SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 20 AND caste ILIKE '%कायस्थ%'
  \`);
  const muslimCount = await client.query(\`
    SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 20 AND caste ILIKE '%मुस्लिम%'
  \`);
  const totalVoters = await client.query(\`
    SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 20
  \`);

  console.log(JSON.stringify({
    jobStats: jobStats.rows,
    failedCount: failedJobs.rows.length,
    recentFailed: failedJobs.rows,
    recentCompleted: recentCompleted.rows,
    lucknowWest: {
      totalVoters: totalVoters.rows[0].count,
      kayastha: kayasthaCount.rows[0].count,
      muslim: muslimCount.rows[0].count
    },
    loadAvg: os.loadavg(),
    freeMem: Math.round(os.freemem() / 1024 / 1024) + 'MB',
    totalMem: Math.round(os.totalmem() / 1024 / 1024) + 'MB'
  }, null, 2));

  await client.end();
}

run().catch(e => { console.error(e); process.exit(1); });
`;

const child = spawn('ssh', ['voteraction-vps', 'NODE_PATH=/var/www/voteraction/node_modules node']);
let out = '';
child.stdout.on('data', d => { out += d; });
child.stderr.on('data', d => { process.stderr.write(d); });
child.stdin.write(remoteScript);
child.stdin.end();
child.on('close', code => {
  console.log('--- VPS Status ---');
  console.log(out);
});
