const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbPath = '/var/www/voteraction/prisma/dev.db';
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');

const ASSEMBLY_MAP = [
    { dir: '166', assemblyId: 21, assemblyNumber: 166, name: '????????' },
    { dir: '167', assemblyId: 21, assemblyNumber: 166, name: '????????' },
    { dir: '170', assemblyId: 19, assemblyNumber: 170, name: '??????? ???' },
    { dir: '171', assemblyId: 20, assemblyNumber: 171, name: '???? ??????' },
    { dir: '168', assemblyId: 22, assemblyNumber: 168, name: '????????' },
    { dir: '191', assemblyId: 22, assemblyNumber: 168, name: '????????' }
];

const insertVoterStmt = db.prepare('INSERT INTO Voter (name, age, gender, relativeName, relationType, houseNumber, houseNoRaw, fullAddressHi, serialNo, epic, boothNumber, village, villageHi, supportStatus, assemblyId, verificationStatus, eciStatus, status, updatedAt) VALUES (@name, @age, @gender, @relativeName, @relationType, @houseNumber, @houseNoRaw, @fullAddressHi, @serialNo, @epic, @boothNumber, @village, @villageHi, \'Neutral\', @assemblyId, \'VERIFIED\', \'IN_LIST\', \'Active\', datetime(\'now\'))');

const insertBoothStmt = db.prepare('INSERT OR IGNORE INTO Booth (number, name, nameHindi, totalVoters, assemblyId, updatedAt) VALUES (@number, @name, @nameHindi, @totalVoters, @assemblyId, datetime(\'now\'))');

const insertJobStmt = db.prepare('INSERT OR REPLACE INTO ImportJob (fileName, assemblyId, status, totalVoters, errorCount, createdAt, updatedAt) VALUES (@fileName, @assemblyId, \'COMPLETED\', @totalVoters, 0, datetime(\'now\'), datetime(\'now\'))');

async function processDir(target) {
    const baseDir = path.join('/var/www/voteraction/public/uploads/assembly_pdfs', target.dir);
    if (!fs.existsSync(baseDir)) {
        console.log('Directory not found: ' + baseDir);
        return;
    }

    const files = fs.readdirSync(baseDir).filter(f => f.toLowerCase().endsWith('.xlsx') || f.toLowerCase().endsWith('.xls'));
    if (files.length === 0) {
        console.log('No Excel files in ' + baseDir);
        return;
    }

    console.log('\n======================================================');
    console.log('?? Processing Assembly #' + target.assemblyNumber + ' (' + target.name + ') [DB ID: ' + target.assemblyId + ']');
    console.log('Found ' + files.length + ' Excel files in ' + baseDir);
    console.log('======================================================');

    let totalVotersAssembly = 0;
    const boothsTracked = new Map();

    const insertManyVoters = db.transaction((rows) => {
        for (const row of rows) {
            insertVoterStmt.run(row);
        }
    });

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const filePath = path.join(baseDir, file);

        try {
            const wb = xlsx.readFile(filePath);
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const data = xlsx.utils.sheet_to_json(sheet, { header: 1 });
            if (!data || data.length <= 1) continue;

            const header = data[0].map(h => (h || '').toString().trim());
            const colIdx = {
                boothNo: header.findIndex(h => h.includes('??? ????') || h.includes('Booth')),
                boothName: header.findIndex(h => h.includes('??? ?? ???') || h.includes('Booth Name')),
                serialNo: header.findIndex(h => h.includes('???? ??????') || h.includes('Serial')),
                epic: header.findIndex(h => h.includes('EPIC') || h.includes('????? ????')),
                name: header.findIndex(h => h.includes('?????? ?? ???') || h.includes('Name')),
                gender: header.findIndex(h => h.includes('????') || h.includes('Gender')),
                relName: header.findIndex(h => h.includes('??????? ?? ???') || h.includes('Relative')),
                relType: header.findIndex(h => h.includes('??????? ?? ?????') || h.includes('Relation')),
                age: header.findIndex(h => h.includes('????') || h.includes('Age')),
                houseNo: header.findIndex(h => h.includes('???? ????') || h.includes('House')),
                village: header.findIndex(h => h.includes('????') || h.includes('?????') || h.includes('Village')),
                address: header.findIndex(h => h.includes('???? ??????') || h.includes('Address'))
            };

            const voterBatch = [];
            let currentBoothNo = 1;
            let currentBoothName = '';

            for (let r = 1; r < data.length; r++) {
                const row = data[r];
                if (!row || row.length === 0) continue;

                const name = (row[colIdx.name >= 0 ? colIdx.name : 6] || '').toString().trim();
                if (!name) continue;

                const boothNum = parseInt(row[colIdx.boothNo >= 0 ? colIdx.boothNo : 2]) || (i + 1);
                const bName = (row[colIdx.boothName >= 0 ? colIdx.boothName : 3] || ('??? ?????? ' + boothNum)).toString().trim();
                currentBoothNo = boothNum;
                currentBoothName = bName;

                const vData = {
                    name: name.replace(/?????? ?? ???:.*$/, '').trim(),
                    age: parseInt(row[colIdx.age >= 0 ? colIdx.age : 10]) || 18,
                    gender: (row[colIdx.gender >= 0 ? colIdx.gender : 7] || '?????').toString().trim(),
                    relativeName: (row[colIdx.relName >= 0 ? colIdx.relName : 8] || '').toString().trim(),
                    relationType: (row[colIdx.relType >= 0 ? colIdx.relType : 9] || '????').toString().trim(),
                    houseNumber: (row[colIdx.houseNo >= 0 ? colIdx.houseNo : 11] || '0').toString().trim(),
                    houseNoRaw: (row[colIdx.houseNo >= 0 ? colIdx.houseNo : 11] || '0').toString().trim(),
                    fullAddressHi: (row[colIdx.address >= 0 ? colIdx.address : 13] || '').toString().trim(),
                    serialNo: parseInt(row[colIdx.serialNo >= 0 ? colIdx.serialNo : 4]) || r,
                    epic: (row[colIdx.epic >= 0 ? colIdx.epic : 5] || '').toString().trim(),
                    boothNumber: boothNum,
                    village: (row[colIdx.village >= 0 ? colIdx.village : 12] || '').toString().trim(),
                    villageHi: (row[colIdx.village >= 0 ? colIdx.village : 12] || '').toString().trim(),
                    assemblyId: target.assemblyId
                };

                voterBatch.push(vData);
            }

            if (voterBatch.length > 0) {
                insertManyVoters(voterBatch);
                totalVotersAssembly += voterBatch.length;
                const prev = boothsTracked.get(currentBoothNo) || { name: currentBoothName, count: 0 };
                boothsTracked.set(currentBoothNo, { name: currentBoothName, count: prev.count + voterBatch.length });

                insertBoothStmt.run({
                    number: currentBoothNo,
                    name: currentBoothName,
                    nameHindi: currentBoothName,
                    totalVoters: boothsTracked.get(currentBoothNo).count,
                    assemblyId: target.assemblyId
                });

                insertJobStmt.run({
                    fileName: file,
                    assemblyId: target.assemblyId,
                    totalVoters: voterBatch.length
                });
            }

            if ((i + 1) % 50 === 0 || i === files.length - 1) {
                console.log('Processed ' + (i + 1) + '/' + files.length + ' Excel files (' + totalVotersAssembly.toLocaleString('en-IN') + ' voters saved)...');
            }
        } catch (err) {
            console.error('Error in file ' + file + ':', err.message);
        }
    }

    db.prepare('UPDATE Assembly SET totalVoters = @tot, totalBooths = @bth, updatedAt = datetime(\'now\') WHERE id = @id').run({
        tot: totalVotersAssembly,
        bth: boothsTracked.size,
        id: target.assemblyId
    });

    console.log('? Assembly #' + target.assemblyNumber + ' Complete! Loaded ' + totalVotersAssembly.toLocaleString('en-IN') + ' voters across ' + boothsTracked.size + ' booths.');
}

async function main() {
    for (const target of ASSEMBLY_MAP) {
        await processDir(target);
    }

    const totalInDb = db.prepare('SELECT count(*) as count FROM Voter').get();
    const totalBoothsInDb = db.prepare('SELECT count(*) as count FROM Booth').get();
    console.log('\n======================================================');
    console.log('?? ALL EXCEL VOTER ROLLS PROCESSED SUCCESSFULLY!');
    console.log('TOTAL VOTERS IN LIVE DB: ' + totalInDb.count.toLocaleString('en-IN'));
    console.log('TOTAL BOOTHS IN LIVE DB: ' + totalBoothsInDb.count.toLocaleString('en-IN'));
    console.log('======================================================');
    process.exit(0);
}

main();
