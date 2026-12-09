const { parseVotersFromExcel } = require('./src/lib/excel-parser');
const filePath = '/var/www/voteraction/public/uploads/assembly_pdfs/375/2026-EROLLGEN-S24-375-SIR-FinalRoll-Revision1-HIN-100-WI.xlsx';

try {
    const voters = parseVotersFromExcel(filePath, 100);
    console.log('Parsed voters count:', voters.length);
    console.log('Sample voter:', voters[0]);
} catch (e) {
    console.error('ERROR PARSING EXCEL:', e);
}
