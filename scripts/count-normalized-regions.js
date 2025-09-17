// count-normalized-regions.js
// يطبّق قواعد التطبيع نفسها الموجودة في route.ts ثم يحسب عدد المناطق الموحّدة
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const INVALID_NAMES = new Set([
  'غير معلوم','غير معروف','مجهول','N/A','NA','-','--','—','null','undefined','لا يوجد','بدون','',
]);

function normalizeResidence(value) {
  let s = (value || '').trim();
  if (!s) return '';
  const removeDiacritics = (txt) => txt.replace(/[\u064B-\u0652]/g, '').replace(/\u0640/g, '');
  const arNorm = (txt) => txt.replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/[ؤئ]/g, 'و');
  const dePunct = (txt) => txt.replace(/[\/\-_.،()+]+/g, ' ');
  s = removeDiacritics(s);
  s = arNorm(s);
  s = dePunct(s);
  s = s.replace(/\s+/g, ' ').trim();
  let sN = s.toLowerCase();
  sN = sN.replace(/(^|\s)ال(?=\S)/g, ' ');
  sN = sN.replace(/ة/g, '');
  sN = sN.replace(/\s+/g, ' ').trim();
  if (/(^|\s)(م[\s\/\.-]*صدر|صدر|مدين\s*الصدر|مدينه\s*الصدر)(\s|$)/i.test(sN)) return 'مدينة الصدر';
  if (sN.includes('قطاع')) return 'مدينة الصدر';
  if (/\bق\s*\d+\b/.test(sN) || /^ق\d+/i.test(sN) || /^ق\s*\d+/i.test(sN)) return 'مدينة الصدر';
  if (sN.includes('تجار') || sN.includes('شعب') || sN.includes('زراعي') || sN.includes('صح') || sN.includes('شلال') || sN.includes('سوق')) return 'الشعب';
  if (sN.includes('كمل') || sN.includes('كماليه') || sN.includes('كمالية')) return 'الكمالية';
  if (sN.includes('عبيدي')) return 'عبيدي';
  return (sN || '').trim();
}

(async function main(){
  try {
    const dbUrl = process.env.DATABASE_URL || 'file:./prisma-data/production.db';
    const dbPath = dbUrl && dbUrl.startsWith('file:') ? dbUrl.replace(/^file:/, '') : dbUrl;
    const sqlDb = await open({ filename: dbPath, driver: sqlite3.Database });
    const rows = await sqlDb.all('SELECT residence FROM persons;');
    const agg = new Map();
    for (const r of rows) {
      const raw = String(r.residence || '').trim();
      const norm = normalizeResidence(raw);
      if (!norm || INVALID_NAMES.has(norm)) continue;
      agg.set(norm, (agg.get(norm) || 0) + 1);
    }
    // sort by count desc
    const arr = Array.from(agg.entries()).map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count);
    console.log(JSON.stringify({ totalDistinctNormalized: arr.length, top: arr.slice(0,50) }, null, 2));
    await sqlDb.close();
  } catch (err) {
    console.error('error', err);
    process.exit(2);
  }
})();
