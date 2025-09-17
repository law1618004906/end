const { PrismaClient } = require('@prisma/client');
(async () => {
  const db = new PrismaClient();
  await db.$connect();
  const HASH = '$2b$12$GnWOtJTwwd0C6XyzkwNYJeFqWjsT6txr8BtmGkK0e.Y88ZIw1jLNW';
  console.log('Updating via Prisma...');
  await db.user.update({ where: { username: 'فقار' }, data: { password: HASH } });
  const u = await db.user.findUnique({ where: { username: 'فقار' } });
  console.log('After update (length):', u.password.length);
  console.log('Value prefix:', u.password.slice(0, 8));
  await db.$disconnect();
})();
