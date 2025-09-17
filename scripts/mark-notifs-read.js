const { PrismaClient } = require('@prisma/client');

(async () => {
  const db = new PrismaClient();
  try {
    // Usage:
    // node scripts/mark-notifs-read.js ids=1,2,3
    // or
    // node scripts/mark-notifs-read.js user=admin-root-permanent

    const raw = process.argv.slice(2).join(' ');
    const args = {};
    raw.split(//).forEach(token => {
      const m = String(token || '').trim().match(/^([^=]+)=(.*)$/);
      if (m) args[m[1]] = m[2];
    });

    const idsArg = args.ids || process.env.IDS;
    const userArg = args.user || process.env.USER || 'admin-root-permanent';

    if (idsArg) {
      const ids = idsArg.split(',').map(s => Number(s.trim())).filter(n => Number.isFinite(n));
      if (!ids.length) {
        console.error('No valid ids provided');
        process.exit(1);
      }
      const res = await db.notification.updateMany({ where: { id: { in: ids } }, data: { isRead: true } });
      console.log('Marked read count (ids):', res.count ?? res);
    } else {
      // mark all unread for the user as read
      const res = await db.notification.updateMany({ where: { userId: String(userArg), isRead: false }, data: { isRead: true } });
      console.log(`Marked read count for user=${userArg}:`, res.count ?? res);
    }
  } catch (e) {
    console.error('Error:', e);
    process.exit(2);
  } finally {
    await db.$disconnect();
  }
})();
