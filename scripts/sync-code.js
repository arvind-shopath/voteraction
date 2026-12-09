/**
 * sync-code.js
 * Deploys updated source code, components, and public assets to VPS.
 * Rebuilds Next.js on VPS and reloads PM2. Zero database modification.
 */
const { execSync } = require('child_process');
const path = require('path');

async function runDeploy() {
  console.log('====================================================');
  console.log('🚀 DEPLOYING CODE TO VPS SERVER...');
  console.log('====================================================');

  const rootDir = path.resolve(__dirname, '..');

  // 1. Create a clean archive of src, prisma/schema.prisma, package.json, scripts, and public (excluding large apks)
  console.log('1. Packaging source files and assets...');
  const tarFile = path.join(rootDir, 'deploy_code.tar.gz');
  execSync(`tar --exclude="public/apps" --exclude="public/uploads" -czf "${tarFile}" src prisma/schema.prisma package.json package-lock.json scripts public`, {
    cwd: rootDir,
    stdio: 'inherit'
  });

  // 2. Upload to VPS
  console.log('2. Uploading code archive to VPS...');
  execSync(`scp "${tarFile}" voteraction-vps:/var/www/voteraction/deploy_code.tar.gz`, { stdio: 'inherit' });
  const fs = require('fs');
  fs.unlinkSync(tarFile);

  // 3. Extract, rebuild, and reload PM2 on VPS
  console.log('3. Extracting, pushing schema, and compiling production build on VPS...');
  const remoteCommand = `
    cd /var/www/voteraction &&
    tar -xzf deploy_code.tar.gz &&
    rm deploy_code.tar.gz &&
    npx prisma generate &&
    npm run build &&
    pm2 reload all &&
    pm2 status
  `;
  execSync(`ssh voteraction-vps "${remoteCommand.replace(/\n/g, ' ')}"`, { stdio: 'inherit' });

  console.log('====================================================');
  console.log('✅ CODE SUCCESSFULLY DEPLOYED AND LIVE ON VPS!');
  console.log('====================================================');
}

runDeploy().catch(e => {
  console.error('Deploy Error:', e);
  process.exit(1);
});
