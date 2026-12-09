const { execSync } = require('child_process');
const fs = require('fs');

console.log('--- 1. CREATING DEPLOY ARCHIVE ---');
if (fs.existsSync('deploy.zip')) fs.unlinkSync('deploy.zip');

execSync('powershell "Compress-Archive -Path src, package.json, tsconfig.json, next.config.ts -DestinationPath deploy.zip -Force"', { stdio: 'inherit' });
console.log('Archive created: deploy.zip');

console.log('--- 2. UPLOADING TO /var/www/voteraction ---');
execSync('scp deploy.zip voteraction-vps:/var/www/voteraction/deploy.zip', { stdio: 'inherit' });
execSync('scp prisma/schema.prisma voteraction-vps:/var/www/voteraction/prisma/schema.prisma', { stdio: 'inherit' });
try {
    console.log('Syncing public assets to VPS...');
    execSync('scp public/*.png public/*.jpg public/*.svg public/*.ico public/*.json public/llms.txt voteraction-vps:/var/www/voteraction/public/', { stdio: 'inherit' });
} catch (e) {
    console.log('Note: Some root public files synced with notice');
}
if (fs.existsSync('public/logos')) {
    execSync('scp -r public/logos voteraction-vps:/var/www/voteraction/public/', { stdio: 'inherit' });
}
if (fs.existsSync('public/partners')) {
    execSync('scp -r public/partners voteraction-vps:/var/www/voteraction/public/', { stdio: 'inherit' });
}
if (fs.existsSync('public/deck')) {
    execSync('scp -r public/deck voteraction-vps:/var/www/voteraction/public/', { stdio: 'inherit' });
}

console.log('--- 3. UNPACKING AND BUILDING IN /var/www/voteraction ---');
const cmd = 'cd /var/www/voteraction && rm -rf src/app/\\(app\\)/reports && (unzip -o -q deploy.zip || true) && rm -f deploy.zip && npx prisma generate && npm run build && pm2 restart voteraction';
execSync(`ssh voteraction-vps "${cmd}"`, { stdio: 'inherit' });

console.log('=== REAL VPS PRODUCTION DEPLOYMENT COMPLETE! ===');
