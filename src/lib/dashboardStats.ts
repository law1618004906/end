import db from '@/lib/db';

export interface LeaderDistributionItem {
  leaderId: number | null;
  leaderName: string;
  count: number;
}

export interface DashboardStatsPayload {
  totalLeaders: number;
  totalPersons: number;
  totalVotes: number;
  leadersDistribution: LeaderDistributionItem[];
  topAreas: { name: string; count: number }[];
}

// محول BigInt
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

// دالة توحيد اسم السكن (مستخرجة من route السابق)
const INVALID_NAMES = new Set([
  'غير معلوم','غير معروف','مجهول','N/A','NA','-','--','—','null','undefined','لا يوجد','بدون','',
]);
function normalizeResidence(value: string): string {
  let s = (value || '').trim();
  if (!s) return '';
  const removeDiacritics = (txt: string) => txt
    .replace(/[\u064B-\u0652]/g, '')
    .replace(/\u0640/g, '');
  const arNorm = (txt: string) => txt
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
  const dePunct = (txt: string) => txt.replace(/[\/\-_.،]+/g, ' ');
  s = removeDiacritics(s);
  s = arNorm(s);
  s = dePunct(s);
  s = s.replace(/\s+/g, ' ').trim();
  const sN = s.toLowerCase();
  if (
    sN.includes('مدينه الصدر') ||
    /(^|\s)م\s*الصدر(\s|$)/.test(sN) ||
    sN === 'الصدر'
  ) return 'مدينة الصدر';
  if (sN.includes('قطاع')) return 'مدينة الصدر';
  if (/^ق[\s\d]+/.test(sN)) return 'مدينة الصدر';
  return (value || '').trim();
}

export async function computeDashboardStats(): Promise<DashboardStatsPayload> {
  const [ totalLeaders, totalPersons, sumAgg ] = await Promise.all([
    db.leaders.count(),
    db.persons.count(),
    db.persons.aggregate({ _sum: { votes_count: true } })
  ]);
  const totalVotes = sumAgg._sum.votes_count ?? 0;

  const [ personsGroupedByLeaderName, leadersList, personsGroupedByResidence ] = await Promise.all([
    db.persons.groupBy({ by: ['leader_name'], _count: { _all: true } }),
    db.leaders.findMany({ select: { id: true, full_name: true } }),
    db.persons.groupBy({ by: ['residence'], _count: { _all: true } })
  ]);

  const nameToLeader = new Map<string, { id: number; full_name: string }>();
  for (const l of leadersList) if (l.full_name) nameToLeader.set(l.full_name, { id: l.id, full_name: l.full_name });

  const leadersDistribution = personsGroupedByLeaderName.map((g: any) => {
    const key = typeof g.leader_name === 'string' ? g.leader_name : '';
    const matched = key ? nameToLeader.get(key) : undefined;
    return {
      leaderId: matched?.id ?? null,
      leaderName: matched?.full_name ?? (key?.trim() || 'غير معلوم'),
      count: g._count?._all ?? 0,
    };
  });

  const agg = new Map<string, number>();
  for (const g of personsGroupedByResidence as any[]) {
    const raw = typeof g.residence === 'string' ? g.residence : '';
    const normalized = normalizeResidence(raw);
    const name = normalized.trim();
    if (!name || INVALID_NAMES.has(name)) continue;
    const prev = agg.get(name) || 0;
    agg.set(name, prev + (g._count?._all ?? 0));
  }
  const topAreas = Array.from(agg.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a,b)=> (b.count||0)-(a.count||0))
    .slice(0,3);

  return toPlainNumber({ totalLeaders, totalPersons, totalVotes, leadersDistribution, topAreas });
}

export async function computeDashboardStatsSafe() {
  try { return await computeDashboardStats(); } catch (e) { throw e; }
}
