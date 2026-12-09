const fs = require('fs');
const path = require('path');

function checkFile(f) {
    const code = fs.readFileSync(f, 'utf8');
    // Find all JSX opening tags that have background in style
    const regex = /<([a-zA-Z0-9]+)[^>]*style=\{\{([^}]*background[^}]*)\}\}/gs;
    let match;
    while ((match = regex.exec(code)) !== null) {
        const tag = match[1];
        const style = match[2];
        if (style.includes("'white'") || style.includes('"white"') || style.includes('#fff') || style.includes('#FFFFFF') || style.includes('#F8FAFC') || style.includes('#EEF2F6')) {
            // Check if this is a large container, page wrapper, table, or section
            if (style.includes('minHeight') || style.includes('100vh') || style.includes('width: \'100%\'') || style.includes('maxWidth: \'1400px\'') || style.includes('maxWidth: \'1200px\'') || style.includes('gridTemplateColumns') || style.includes('overflow: \'hidden\'') || style.includes('padding: \'24px\'') || tag === 'main' || tag === 'table') {
                console.log(f.replace(/.*src.app./, '') + ' <' + tag + '>: ' + style.replace(/\s+/g, ' ').trim().substring(0, 150));
            }
        }
    }
}

function walk(dir) {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    for (const f of files) {
        const full = path.join(dir, f.name);
        if (f.isDirectory()) walk(full);
        else if (f.name.endsWith('page.tsx') || f.name.endsWith('.tsx')) checkFile(full);
    }
}

walk('c:\\Users\\creatiAV\\Projects\\voteraction\\src\\app\\(app)\\admin');
