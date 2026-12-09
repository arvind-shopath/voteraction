const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const rootDir = path.resolve(__dirname, '..');
const htmlFile = path.join(rootDir, 'docs', 'contract_print.html');
const pdfFile = path.join(rootDir, 'docs', 'VOTERACTION_SERVICE_CONTRACT.pdf');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = fs.existsSync(chromePath) ? chromePath : edgePath;

const tempProfileDir = path.join(os.tmpdir(), 'chrome_pdf_' + Date.now());
fs.mkdirSync(tempProfileDir, { recursive: true });

const fileUrl = 'file:///' + htmlFile.replace(/\\/g, '/');

console.log('Browser:', browser);
console.log('Input:', fileUrl);
console.log('Output PDF:', pdfFile);

const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-extensions',
    `--user-data-dir=${tempProfileDir}`,
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfFile}`,
    fileUrl
];

const result = spawnSync(browser, args, { encoding: 'utf8', timeout: 30000 });
console.log('Spawn status:', result.status);
if (result.stdout) console.log('Stdout:', result.stdout);
if (result.stderr) console.log('Stderr:', result.stderr);

try {
    fs.rmSync(tempProfileDir, { recursive: true, force: true });
} catch (e) {}

if (fs.existsSync(pdfFile)) {
    const stats = fs.statSync(pdfFile);
    console.log('SUCCESS! PDF generated successfully!');
    console.log('File:', pdfFile);
    console.log('Size:', stats.size, 'bytes');
} else {
    console.error('ERROR: PDF was not created.');
}
