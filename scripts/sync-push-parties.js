/**
 * sync-push-parties.js
 * Pushes local Party table and any new party logos from Local to VPS.
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function pushParties() {
  console.log('====================================================');
  console.log('📤 PUSHING LOCAL PARTIES TO SERVER (VPS)...');
  console.log('====================================================');

  const parties = await prisma.party.findMany({ orderBy: { id: 'asc' } });
  console.log(`✓ Found ${parties.length} parties locally.`);

  const uploadsDir = path.join(__dirname, '..', 'public', 'uploads');

  // 1. Upload any local logos to VPS
  console.log('🖼️ Uploading party logos to VPS if missing...');
  for (const p of parties) {
    if (p.logo && p.logo.startsWith('/uploads/')) {
      const filename = p.logo.replace('/uploads/', '');
      const localFile = path.join(uploadsDir, filename);
      if (fs.existsSync(localFile)) {
        try {
          execSync(`scp "${localFile}" voteraction-vps:/var/www/voteraction/public/uploads/${filename}`, { stdio: 'ignore' });
        } catch (e) {
          console.warn(`  ⚠️ Could not upload ${filename}: ${e.message}`);
        }
      }
    }
  }

  // 2. Generate SQL for UPSERT on VPS
  const sqlStatements = ['BEGIN;'];

  for (const p of parties) {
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
  }

  sqlStatements.push(`
    SELECT setval(pg_get_serial_sequence('"Party"', 'id'), COALESCE((SELECT MAX(id) + 1 FROM "Party"), 1), false);
  `);
  sqlStatements.push('COMMIT;');

  const sql = sqlStatements.join('\n');

  console.log('💾 Merging Parties into VPS PostgreSQL...');
  await new Promise((resolve, reject) => {
    const ssh = spawn('ssh', ['voteraction-vps', 'sudo -u postgres psql -d voteraction_db'], {
      stdio: ['pipe', 'inherit', 'inherit']
    });
    ssh.on('close', code => {
      if (code === 0) resolve();
      else reject(new Error('SSH psql exited with code ' + code));
    });
    ssh.stdin.write(sql);
    ssh.stdin.end();
  });

  console.log('====================================================');
  console.log('🎉 PARTIES SUCCESSFULLY PUSHED TO SERVER!');
  console.log('====================================================');
}

pushParties()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
