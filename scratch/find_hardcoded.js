const fs = require('fs');
const path = require('path');

function searchDir(dir, pattern) {
    const files = fs.readdirSync(dir);
    for (const f of files) {
        const full = path.join(dir, f);
        const stat = fs.statSync(full);
        if (stat.isDirectory()) {
            if (f !== 'node_modules' && f !== '.next' && f !== '.git') {
                searchDir(full, pattern);
            }
        } else if (f.endsWith('.ts') || f.endsWith('.tsx') || f.endsWith('.js') || f.endsWith('.json')) {
            const content = fs.readFileSync(full, 'utf-8');
            if (pattern.test(content)) {
                console.log('Match in:', full);
                const lines = content.split('\n');
                lines.forEach((line, idx) => {
                    if (pattern.test(line)) {
                        console.log(`  Line ${idx + 1}: ${line.trim()}`);
                    }
                });
            }
        }
    }
}

console.log('--- Searching for Ghazipur / 375 / hardcoded fallbacks ---');
searchDir(path.join(__dirname, '../src'), /375|ghazipur|गाजीपुर|laharpur|148/i);
