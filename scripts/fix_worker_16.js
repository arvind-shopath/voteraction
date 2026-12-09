const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  const updated = await p.worker.update({
    where: { id: 16 },
    data: {
      pollingStationName: 'प्राथमिक विद्यालय सीतापुर',
      name: 'पोलिंग स्टेशन इंचार्ज (Demo)'
    }
  });
  console.log('Updated worker 16:', updated);
}
main().finally(() => process.exit(0));
