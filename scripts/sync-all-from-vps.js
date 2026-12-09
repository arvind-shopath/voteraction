/**
 * sync-all-from-vps.js
 * Pulls BOTH Code (src, public, components, actions, apis) and Database (Assembly equations, Voter castes)
 * from VPS to Localhost, runs Prisma generate, and prepares localhost.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { PrismaClient } = require('@prisma/client');

const localPrisma = new PrismaClient({
  datasources: {
    db: { url: 'postgresql://postgres:postgres@localhost:5432/voteraction_db?schema=public' }
  }
});

const rootDir = path.resolve(__dirname, '..');

async function main() {
  console.log('====================================================');
  console.log('🔄 STARTING COMPLETE VPS TO LOCALHOST SYNC');
  console.log('   (Syncing Code + UI Components + Database)');
  console.log('====================================================\n');

  // ============================================================
  // PART 1: SYNC CODE & COMPONENTS FROM VPS
  // ============================================================
  console.log('📦 PART 1: Syncing updated Code and Assets from VPS...');
  const tarArchiveRemote = '/tmp/vps_code_sync.tar.gz';
  const tarArchiveLocal = path.join(rootDir, 'vps_code_sync.tar.gz');

  // Package src, public (excluding uploads/apps), prisma/schema.prisma, scripts on VPS
  console.log('1.1 Packaging code on VPS (excluding uploads/cache)...');
  execSync(`ssh -o BatchMode=yes voteraction-vps "cd /var/www/voteraction && tar --exclude='public/uploads' --exclude='public/apps' --exclude='node_modules' --exclude='.next' --exclude='.git' --exclude='*.csv' --exclude='*.csv.gz' --exclude='*.log' -czf ${tarArchiveRemote} src public scripts prisma/schema.prisma package.json"`, {
    stdio: 'inherit'
  });

  console.log('1.2 Downloading code package from VPS...');
  execSync(`scp -o BatchMode=yes voteraction-vps:${tarArchiveRemote} "${tarArchiveLocal}"`, {
    stdio: 'inherit'
  });

  console.log('1.3 Extracting updated code to local workspace...');
  execSync(`tar -xzf "${tarArchiveLocal}"`, {
    cwd: rootDir,
    stdio: 'inherit'
  });

  try {
    fs.unlinkSync(tarArchiveLocal);
    execSync(`ssh -o BatchMode=yes voteraction-vps "rm -f ${tarArchiveRemote}"`);
  } catch {}
  console.log('✅ Code and assets successfully synced to local workspace!\n');

  // ============================================================
  // PART 2: SYNC DATABASE (ASSEMBLIES & VOTERS)
  // ============================================================
  console.log('🗄️ PART 2: Syncing Database Equations and Classifications...');

  // 2.1 Sync Assemblies
  console.log('2.1 Fetching updated Assembly equations from VPS...');
  const assemOutput = execSync(`ssh -o BatchMode=yes voteraction-vps "cd /var/www/voteraction && node export_assemblies_vps.js"`, {
    maxBuffer: 20 * 1024 * 1024
  }).toString();

  const remoteAssemblies = JSON.parse(assemOutput.trim());
  console.log(`✓ Fetched ${remoteAssemblies.length} assemblies from VPS.`);

  for (const a of remoteAssemblies) {
    await localPrisma.assembly.upsert({
      where: { id: a.id },
      create: {
        id: a.id,
        number: a.number,
        name: a.name,
        nameEn: a.nameEn,
        state: a.state,
        district: a.district,
        totalBooths: a.totalBooths,
        totalVoters: a.totalVoters,
        casteEquation: a.casteEquation,
        party: a.party,
        candidateName: a.candidateName,
        enabledFeatures: a.enabledFeatures
      },
      update: {
        number: a.number,
        name: a.name,
        totalBooths: a.totalBooths,
        totalVoters: a.totalVoters,
        casteEquation: a.casteEquation,
        party: a.party,
        candidateName: a.candidateName,
        enabledFeatures: a.enabledFeatures
      }
    });
  }
  console.log('✅ Local Assembly table updated with latest equations!');

  // 2.2 Sync Voters Caste Classifications (Compressed Stream)
  console.log('\n2.2 Extracting and compressing voter classifications on VPS...');
  const csvGzLocal = path.join(__dirname, 'voters_caste.csv.gz');
  const csvLocal = path.join(__dirname, 'voters_caste.csv');

  execSync(`ssh -o BatchMode=yes voteraction-vps "cd /var/www/voteraction && node dump_voters_caste_vps.js"`, {
    stdio: 'inherit'
  });

  console.log('Downloading compressed voter caste dump (19 MB)...');
  execSync(`scp -o BatchMode=yes voteraction-vps:/tmp/voters_caste.csv.gz "${csvGzLocal}"`, {
    stdio: 'inherit'
  });

  console.log('Decompressing voter data locally...');
  const gzipData = fs.readFileSync(csvGzLocal);
  const decompressed = zlib.gunzipSync(gzipData);
  fs.writeFileSync(csvLocal, decompressed);
  console.log(`✓ Uncompressed CSV size: ${(decompressed.length / (1024 * 1024)).toFixed(2)} MB`);

  console.log('Applying caste updates to local PostgreSQL (voteraction_db)...');
  const psqlBin = '"C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe"';

  const sqlCommands = `
    CREATE TEMP TABLE voter_caste_stage (
      id INT,
      caste TEXT,
      "casteCategory" TEXT,
      "subCaste" TEXT,
      religion TEXT,
      "updatedAt" TIMESTAMP
    );

    \\copy voter_caste_stage FROM '${csvLocal.replace(/\\/g, '/')}' WITH CSV HEADER;

    CREATE INDEX idx_voter_caste_stage_id ON voter_caste_stage(id);

    UPDATE "Voter" v
    SET 
      caste = s.caste,
      "casteCategory" = s."casteCategory",
      "subCaste" = s."subCaste",
      religion = s.religion,
      "updatedAt" = s."updatedAt"
    FROM voter_caste_stage s
    WHERE v.id = s.id
      AND (v.caste IS DISTINCT FROM s.caste OR v."casteCategory" IS DISTINCT FROM s."casteCategory");
  `;

  const applySqlFile = path.join(__dirname, 'apply_sync.sql');
  fs.writeFileSync(applySqlFile, sqlCommands);
  execSync(`${psqlBin} -U postgres -h localhost -p 5432 -d voteraction_db -f "${applySqlFile}"`, {
    env: { ...process.env, PGPASSWORD: 'postgres' },
    stdio: 'inherit'
  });

  // Clean up temp files
  try {
    fs.unlinkSync(csvGzLocal);
    fs.unlinkSync(csvLocal);
    fs.unlinkSync(applySqlFile);
  } catch {}

  // ============================================================
  // PART 3: PRISMA GENERATE
  // ============================================================
  console.log('\n🔧 PART 3: Regenerating Prisma Client locally...');
  execSync('npx prisma generate', { cwd: rootDir, stdio: 'inherit' });

  console.log('\n====================================================');
  console.log('🎉 FULL SYNC COMPLETE! LOCALHOST IS 100% UP TO DATE!');
  console.log('====================================================\n');
}

main().catch(console.error).finally(() => localPrisma.$disconnect());
