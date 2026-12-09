/**
 * Import Mohan (assemblyId=31) data from VPS-dumped CSVs into local PostgreSQL.
 * Uses streaming line-by-line reads to avoid OOM on large files.
 * 
 * Run: node --max-old-space-size=512 scripts/import_mohan_local.js
 */

const { Client } = require('pg');
const path = require('path');
const fs = require('fs');
const readline = require('readline');

const DUMP_DIR = path.join(__dirname, 'mohan_dump');

const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'voteraction_db',
    user: 'postgres',
    password: 'postgres',
});

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
            if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
            else inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
            result.push(current === '' ? null : current);
            current = '';
        } else {
            current += ch;
        }
    }
    result.push(current === '' ? null : current);
    return result;
}

function toInt(v) { if (v === null || v === '' || v === 'null') return null; const n = parseInt(v, 10); return isNaN(n) ? null : n; }
function toFloat(v) { if (v === null || v === '' || v === 'null') return null; const n = parseFloat(v); return isNaN(n) ? null : n; }
function toBool(v) { if (v === null || v === '' || v === 'null') return null; return v === 'true' || v === 't' || v === '1'; }
function toDate(v) { if (!v || v === 'null' || v === '') return null; try { return new Date(v); } catch { return null; } }

// Get local table columns
async function getLocalCols(table) {
    const res = await client.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name=$1 AND table_schema='public'
        ORDER BY ordinal_position
    `, [table]);
    return new Set(res.rows.map(r => r.column_name));
}

// Stream CSV and insert in batches — avoids loading full file into memory
async function streamInsert(table, csvFile, typeFns = {}, batchSize = 300) {
    const localCols = await getLocalCols(table);

    // Read only the first line to get headers
    const firstLine = await new Promise((resolve) => {
        const rl = readline.createInterface({ input: fs.createReadStream(csvFile), crlfDelay: Infinity });
        rl.once('line', (line) => { rl.close(); resolve(line); });
    });

    const allCSVCols = parseCSVLine(firstLine);
    const useCols = allCSVCols.filter(c => localCols.has(c)); // only matching columns
    const useIdxs = useCols.map(c => allCSVCols.indexOf(c));

    console.log(`  Columns: ${useCols.length} of ${allCSVCols.length} CSV cols match local schema`);

    const colList = useCols.map(c => `"${c}"`).join(',');
    
    let batch = [];
    let totalInserted = 0;
    let lineNum = 0;

    const rl = readline.createInterface({ input: fs.createReadStream(csvFile), crlfDelay: Infinity });

    for await (const line of rl) {
        lineNum++;
        if (lineNum === 1) continue; // skip header
        if (!line.trim()) continue;

        const vals = parseCSVLine(line);
        const row = [];
        for (let i = 0; i < useCols.length; i++) {
            const col = useCols[i];
            let val = vals[useIdxs[i]] ?? null;
            if (val === '' || val === '\\N') val = null;
            if (typeFns[col]) val = typeFns[col](val);
            row.push(val);
        }
        batch.push(row);

        if (batch.length >= batchSize) {
            await insertBatch(table, colList, useCols.length, batch);
            totalInserted += batch.length;
            batch = [];
            if (totalInserted % 10000 === 0) {
                process.stdout.write(`\r  ${totalInserted.toLocaleString()} rows inserted...`);
            }
        }
    }

    // Flush remaining
    if (batch.length > 0) {
        await insertBatch(table, colList, useCols.length, batch);
        totalInserted += batch.length;
    }

    process.stdout.write(`\r  ✓ ${totalInserted.toLocaleString()} rows inserted into ${table}\n`);
    return totalInserted;
}

async function insertBatch(table, colList, numCols, batch) {
    const valuePlaceholders = [];
    const params = [];
    let idx = 1;
    for (const row of batch) {
        const rowPH = [];
        for (const val of row) {
            params.push(val);
            rowPH.push(`$${idx++}`);
        }
        valuePlaceholders.push(`(${rowPH.join(',')})`);
    }
    const sql = `INSERT INTO "${table}" (${colList}) VALUES ${valuePlaceholders.join(',')} ON CONFLICT (id) DO NOTHING`;
    try {
        await client.query(sql, params);
    } catch (e) {
        console.error(`\n  Batch insert error in ${table}:`, e.message.substring(0, 200));
        throw e;
    }
}

async function main() {
    console.log('=== Mohan Local Import (Streaming) ===\n');
    await client.connect();
    console.log('DB: localhost:5432/voteraction_db\n');

    // Step 1: Check Assembly 31
    const asmRes = await client.query('SELECT id, name FROM "Assembly" WHERE id=31');
    if (!asmRes.rows.length) {
        console.error('Assembly 31 not found! Run create_mohan_assembly.js first.');
        process.exit(1);
    }
    console.log(`[1] Assembly 31: ${asmRes.rows[0].name} ✓\n`);

    // Step 2: Clear
    console.log('[2] Clearing existing Mohan data...');
    await client.query('DELETE FROM "ImportJob" WHERE "assemblyId"=31');
    await client.query('DELETE FROM "Household" WHERE "assemblyId"=31');
    await client.query('DELETE FROM "Voter" WHERE "assemblyId"=31');
    await client.query('DELETE FROM "Booth" WHERE "assemblyId"=31');
    console.log('    Cleared all Mohan rows\n');

    // Step 3: Booths
    console.log('[3] Importing Booths (425 rows)...');
    await streamInsert('Booth', path.join(DUMP_DIR, 'booths.csv'), {
        id: toInt, number: toInt, totalVoters: toInt, coveragePercent: toInt,
        turnout: toFloat, assemblyId: toInt, createdAt: toDate, updatedAt: toDate,
        needsExcelUpload: toBool
    }, 50);

    // Step 4: ImportJobs (Voter.importJobId → ImportJob)
    console.log('[4] Importing ImportJobs (425 rows)...');
    await streamInsert('ImportJob', path.join(DUMP_DIR, 'importjobs.csv'), {
        id: toInt, assemblyId: toInt, boothNumber: toInt,
        createdAt: toDate, updatedAt: toDate, processedAt: toDate
    }, 100);

    // Step 5: Households BEFORE Voters (Voter.householdId → Household)
    console.log('[5] Importing Households (230,949 rows — streaming)...');
    await streamInsert('Household', path.join(DUMP_DIR, 'households.csv'), {
        id: toInt, assemblyId: toInt, boothNumber: toInt,
        assignedWorkerId: toInt, verifiedByWorkerId: toInt,
        latitude: toFloat, longitude: toFloat,
        createdAt: toDate, updatedAt: toDate, verifiedAt: toDate
    }, 300);

    // Step 6: Voters — STREAMING (all FKs now satisfied)
    console.log('[6] Importing Voters (308,122 rows — streaming, ~5 min)...');
    await streamInsert('Voter', path.join(DUMP_DIR, 'voters.csv'), {
        id: toInt, age: toInt, assemblyId: toInt, boothNumber: toInt,
        familySize: toInt, householdId: toInt, pannaPramukhId: toInt, importJobId: toInt,
        influencerVoteImpact: toInt, dataQualityScore: toFloat,
        isVoted: toBool, isHead: toBool, isPwD: toBool, isImportant: toBool,
        isOutstation: toBool, influencerContacted: toBool, needsPickup: toBool,
        createdAt: toDate, updatedAt: toDate
    }, 300);

    // Step 7: Update Assembly totals
    console.log('\n[7] Updating Assembly totals...');
    const vRes = await client.query('SELECT count(*)::int as c FROM "Voter" WHERE "assemblyId"=31');
    const bRes = await client.query('SELECT count(*)::int as c FROM "Booth" WHERE "assemblyId"=31');
    await client.query('UPDATE "Assembly" SET "totalVoters"=$1, "totalBooths"=$2 WHERE id=31', [vRes.rows[0].c, bRes.rows[0].c]);
    console.log(`    totalVoters=${vRes.rows[0].c.toLocaleString()}, totalBooths=${bRes.rows[0].c}`);

    // Step 8: Verify
    console.log('\n[8] Verification:');
    const rel = await client.query(`SELECT religion, count(*)::int as c FROM "Voter" WHERE "assemblyId"=31 GROUP BY religion ORDER BY c DESC LIMIT 5`);
    console.log('  Religion:');
    rel.rows.forEach(r => console.log(`    ${r.religion || 'null'}: ${r.c.toLocaleString()}`));

    const cat = await client.query(`SELECT "casteCategory", count(*)::int as c FROM "Voter" WHERE "assemblyId"=31 GROUP BY "casteCategory" ORDER BY c DESC`);
    console.log('  Category:');
    cat.rows.forEach(r => console.log(`    ${r.casteCategory || 'null'}: ${r.c.toLocaleString()}`));

    const heads = await client.query(`SELECT count(*)::int as c FROM "Voter" WHERE "assemblyId"=31 AND "isHead"=true`);
    const pins = await client.query(`SELECT count(*)::int as c FROM "Household" WHERE "assemblyId"=31 AND latitude IS NOT NULL`);
    console.log(`  Family Heads: ${heads.rows[0].c.toLocaleString()}`);
    console.log(`  Households with map pins: ${pins.rows[0].c.toLocaleString()}`);

    console.log('\n✅ Mohan local sync complete!');
    await client.end();
}

main().catch(async e => {
    console.error('\n❌ Error:', e.message);
    await client.end();
    process.exit(1);
});
