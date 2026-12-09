const { spawn } = require('child_process');

const remoteScript = `
const { Client } = require('pg');
async function run() {
  const client = new Client({ connectionString: 'postgresql://voteraction_user:VoterAction_Secure_PgPass_2026@localhost:5432/voteraction_db' });
  await client.connect();
  const v14 = await client.query('SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 14');
  const c14 = await client.query('SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 14 AND caste IS NOT NULL');
  const h14 = await client.query('SELECT count(*) as count FROM "Household" WHERE "assemblyId" = 14');
  console.log(JSON.stringify({
    totalVoters14: v14.rows[0].count,
    casteVoters14: c14.rows[0].count,
    households14: h14.rows[0].count
  }));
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
  console.log('Result from VPS:');
  console.log(out);
});
