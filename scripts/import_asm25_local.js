const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('--- 1. Decompressing CSVs ---');
  ['booths_25', 'jobs_25', 'households_25', 'voters_25'].forEach(f => {
    const gz = path.resolve('scratch', `${f}.csv.gz`);
    const csv = path.resolve('scratch', `${f}.csv`);
    const buf = zlib.gunzipSync(fs.readFileSync(gz));
    fs.writeFileSync(csv, buf);
    console.log(`Decompressed ${f}.csv: ${(buf.length / (1024 * 1024)).toFixed(2)} MB`);
  });

  console.log('--- 2. Updating Assembly 25 ---');
  await prisma.assembly.update({
    where: { id: 25 },
    data: {
      totalVoters: 309630,
      totalBooths: 444,
    }
  });

  console.log('--- 3. Cleaning old records for Assembly 25 ---');
  await prisma.voter.deleteMany({ where: { assemblyId: 25 } });
  await prisma.household.deleteMany({ where: { assemblyId: 25 } });
  await prisma.importJob.deleteMany({ where: { assemblyId: 25 } });
  await prisma.booth.deleteMany({ where: { assemblyId: 25 } });

  console.log('--- 4. Importing data into local PostgreSQL using psql \\copy ---');
  const psqlBin = '"C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe"';
  const boothsCsv = path.resolve('scratch', 'booths_25.csv').replace(/\\/g, '/');
  const jobsCsv = path.resolve('scratch', 'jobs_25.csv').replace(/\\/g, '/');
  const householdsCsv = path.resolve('scratch', 'households_25.csv').replace(/\\/g, '/');
  const votersCsv = path.resolve('scratch', 'voters_25.csv').replace(/\\/g, '/');

  const sql = `
\\copy "Booth" FROM '${boothsCsv}' WITH (FORMAT csv, HEADER true);
\\copy "ImportJob" FROM '${jobsCsv}' WITH (FORMAT csv, HEADER true);
\\copy "Household" FROM '${householdsCsv}' WITH (FORMAT csv, HEADER true);
\\copy "Voter" FROM '${votersCsv}' WITH (FORMAT csv, HEADER true);
`;

  const sqlFile = path.resolve('scratch', 'import_asm25.sql');
  fs.writeFileSync(sqlFile, sql);

  console.log('Executing \\copy in local database...');
  execSync(`${psqlBin} -U postgres -h localhost -p 5432 -d voteraction_db -f "${sqlFile}"`, {
    env: { ...process.env, PGPASSWORD: 'postgres' },
    stdio: 'inherit'
  });

  console.log('--- 5. Verifying local records ---');
  const [bCount, jCount, hCount, vCount] = await Promise.all([
    prisma.booth.count({ where: { assemblyId: 25 } }),
    prisma.importJob.count({ where: { assemblyId: 25 } }),
    prisma.household.count({ where: { assemblyId: 25 } }),
    prisma.voter.count({ where: { assemblyId: 25 } }),
  ]);
  console.log(`Local Assembly 25 verified:
- Booths: ${bCount}
- Jobs: ${jCount}
- Households: ${hCount}
- Voters: ${vCount}`);

  ['booths_25', 'jobs_25', 'households_25', 'voters_25'].forEach(f => {
    try { fs.unlinkSync(path.resolve('scratch', `${f}.csv`)); } catch {}
  });
  try { fs.unlinkSync(sqlFile); } catch {}
  console.log('=== SYNC TO LOCALHOST COMPLETE! ===');
}

main().catch(console.error).finally(() => prisma.$disconnect());
