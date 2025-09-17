import { NextResponse } from "next/server";
// استخدم نفس عميل Prisma المشترك في المشروع
import db from "@/lib/db";

async function getSqlite() {
  const sqlite3mod = await import('sqlite3');
  const sqlite3 = sqlite3mod.default || sqlite3mod;
  const { open } = await import('sqlite');
  return { sqlite3, open };
}

// محول عميق لتحويل BigInt إلى Number قبل الإرجاع (نفس النهج المستخدم سابقاً)
function toPlainNumber(value: unknown): any {
  if (typeof value === "bigint") return Number(value);
  if (Array.isArray(value)) return value.map(toPlainNumber);
  if (value && typeof value === "object") {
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
  // استخدم sqlite مباشرة لقراءة القيم من ملف الـ DB
  const dbUrl = process.env.DATABASE_URL as string;
  const dbPath = dbUrl && dbUrl.startsWith('file:') ? dbUrl.replace(/^file:/, '') : dbUrl;
  const { sqlite3, open } = await getSqlite();
  const sqlDb = await open({ filename: dbPath, driver: sqlite3.Database });

  const totalLeadersRaw: any = await sqlDb.all('SELECT COUNT(*) AS c FROM leaders;');
  if (process.env.NODE_ENV !== "production") console.log("raw totalLeadersRaw:", totalLeadersRaw);
  const totalLeaders = Number(totalLeadersRaw?.[0]?.c ?? 0);

  const totalPersonsRaw: any = await sqlDb.all('SELECT COUNT(*) AS c FROM persons;');
  if (process.env.NODE_ENV !== "production") console.log("raw totalPersonsRaw:", totalPersonsRaw);
  const totalPersons = Number(totalPersonsRaw?.[0]?.c ?? 0);

  const sumRaw: any = await sqlDb.all('SELECT COALESCE(SUM(votes_count),0) AS sum FROM persons;');
  if (process.env.NODE_ENV !== "production") console.log("raw sumRaw:", sumRaw);
  const totalVotes = Number(sumRaw?.[0]?.sum ?? 0);

    // توزيع الأشخاص حسب leader_name
    const personsGroupedByLeaderNameRaw: any = await sqlDb.all(
      `SELECT leader_name, COUNT(*) AS cnt FROM persons GROUP BY leader_name;`
    );
    if (process.env.NODE_ENV !== "production") console.log("raw personsGroupedByLeaderNameRaw:", personsGroupedByLeaderNameRaw);

    // خريطة الأسماء الحقيقية للقادة
  const leadersList = await sqlDb.all('SELECT id, full_name FROM leaders;');
  if (process.env.NODE_ENV !== "production") console.log("leadersList length:", leadersList.length);
    const nameToLeader = new Map<string, { id: number; full_name: string }>();
    for (const l of leadersList) {
      if (l.full_name) nameToLeader.set(l.full_name, { id: l.id, full_name: l.full_name });
    }

    const leadersDistribution = (personsGroupedByLeaderNameRaw || []).map((g: any) => {
      const key = typeof g.leader_name === "string" ? g.leader_name : "";
      const matched = key ? nameToLeader.get(key) : undefined;
      return {
        leaderId: matched?.id ?? null,
        leaderName: matched?.full_name ?? (key?.trim() || "غير معلوم"),
        count: Number(g.cnt ?? 0),
      };
    });

    // أعلى المناطق حسب residence
    const personsGroupedByResidenceRaw: any = await sqlDb.all(
      `SELECT residence, COUNT(*) AS cnt FROM persons GROUP BY residence;`
    );

    const INVALID_NAMES = new Set([
      'غير معلوم','غير معروف','مجهول','N/A','NA','-','--','—','null','undefined','لا يوجد','بدون','',
    ]);

    const normalizeResidence = (value: string): string => {
      let s = (value || '').trim();
      if (!s) return '';

      // إزالة التشكيل
      const removeDiacritics = (txt: string) => txt.replace(/[\u064B-\u0652]/g, '').replace(/\u0640/g, '');
      // توحيد الألف وأنواعها
      const arNorm = (txt: string) => txt.replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[ؤئ]/g, 'و');
      // استبدال علامات الترقيم بمسافة
      const dePunct = (txt: string) => txt.replace(/[\/\-_.،()+]+/g, ' ');

      s = removeDiacritics(s);
      s = arNorm(s);
      s = dePunct(s);
      s = s.replace(/\s+/g, ' ').trim();
      let sN = s.toLowerCase();

      // تجاهل 'ال' التعريف في بداية الكلمات
      sN = sN.replace(/(^|\s)ال(?=\S)/g, ' ');
      // تجاهل حرف التاء المربوطة 'ة' إن وُجد
      sN = sN.replace(/ة/g, '');
      // مسح فراغات زائدة بعد التعديلات
      sN = sN.replace(/\s+/g, ' ').trim();

      // قواعد خاصة للتجميع
      // مدينة الصدر: أي ذكر مشتق من 'صدر' أو صيغ مختصرة مثل 'م', 'م/', 'م-' أو 'قطاع' أو 'ق<number>'
      if (/(^|\s)(م[\s\/\.-]*صدر|صدر|مدين\s*الصدر|مدينه\s*الصدر)(\s|$)/i.test(sN)) return 'مدينة الصدر';
      if (sN.includes('قطاع')) return 'مدينة الصدر';
      if (/\bق\s*\d+\b/.test(sN) || /^ق\d+/i.test(sN) || /^ق\s*\d+/i.test(sN)) return 'مدينة الصدر';

      // توحيد منطقة 'الشعب' لعدة مرادفات
      // أمثلة: حي التجار، الشعب زراعي، حي الصحه، سوق شلال، سوق شلال، 'شعب' عامة
      if (sN.includes('تجار') || sN.includes('شعب') || sN.includes('زراعي') || sN.includes('صح') || sN.includes('شلال') || sN.includes('سوق')) {
        return 'الشعب';
      }

      // الكمالية وكمالية يجب أن تُعامل كمكان واحد
      if (sN.includes('كمل') || sN.includes('كماليه') || sN.includes('كمالية')) return 'الكمالية';

      // عبيدي و ال عبيدي -> عبيدي
      if (sN.includes('عبيدي')) return 'عبيدي';

      return (sN || '').trim();
    };

    const agg = new Map<string, number>();
    for (const g of (personsGroupedByResidenceRaw || [])) {
      const name = normalizeResidence(String(g.residence || ''));
      if (!name || INVALID_NAMES.has(name)) continue;
      const prev = agg.get(name) || 0;
      agg.set(name, prev + Number(g.cnt ?? 0));
    }

  await sqlDb.close();

    const topAreas = Array.from(agg.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 3);

    const payload = {
      totalLeaders,
      totalPersons,
      totalVotes,
      leadersDistribution,
      topAreas,
    };

    const result = toPlainNumber(payload);
    if (process.env.NODE_ENV !== "production") console.log("[/api/dashboard/stats] payload:", payload);
    return NextResponse.json(result, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[/api/dashboard/stats] error:", err);
    return NextResponse.json({ error: "Failed to compute dashboard stats" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
