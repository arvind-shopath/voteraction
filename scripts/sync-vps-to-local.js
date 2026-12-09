/**
 * sync-vps-to-local.js
 * Pulls all updated Assembly caste equations and Voter classifications from VPS PostgreSQL to Local PostgreSQL.
 */
const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const localPrisma = new PrismaClient({
  datasources: {
    db: { url: 'postgresql://postgres:postgres@localhost:5432/voteraction_db?schema=public' }
  }
});

async function main() {
  console.log('====================================================');
  console.log('🔄 SYNCING VPS DATABASE TO LOCALHOST POSTGRESQL...');
  console.log('====================================================');

  // Step 1: Sync all Assembly records (including casteEquation and totalVoters)
  console.log('1. Fetching updated Assembly equations from VPS...');
  const assemOutput = execSync(`ssh voteraction-vps "node -e \\"const {PrismaClient}=require('@prisma/client');const p=new PrismaClient();p.assembly.findMany().then(r=>console.log(JSON.stringify(r))).finally(()=>p.\\\\$disconnect())\\""`, {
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

  // Step 2: Stream voter caste updates from VPS to local PostgreSQL
  console.log('2. Extracting voter caste classifications from VPS (compressed)...');
  const csvGzLocal = path.join(__dirname, 'voters_caste.csv.gz');
  const csvLocal = path.join(__dirname, 'voters_caste.csv');

  // Dump on VPS using voteraction_user and gzip
  console.log('Dumping and gzipping on VPS...');
  execSync(`ssh -o BatchMode=yes voteraction-vps "PGPASSWORD=VoterAction_Secure_PgPass_2026 psql -h localhost -U voteraction_user -d voteraction_db -c \\"COPY (SELECT id, caste, \\\\\\"casteCategory\\\\\\", \\\\\\"subCaste\\\\\\", religion, \\\\\\"updatedAt\\\\\\" FROM \\\\\\"Voter\\\\\\" WHERE caste IS NOT NULL) TO STDOUT WITH CSV HEADER;\\" | gzip -c > /tmp/voters_caste.csv.gz"`, {
    stdio: 'inherit'
  });

  console.log('Transferring compressed dump to local machine...');
  execSync(`scp -o BatchMode=yes voteraction-vps:/tmp/voters_caste.csv.gz "${csvGzLocal}"`, {
    stdio: 'inherit'
  });

  console.log('Decompressing CSV locally...');
  const zlib = require('zlib');
  const gzipData = fs.readFileSync(csvGzLocal);
  const decompressed = zlib.gunzipSync(gzipData);
  fs.writeFileSync(csvLocal, decompressed);
  console.log(`✓ Uncompressed CSV size: ${(decompressed.length / (1024 * 1024)).toFixed(2)} MB`);

  // Load into local PostgreSQL via staging table
  console.log('Applying updates to local PostgreSQL...');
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

  console.log('✅ Localhost database fully synced with VPS!');
}

main().catch(console.error).finally(() => localPrisma.$disconnect());
