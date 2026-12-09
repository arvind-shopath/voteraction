const fs = require('fs');
const path = require('path');
const target = process.argv[2];
const content = process.argv[3];
const dir = path.dirname(target);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(target, content, 'utf8');
console.log('Successfully written:', target);
