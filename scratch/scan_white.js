const fs = require('fs');
const path = require('path');

function checkFile(f) {
    const code = fs.readFileSync(f, 'utf8');
    const lines = code.split('\n');
    lines.forEach((line, i) => {
        if (/background:\s*['"](#fff|#ffffff|white)['"]/i.test(line)) {
            // Check if it's on a card or container (has width 100%, or padding > 15, or minHeight, or border)
            if (/padding|border|minHeight|width:\s*['"]100%['"]/i.test(line) || lines[Math.max(0, i-2)].includes('style=') || lines[Math.min(lines.length-1, i+1)].includes('padding')) {
                console.log(f.replace(/.*src.app./, '') + ':' + (i+1) + ': ' + line.trim().substring(0, 100));
            }
        }
    });
}

function walk(dir) {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    for (const f of files) {
        const full = path.join(dir, f.name);
        if (f.isDirectory()) walk(full);
        else if (f.name.endsWith('.tsx') || f.name.endsWith('.jsx')) checkFile(full);
    }
}

walk('c:\\Users\\creatiAV\\Projects\\voteraction\\src\\app\\(app)\\admin');
