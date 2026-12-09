const fs = require('fs');
const path = require('path');

const manifestPath = path.resolve(__dirname, '../.next/server/server-reference-manifest.json');
if (fs.existsSync(manifestPath)) {
  const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  let foundBooth = null;
  let foundPoints = null;
  for (const [id, info] of Object.entries(m.node || {})) {
    if (info.exportedName === 'getBoothDashboardStats') foundBooth = { id, info };
    if (info.exportedName === 'getWorkerPointsSum') foundPoints = { id, info };
    if (id.includes('00f1eb7a') || id === '00f1eb7a1827bb326034d51aee27e60cf585da5131') {
      console.log('Found 00f1eb7a:', id, info);
    }
  }
  console.log('getBoothDashboardStats action:', JSON.stringify(foundBooth, null, 2));
  console.log('getWorkerPointsSum action:', JSON.stringify(foundPoints, null, 2));
} else {
  console.log('Manifest does not exist at', manifestPath);
}
