const fs = require('fs');
const path = require('path');

const baseDir = '/var/www/voteraction/public/uploads/assembly_pdfs';
console.log('=== COUNTING VOTER PDF FILES PER ASSEMBLY ===');
if (fs.existsSync(baseDir)) {
    const subdirs = fs.readdirSync(baseDir);
    subdirs.forEach(d => {
        const full = path.join(baseDir, d);
        if (fs.statSync(full).isDirectory()) {
            const count = fs.readdirSync(full).filter(f => f.toLowerCase().endsWith('.pdf') || f.toLowerCase().endsWith('.xlsx') || f.toLowerCase().endsWith('.csv')).length;
            console.log('Assembly Folder ' + d + ': ' + count + ' voter roll files');
        }
    });
}

const form20Dir = '/var/www/voteraction/public/uploads/form20';
console.log('\n=== COUNTING FORM-20 FILES PER ASSEMBLY ===');
if (fs.existsSync(form20Dir)) {
    const subdirs = fs.readdirSync(form20Dir);
    subdirs.forEach(d => {
        const full = path.join(form20Dir, d);
        if (fs.statSync(full).isDirectory()) {
            const count = fs.readdirSync(full).length;
            console.log('Assembly DB ID ' + d + ': ' + count + ' Form-20 election result files');
        }
    });
}
process.exit(0);
