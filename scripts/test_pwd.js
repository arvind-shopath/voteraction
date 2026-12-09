const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function testPasswords() {
  const u = await prisma.user.findUnique({ where: { id: 108 } });
  console.log('User 108 details:', { id: u.id, name: u.name, mobile: u.mobile, username: u.username });

  const wordlist = [
    '8601661665',
    '123456',
    '12345678',
    'admin123',
    'admin',
    'password',
    'Varun@123',
    'varun123',
    'Varun123',
    'Shukla@123',
    'shukla123',
    'Voter@123',
    'Voteraction@123',
    'demo123',
    '000000',
    '111111'
  ];

  let found = false;
  for (const p of wordlist) {
    if (bcrypt.compareSync(p, u.password)) {
      console.log(`\n========================================`);
      console.log(`SUCCESS! The password is: "${p}"`);
      console.log(`========================================\n`);
      found = true;
      break;
    }
  }

  if (!found) {
    console.log('Password not in common list. Hash is:', u.password);
  }
}

testPasswords().catch(console.error).finally(() => prisma.$disconnect());
