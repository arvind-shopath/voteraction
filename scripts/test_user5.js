const { getBoothDashboardStats } = require('../src/app/actions/dashboard');

async function test() {
  try {
    console.log('Testing getBoothDashboardStats(115, 32)...');
    const res = await getBoothDashboardStats(115, 32);
    console.log('Result booth:', res?.booth);
    console.log('Result worker:', res?.worker);
    console.log('Result stats:', res?.stats);
  } catch (err) {
    console.error('getBoothDashboardStats error:', err);
  }
}

test();
