import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function extractDigits(s?: string | null) {
  if (!s) return null;
  const m = String(s).match(/\d+/g);
  if (!m) return null;
  return m.join('');
}

async function seed() {
  const leaderName = 'رسول ناظم عباس';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'ناظم عباس', phone: '7 7 0 2 7 9 4 6 0 7', residence: 'العبيدي', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'وداد عودة', phone: '7 7 0 2 7 9 4 6 0 7', residence: 'العبيدي', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'كرار ناظم عباس', phone: '7 7 0 2 7 9 4 6 0 7', residence: 'العبيدي', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'علي ناظم عباس', phone: '7 7 0 2 7 9 4 6 0 7', residence: 'العبيدي', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'رسول ناظم عباس', phone: '7 7 0 2 7 9 4 6 0 7', residence: 'العبيدي', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'موسى ناظم عباس', phone: '7 7 0 2 7 9 4 6 0 7', residence: 'العبيدي', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'عبدالرحيم محسن', phone: '7 7 3 3 2 3 3 2 7 7', residence: 'حي الأمانة', workplace: '*', center_info: 'موسى الكاظم', station_number: '*', votes_count: 1 },
    { full_name: 'ورود ناظم عباس', phone: '7 7 3 3 2 3 3 2 7 7', residence: 'حي الأمانة', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'سحر محسن سوادي', phone: '7 7 3 3 2 3 3 2 7 7', residence: 'حي الأمانة', workplace: '*', center_info: '*', station_number: '*', votes_count: 1 },
    { full_name: 'علي هادي علي', phone: '7 7 3 3 2 3 3 2 7 7', residence: 'قطاع 41', workplace: '*', center_info: '*', station_number: '*', votes_count: 1 },
    { full_name: 'عهود ناظم عباس', phone: '7 7 6 1 6 0 3 5 5 1', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'زهراء محمود', phone: '7 7 6 4 1 5 8 6 3 4', residence: 'قطاع 43', workplace: '*', center_info: 'الياسمين', station_number: '*', votes_count: 1 },
    { full_name: 'زينب كاظم', phone: '7 7 6 4 1 5 8 6 3 4', residence: 'قطاع 43', workplace: '*', center_info: 'الياسمين', station_number: '*', votes_count: 1 },
    { full_name: 'عباس علي جبار', phone: '7 7 3 6 8 1 0 7 2 4', residence: '*', workplace: '*', center_info: 'بنت لاكرمين', station_number: '*', votes_count: 1 },
    { full_name: 'حيدر فريد حميد', phone: null, residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'مريم جمعة دولاب', phone: '7 7 1 3 0 2 4 0 2 1', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'جبار جمعة', phone: '7 7 1 3 0 2 4 0 2 1', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'مريحة محسن', phone: '7 7 3 3 4 3 2 1 2 5', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'سجاد مرتضى', phone: '7 7 4 4 4 7 3 3 2 2', residence: 'حي الأمانة', workplace: '*', center_info: 'الفضيلة', station_number: '*', votes_count: 1 },
    { full_name: 'مرتضى شاكر', phone: '7 7 4 4 4 7 3 3 2 2', residence: 'حي الأمانة', workplace: '*', center_info: 'الفضيلة', station_number: '*', votes_count: 1 },
    { full_name: '', phone: '7 7 4 4 4 7 3 3 2 2', residence: 'حي الأمانة', workplace: '*', center_info: 'الفضيلة', station_number: '*', votes_count: 1 },
    { full_name: 'مهدي صالح مهدي', phone: '7 7 1 9 7 2 7 1 1 9', residence: 'بغداد الجديدة', workplace: '*', center_info: 'البادية', station_number: '*', votes_count: 1 },
    { full_name: 'صالح مهدي حسن', phone: '7 7 1 9 7 2 7 1 1 9', residence: 'بغداد الجديدة', workplace: '*', center_info: 'البادية', station_number: '*', votes_count: 1 },
    { full_name: 'كاظم صالح مهدي', phone: '7 7 1 9 7 2 7 1 1 9', residence: 'بغداد الجديدة', workplace: '*', center_info: 'البادية', station_number: '*', votes_count: 1 },
    { full_name: 'انتظار عبد علي', phone: '7 7 1 9 7 2 7 1 1 9', residence: 'بغداد الجديدة', workplace: '*', center_info: 'البادية', station_number: '*', votes_count: 1 },
    { full_name: 'جبار سوادي', phone: '7 7 2 3 5 2 0 8 6 7', residence: 'حي طارق', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: 1 },
    { full_name: 'عامر جبار سوادي', phone: '7 7 2 3 5 2 0 8 6 7', residence: 'حي طارق', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: 1 },
    { full_name: 'حسين قيس توفيق', phone: '7 7 3 3 4 3 2 1 2 5', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'عاىد سلمان', phone: '7 7 1 7 3 6 6 1 0 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'نباء عاىد سلمان', phone: '7 7 1 7 3 6 6 1 0 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'زينب مهدي', phone: '7 7 1 7 3 6 6 1 0 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'مصطفى وجد', phone: '7 7 1 5 7 6 4 2 9 7', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'امير حسن عباس', phone: '7 7 2 8 0 5 5 2 0 7', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'فاطمة حسن عباس', phone: '7 7 2 8 0 5 5 2 0 7', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'عباس حسن عباس', phone: '7 7 2 8 0 5 5 2 0 7', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'محمد كاظم', phone: '7 7 1 6 0 3 1 7 8 7', residence: 'البلديات', workplace: '*', center_info: 'الغفران', station_number: '*', votes_count: 1 },
    { full_name: 'سميرة جبار', phone: '7 7 6 4 1 0 6 2 9 9', residence: 'البلديات', workplace: '*', center_info: 'الشاعرة العربية', station_number: '*', votes_count: 1 },
    { full_name: 'مرتضى ماجد', phone: '7 7 6 4 1 0 6 2 9 9', residence: 'البلديات', workplace: '*', center_info: 'الشاعرة العربية', station_number: '*', votes_count: 1 },
    { full_name: 'نوار صباح عباس', phone: '7 7 3 9 5 5 5 0 2 5', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'علا كفاح', phone: '7 7 4 2 9 6 1 1 5 2', residence: '*', workplace: '*', center_info: 'الامام علي', station_number: '*', votes_count: 1 },
    { full_name: 'محمود مازن', phone: '7 7 6 6 3 3 8 4 9 8', residence: 'قطاع 1', workplace: '*', center_info: 'الامام المنتظر', station_number: '*', votes_count: 1 },
    { full_name: 'سمير لازم خلف', phone: '7 7 6 6 3 3 8 4 9 8', residence: 'قطاع 1', workplace: '*', center_info: 'الامام المنتظر', station_number: '*', votes_count: 1 },
    { full_name: 'حسين عاىد سلمان', phone: '7 7 1 7 3 6 6 1 0 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'امير-جاسم', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'عهود حسن', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'اياد جاسم', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'فاطمة محمد', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'حسن فليح جاسم', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'مهدي فليح جاسم', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'نجاة طويس', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'فليح جاسم', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: 1 },
    { full_name: 'جواد كاظم كريم', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'جنان صيوان', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'فاطمة جواد كاظم', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'سجاد جواد كاظم', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'زهراء جواد كاظم', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'محمد موسى حافظ', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الطفوف', station_number: '*', votes_count: null },
    { full_name: 'علي جاسم حسن', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الطفوف', station_number: '*', votes_count: null },
    { full_name: 'عباس موسى حافظ', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الطفوف', station_number: '*', votes_count: null },
    { full_name: 'اميرعلي بدر', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'عباس زامل حسين', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الطفوف', station_number: '*', votes_count: null },
    { full_name: 'شاكر صيوان', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'مصطفى كاظم', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'سارة علي بدر', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'مريم هادي جلود', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'زهراء جاسم حسن', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'حماة الوطن', station_number: '*', votes_count: null },
    { full_name: 'افراح عباس عبدالله', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'حماة الوطن', station_number: '*', votes_count: null },
    { full_name: 'بتول ليث حامد', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'حماة الوطن', station_number: '*', votes_count: null },
    { full_name: 'زينب جاسم حسن', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'حماة الوطن', station_number: '*', votes_count: null },
    { full_name: 'فراس كاظم كريم', phone: '7 7 1 9 3 8 8 2 0 4', residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'بيداء علي', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'برير بن خضير', station_number: '*', votes_count: null },
    { full_name: 'عادل كاظم كريم', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'الرازي', station_number: '*', votes_count: null },
    { full_name: 'علي كاظم محسن', phone: null, residence: 'حي طارق', workplace: '*', center_info: 'سلمان المحمدي', station_number: '*', votes_count: null },
    { full_name: 'مصطفى إبراهيم', phone: '7 7 1 7 8 7 4 4 7 9', residence: 'قطاع 2', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: null },
    { full_name: 'فضل عباس', phone: '7 7 3 9 9 3 8 4 6 5', residence: 'قطاع 42', workplace: '*', center_info: 'الياسمين', station_number: '*', votes_count: null },
    { full_name: 'علي طالب', phone: '7 7 2 3 4 5 9 7 0 7', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: null },
    { full_name: 'كاظم جاسم', phone: '7 7 5 2 4 7 0 0 1 9', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: null },
    { full_name: 'مصطفى قاسم', phone: '7 7 2 6 3 3 6 6 2 4', residence: '*', workplace: '*', center_info: 'سيد الشهداء', station_number: '*', votes_count: null },
    { full_name: 'مؤمل مصطفى جاسم', phone: '7 7 2 6 3 3 6 6 2 4', residence: '*', workplace: '*', center_info: 'سيد الشهداء', station_number: '*', votes_count: null },
    { full_name: 'جبار عبدالنبي', phone: '7 7 3 8 4 7 4 6 2 0', residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'ميسون خلف', phone: '7 7 3 8 4 7 4 6 2 0', residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'علي جبار', phone: '7 7 3 8 4 7 4 6 2 0', residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'رسول جمعة', phone: '7 7 1 4 0 9 1 2 5 5', residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'مصطفى حميد', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'شيرين جمعة', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'نسرين جمعة', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'ابتسام حميد', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'جسومة عيسى', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'جمعة جاسب', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'مرتضى جمعة', phone: null, residence: 'قطاع 2', workplace: '*', center_info: 'المسار', station_number: '*', votes_count: null },
    { full_name: 'إيهاب عيسى', phone: '7 7 1 4 4 7 6 1 6 6', residence: 'المشتل', workplace: '*', center_info: 'الجزاىر', station_number: '*', votes_count: null },
    { full_name: 'حيدر عيسى', phone: '7 7 1 4 4 7 6 1 6 6', residence: 'المشتل', workplace: '*', center_info: 'الجزاىر', station_number: '*', votes_count: null },
    { full_name: 'مصطفى علي محمد', phone: '7 7 4 7 8 3 0 5 8 5', residence: 'قطاع 1', workplace: '*', center_info: 'اكد', station_number: '*', votes_count: null },
  ];

  let created = 0;
  for (const p of personsData) {
    const phone = p.phone && p.phone !== '-' ? extractDigits(p.phone) : null;
    const center = p.center_info ? p.center_info : null;
    const station = p.station_number && p.station_number !== '-' ? extractDigits(p.station_number) : null;

    const existing = await db.persons.findFirst({ where: { full_name: p.full_name, leader_name: leaderName } });

    if (existing) {
      await db.persons.update({ where: { id: existing.id }, data: {
        residence: p.residence,
        phone,
        workplace: p.workplace,
        center_info: center,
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
        center_info: center,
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
