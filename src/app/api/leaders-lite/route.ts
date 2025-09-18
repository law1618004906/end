import { NextResponse } from 'next/server';

async function getSqlite() {
  // dynamic import to avoid require() style and keep compatibility in ESM
  const sqlite3 = (await import('sqlite3')).default;
  const { open } = await import('sqlite');
  return { sqlite3, open };
}

function toPlainNumber(value: unknown): any {
  if (typeof value === 'bigint') return Number(value);
  if (Array.isArray(value)) return value.map(toPlainNumber);
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = toPlainNumber(v);
    }
    return out;
  }
  return value;
}

export async function GET() {
  try {
  const dbUrl = process.env.DATABASE_URL as string || 'file:./prisma-data/production.db';
  const dbPath = dbUrl && dbUrl.startsWith('file:') ? dbUrl.replace(/^file:/, '') : dbUrl;
  const { sqlite3, open } = await getSqlite();
  const db = await open({ filename: dbPath, driver: sqlite3.Database });

    const leaders: any[] = await db.all(`SELECT id, full_name, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at FROM leaders ORDER BY id DESC`);

  const payload: any[] = [];
    for (const l of leaders) {
      const key = (l.full_name || '').trim();
      // Prefer counting by leader_id when available, fall back to textual leader_name match.
      const agg = await db.get(
        `SELECT COUNT(*) as cnt, COALESCE(SUM(votes_count),0) as sum_votes FROM persons WHERE leader_id = ? OR TRIM(leader_name) = TRIM(?)`,
        [Number(l.id), key]
      );
      const preview = await db.all(
        `SELECT id, leader_name, full_name, notes, residence, phone, workplace, center_info, station_number, votes_count FROM persons WHERE leader_id = ? OR TRIM(leader_name) = TRIM(?) ORDER BY id DESC LIMIT 5`,
        [Number(l.id), key]
      );
      payload.push({
        id: Number(l.id),
        full_name: l.full_name,
        residence: l.residence,
        phone: l.phone,
        workplace: l.workplace,
        center_info: l.center_info,
        station_number: l.station_number,
        votes_count: Number(l.votes_count || 0),
        counts: Number(agg?.cnt ?? 0),
        sum_votes: Number(agg?.sum_votes ?? 0),
        individualsPreview: (preview || []).map((p: any) => ({
          id: Number(p.id),
          leader_name: p.leader_name,
          full_name: p.full_name,
          notes: p.notes ?? null,
          residence: p.residence ?? 'لايوجد',
          phone: p.phone ?? 'لايوجد',
          workplace: p.workplace ?? 'لايوجد',
          center_info: p.center_info ?? 'لايوجد',
          station_number: p.station_number ?? 'لايوجد',
          votes_count: Number(p.votes_count || 0)
        }))
      });
    }

    await db.close();
    return NextResponse.json({ success: true, data: toPlainNumber(payload) });
  } catch (err) {
    console.error('/api/leaders-lite error', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
