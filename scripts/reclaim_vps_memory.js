const { spawn } = require('child_process');

const remoteScript = `
const { Client } = require('pg');

async function run() {
  const client = new Client({ connectionString: 'postgresql://voteraction_user:VoterAction_Secure_PgPass_2026@localhost:5432/voteraction_db' });
  await client.connect();
  
  const res = await client.query(\`
    SELECT pg_terminate_backend(pid) 
    FROM pg_stat_activity 
    WHERE state = 'idle' 
      AND pid != pg_backend_pid()
      AND datname = 'voteraction_db'
  \`);
  
  console.log('Terminated idle connections:', res.rowCount);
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
  console.log('Result:', out);
});
