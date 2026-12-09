const { spawn } = require('child_process');

const remoteScript = `
const { Client } = require('pg');

async function run() {
  const client = new Client({ connectionString: 'postgresql://voteraction_user:VoterAction_Secure_PgPass_2026@localhost:5432/voteraction_db' });
  await client.connect();
  
  console.log('--- RESTORING LUCKNOW WEST (ASSEMBLY 20) CASTE FROM /tmp/voters_caste.csv.gz ---');
  
  console.log('1. Creating unlogged temporary table...');
  await client.query(\`
    DROP TABLE IF EXISTS tmp_caste_restore;
    CREATE UNLOGGED TABLE tmp_caste_restore (
      id INT PRIMARY KEY,
      caste TEXT,
      "casteCategory" TEXT,
      "subCaste" TEXT,
      religion TEXT,
      "updatedAt" TEXT
    );
  \`);

  console.log('2. Loading pristine dump into tmp table...');
  await client.query(\`
    COPY tmp_caste_restore (id, caste, "casteCategory", "subCaste", religion, "updatedAt")
    FROM PROGRAM 'zcat /tmp/voters_caste.csv.gz'
    WITH CSV HEADER;
  \`);
  
  const countRes = await client.query('SELECT count(*) FROM tmp_caste_restore');
  console.log(\`Loaded \${countRes.rows[0].count} backup rows into temporary table.\`);

  console.log('3. Updating Lucknow West (Assembly 20) caste data...');
  const updateRes = await client.query(\`
    UPDATE "Voter" v
    SET 
      caste = t.caste,
      "subCaste" = t."subCaste",
      "casteCategory" = t."casteCategory",
      religion = t.religion
    FROM tmp_caste_restore t
    WHERE v.id = t.id AND v."assemblyId" = 20;
  \`);
  console.log(\`Updated \${updateRes.rowCount} voters in Lucknow West.\`);

  console.log('4. Cleaning up temporary table...');
  await client.query('DROP TABLE IF EXISTS tmp_caste_restore;');

  console.log('5. Verifying restored caste counts in Lucknow West:');
  const kayastha = await client.query(\`SELECT count(*) FROM "Voter" WHERE "assemblyId" = 20 AND caste ILIKE '%कायस्थ%'\`);
  const muslim = await client.query(\`SELECT count(*) FROM "Voter" WHERE "assemblyId" = 20 AND caste ILIKE '%मुस्लिम%'\`);
  const total = await client.query(\`SELECT count(*) FROM "Voter" WHERE "assemblyId" = 20\`);

  console.log({
    totalVoters: total.rows[0].count,
    kayastha: kayastha.rows[0].count,
    muslim: muslim.rows[0].count
  });

  await client.end();
}

run().catch(e => { console.error(e); process.exit(1); });
`;

const child = spawn('ssh', ['voteraction-vps', 'NODE_PATH=/var/www/voteraction/node_modules node']);
let out = '';
child.stdout.on('data', d => { 
  process.stdout.write(d);
  out += d; 
});
child.stderr.on('data', d => { process.stderr.write(d); });
child.stdin.write(remoteScript);
child.stdin.end();
child.on('close', code => {
  console.log('Script finished with exit code:', code);
});
