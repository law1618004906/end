import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function compactDigits(s?: string | null) {
  if (!s) return null;
  const trimmed = String(s).trim();
  if (trimmed === '—' || trimmed === '-' || trimmed === '–' || trimmed === '=') return '=';
  return trimmed.replace(/\s+/g, '');
}

async function seed() {
  const leaderName = 'احمد محمد جبان صكبان';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'زكي وليد مذكور', phone: compactDigits('0 9 9 6 1 1 7 6 7 7 0'), residence: '–', workplace: 'كاسب', center_info: 'مدرسة النيران', station_number: null, votes_count: 1 },
    { full_name: 'فضيلة عبد الواحد', phone: compactDigits('='), residence: '–', workplace: null, center_info: 'مدرسة الرائد', station_number: null, votes_count: 1 },
    { full_name: 'داوود سالم عبد الله', phone: compactDigits('4 0 2 9 9 5 7 2 7 7 0'), residence: '–', workplace: null, center_info: 'مدرسة النيران', station_number: null, votes_count: 1 },
    { full_name: 'محمد اكرم محمد', phone: compactDigits('3 0 2 8 4 9 9 3 7 7 0'), residence: '–', workplace: 'كاسب', center_info: 'مدرسة محمد الحليب', station_number: null, votes_count: 2 },
    { full_name: 'مصطفى سمير كاظم', phone: compactDigits('7 1 3 8 6 1 6 7 7 7 0'), residence: '–', workplace: 'كاسب', center_info: 'مدرسة النيران', station_number: null, votes_count: 2 },
    { full_name: 'دعاء رحيم مريوش', phone: compactDigits('7 1 3 8 6 1 6 7 7 7 0'), residence: '–', workplace: null, center_info: null, station_number: null, votes_count: 1 },
    { full_name: 'دعاء رحيم مريوش', phone: compactDigits('–'), residence: '–', workplace: null, center_info: '=', station_number: null, votes_count: 2 },
    { full_name: 'إسراء رحيم مريوش', phone: compactDigits('–'), residence: '–', workplace: 'ربة بيت', center_info: '=', station_number: null, votes_count: 1 },
    { full_name: 'رحيم مريوش حمز', phone: compactDigits('–'), residence: '–', workplace: null, center_info: '=', station_number: null, votes_count: 1 },
    { full_name: 'مصطفى رحيم مريوش', phone: compactDigits('3 6 2 9 1 0 4 2 7 7 0'), residence: 'قطاع 72', workplace: 'كاسب', center_info: null, station_number: 'مدرسة الوسام', votes_count: 1 },
    { full_name: 'بسنه رشك زمام', phone: compactDigits('–'), residence: '–', workplace: null, center_info: '=', station_number: null, votes_count: 3 },
    { full_name: 'تقي وليد مذكور', phone: compactDigits('5 8 2 1 7 5 8 4 7 7 0'), residence: '–', workplace: null, center_info: 'مدرسة النيران', station_number: null, votes_count: 1 },
    { full_name: 'حسن سالم عبد الله', phone: compactDigits('–'), residence: '–', workplace: null, center_info: 'مدرسة الرائد', station_number: null, votes_count: 3 },
    { full_name: 'يوسف محمد موحان', phone: compactDigits('6 4 8 4 2 6 6 3 7 7 0'), residence: '–', workplace: null, center_info: 'مدرسة الحواريين', station_number: null, votes_count: 1 },
    { full_name: 'علي باسم عبد', phone: compactDigits('–'), residence: '–', workplace: null, center_info: '=', station_number: null, votes_count: 2 },
    { full_name: 'سجاد جبار مذكور', phone: compactDigits('–'), residence: '–', workplace: null, center_info: 'مدرسة النيران', station_number: '4', votes_count: 3 },
    { full_name: 'جعفر رشك', phone: compactDigits('–'), residence: '–', workplace: null, center_info: 'مدرسة الحواريين', station_number: null, votes_count: 1 },
    { full_name: 'مصطفى وليد مذكور', phone: compactDigits('–'), residence: '–', workplace: null, center_info: 'مدرسة النيران', station_number: null, votes_count: 2 },
    { full_name: 'ابراهيم رشك', phone: compactDigits('–'), residence: '–', workplace: null, center_info: 'مدرسة العدالة', station_number: null, votes_count: 3 },
    { full_name: 'نسلم صادق رشك', phone: compactDigits('–'), residence: '–', workplace: null, center_info: '=', station_number: null, votes_count: 2 },
    { full_name: 'عقيل صادق رشك', phone: compactDigits('–'), residence: '–', workplace: null, center_info: 'مدرسة الحوارين', station_number: null, votes_count: 3 },
    { full_name: 'نجاه حسان سلمان', phone: compactDigits('='), residence: 'الدسيم', workplace: null, center_info: '=', station_number: null, votes_count: 2 },
    { full_name: 'ابتسام عدنان سعيد', phone: compactDigits('='), residence: 'الدسيم', workplace: 'ربة بيت', center_info: null, station_number: 'مدرسة النيران', votes_count: 2 },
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
