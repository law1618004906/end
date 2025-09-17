import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function compactDigits(s?: string | null) {
  if (!s) return null;
  const trimmed = String(s).trim();
  if (trimmed === '=' || trimmed === '-' || trimmed === '—') return '=';
  const cleaned = trimmed.replace(/\s+/g, '');
  return cleaned === '' ? null : cleaned;
}

async function seed() {
  const leaderName = 'مصطفى صادق علوان اللامي';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'حسين علوان حاتم', phone: compactDigits('—'), residence: 'بغداد', workplace: 'حشد', center_info: 'مدرسة الكميت', station_number: null, votes_count: 0 },
    { full_name: 'تحرير علوان حاتم', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة أكد', station_number: null, votes_count: 0 },
    { full_name: 'سندس علوان حاتم', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'احمد عبد الله حريب', phone: compactDigits('—'), residence: 'بغداد', workplace: 'منتسب داخلي', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عباس عبد الله حريب', phone: compactDigits('26066163770'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'كاظمية عبد الخليفة', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حاتم علوان حاتم', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة الكميت', station_number: null, votes_count: 0 },
    { full_name: 'كرار علوان حاتم', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة سلمان المؤمنين', station_number: null, votes_count: 0 },
    { full_name: 'خالد سعدون', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'رعد كريم جابر', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حاتم كريم جابر', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي كريم جابر', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'باسم كريم جابر', phone: compactDigits('—'), residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة البيارق', station_number: null, votes_count: 0 },
    { full_name: 'رحمن كريم جابر', phone: compactDigits('26066163770'), residence: 'بغداد', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'فاطمة علي عناس', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'صبيحة خلف غضبان', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي عناس بدن', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'زينب علي عناس', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حسن علي عناس', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'محمد باقر علي', phone: compactDigits('0262542677709'), residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة المروة', station_number: '17', votes_count: 0 },
    { full_name: 'علي عباس شنيشل', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'مريم عباس شنيشل', phone: compactDigits('—'), residence: 'بغداد', workplace: 'ربة بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حسن عباس شنيشل', phone: compactDigits('—'), residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'احمد عباس شنيشل', phone: compactDigits('82441971770'), residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة دجلة', station_number: null, votes_count: 0 },
    { full_name: 'رحيمة كريم جابر', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'فاطمة تسجيل فاخر', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'تسجيل فاخر غضبان', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حيدر تسجيل فاخر', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'مدرس', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حيدر تسجيل فاخر', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'مدرس', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'طالب حافظ', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسة سلمان المحمدي', station_number: null, votes_count: 0 },
    { full_name: 'صادق حافظ', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حوراء صادق علوان', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'جعفر حافظ', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف داخلي', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'جعفر حافظ', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف داخلي', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي جاسم مناتي', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف داخلي', center_info: 'تصويت خاص', station_number: null, votes_count: 0 },
    { full_name: 'زينب محمود باسم', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نور صادق علوان', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'محمود باسم كريم', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'موظف', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'كاظمية علي كريم', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي صادق علوان', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'اسماء صحن كريم', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'زينب منتصر سعدون', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حيدر صادق علوان', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'موسى جعفر صادق', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'فاطمة كاظم خلف', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'جعفر صادق علوان', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'باسمة كريم جابر', phone: compactDigits('—'), residence: 'م الصدر', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'صادق علوان حاتم', phone: compactDigits('—'), residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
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
