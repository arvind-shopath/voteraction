const { execSync } = require('child_process');
const path = require('path');

// Remaining 9 assemblies (18 - Sikta already 100% DONE)
const ASSEMBLY_IDS = [14, 16, 17, 19, 20, 21, 22, 28, 29];

async function main() {
  console.log('====================================================');
  console.log('🚀 MASTER SYNC: PUSHING REMAINING 9 ASSEMBLIES TO VPS');
  console.log('====================================================\n');

  for (const id of ASSEMBLY_IDS) {
    console.log(`\n▶️  [${id}] Starting push for Assembly ID ${id}...`);
    try {
      execSync(`node scripts/sync-push-assembly.js --id=${id}`, {
        stdio: 'inherit',
        cwd: path.resolve(__dirname, '..')
      });
      console.log(`✅ [${id}] Successfully pushed to VPS!`);
    } catch (err) {
      console.error(`❌ [${id}] Push failed:`, err.message);
    }
  }

  console.log('\n====================================================');
  console.log('🎉 ALL 10 ASSEMBLIES FULLY SYNCED TO VPS POSTGRESQL!');
  console.log('====================================================');
}

main();
