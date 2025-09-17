import React from 'react';

export const dynamic = 'force-dynamic';
import LeadersClient from './LeadersClient';
import { getAllLeadersWithCounts } from '@/lib/leaderRepo';

export default async function Page() {
  const leaders = await getAllLeadersWithCounts();

  let totalPersons: number | null = null;
  if (typeof window === 'undefined') { // تأكد من أن الكود يعمل فقط على الخادم
    try {
      const sqlite3mod = await import('sqlite3');
      const sqlite3 = sqlite3mod.default || sqlite3mod;
      const { open } = await import('sqlite');
  const dbUrl = process.env.DATABASE_URL as string || 'file:./prisma-data/production.db';
      const dbPath = dbUrl && dbUrl.startsWith('file:') ? dbUrl.replace(/^file:/, '') : dbUrl;
      const sqlDb = await open({ filename: dbPath, driver: sqlite3.Database });
      const totalPersonsRaw: any = await sqlDb.all('SELECT COUNT(*) AS c FROM persons;');
      totalPersons = Number(totalPersonsRaw?.[0]?.c ?? 0);
      await sqlDb.close();
    } catch (e) {
      console.warn('Failed to fetch totalPersons on server list page', e);
      totalPersons = null;
    }
  }

  return <LeadersClient initialLeaders={leaders} initialTotalPersons={totalPersons} />;
}
