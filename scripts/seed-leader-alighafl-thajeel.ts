import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function compactDigits(s?: string | null) {
  if (!s) return s ?? null;
  const trimmed = s.trim();
  if (trimmed === '=' || trimmed === '-' ) return trimmed;
  // remove spaces
  return trimmed.replace(/\s+/g, '');
}

async function seed() {
  const leaderName = 'علي غافل ثجيل';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'امال عبد النبي كاطع', phone: compactDigits('='), residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 405801', station_number: compactDigits('5 8 0 1'), votes_count: 0 },
    { full_name: 'زينب حسين جلاب', phone: compactDigits('='), residence: '-', workplace: '-', center_info: 'بغداد حي اور', station_number: compactDigits('4 0 5 8 0 1'), votes_count: 0 },
    { full_name: 'ورود علوان جمعه', phone: compactDigits('3 4 7 5 8 9 7 0 7 7 0'), residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 405801', station_number: compactDigits('5 8 0 1'), votes_count: 0 },
    { full_name: 'نوار خير الله مهدي', phone: compactDigits('='), residence: 'بغداد المعامل', workplace: 'ربه بيت', center_info: 'مدرسه الرحمانيه 501401', station_number: compactDigits('1 4 0 1'), votes_count: 0 },
    { full_name: 'ساره خير الله مهدي', phone: compactDigits('4 6 7 1 1 8 3 3 7 7 0'), residence: 'بغداد المعامل', workplace: 'ربه بيت', center_info: 'مدرسه الرحمانيه 501401', station_number: compactDigits('1 4 0 1'), votes_count: 0 },
    { full_name: 'فنر نعيم فليح', phone: compactDigits('8 0 0 8 3 0 8 3 7 7 0'), residence: 'بغداد حي اور', workplace: 'محامي', center_info: 'مدرسه بغداد للبنات 401011', station_number: compactDigits('1 0 1 1'), votes_count: 0 },
    { full_name: 'محمد شاكر حسين', phone: compactDigits('='), residence: 'بغداد المعامل', workplace: 'موظف', center_info: 'مدرسه ابن النديم 607901', station_number: compactDigits('7 9 0 1'), votes_count: 0 },
    { full_name: 'حسين شاكر حسين', phone: compactDigits('4 6 7 1 1 8 3 3 7 7 0'), residence: 'بغداد المعامل', workplace: 'كاسب', center_info: 'مدرسه ابن النديم 607901', station_number: compactDigits('7 9 0 1'), votes_count: 0 },
    { full_name: 'انوار نعيم فليح', phone: compactDigits('='), residence: 'بغداد حي اور', workplace: 'موظف', center_info: 'مدرسه الفرات 301011', station_number: compactDigits('1 0 1 1'), votes_count: 0 },
    { full_name: 'امنيات نعيمه فليح', phone: compactDigits('8 0 0 8 3 0 8 3 7 7 0'), residence: 'بغداد حي اور', workplace: 'موظف', center_info: 'مدرسه الفرات 301011', station_number: compactDigits('1 0 1 1'), votes_count: 0 },
    { full_name: 'احمد علي حسين', phone: compactDigits('='), residence: 'بغداد الحميديه', workplace: 'كاسب', center_info: 'مدرسه الياسمين 606901', station_number: compactDigits('6 9 0 1'), votes_count: 0 },
    { full_name: 'علي حسين جباره', phone: compactDigits('='), residence: 'بغداد الحميديه', workplace: 'متقاعد', center_info: 'مدرسه الياسمين 606901', station_number: compactDigits('6 9 0 1'), votes_count: 0 },
    { full_name: 'هبه علي حسين', phone: compactDigits('2 2 9 6 7 3 8 3 8 7 0'), residence: 'بغداد الحميديه', workplace: 'ربه بيت', center_info: 'مدرسه الياسمين 606901', station_number: compactDigits('6 9 0 1'), votes_count: 0 },
    { full_name: 'منال قاسم محمد صالح', phone: compactDigits('3 4 7 5 8 9 7 0 7 7 0'), residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 405801', station_number: compactDigits('5 8 0 1'), votes_count: 0 },
    { full_name: 'كرار علي غافل', phone: compactDigits('0 3 4 2 4 5 9 3 7 7 0'), residence: 'بغداد حي اور', workplace: 'مهندس', center_info: 'مدرسه اليقظه 405801', station_number: compactDigits('5 8 0 1'), votes_count: 0 },
    { full_name: 'محمد عبد الخالق فرج', phone: compactDigits('1 3 3 9 5 3 5 0 7 7 0'), residence: 'بغداد الرصافه', workplace: 'كاسب', center_info: 'مدرسه علي الاكبر 204804', station_number: compactDigits('4 8 0 4'), votes_count: 0 },
    { full_name: 'حيدر عبد الزهره جبار', phone: compactDigits('2 2 9 6 7 3 8 3 8 7 0'), residence: 'بغداد الحميديه', workplace: 'كاسب', center_info: 'مدرسه علي الاكبر 800904', station_number: compactDigits('0 9 0 4'), votes_count: 0 },
    { full_name: 'ندى خالد عجيل', phone: compactDigits('0 0 8 0 2 5 0 1 7 7 0'), residence: 'بغداد الحميديه', workplace: 'ربه بيت', center_info: 'مدرسه ثوره الاسلام 700903', station_number: compactDigits('0 9 0 3'), votes_count: 0 },
    { full_name: 'نجلاء عبد الزهره حسين', phone: compactDigits('='), residence: 'بغداد الحميديه', workplace: 'ربه بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'فاطمه الزهراء فلاح فريخ', phone: compactDigits('='), residence: 'بغداد الاورفلي', workplace: 'ربه بيت', center_info: 'مدرسه ثوره الاسلام 700903', station_number: compactDigits('0 9 0 3'), votes_count: 0 },
    { full_name: 'افراح كاظم رسن', phone: compactDigits('='), residence: 'بغداد الاورفلي', workplace: 'ربه بيت', center_info: 'مدرسه علي الاكبر 800904', station_number: compactDigits('0 9 0 4'), votes_count: 0 },
    { full_name: 'فاطمه حسين حسن', phone: compactDigits('='), residence: 'بغداد الاورفلي', workplace: 'ربه بيت', center_info: compactDigits('7 0 0 9 0 3'), station_number: compactDigits('0 9 0 3'), votes_count: 0 },
    { full_name: 'علي حميد داوود', phone: compactDigits('='), residence: 'بغداد الحميديه', workplace: 'عامل', center_info: 'مدرسه ثوره الاسلام 800904', station_number: compactDigits('0 9 0 4'), votes_count: 0 },
    { full_name: 'قاسم كاظم رسن', phone: compactDigits('='), residence: 'بغداد الاورفلي', workplace: 'موظف', center_info: 'مدرسه ثوره الاسلام 700903', station_number: compactDigits('0 9 0 3'), votes_count: 0 },
    { full_name: 'علي حيدر جواد', phone: compactDigits('='), residence: 'بغداد الاورفلي', workplace: 'عامل', center_info: 'مدرسه تونس 500211', station_number: compactDigits('0 2 1 1'), votes_count: 0 },
    { full_name: 'سناء لطيف حسين', phone: compactDigits('='), residence: 'بغداد الحميديه', workplace: 'ربه بيت', center_info: 'مدرسه علي الاكبر 800904', station_number: compactDigits('0 9 0 4'), votes_count: 0 },
    { full_name: 'احمد حميد داوود', phone: compactDigits('2 2 9 6 7 3 8 3 8 7 0'), residence: 'بغداد الحميديه', workplace: 'كاسب', center_info: 'مدرسه علي الاكبر 800904', station_number: compactDigits('0 9 0 4'), votes_count: 0 },
    { full_name: 'نزهان جاسم محمد', phone: compactDigits('3 4 7 5 8 9 7 0 7 7 0'), residence: 'بغداد الرصافه', workplace: 'كاسب', center_info: 'مدرسه المعرفه 1094931', station_number: compactDigits('4 9 3 1'), votes_count: 0 },
    { full_name: 'عبد الله يوسف محمد', phone: compactDigits('='), residence: 'بغداد الرصافه', workplace: 'كاسب', center_info: 'مدرسه النهروان 508401', station_number: compactDigits('8 4 0 1'), votes_count: 0 },
    { full_name: 'صباح قاسم علي', phone: compactDigits('2 2 9 6 7 3 8 3 8 7 0'), residence: compactDigits('2 2 9 6 7 3 8 3 8 7 0'), workplace: 'بغداد الرصافه', center_info: 'مدرسه الرصافي 405291', station_number: compactDigits('5 2 9 1'), votes_count: 0 },
    { full_name: 'عماد الدين عبد الحسين فضل', phone: compactDigits('='), residence: 'بغداد الكرخ', workplace: 'متقاعد', center_info: 'مدرسه دجله 316201', station_number: compactDigits('6 2 0 1'), votes_count: 0 },
    { full_name: 'علي زغير حسين', phone: compactDigits('3 4 7 5 8 9 7 0 7 7 0'), residence: 'بغداد حي اور', workplace: 'كاسب', center_info: 'مدرسه اليقظه 305801', station_number: compactDigits('5 8 0 1'), votes_count: 0 },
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
