const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  try {
    const user = await prisma.user.findUnique({ where: { id: 116 } });
    if (!user) {
      console.log('User 116 already deleted or does not exist.');
      return;
    }
    console.log('Found user 116:', user.name, user.mobile, user.role);
    await prisma.user.delete({ where: { id: 116 } });
    console.log('Successfully deleted duplicate User 116.');
  } catch (error) {
    console.error('Error deleting user 116:', error);
  } finally {
    await prisma.$disconnect();
  }
}

run();
