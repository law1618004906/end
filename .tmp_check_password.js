require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

async function main() {
  const db = new PrismaClient();
  try {
    await db.$connect();
    const user = await db.user.findUnique({ where: { username: 'فقار' } });
    if (!user) {
      console.log('User not found');
      process.exit(2);
    }

    console.log('Found user: ', { id: user.id, username: user.username, isActive: user.isActive });
    console.log('Stored password hash (prefix):', user.password.slice(0, 6));

    const ok = await bcrypt.compare('123456', user.password);
    console.log('Password compare result for 123456:', ok);

    // Also test a wrong password
    const wrong = await bcrypt.compare('wrong-password', user.password);
    console.log('Password compare result for wrong-password:', wrong);
  } catch (e) {
    console.error('Error testing auth:', e && e.message ? e.message : e);
    process.exit(1);
  } finally {
    try { await db.$disconnect(); } catch (e) {}
  }
}

main();
