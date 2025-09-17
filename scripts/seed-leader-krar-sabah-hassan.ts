import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function compactDigits(s?: string | null) {
  if (!s) return null;
  const trimmed = String(s).trim();
  if (trimmed === '—' || trimmed === '-' || trimmed === '=') return '=';
  return trimmed.replace(/\s+/g, '');
}

async function seed() {
  const leaderName = 'كرار صباح حسن';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'أحمد باسم صبار', phone: compactDigits('07854153781'), residence: 'بلديات', workplace: 'كاسب', center_info: 'عائشة', station_number: null, votes_count: 0 },
    { full_name: 'علي سجاد عمار', phone: compactDigits('07854153781'), residence: 'قطاع واحد', workplace: 'كاسب', center_info: 'أكد', station_number: null, votes_count: 0 },
    { full_name: 'حيدر عبد القادر', phone: compactDigits('07854153781'), residence: 'قطع واحد', workplace: 'كاسب', center_info: 'رسول الأعظم', station_number: null, votes_count: 0 },
    { full_name: 'علي عدنان كامل', phone: compactDigits('07854153781'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'عراق جديد', station_number: null, votes_count: 0 },
    { full_name: 'ذو الفقار علي كفيل', phone: compactDigits('07854153781'), residence: 'داخل', workplace: 'كاسب', center_info: 'السجور', station_number: null, votes_count: 0 },
    { full_name: 'حسين علي كاظم', phone: compactDigits('0771346722'), residence: 'داخل', workplace: 'كاسب', center_info: 'طالبين', station_number: null, votes_count: 0 },
    { full_name: 'مهند علي كاظم', phone: compactDigits('07713467220'), residence: 'داخل', workplace: 'كاسب', center_info: 'مسرة', station_number: null, votes_count: 0 },
    { full_name: 'حسن علي كاظم', phone: compactDigits('07713467220'), residence: 'داخل', workplace: 'كاسب', center_info: 'طالبين', station_number: null, votes_count: 0 },
    { full_name: 'غسان سعدون العيبي', phone: compactDigits('07707972656'), residence: 'الحبيبة', workplace: 'مدير عام', center_info: 'مسرة', station_number: null, votes_count: 0 },
    { full_name: 'ذو الفقار سعدون العيبي', phone: compactDigits('07707972656'), residence: 'الحبيبة', workplace: 'دكتور', center_info: 'مسرة', station_number: null, votes_count: 0 },
    { full_name: 'فريد وسعدون العيبي', phone: compactDigits('07707972656'), residence: 'الحبيبة', workplace: 'دكتور', center_info: 'مسرة', station_number: null, votes_count: 0 },
    { full_name: 'همام فلاح حسن', phone: compactDigits('07728405456'), residence: 'الحبيبي', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'موسى فلاح حسن', phone: compactDigits('07728405456'), residence: 'الحبيبة', workplace: 'موظف', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'حسن فلاح حسن', phone: compactDigits('07728405456'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'محسن فلاح حسن', phone: compactDigits('07728405456'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'مهدي صلاح حسن', phone: compactDigits('07705468245'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'باقر صلاح حسن', phone: compactDigits('07705468245'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'محمد باقر حكيم', station_number: null, votes_count: 0 },
    { full_name: 'جعفر صلاح حسن', phone: compactDigits('07705468245'), residence: 'الحبيبه', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'فاطمة صباح حسن', phone: compactDigits('07711625569'), residence: 'الحبيبة', workplace: 'ربه بيت', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'مؤمل صباح حسن', phone: compactDigits('07711625569'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'حيدر صباح حسن', phone: compactDigits('07711625569'), residence: 'الحبيبة', workplace: 'كاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'بيداء سعيد خليل', phone: compactDigits('07711625569'), residence: 'الحبيبة', workplace: 'ربه بيت', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
    { full_name: 'صباح حسن خليل', phone: compactDigits('07711625569'), residence: 'الحبيبة', workplace: 'حاسب', center_info: 'محمد باقر الحكيم', station_number: null, votes_count: 0 },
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
