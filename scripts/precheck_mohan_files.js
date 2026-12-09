const { readdirSync, statSync } = require('fs');
const { join } = require('path');

const targetDir = '/var/www/voteraction/public/uploads/assembly_pdfs/164';
const files = readdirSync(targetDir).filter(f => f.toLowerCase().endsWith('.xlsx'));

console.log(`Total Excel files found: ${files.length}`);

let smallFiles = [];
for (const f of files) {
  const stat = statSync(join(targetDir, f));
  if (stat.size < 10000) {
    smallFiles.push({ file: f, size: stat.size });
  }
}

console.log(`Files < 10KB (possible 0-voter rolls or invalid): ${smallFiles.length}`);
if (smallFiles.length > 0) {
  console.log('Small files:', smallFiles);
}
