import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function normPhone(p: any) {
  if (p === null || p === undefined) return null;
  const s = String(p).trim();
  if (s === '=' || s === '-') return s;
  return s.replace(/\s+/g, '');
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

  const personsData: Array<Record<string, any>> = [
    { full_name: 'رضا علاءخريبط', phone: '1 6 4 6 4 9 1 8 7 7 0', residence: 'بغداد الاورفلي بغداد الاورفلي', workplace: 'طالب', center_info: 'مدرسه الرازي 7 0 0 9 0 4', station_number: '0 9 0 4', votes_count: 1 },
    { full_name: 'وسام حسين حسن', phone: '=', residence: 'بغداد الاورفلي', workplace: 'متقاعد', center_info: 'مدرسه ثوره الاسلام 7 0 0 9 0 3', station_number: '0 9 0 3', votes_count: 1 },
    { full_name: 'حسين حسن محيبس', phone: '=', residence: 'الاورفلي', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'نوراء فلاح فريخ', phone: '=', residence: 'بغداد الرصافه', workplace: 'ربه بيت', center_info: 'مدرسه ثوره الاسلام 7 0 0 9 0 3', station_number: '0 9 0 3', votes_count: 1 },
    { full_name: 'جنان خليل يونس', phone: '1 6 4 6 4 9 1 8 7 7 0', residence: 'بغداد الرصافه', workplace: 'ربه بيت', center_info: 'مدرسه دار الحكمه 5 0 3 8 0 3', station_number: '3 8 0 3', votes_count: 1 },
    { full_name: 'حنان فرحان حسن', phone: '1 6 4 6 4 9 1 8 7 7 0', residence: 'بغداد جميله', workplace: 'ربه بيت', center_info: 'مدرسه كافل اليتيم 6 0 0 9 0 3', station_number: '0 9 0 3', votes_count: 1 },
    { full_name: 'فائزه فالح حسن', phone: '2 6 1 9 8 0 5 1 7 7 0', residence: 'بغداد حي اور', workplace: 'موظف', center_info: 'مدرسه الاستقامه 8 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'حيدر سعد راضي', phone: '=', residence: 'بغداد جميله', workplace: 'طالب', center_info: 'مدرسه اشور 5 0 6 8 0 1', station_number: '6 8 0 1', votes_count: 1 },
    { full_name: 'فلاح حسن نزيل', phone: '=', residence: 'بغداد جميله', workplace: 'كاسب', center_info: 'مدرسه ذات السلاسل 5 0 0 0 1 1', station_number: '0 0 1 1', votes_count: 1 },
    { full_name: 'علي فالح حسين', phone: '=', residence: '-', workplace: 'موظف', center_info: 'مدرسه ابن رشد 6 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'ضمياء صالح حسن', phone: '=', residence: '-', workplace: 'ربه بيت', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'شيماء فالح حسن', phone: '=', residence: 'بغداد الشعب', workplace: 'موظف', center_info: 'مدرسه ابو الرشد 6 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'فاضل حسين جبر', phone: '=', residence: 'بغداد الشعب', workplace: 'كاسب', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'بلال فاضل حسين', phone: '=', residence: '-', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'سعاد عبد صبيح', phone: '=', residence: 'بغداد الشعب', workplace: 'ربه بيت', center_info: 'مدرسه فدك 0 1 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'نجلاء عبد صبيح', phone: '=', residence: 'شعب', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'اسلام سعد راضي', phone: '=', residence: 'شعب', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'سعد راضي صبيح', phone: '=', residence: 'الشعب', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'علياء ابراهيم جداخ', phone: '=', residence: 'بغداد الشعب', workplace: '-', center_info: 'مدرسه اشور 5 0 6 8 0 1', station_number: '6 8 0 1', votes_count: 1 },
    { full_name: 'علي صلاح حسن', phone: '=', residence: 'بغداد جميله', workplace: 'طالب', center_info: 'مدرسه ذات السلاسل 5 0 0 1 1', station_number: '0 0 1 1', votes_count: 1 },
    { full_name: 'صلاح حسن نزيل', phone: '=', residence: 'بغداد حي اور', workplace: 'كاسب', center_info: 'مدرسه محمد باقر الصدر 8 0 7 8 0 1', station_number: '6 8 0 1', votes_count: 1 },
    { full_name: 'خلود كاظم جبار', phone: '=', residence: '-', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'ايسر سعد راضي', phone: '=', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه ابن رشاد 6 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'نجيه عبد صبيح', phone: '3 1 9 3 3 5 5 0 7 7 0', residence: 'الراشديه', workplace: 'ربه بيت', center_info: 'مدرسه ام البنين 2 0 4 8 0 4', station_number: '4 8 0 4', votes_count: 1 },
    { full_name: 'حوراء علي زغير', phone: '=', residence: 'بغداد حي اور', workplace: 'طالب', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'نبالي محمد غافل', phone: '=', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'حيدر احمد غافل', phone: '=', residence: '-', workplace: 'طالب', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'ساره علي غافل', phone: '=', residence: '-', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'شاكر باسم حمود', phone: '=', residence: 'بغداد حي اور', workplace: 'مهندس', center_info: 'مدرسه الفيروان 1 0 8 8 0 1', station_number: '8 8 0 1', votes_count: 1 },
    { full_name: 'انفال احمد غافل', phone: '4 3 5 7 8 9 7 0 7 7 0', residence: 'بغداد حي اور', workplace: 'طالب', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'خديجه غافل ثجيل', phone: '=', residence: '-', workplace: 'ربه بيت', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'حبيب سلمان جودة', phone: '=', residence: 'بغداد حي اور', workplace: 'متقاعد', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'محمد حبيب سلمان', phone: '2 2 6 9 3 7 3 8 8 7 0', residence: 'بغداد حي اور', workplace: 'كاسب', center_info: 'مدرسه ابن رشد 6 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'جميله ساكن كيطان', phone: '=', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'احمد غافل ثجيل', phone: '=', residence: 'بغداد حي اور', workplace: 'كاسب', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'فوزيه رضا مصراع', phone: '=', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'عادل غافل تجيل', phone: '=', residence: '-', workplace: 'كاسب', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'عباس غافل سجيل', phone: '=', residence: '-', workplace: 'كاسب', center_info: '=', station_number: '-', votes_count: 2 },
    { full_name: 'انتصار كاظم سلمان', phone: '-', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 0 },
    { full_name: 'امال عبد النبي كاطع', phone: '=', residence: 'بغداد حي اور', workplace: '-', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'زينب حسين جلاب', phone: '=', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'ورود علوان جمعه', phone: '3 4 7 5 8 9 7 0 7 7 0', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'ساره خير الله مهدي', phone: '=', residence: '-', workplace: '-', center_info: 'مدرسه الرحمانيه 5 0 1 4 0 1', station_number: '1 4 0 1', votes_count: 1 },
    { full_name: 'مؤمل شاكر حسين', phone: '=', residence: 'بغداد المعامل', workplace: '-', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'محمد شاكر حسين', phone: '=', residence: '-', workplace: 'موظف', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'حسين شاكر حسين', phone: '6 4 1 7 8 1 3 3 7 7 0', residence: 'بغداد المعامل', workplace: 'كاسب', center_info: 'مدرسه ابن النديم 6 0 7 9 0 1', station_number: '7 9 0 1', votes_count: 1 },
    { full_name: 'نوار نعيم فليح', phone: '=', residence: '-', workplace: 'موظف', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'امنيات نعيمه فليح', phone: '8 0 0 8 3 0 8 3 7 7 0', residence: 'بغداد حي اور', workplace: 'موظف', center_info: 'مدرسه الفرات 3 0 1 0 1 1', station_number: '1 0 1 1', votes_count: 1 },
    { full_name: 'احمد علي حسين', phone: '=', residence: '-', workplace: 'كاسب', center_info: '=', station_number: '-', votes_count: 2 },
    { full_name: 'علي حسين جباره', phone: '=', residence: 'بغداد', workplace: 'كاسب', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'هبه علي حسين', phone: '2 2 6 9 3 7 3 8 8 7 0', residence: 'بغداد الحميديه', workplace: 'ربه بيت', center_info: 'مدرسه الياسمين 6 0 6 9 0 1', station_number: '6 9 0 1', votes_count: 0 },
    { full_name: 'منال قاسم محمد صالح', phone: '4 3 5 7 9 8 7 0 7 7 0', residence: 'بغداد حي اور', workplace: 'ربه بيت', center_info: '=', station_number: '-', votes_count: 1 },
    { full_name: 'كرار علي غافل', phone: '0 3 2 4 5 4 3 9 0', residence: 'بغداد حي اور', workplace: 'مهندس', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '-', votes_count: 1 },
    { full_name: 'علي غافل ثجيل', phone: '3 4 7 5 8 9 7 0 7 7 0', residence: 'بغداد حي اور', workplace: 'كاسب', center_info: 'مدرسه اليقظه 4 0 5 8 0 1', station_number: '5 8 0 1', votes_count: 1 },
    { full_name: 'فنر نعيم فليح', phone: '8 0 0 8 3 0 8 3 7 7 0', residence: 'بغداد حي اور', workplace: 'محامي', center_info: 'مدرسه بغداد للبنات 4 0 1 0 1 1', station_number: '1 0 1 1', votes_count: 1 },
    { full_name: 'محمد عبد الخالق فرج', phone: '3 1 9 3 3 5 5 0 7 7 0', residence: 'بغداد الرصافه', workplace: 'كاسب', center_info: 'مدرسه ابي تمام 2 0 4 8 0 4', station_number: '4 8 0 4', votes_count: 1 },
    { full_name: 'حيدر عبد الزهره جبار', phone: '2 2 6 9 3 7 3 8 8 7 0', residence: 'بغداد الحميديه', workplace: 'كاسب', center_info: 'مدرسه علي الاكبر 8 0 0 9 0 4', station_number: '0 9 0 4', votes_count: 1 },
    { full_name: 'ندى خالد عجيل', phone: '0 0 8 0 2 5 0 1 7 7 0', residence: 'الحميديه', workplace: 'ربه بيت', center_info: 'مدرسه ثوره الاسلام 7 0 0 9 0 3', station_number: '0 9 0 3', votes_count: 1 },
    { full_name: 'نجلاء عبد الزهره حسين', phone: '=', residence: 'بغداد حميديه', workplace: 'ربه بيت', center_info: '=', station_number: '=', votes_count: 1 },
    { full_name: 'فاطمه الزهراء فلاح فريخ', phone: '=', residence: 'بغداد الحميديه', workplace: 'ربه بيت', center_info: 'مدرسه ثوره الاسلام 7 0 0 9 0 3', station_number: '0 9 0 3', votes_count: 1 },
    { full_name: 'افراح كاظم رسن', phone: '=', residence: 'بغداد الاورفلي', workplace: 'ربه بيت', center_info: 'مدرسه علي الاكبر 8 0 0 9 0 4', station_number: '-', votes_count: 1 },
    { full_name: 'فاطمه حسين حسن', phone: '=', residence: 'بغداد الاورفلي', workplace: 'ربه بيت', center_info: 'مدرسه ثوره الاسلام 7 0 0 9 0 3', station_number: '0 9 0 3', votes_count: 1 },
    { full_name: 'علي زياد حميد', phone: '=', residence: 'بغداد', workplace: 'الحميديه', center_info: 'مدرسه علي الاكبر 8 0 0 9 0 4', station_number: '0 9 0 4', votes_count: 1 },
    { full_name: 'علي حمид داوود', phone: '=', residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسه علي الاكبر 8 0 0 9 0 4', station_number: '0 9 0 4', votes_count: 1 },
    { full_name: 'قاسم كاظم رسن', phone: '=', residence: 'بغداد الاورفلي', workplace: 'موظف', center_info: 'مدرسه ثوره الاسلام 7 0 0 9 0 3', station_number: '-', votes_count: 1 },
    { full_name: 'علي حيدر جواد', phone: '=', residence: 'بغداد الحميديه', workplace: 'كاسب', center_info: '5 0 0 2 1 1', station_number: '0 2 1 1', votes_count: 1 },
    { full_name: 'سناء لطيف حسين', phone: '=', residence: 'الحميديه', workplace: 'ربه بيت', center_info: '=', station_number: '-', votes_count: 1 },
  ];

  let created = 0;
  for (const p of personsData) {
    const existing = await db.persons.findFirst({ where: { full_name: p.full_name, leader_name: leaderName } });

    const phone = normPhone(p.phone);
    const station = p.station_number ? String(p.station_number).replace(/\s+/g, '') : p.station_number;

    if (existing) {
      await db.persons.update({ where: { id: existing.id }, data: {
        residence: p.residence,
        phone,
        workplace: p.workplace,
        center_info: p.center_info,
        station_number: station,
        votes_count: p.votes_count ?? 0,
        leader_id: leader.id,
      }});
    } else {
      await db.persons.create({ data: {
        leader_name: leaderName,
        leader_id: leader.id,
        full_name: p.full_name,
        residence: p.residence,
        phone,
        workplace: p.workplace,
        center_info: p.center_info,
        station_number: station,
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
