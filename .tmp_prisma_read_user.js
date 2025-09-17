const { PrismaClient } = require('@prisma/client');
require('dotenv').config();
const db = new PrismaClient();
(async () => {
  await db.$connect();
  const u = await db.user.findUnique({ where: { username: 'فقار' } });
  console.log('Prisma user:', u);
  await db.$disconnect();
})();
