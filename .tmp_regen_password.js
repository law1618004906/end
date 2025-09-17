require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const db = new PrismaClient();
  try {
    await db.$connect();
    const plain = '123456';
    const hash = bcrypt.hashSync(plain, 12);
    console.log('Generated hash:', hash);
    const user = await db.user.findUnique({ where: { username: 'فقار' } });
    if (!user) {
      console.error("User 'فقار' not found");
      process.exitCode = 2;
      return;
    }
    await db.user.update({ where: { username: 'فقار' }, data: { password: hash } });
    console.log("Updated user 'فقار' with new hash.");
    // verify
    const compare = bcrypt.compareSync(plain, hash);
    console.log('Compare result (should be true):', compare);
  } catch (e) {
    console.error('Error:', e);
    process.exitCode = 1;
  } finally {
    try { await db.$disconnect(); } catch (e) {}
  }
}

main();
