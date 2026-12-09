const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = fs.existsSync(edgePath) ? edgePath : chromePath;

const tempProfileDir = path.join(os.tmpdir(), 'browser_pdf_profile_' + Date.now());
fs.mkdirSync(tempProfileDir, { recursive: true });

console.log('Testing browser with custom profile dir:', browser);
const output = execSync(`"${browser}" --headless --user-data-dir="${tempProfileDir}" --disable-gpu --version`).toString();
console.log('Success version:', output.trim());

fs.rmSync(tempProfileDir, { recursive: true, force: true });
