const xlsx = require('xlsx');
const filePath = '/var/www/voteraction/public/uploads/assembly_pdfs/375/2026-EROLLGEN-S24-375-SIR-FinalRoll-Revision1-HIN-100-WI.xlsx';

try {
    const wb = xlsx.readFile(filePath);
    console.log('Sheet names:', wb.SheetNames);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(sheet);
    console.log('Rows count:', data.length);
    console.log('Row 0:', data[0]);
} catch (e) {
    console.error('ERROR:', e);
}
