import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function normalizeDigits(s?: string | null) {
  if (!s) return null;
  const trimmed = String(s).trim();
  if (trimmed === '=' ) return '=';
  if (trimmed === '-' || trimmed === '—') return null;
  // convert Arabic-Indic and Eastern Arabic-Indic digits to ASCII
  const map: Record<string,string> = {
    '\u0660':'0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
    '\u06F0':'0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9',
  };
  let out = '';
  for (const ch of trimmed) {
    if (map[ch]) out += map[ch];
    else if (/\d/.test(ch)) out += ch;
    else if (ch === '+' ) out += ch;
    // skip spaces and other punctuation
  }
  return out === '' ? null : out;
}

async function seed() {
  const leaderName = 'ثامر حسن موسى صديق الحجي';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'فاطمه لطيف خميس', phone: normalizeDigits('٨٩ ٦٧ ٦٧ ٢٨ ٧٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'براء محمد هاشم', phone: normalizeDigits('٨٩ ٦٧ ٦٧ ٢٢ ٧٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عفراء محمد هاشم', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'زينب رحيم محسن', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'زهراء كاظم نعمه', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'كوثر رحيم محسن', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'رغد علاوي كاظم', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'فاطمه الزهراء علاوي', phone: normalizeDigits('١٢ ٧٩ ٣٢ ٦٦ ٧ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'اسيل عامر محمود', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نذير هاشم محمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'هديل هاشم محمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'غدير هاشم محمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'سرور بشير هاشم', phone: normalizeDigits('-'), residence: null, workplace: null, center_info: 'مدرسه النشاط المدرسه', station_number: normalizeDigits('٦ ٣ ٠ ١'), votes_count: 0 },
    { full_name: 'مقاص سعد الله', phone: normalizeDigits('٦٥ ٤٨ ٥ ١ ٢ ١ ٧ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'ابتسام ناجي عطوان', phone: normalizeDigits('٢ ٩ ٧ ٠ ٥٤ ١١ ٨ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نورس بشير هاشم', phone: normalizeDigits('٧٤ ١٧ ٩٧ ١٢ ٨ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي بشير هاشم', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نوري بشير هاشم', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'بشير هاشم احمد', phone: normalizeDigits('٣٢ ٦٥ ٩٨ ٣٥ ٧ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عذراء هاشم احمد', phone: normalizeDigits('٤٨ ٩٦ ٥٢ ٣٢ ٧٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'فراس عدنان احمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'احمد فراس احمد', phone: normalizeDigits('احمد فراس احمد ٧٣ ٢٠ ٤٨ ١٣ ٧ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'دعاء فراس احمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'زهراء فراس احمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نهاد فراس احمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'مصطفى نجم عبود', phone: normalizeDigits('١١ ٥٥ ٨٨ ٤٢ ٨ ٧ ٠'), residence: null, workplace: null, center_info: null, station_number: normalizeDigits('٢٤ ٠ ١'), votes_count: 0 },
    { full_name: 'ايمان عبد الله احمد', phone: normalizeDigits('='), residence: null, workplace: null, center_info: 'مدرسه وهران', station_number: null, votes_count: 0 },
    { full_name: 'مهند ثامر حسن', phone: normalizeDigits('٦ ٠ ٣ ٦ ٩ ٦ ٧ ٧ ٦'), residence: null, workplace: null, center_info: 'متوسطه الزهراء', station_number: normalizeDigits('٦ ٠ ٣ ١'), votes_count: 0 },
    { full_name: 'رائد محمد عبد الغفور', phone: normalizeDigits('١ ٦ ٥ ٣ ٦ ١ ١ ٠ ٩ ٧ ٩ ٠'), residence: null, workplace: null, center_info: 'ثانويه الخلود للبنات', station_number: normalizeDigits('٦ ٣ ٠ ١'), votes_count: 0 },
    { full_name: 'عامر حسن موسى', phone: normalizeDigits('١ ٦ ٥ ٣ ٦ ١ ١ ٠ ٩ ٧ ٠'), residence: null, workplace: null, center_info: 'متوسطه الزهراء', station_number: normalizeDigits('٦ ٢ ٠ ١'), votes_count: 0 },
    { full_name: 'ساهره محمد حسين', phone: normalizeDigits('='), residence: null, workplace: null, center_info: 'متوسطه الزهراء', station_number: normalizeDigits('٦ ٢ ٠ ١'), votes_count: 0 },
    { full_name: 'باسمه فخري محمد علي', phone: normalizeDigits('='), residence: null, workplace: null, center_info: '=', station_number: normalizeDigits('٣ ٤ ٠ ١'), votes_count: 0 },
    { full_name: 'هبه حيدر توفيق', phone: normalizeDigits('٣٣ ٠ ٧ ١ ١ ٦ ٢ ٧ ٧ ٠'), residence: null, workplace: null, center_info: 'متوسطه الزهراء', station_number: normalizeDigits('٦ ٢ ٠ ١'), votes_count: 0 },
    { full_name: 'ايمان حيدر توفيق', phone: normalizeDigits('='), residence: null, workplace: null, center_info: 'مدرسه المفيد', station_number: normalizeDigits('٩ ٢ ٠ ١'), votes_count: 0 },
    { full_name: 'زهراء عبد الرزاق توفيق', phone: normalizeDigits('='), residence: null, workplace: null, center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'زينب عبد الرزاق توفيق', phone: normalizeDigits('='), residence: null, workplace: null, center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'عبد الرزاق توفيق محمد علي', phone: normalizeDigits('٠ ٦ ٠ ٨ ٥ ٤ ٣ ٠ ٧ ٣ ٠'), residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
  ];

  let created = 0;
  for (const p of personsData) {
    const existing = await db.persons.findFirst({ where: { full_name: p.full_name, leader_name: leaderName } });
    if (existing) {
      await db.persons.update({ where: { id: existing.id }, data: {
        residence: p.residence,
        phone: p.phone,
        workplace: p.workplace,
        center_info: p.center_info,
        station_number: p.station_number,
        votes_count: p.votes_count ?? 0,
        leader_id: leader.id,
      }});
    } else {
      await db.persons.create({ data: {
        leader_name: leaderName,
        leader_id: leader.id,
        full_name: p.full_name,
        residence: p.residence,
        phone: p.phone,
        workplace: p.workplace,
        center_info: p.center_info,
        station_number: p.station_number,
        votes_count: p.votes_count ?? 0,
      }});
      created += 1;
    }
  }

  console.log(`Finished seeding persons for leader '${leaderName}'. New created: ${created}`);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(() => db.$disconnect());
