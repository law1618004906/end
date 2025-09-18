import { NextRequest, NextResponse } from 'next/server';
import { safeLogger } from '@/lib/logger';
import fs from 'fs';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    if (process.env.NODE_ENV !== 'development') {
      return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    }

    const envDb = process.env.DATABASE_URL || null;
    const privateDb = process.env.PRIVATE_DATABASE_URL || null;
    const resolved = (envDb || privateDb || 'file:./prisma-data/production.db').replace(/^file:/, '');

    const exists = fs.existsSync(resolved);
  let notifTable: any = null;
    if (exists) {
      try {
        // dynamically import sqlite3 to satisfy ESM/TS rules
        const sqlite3Module = await import('sqlite3');
        const sqlite3: any = sqlite3Module && sqlite3Module.verbose ? sqlite3Module.verbose() : sqlite3Module;
        const db = new sqlite3.Database(resolved);
        notifTable = await new Promise<any>((resolve) => {
          db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='Notification'", (err: any, row: any) => {
            try { db.close(); } catch (e) {}
            if (err) return resolve({ error: String(err) });
            return resolve(Boolean(row));
          });
        });
      } catch (err: any) {
        notifTable = { error: String(err) };
      }
    }

    const info = { DATABASE_URL: envDb, PRIVATE_DATABASE_URL: privateDb, resolvedPath: resolved, fileExists: exists, hasNotificationTable: notifTable };
    safeLogger.debug('DB debug info requested', info);
    return NextResponse.json(info);
  } catch (error) {
    safeLogger.error('Failed to report DB info', error);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
