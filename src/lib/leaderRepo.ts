export {};

// src/lib/leaderRepo.ts
// مصدر بيانات موحد لجلب بيانات القائد مع التجميعات ذات الصلة
import 'dotenv/config';
import path from 'path';

export type LeaderRecord = {
  id: number;
  full_name: string;
  avatar?: string | null;
  residence: string | null;
  phone: string | null;
  workplace: string | null;
  center_info: string | null;
  station_number: string | null;
  votes_count: number;
  created_at: string;
  updated_at: string;
};

export type LeaderPayload = LeaderRecord & {
  _count: { individuals: number };
  totalIndividualsVotes: number;
  counts: number;
  individuals: Array<{
    id: number;
    leader_name: string | null;
    full_name: string;
    residence: string | null;
    phone: string | null;
    workplace: string | null;
    center_info: string | null;
    station_number: string | null;
    votes_count: number;
    notes: string | null;
  }>;
};

// دالة مساعدة لفتح قاعدة البيانات عبر sqlite بشكل متسق عبر الخادم
async function openDb() {
  const sqliteMod: any = await import('sqlite3');
  const sqlite3 = sqliteMod.default || sqliteMod;
  const { open } = await import('sqlite');

  // Use the standard DATABASE_URL or fall back to default path
  let dbPath: string;
  try {
    const envUrl = process.env.DATABASE_URL;
    if (envUrl) {
      dbPath = envUrl.startsWith('file:') ? envUrl.replace(/^file:/, '') : envUrl;
    } else {
      // Default path - should match .env file
      dbPath = path.resolve(process.cwd(), 'prisma', 'prisma-data', 'production.db');
    }
  } catch (e) {
    // Fallback to standard Prisma location
    dbPath = path.resolve(process.cwd(), 'prisma', 'prisma-data', 'production.db');
  }

  return open({ filename: dbPath, driver: sqlite3.Database });
}

export async function getLeaderByIdWithAggregates(id: number): Promise<LeaderPayload | null> {
  if (!Number.isFinite(id)) return null;
  const db = await openDb();

  const leader: LeaderRecord | undefined = await db.get(
     `SELECT id, full_name, avatar, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at FROM leaders WHERE id = ? LIMIT 1`,
    id
  );
  if (!leader) {
    await db.close();
    return null;
  }

  const agg = await db.get<{ cnt: number; sum_votes: number }>(
    `SELECT COUNT(*) as cnt, COALESCE(SUM(votes_count),0) as sum_votes 
     FROM persons 
     WHERE leader_id = ?`,
    leader.id
  );
  const preview = await db.all<any[]>(
  `SELECT id, leader_name, full_name, notes, residence, phone, workplace, center_info, station_number, votes_count 
     FROM persons 
     WHERE leader_id = ?
     ORDER BY id DESC`,
    leader.id
  );

  await db.close();

  const payload: LeaderPayload = {
    ...leader,
  _count: { individuals: Number(agg?.cnt ?? 0) },
  counts: Number(agg?.cnt ?? 0),
    totalIndividualsVotes: Number(agg?.sum_votes ?? 0),
    individuals: (preview || []).map((p: any) => ({
      id: p.id,
      leader_name: p.leader_name ?? null,
      full_name: p.full_name,
      residence: p.residence ?? null,
      phone: p.phone ?? null,
      workplace: p.workplace ?? null,
      center_info: p.center_info ?? null,
      station_number: p.station_number ?? null,
      votes_count: Number(p.votes_count ?? 0),
      notes: p.notes ?? null,
    })),
  };

  return payload;
}

export async function getAllLeadersWithCounts(): Promise<LeaderPayload[]> {
  const db = await openDb();

  const leaders: LeaderRecord[] = await db.all(
    `SELECT id, full_name, avatar, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at FROM leaders ORDER BY id DESC`
  );

  const results: LeaderPayload[] = [];

  for (const leader of leaders) {
    // استخدام leader_id بدلاً من leader_name لضمان الدقة
    const agg = await db.get<{ cnt: number; sum_votes: number }>(
      `SELECT COUNT(*) as cnt, COALESCE(SUM(votes_count),0) as sum_votes
       FROM persons
       WHERE leader_id = ?`,
      leader.id
    );

    const preview = await db.all<any[]>(
  `SELECT id, leader_name, full_name, notes, residence, phone, workplace, center_info, station_number, votes_count
       FROM persons
       WHERE leader_id = ?
       ORDER BY id DESC LIMIT 10`,
      leader.id
    );

    results.push({
    ...leader,
  _count: { individuals: Number(agg?.cnt ?? 0) },
  counts: Number(agg?.cnt ?? 0),
  totalIndividualsVotes: Number(agg?.sum_votes ?? 0),
      individuals: (preview || []).map((p: any) => ({
        id: p.id,
        leader_name: p.leader_name ?? null,
        full_name: p.full_name,
  // include notes and other fields from preview rows
  residence: p.residence ?? null,
  phone: p.phone ?? null,
  workplace: p.workplace ?? null,
  center_info: p.center_info ?? null,
  station_number: p.station_number ?? null,
  votes_count: Number(p.votes_count ?? 0),
  notes: p.notes ?? null,
      
      })),
    });
  }

  await db.close();
  return results;
}

