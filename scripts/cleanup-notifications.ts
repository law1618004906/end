#!/usr/bin/env tsx
import 'dotenv/config';
import db from '../src/lib/db';

async function main() {
  const days = process.env.RETENTION_DAYS ? Number(process.env.RETENTION_DAYS) : 30;
  if (Number.isNaN(days) || days <= 0) {
    console.error('Invalid RETENTION_DAYS, must be positive integer');
    process.exit(1);
  }
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  console.log(`Deleting notifications older than ${days} days (before ${cutoff.toISOString()})`);
  try {
    const result = await (db as any).notification.deleteMany({ where: { createdAt: { lt: cutoff } } });
    console.log('Deleted count:', result.count ?? result);
    process.exit(0);
  } catch (e) {
    console.error('Cleanup failed:', e);
    process.exit(2);
  }
}

if (require.main === module) {
  main();
}
