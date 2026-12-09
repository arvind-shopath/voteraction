const { spawn } = require('child_process');

const remoteScript = `
const { Client } = require('pg');
async function run() {
  const client = new Client({ connectionString: 'postgresql://voteraction_user:VoterAction_Secure_PgPass_2026@localhost:5432/voteraction_db' });
  await client.connect();
  const v18 = await client.query('SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 18');
  const c18 = await client.query('SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = 18 AND caste IS NOT NULL');
  const h18 = await client.query('SELECT count(*) as count FROM "Household" WHERE "assemblyId" = 18');
  const a18 = await client.query('SELECT code, name, number FROM "Assembly" WHERE id = 18');
  console.log(JSON.stringify({
    assembly: a18.rows[0],
    totalVoters18: v18.rows[0].count,
    casteVoters18: c18.rows[0].count,
    households18: h18.rows[0].count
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
  console.log('Sikta Result on VPS:');
  console.log(out);
});
