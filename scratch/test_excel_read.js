const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');

const sampleFile = '/var/www/voteraction/public/uploads/assembly_pdfs/167/2026-EROLLGEN-S24-166-SIR-FinalRoll-Revision1-HIN-1-WI.xlsx';
console.log('Testing Excel file:', sampleFile);

if (fs.existsSync(sampleFile)) {
    const wb = xlsx.readFile(sampleFile);
    const sheetName = wb.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
    console.log('Total rows:', data.length);
    console.log('First 5 rows:');
    console.log(data.slice(0, 5));
} else {
    console.log('File not found');
}
process.exit(0);
