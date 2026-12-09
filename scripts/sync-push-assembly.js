/**
 * sync-push-assembly.js
 * Pushes a processed assembly from Local PostgreSQL to VPS PostgreSQL.
 * Uses UPSERT mode so worker field inputs on VPS are NOT overwritten.
 */
const { execSync } = require('child_process');
const readline = require('readline');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { Client } = require('pg');

function askAssemblyId() {
  return new Promise((resolve) => {
    const args = process.argv.slice(2);
    const idArg = args.find(a => a.startsWith('--id='));
    if (idArg) {
      return resolve(parseInt(idArg.split('=')[1], 10));
    }
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    rl.question('👉 किस विधानसभा को सर्वर पर पुश करना है? (Assembly ID दर्ज करें, उदा. 21 या 29): ', (ans) => {
      rl.close();
      resolve(parseInt(ans.trim(), 10));
    });
  });
}

async function runPush() {
  const assemblyId = await askAssemblyId();
  if (!assemblyId || isNaN(assemblyId)) {
    console.error('❌ अमान्य Assembly ID!');
    process.exit(1);
  }

  console.log('====================================================');
  console.log(`📤 PUSHING ASSEMBLY ID: ${assemblyId} TO VPS POSTGRESQL...`);
  console.log('====================================================');

  const client = new Client({
    connectionString: 'postgresql://postgres:postgres@localhost:5432/voteraction_db?schema=public'
  });

  await client.connect();
  const asm = await client.query('SELECT * FROM "Assembly" WHERE id = $1', [assemblyId]);
  if (asm.rows.length === 0) {
    console.error(`❌ विधानसभा ID ${assemblyId} लोकल डेटाबेस में नहीं मिली!`);
    await client.end();
    process.exit(1);
  }

  const asmName = asm.rows[0].nameHindi || asm.rows[0].name;
  console.log(`विधानसभा: ${asmName} (AC No: ${asm.rows[0].number})`);

  const booths = await client.query('SELECT * FROM "Booth" WHERE "assemblyId" = $1', [assemblyId]);
  const households = await client.query('SELECT * FROM "Household" WHERE "assemblyId" = $1', [assemblyId]);
  const voterCountRes = await client.query('SELECT count(*) as count FROM "Voter" WHERE "assemblyId" = $1', [assemblyId]);
  const totalVoters = parseInt(voterCountRes.rows[0].count, 10);

  console.log(`लोकल रिकॉर्ड्स: बूथ = ${booths.rows.length}, मकान = ${households.rows.length}, मतदाता = ${totalVoters}`);

  const dumpFile = path.join(__dirname, `assembly_${assemblyId}_push.sql`);
  const gzFile = `${dumpFile}.gz`;
  const stream = fs.createWriteStream(dumpFile, { encoding: 'utf8' });

  stream.write("SET client_encoding = 'UTF8';\nSET standard_conforming_strings = on;\nBEGIN;\n");

  // 1. Assembly UPSERT
  for (const a of asm.rows) {
    const nH = a.nameHindi ? `'${a.nameHindi.replace(/'/g, "''")}'` : 'NULL';
    const nE = a.nameEnglish ? `'${a.nameEnglish.replace(/'/g, "''")}'` : 'NULL';
    const dH = a.districtHindi ? `'${a.districtHindi.replace(/'/g, "''")}'` : 'NULL';
    const dE = a.districtEnglish ? `'${a.districtEnglish.replace(/'/g, "''")}'` : 'NULL';
    const cN = a.candidateName ? `'${a.candidateName.replace(/'/g, "''")}'` : 'NULL';
    const iC = a.importantCastes ? `'${a.importantCastes.replace(/'/g, "''")}'` : 'NULL';
    const cE = a.casteEquation ? `'${a.casteEquation.replace(/'/g, "''")}'` : 'NULL';
    const cd = a.code ? `'${a.code}'` : 'NULL';

    stream.write(`
      INSERT INTO "Assembly" (id, code, number, name, "nameHindi", "nameEnglish", district, "districtHindi", "districtEnglish", "totalVoters", "totalBooths", "candidateName", party, "themeColor", "importantCastes", "casteEquation", "createdAt", "updatedAt")
      VALUES (${a.id}, ${cd}, ${a.number}, '${(a.name||'').replace(/'/g, "''")}', ${nH}, ${nE}, '${(a.district||'').replace(/'/g, "''")}', ${dH}, ${dE}, ${a.totalVoters||0}, ${a.totalBooths||0}, ${cN}, '${a.party||'Independent'}', '${a.themeColor||'#1E3A8A'}', ${iC}, ${cE}, '${new Date(a.createdAt).toISOString()}', '${new Date(a.updatedAt).toISOString()}')
      ON CONFLICT (id) DO UPDATE SET
        code = excluded.code,
        "nameHindi" = excluded."nameHindi",
        "nameEnglish" = excluded."nameEnglish",
        "districtHindi" = excluded."districtHindi",
        "districtEnglish" = excluded."districtEnglish",
        "totalVoters" = excluded."totalVoters",
        "totalBooths" = excluded."totalBooths",
        "candidateName" = excluded."candidateName",
        "importantCastes" = excluded."importantCastes",
        "casteEquation" = excluded."casteEquation",
        "updatedAt" = excluded."updatedAt";\n`);
  }

  // 2. Booths UPSERT
  for (const b of booths.rows) {
    const n = b.name ? `'${b.name.replace(/'/g, "''")}'` : 'NULL';
    const nHi = b.nameHi ? `'${b.nameHi.replace(/'/g, "''")}'` : 'NULL';
    const nEn = b.nameEn ? `'${b.nameEn.replace(/'/g, "''")}'` : 'NULL';
    const ar = b.area ? `'${b.area.replace(/'/g, "''")}'` : 'NULL';

    stream.write(`
      INSERT INTO "Booth" (id, number, name, "nameHi", "nameEn", area, "totalVoters", "assemblyId", "createdAt", "updatedAt")
      VALUES (${b.id}, ${b.number}, ${n}, ${nHi}, ${nEn}, ${ar}, ${b.totalVoters||0}, ${b.assemblyId}, '${new Date(b.createdAt).toISOString()}', '${new Date(b.updatedAt).toISOString()}')
      ON CONFLICT (id) DO UPDATE SET
        number = excluded.number,
        name = excluded.name,
        "nameHi" = excluded."nameHi",
        "nameEn" = excluded."nameEn",
        area = excluded.area,
        "totalVoters" = excluded."totalVoters";\n`);
  }

  // 3. Households: Delete old assembly households first to eliminate duplicates, then batch insert fresh ones
  stream.write(`\nDELETE FROM "Household" WHERE "assemblyId" = ${assemblyId};\n`);
  const H_BATCH = 500;
  for (let i = 0; i < households.rows.length; i += H_BATCH) {
    const slice = households.rows.slice(i, i + H_BATCH);
    const valueLines = slice.map(h => {
      const v = h.village ? `'${h.village.replace(/'/g, "''")}'` : 'NULL';
      const vE = h.villageEn ? `'${h.villageEn.replace(/'/g, "''")}'` : 'NULL';
      const vH = h.villageHi ? `'${h.villageHi.replace(/'/g, "''")}'` : 'NULL';
      const hN = h.houseNumber ? `'${h.houseNumber.replace(/'/g, "''")}'` : 'NULL';
      const fA = h.fullAddress ? `'${h.fullAddress.replace(/'/g, "''")}'` : 'NULL';
      const teh = h.tehsil ? `'${h.tehsil.replace(/'/g, "''")}'` : 'NULL';
      const dist = h.district ? `'${h.district.replace(/'/g, "''")}'` : 'NULL';
      return `(${h.id}, '${(h.householdCode||'').replace(/'/g, "''")}', ${h.assemblyId}, ${h.boothNumber}, ${v}, ${vE}, ${vH}, ${hN}, ${fA}, ${teh}, ${dist}, '${h.state||'Uttar Pradesh'}', ${h.pincode ? `'${h.pincode}'` : 'NULL'}, ${h.latitude||'NULL'}, ${h.longitude||'NULL'}, '${h.locationStatus||'Unmapped'}', '${new Date(h.createdAt).toISOString()}', '${new Date(h.updatedAt).toISOString()}')`;
    });
    stream.write(`INSERT INTO "Household" (id, "householdCode", "assemblyId", "boothNumber", village, "villageEn", "villageHi", "houseNumber", "fullAddress", tehsil, district, state, pincode, latitude, longitude, "locationStatus", "createdAt", "updatedAt") VALUES\n${valueLines.join(',\n')};\n`);
  }

  // 4. Voters booth-by-booth using index idx_voter_asm_booth
  console.log('मतदाताओं का SQL तैयार हो रहा है (बूथ-बाई-बूथ)...');
  const V_BATCH = 500;
  let exported = 0;

  for (let b = 0; b < booths.rows.length; b++) {
    const boothNum = booths.rows[b].number;
    const vRes = await client.query(
      'SELECT * FROM "Voter" WHERE "assemblyId" = $1 AND "boothNumber" = $2 ORDER BY id ASC',
      [assemblyId, boothNum]
    );
    if (vRes.rows.length === 0) continue;
    exported += vRes.rows.length;

    for (let i = 0; i < vRes.rows.length; i += V_BATCH) {
      const slice = vRes.rows.slice(i, i + V_BATCH);
      const valueLines = slice.map(v => {
        const nm = (v.name||'').replace(/'/g, "''");
        const nmEn = v.nameEn ? `'${v.nameEn.replace(/'/g, "''")}'` : 'NULL';
        const nmHi = v.nameHi ? `'${v.nameHi.replace(/'/g, "''")}'` : 'NULL';
        const rN = v.relativeName ? `'${v.relativeName.replace(/'/g, "''")}'` : 'NULL';
        const rNEn = v.relativeNameEn ? `'${v.relativeNameEn.replace(/'/g, "''")}'` : 'NULL';
        const rNHi = v.relativeNameHi ? `'${v.relativeNameHi.replace(/'/g, "''")}'` : 'NULL';
        const hN = v.houseNumber ? `'${v.houseNumber.replace(/'/g, "''")}'` : 'NULL';
        const hNR = v.houseNoRaw ? `'${v.houseNoRaw.replace(/'/g, "''")}'` : 'NULL';
        const hNC = v.houseNoClean ? `'${v.houseNoClean.replace(/'/g, "''")}'` : 'NULL';
        const fAE = v.fullAddressEn ? `'${v.fullAddressEn.replace(/'/g, "''")}'` : 'NULL';
        const fAH = v.fullAddressHi ? `'${v.fullAddressHi.replace(/'/g, "''")}'` : 'NULL';
        const epic = v.epic ? `'${v.epic.replace(/'/g, "''")}'` : 'NULL';
        const vil = v.village ? `'${v.village.replace(/'/g, "''")}'` : 'NULL';
        const vilEn = v.villageEn ? `'${v.villageEn.replace(/'/g, "''")}'` : 'NULL';
        const vilHi = v.villageHi ? `'${v.villageHi.replace(/'/g, "''")}'` : 'NULL';
        const cst = v.caste ? `'${v.caste.replace(/'/g, "''")}'` : 'NULL';
        const subC = v.subCaste ? `'${v.subCaste.replace(/'/g, "''")}'` : 'NULL';
        const srn = v.surname ? `'${v.surname.replace(/'/g, "''")}'` : 'NULL';
        const rel = v.religion ? `'${v.religion.replace(/'/g, "''")}'` : 'NULL';
        const famId = v.familyId ? `'${v.familyId.replace(/'/g, "''")}'` : 'NULL';
        const cat = v.casteCategory ? `'${v.casteCategory.replace(/'/g, "''")}'` : 'NULL';
        const relT = v.relationType ? `'${v.relationType.replace(/'/g, "''")}'` : 'NULL';
        const gnd = v.gender ? `'${v.gender.replace(/'/g, "''")}'` : 'NULL';

        return `(${v.id}, '${nm}', ${nmEn}, ${nmHi}, ${v.age||'NULL'}, ${gnd}, ${rN}, ${rNEn}, ${rNHi}, ${relT}, ${hN}, ${hNR}, ${hNC}, ${fAE}, ${fAH}, ${v.serialNo||'NULL'}, ${v.familySize||1}, ${epic}, ${v.boothNumber||'NULL'}, ${vil}, ${vilEn}, ${vilHi}, ${cst}, ${subC}, ${srn}, ${cat}, ${rel}, ${famId}, ${v.isHead ? 'TRUE' : 'FALSE'}, ${v.assemblyId}, ${v.householdId||'NULL'}, '${new Date(v.createdAt).toISOString()}', '${new Date(v.updatedAt).toISOString()}')`;
      });

      stream.write(`
        INSERT INTO "Voter" (id, name, "nameEn", "nameHi", age, gender, "relativeName", "relativeNameEn", "relativeNameHi", "relationType", "houseNumber", "houseNoRaw", "houseNoClean", "fullAddressEn", "fullAddressHi", "serialNo", "familySize", epic, "boothNumber", village, "villageEn", "villageHi", caste, "subCaste", surname, "casteCategory", religion, "familyId", "isHead", "assemblyId", "householdId", "createdAt", "updatedAt")
        VALUES
        ${valueLines.join(',\n')}
        ON CONFLICT (id) DO UPDATE SET
          name = excluded.name,
          "nameEn" = excluded."nameEn",
          "nameHi" = excluded."nameHi",
          age = excluded.age,
          gender = excluded.gender,
          "relativeName" = excluded."relativeName",
          "relativeNameEn" = excluded."relativeNameEn",
          "relativeNameHi" = excluded."relativeNameHi",
          "relationType" = excluded."relationType",
          "houseNumber" = excluded."houseNumber",
          "houseNoRaw" = excluded."houseNoRaw",
          "houseNoClean" = excluded."houseNoClean",
          "fullAddressEn" = excluded."fullAddressEn",
          "fullAddressHi" = excluded."fullAddressHi",
          "serialNo" = excluded."serialNo",
          epic = excluded.epic,
          "boothNumber" = excluded."boothNumber",
          village = excluded.village,
          "villageEn" = excluded."villageEn",
          "villageHi" = excluded."villageHi",
          caste = excluded.caste,
          "subCaste" = excluded."subCaste",
          surname = excluded.surname,
          "casteCategory" = excluded."casteCategory",
          religion = excluded.religion,
          "familyId" = excluded."familyId",
          "isHead" = excluded."isHead",
          "familySize" = excluded."familySize",
          "householdId" = excluded."householdId",
          "updatedAt" = excluded."updatedAt";\n`);
    }

    if ((b + 1) % 50 === 0 || b === booths.rows.length - 1) {
      console.log(`  बूथ ${b + 1} / ${booths.rows.length} तैयार... (मतदाता: ${exported} / ${totalVoters})`);
    }
  }

  // Any remaining voters without boothNumber
  const unassignedRes = await client.query('SELECT * FROM "Voter" WHERE "assemblyId" = $1 AND "boothNumber" IS NULL', [assemblyId]);
  if (unassignedRes.rows.length > 0) {
    console.log(`  बिना बूथ वाले मतदाता: ${unassignedRes.rows.length}`);
    for (let i = 0; i < unassignedRes.rows.length; i += V_BATCH) {
      const slice = unassignedRes.rows.slice(i, i + V_BATCH);
      const valueLines = slice.map(v => {
        const nm = (v.name||'').replace(/'/g, "''");
        const nmEn = v.nameEn ? `'${v.nameEn.replace(/'/g, "''")}'` : 'NULL';
        const nmHi = v.nameHi ? `'${v.nameHi.replace(/'/g, "''")}'` : 'NULL';
        const rN = v.relativeName ? `'${v.relativeName.replace(/'/g, "''")}'` : 'NULL';
        const rNEn = v.relativeNameEn ? `'${v.relativeNameEn.replace(/'/g, "''")}'` : 'NULL';
        const rNHi = v.relativeNameHi ? `'${v.relativeNameHi.replace(/'/g, "''")}'` : 'NULL';
        const hN = v.houseNumber ? `'${v.houseNumber.replace(/'/g, "''")}'` : 'NULL';
        const hNR = v.houseNoRaw ? `'${v.houseNoRaw.replace(/'/g, "''")}'` : 'NULL';
        const hNC = v.houseNoClean ? `'${v.houseNoClean.replace(/'/g, "''")}'` : 'NULL';
        const fAE = v.fullAddressEn ? `'${v.fullAddressEn.replace(/'/g, "''")}'` : 'NULL';
        const fAH = v.fullAddressHi ? `'${v.fullAddressHi.replace(/'/g, "''")}'` : 'NULL';
        const epic = v.epic ? `'${v.epic.replace(/'/g, "''")}'` : 'NULL';
        const vil = v.village ? `'${v.village.replace(/'/g, "''")}'` : 'NULL';
        const vilEn = v.villageEn ? `'${v.villageEn.replace(/'/g, "''")}'` : 'NULL';
        const vilHi = v.villageHi ? `'${v.villageHi.replace(/'/g, "''")}'` : 'NULL';
        const cst = v.caste ? `'${v.caste.replace(/'/g, "''")}'` : 'NULL';
        const subC = v.subCaste ? `'${v.subCaste.replace(/'/g, "''")}'` : 'NULL';
        const srn = v.surname ? `'${v.surname.replace(/'/g, "''")}'` : 'NULL';
        const rel = v.religion ? `'${v.religion.replace(/'/g, "''")}'` : 'NULL';
        const famId = v.familyId ? `'${v.familyId.replace(/'/g, "''")}'` : 'NULL';
        const cat = v.casteCategory ? `'${v.casteCategory.replace(/'/g, "''")}'` : 'NULL';
        const relT = v.relationType ? `'${v.relationType.replace(/'/g, "''")}'` : 'NULL';
        const gnd = v.gender ? `'${v.gender.replace(/'/g, "''")}'` : 'NULL';

        return `(${v.id}, '${nm}', ${nmEn}, ${nmHi}, ${v.age||'NULL'}, ${gnd}, ${rN}, ${rNEn}, ${rNHi}, ${relT}, ${hN}, ${hNR}, ${hNC}, ${fAE}, ${fAH}, ${v.serialNo||'NULL'}, ${v.familySize||1}, ${epic}, ${v.boothNumber||'NULL'}, ${vil}, ${vilEn}, ${vilHi}, ${cst}, ${subC}, ${srn}, ${cat}, ${rel}, ${famId}, ${v.isHead ? 'TRUE' : 'FALSE'}, ${v.assemblyId}, ${v.householdId||'NULL'}, '${new Date(v.createdAt).toISOString()}', '${new Date(v.updatedAt).toISOString()}')`;
      });
      stream.write(`
        INSERT INTO "Voter" (id, name, "nameEn", "nameHi", age, gender, "relativeName", "relativeNameEn", "relativeNameHi", "relationType", "houseNumber", "houseNoRaw", "houseNoClean", "fullAddressEn", "fullAddressHi", "serialNo", "familySize", epic, "boothNumber", village, "villageEn", "villageHi", caste, "subCaste", surname, "casteCategory", religion, "familyId", "isHead", "assemblyId", "householdId", "createdAt", "updatedAt")
        VALUES
        ${valueLines.join(',\n')}
        ON CONFLICT (id) DO UPDATE SET
          name = excluded.name,
          "nameEn" = excluded."nameEn",
          "nameHi" = excluded."nameHi",
          age = excluded.age,
          gender = excluded.gender,
          "relativeName" = excluded."relativeName",
          "relativeNameEn" = excluded."relativeNameEn",
          "relativeNameHi" = excluded."relativeNameHi",
          "relationType" = excluded."relationType",
          "houseNumber" = excluded."houseNumber",
          "houseNoRaw" = excluded."houseNoRaw",
          "houseNoClean" = excluded."houseNoClean",
          "fullAddressEn" = excluded."fullAddressEn",
          "fullAddressHi" = excluded."fullAddressHi",
          "serialNo" = excluded."serialNo",
          epic = excluded.epic,
          "boothNumber" = excluded."boothNumber",
          village = excluded.village,
          "villageEn" = excluded."villageEn",
          "villageHi" = excluded."villageHi",
          caste = excluded.caste,
          "subCaste" = excluded."subCaste",
          surname = excluded.surname,
          "casteCategory" = excluded."casteCategory",
          religion = excluded.religion,
          "familyId" = excluded."familyId",
          "isHead" = excluded."isHead",
          "familySize" = excluded."familySize",
          "householdId" = excluded."householdId",
          "updatedAt" = excluded."updatedAt";\n`);
    }
  }

  stream.write(`\nSELECT setval(pg_get_serial_sequence('"Household"', 'id'), coalesce(max(id), 1)) FROM "Household";\n`);
  stream.write('COMMIT;\n');
  await new Promise(r => stream.end(r));
  await client.end();
  console.log('\n✓ SQL फाइल तैयार हुई। gzip से कम्प्रेस किया जा रहा है...');

  // Compress using native Node.js zlib
  await new Promise((res, rej) => {
    const gzip = zlib.createGzip({ level: 6 });
    const inp = fs.createReadStream(dumpFile);
    const out = fs.createWriteStream(gzFile);
    inp.pipe(gzip).pipe(out).on('finish', res).on('error', rej);
  });
  fs.unlinkSync(dumpFile);

  console.log('सर्वर पर ट्रांसफर हो रहा है...');
  execSync(`scp "${gzFile}" voteraction-vps:/tmp/assembly_${assemblyId}_push.sql.gz`, { stdio: 'inherit' });
  fs.unlinkSync(gzFile);

  // 6. Apply on VPS
  console.log('सर्वर PostgreSQL में मर्ज किया जा रहा है...');
  execSync(`ssh voteraction-vps "gunzip -f /tmp/assembly_${assemblyId}_push.sql.gz && sudo -u postgres psql -q -d voteraction_db -f /tmp/assembly_${assemblyId}_push.sql && rm -f /tmp/assembly_${assemblyId}_push.sql"`, { stdio: 'inherit' });

  console.log('====================================================');
  console.log(`🎉 विधानसभा ${asmName} (${assemblyId}) सर्वर पर सफलतापूर्वक सिंक हो गई!`);
  console.log('====================================================');
}

runPush().catch(e => {
  console.error('Push Error:', e.message);
  process.exit(1);
});
