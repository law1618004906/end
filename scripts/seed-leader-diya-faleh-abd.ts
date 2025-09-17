import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function compactDigits(s?: string | null) {
  if (!s) return null;
  const trimmed = String(s).trim();
  if (trimmed === '—' || trimmed === '-' || trimmed === '=') return '=';
  return trimmed.replace(/\s+/g, '');
}

async function seed() {
  const leaderName = 'ضياء فالح عبد';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'محمد يوسف حسب الله', phone: compactDigits('0 7 4 0 3 0 1 2 7 7 0'), residence: 'العبيدي', workplace: 'عسكري', center_info: '3 0 1 1 1 1', station_number: 'تصويت خاص', votes_count: 0 },
    { full_name: 'نبيل مهدي حسين', phone: compactDigits('3 3 4 9 7 0 2 3 7 7 0'), residence: 'العبيدي', workplace: 'عسكري', center_info: '1 0 7 1 1 1', station_number: null, votes_count: 0 },
    { full_name: 'ابتسام هليل لازم', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '4 0 1 9 0 2', station_number: null, votes_count: 0 },
    { full_name: 'علاء كاطع مولى', phone: compactDigits('9 3 8 6 1 8 4 7 7 0'), residence: 'العبيدي', workplace: 'عسكري', center_info: '1 0 1 1 1 2', station_number: 'تصويت خاص', votes_count: 0 },
    { full_name: 'حيدر صلاح حسن', phone: compactDigits('='), residence: 'العبيدي', workplace: 'طالب', center_info: '=', station_number: '4', votes_count: 0 },
    { full_name: 'صلاح حسن رشك', phone: compactDigits('6 3 2 7 5 4 4 1 7 7 0'), residence: 'العبيدي', workplace: 'موظف كهرباء', center_info: '6 0 1 1 1 1', station_number: '4', votes_count: 0 },
    { full_name: 'كافي وادي حاوي', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '2 0 1 1 1 1', station_number: '6', votes_count: 0 },
    { full_name: 'ندى احمد صباح', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '1 0 1 1 1 1', station_number: '7', votes_count: 0 },
    { full_name: 'ابراهيم كريم عبد', phone: compactDigits('='), residence: 'العبيدي', workplace: 'كاسب', center_info: '2 0 1 1 1 1', station_number: null, votes_count: 0 },
    { full_name: 'خذها كامل محمود', phone: compactDigits('='), residence: 'العبيدي', workplace: 'موظف', center_info: '7 0 1 1 1 2', station_number: '7', votes_count: 0 },
    { full_name: 'حيدر موسى عبد', phone: compactDigits('='), residence: 'العبيدي', workplace: 'كاسب', center_info: '=', station_number: null, votes_count: 0 },
    { full_name: 'موسى عبد الكريم', phone: compactDigits('9 9 6 0 7 6 1 1 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '7 0 1 1 1 2', station_number: '6', votes_count: 0 },
    { full_name: 'محمد باقر عباس علي', phone: compactDigits('='), residence: 'العبيدي', workplace: 'طالب', center_info: '1 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'منتهى شنيشل عسكر', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '1 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'عباس علي حسين', phone: compactDigits('عباس علي حسين 9 9 0 4 0 3 1 1 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '1 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'حارث ستار مزاحم', phone: compactDigits('9 9 8 1 0 2 8 1 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '5 0 1 1 1 1', station_number: null, votes_count: 0 },
    { full_name: 'حسن عمار موسى', phone: compactDigits('='), residence: 'العبيدي', workplace: 'كاسب', center_info: '2 0 1 1 1 1', station_number: '6', votes_count: 0 },
    { full_name: 'حنين عمر موسى', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '2 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'زهراء جاسم محمد', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '1 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'حسنه علي محسن', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '2 0 1 1 1 1', station_number: '2', votes_count: 0 },
    { full_name: 'عذراء كاظم علي', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '2 0 1 1 1 1', station_number: null, votes_count: 0 },
    { full_name: 'كاظم عمار موسى', phone: compactDigits('6 4 8 4 9 6 0 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '2 0 1 1 1', station_number: null, votes_count: 0 },
    { full_name: 'طيبه مهدي صاحب', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '2 0 0 9 0 1', station_number: null, votes_count: 0 },
    { full_name: 'علي قاسم عباس', phone: compactDigits('0 5 7 7 8 7 1 6 7 7 0'), residence: 'العبيدي', workplace: 'عسكري', center_info: '4 0 8 9 0 1', station_number: 'خاص', votes_count: 0 },
    { full_name: 'حسين علاء محمود', phone: compactDigits('='), residence: 'العبيدي', workplace: 'كاسب', center_info: '1 0 1 1 1 1', station_number: '9', votes_count: 0 },
    { full_name: 'سجاد علاء محمود', phone: compactDigits('='), residence: 'العبيدي', workplace: 'طالب', center_info: '2 0 1 1 1', station_number: '5', votes_count: 0 },
    { full_name: 'العاب محمود شكر', phone: compactDigits('5 7 1 0 8 6 3 1 7 7 0'), residence: 'العبيدي', workplace: 'موظف', center_info: '1 0 1 1 1 1', station_number: '5', votes_count: 0 },
    { full_name: 'رياض ستار مزاحم', phone: compactDigits('5 0 3 7 8 4 5 1 7 7 0'), residence: 'العبيدي', workplace: 'موظف تربيه', center_info: '=', station_number: '6', votes_count: 0 },
    { full_name: 'حسين محمد محمد ابراهيم', phone: compactDigits('='), residence: 'العبيدي', workplace: 'طالب', center_info: '1 1 1 1 0 5', station_number: 'وصل', votes_count: 0 },
    { full_name: 'دعاء محمد محمد ابراهيم', phone: compactDigits('='), residence: 'العبيدي', workplace: 'طالب', center_info: '=', station_number: 'وصل', votes_count: 0 },
    { full_name: 'بدريه كاظم سفيح', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '5 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'محمد محمد ابراهيم محمد', phone: compactDigits('0 4 4 9 0 9 1 7 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '5 0 1 1 1 1', station_number: 'وصل', votes_count: 0 },
    { full_name: 'عامر جاري غايب', phone: compactDigits('2 2 6 0 9 0 2 1 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '2 0 1 1 1 1', station_number: '9', votes_count: 0 },
    { full_name: 'اميره محمود شكر', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '1 0 1 1 1 1 9', station_number: null, votes_count: 0 },
    { full_name: 'عبد الله محمد سلطان', phone: compactDigits('4 9 8 2 1 7 6 4 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '3 0 1 1 1 1', station_number: '7', votes_count: 0 },
    { full_name: 'مازن بلاسم برغش', phone: compactDigits('4 9 8 2 1 7 6 4 7 7 0'), residence: 'العبيدي', workplace: 'كاسب', center_info: '2 0 1 1 1 1', station_number: 'تصويت خاص', votes_count: 0 },
    { full_name: 'انتصار حاتم عبد الحميد', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '=', station_number: '4', votes_count: 0 },
    { full_name: 'علاء برغش نجي', phone: compactDigits('3 3 9 6 7 2 0 4 7 7 0'), residence: 'العبيدي', workplace: 'موظف نفط', center_info: '1 1 1 1 0 7', station_number: '1', votes_count: 0 },
    { full_name: 'ميساء صباح جواد', phone: compactDigits('='), residence: 'العبيدي', workplace: 'ربه بيت', center_info: '1 1 1 1 0 2', station_number: '1 0', votes_count: 0 },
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
