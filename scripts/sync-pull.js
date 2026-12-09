/**
 * sync-pull.js
 * Pulls live field data (worker voter updates, tickets, surveys) from VPS PostgreSQL to Local PostgreSQL.
 * Uses stdin stream to avoid shell escaping issues.
 */
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const LOCAL_PG = '"C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe" -U postgres -h localhost -p 5432 -d voteraction_db';

const remoteCode = `
const { Client } = require('pg');
const client = new Client({
  connectionString: 'postgresql://voteraction_user:VoterAction_Secure_PgPass_2026@localhost:5432/voteraction_db'
});

async function run() {
  await client.connect();
  const voters = await client.query(\`
    SELECT id, "supportStatus", "votedSentiment", "willVoteStatus", "isVoted",
           mobile, notes, "needsPickup", "pickupStatus", "updatedAt"
    FROM "Voter"
    WHERE "supportStatus" != 'Neutral'
       OR "isVoted" = true
       OR mobile IS NOT NULL
       OR notes IS NOT NULL
  \`);
  const tickets = await client.query('SELECT * FROM "SupportTicket"');
  const surveys = await client.query('SELECT * FROM "PollSurveyVote"');
  const parties = await client.query('SELECT * FROM "Party" ORDER BY id');

  process.stdout.write(JSON.stringify({
    voters: voters.rows,
    tickets: tickets.rows,
    surveys: surveys.rows,
    parties: parties.rows
  }));
  await client.end();
}
run().catch(e => { console.error(e); process.exit(1); });
`;

function fetchRemoteData() {
  return new Promise((resolve, reject) => {
    const child = spawn('ssh', ['voteraction-vps', 'NODE_PATH=/var/www/voteraction/node_modules node']);
    let stdout = '';
    let stderr = '';

    child.stdout.on('data', d => { stdout += d; });
    child.stderr.on('data', d => { stderr += d; });

    child.on('close', code => {
      if (code !== 0) return reject(new Error(`SSH failed with code ${code}: ${stderr}`));
      try {
        resolve(JSON.parse(stdout));
      } catch (err) {
        reject(new Error(`Failed to parse JSON: ${err.message}`));
      }
    });

    child.stdin.write(remoteCode);
    child.stdin.end();
  });
}

async function runPull() {
  console.log('====================================================');
  console.log('🔄 PULLING LIVE FIELD DATA FROM SERVER TO LOCAL...');
  console.log('====================================================');

  console.log('1. Connecting to VPS and fetching field updates...');
  const data = await fetchRemoteData();
  console.log(`✓ Found ${data.voters.length} updated voters, ${data.tickets.length} tickets, ${data.surveys.length} survey votes.`);

  const tempSqlFile = path.join(__dirname, 'temp_pull.sql');
  const sqlStatements = ['BEGIN;'];

  for (const v of data.voters) {
    const notesEsc = v.notes ? `'${v.notes.replace(/'/g, "''")}'` : 'NULL';
    const mobEsc = v.mobile ? `'${v.mobile.replace(/'/g, "''")}'` : 'NULL';
    sqlStatements.push(`
      UPDATE "Voter" SET
        "supportStatus" = '${v.supportStatus || 'Neutral'}',
        "votedSentiment" = ${v.votedSentiment ? `'${v.votedSentiment}'` : 'NULL'},
        "willVoteStatus" = '${v.willVoteStatus || 'unconfirmed'}',
        "isVoted" = ${v.isVoted ? 'TRUE' : 'FALSE'},
        mobile = ${mobEsc},
        notes = ${notesEsc},
        "needsPickup" = ${v.needsPickup ? 'TRUE' : 'FALSE'},
        "pickupStatus" = '${v.pickupStatus || 'pending'}',
        "updatedAt" = '${new Date(v.updatedAt).toISOString()}'
      WHERE id = ${v.id};
    `);
  }

  for (const t of data.tickets) {
    sqlStatements.push(`
      INSERT INTO "SupportTicket" (
        id, "ticketNumber", "userId", "userName", "userPhone", "userRole",
        "assemblyId", "assemblyName", "candidateName", category, subject,
        description, "mediaUrls", "deviceInfo", status, priority,
        "resolutionNotes", "resolvedAt", "isDismissed", "createdAt", "updatedAt"
      ) VALUES (
        ${t.id}, '${t.ticketNumber}', ${t.userId}, '${(t.userName || '').replace(/'/g, "''")}',
        ${t.userPhone ? `'${t.userPhone.replace(/'/g, "''")}'` : 'NULL'}, '${t.userRole || 'WORKER'}',
        ${t.assemblyId || 'NULL'}, ${t.assemblyName ? `'${t.assemblyName.replace(/'/g, "''")}'` : 'NULL'},
        ${t.candidateName ? `'${t.candidateName.replace(/'/g, "''")}'` : 'NULL'}, '${(t.category || '').replace(/'/g, "''")}',
        '${(t.subject || '').replace(/'/g, "''")}', '${(t.description || '').replace(/'/g, "''")}',
        ${t.mediaUrls ? `'${t.mediaUrls.replace(/'/g, "''")}'` : 'NULL'}, ${t.deviceInfo ? `'${t.deviceInfo.replace(/'/g, "''")}'` : 'NULL'},
        '${t.status || 'Open'}', '${t.priority || 'Normal'}',
        ${t.resolutionNotes ? `'${t.resolutionNotes.replace(/'/g, "''")}'` : 'NULL'},
        ${t.resolvedAt ? `'${new Date(t.resolvedAt).toISOString()}'` : 'NULL'},
        ${t.isDismissed ? 'TRUE' : 'FALSE'},
        '${new Date(t.createdAt).toISOString()}', '${new Date(t.updatedAt).toISOString()}'
      ) ON CONFLICT (id) DO UPDATE SET
        status = excluded.status,
        "resolutionNotes" = excluded."resolutionNotes",
        "resolvedAt" = excluded."resolvedAt",
        "isDismissed" = excluded."isDismissed",
        "updatedAt" = excluded."updatedAt";
    `);
  }

  if (data.parties && data.parties.length > 0) {
    const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');
    for (const p of data.parties) {
      const nameEsc = p.name ? `'${p.name.replace(/'/g, "''")}'` : "''";
      const colorEsc = p.color ? `'${p.color.replace(/'/g, "''")}'` : "'#1E3A8A'";
      const logoEsc = p.logo ? `'${p.logo.replace(/'/g, "''")}'` : 'NULL';
      const sortOrder = p.sortOrder !== undefined && p.sortOrder !== null ? p.sortOrder : 0;
      const stateEsc = p.state ? `'${p.state.replace(/'/g, "''")}'` : "'National'";
      const createdEsc = `'${new Date(p.createdAt || Date.now()).toISOString()}'`;

      sqlStatements.push(`
        INSERT INTO "Party" (id, name, color, logo, "sortOrder", state, "createdAt")
        VALUES (${p.id}, ${nameEsc}, ${colorEsc}, ${logoEsc}, ${sortOrder}, ${stateEsc}, ${createdEsc})
        ON CONFLICT (id) DO UPDATE SET
          name = excluded.name,
          color = excluded.color,
          logo = excluded.logo,
          "sortOrder" = excluded."sortOrder",
          state = excluded.state;
      `);

      // Download missing party logo if needed
      if (p.logo && p.logo.startsWith('/uploads/')) {
        const fn = p.logo.replace('/uploads/', '');
        const localImg = path.join(uploadsDir, fn);
        if (!fs.existsSync(localImg)) {
          try {
            execSync(`scp voteraction-vps:/var/www/voteraction/public/uploads/${fn} "${localImg}"`, { stdio: 'ignore' });
          } catch (e) {}
        }
      }
    }
  }

  sqlStatements.push('COMMIT;');
  fs.writeFileSync(tempSqlFile, sqlStatements.join('\n'));

  console.log('2. Merging updates into local PostgreSQL...');
  process.env.PGPASSWORD = 'postgres';
  execSync(`${LOCAL_PG} -f "${tempSqlFile}"`, { stdio: 'inherit' });

  fs.unlinkSync(tempSqlFile);
  console.log('====================================================');
  console.log('✅ LIVE FIELD DATA & PARTIES SUCCESSFULLY MERGED INTO LOCAL DB!');
  console.log('====================================================');
}

runPull().catch(e => {
  console.error('Pull Error:', e.message);
  process.exit(1);
});
