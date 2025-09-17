import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'يحيى خلف قاسم الساعدي';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'حنان وليد خالد', phone: null, residence: 'بغداد', workplace: 'ربة بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'سمية محمد نادر', phone: '35035880770', residence: 'بغداد', workplace: 'ربة بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'كريم عبد الرضا رحيم', phone: '74017715770', residence: 'بغداد', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نورس رسول محسن', phone: '89620452770', residence: 'بغداد', workplace: 'ربة بيت', center_info: 'مدرسة الشيماء', station_number: null, votes_count: 0 },
    { full_name: 'سيف المنتظر علي', phone: '39038127770', residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'بشير كريم جبار', phone: '51055140770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة أبي تمام', station_number: null, votes_count: 0 },
    { full_name: 'حمزة نصيف نايف', phone: '7214607770', residence: 'بغداد', workplace: 'كاسب', center_info: 'مدرسة شباط', station_number: null, votes_count: 0 },
    { full_name: 'محمد ماجد إسماعيل', phone: '9814932770', residence: 'بغداد حي الخضراء', workplace: 'كاسب', center_info: 'مدرسة الشمس', station_number: null, votes_count: 0 },
    { full_name: 'غيداء حكمان منعم', phone: '25818852770', residence: 'بغداد', workplace: 'ربة بيت', center_info: 'مدرسة الشيماء', station_number: null, votes_count: 0 },
    { full_name: 'زيدان خلف قاسم', phone: '3055290770', residence: 'م الصدر', workplace: 'موظف داخلي', center_info: 'مدرسة الغدير الابتدائية', station_number: null, votes_count: 0 },
    { full_name: 'زهراء زيدان خلف', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'زينب زيدان خلف', phone: '35035880770', residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'مدرسة الغدير الابتدائية', station_number: null, votes_count: 0 },
    { full_name: 'علي خلف جلوب', phone: '56991920770', residence: 'بغداد الشعب', workplace: 'كاسب', center_info: 'مدرسة محمد باقر الصدر', station_number: null, votes_count: 0 },
    { full_name: 'المحمدي سعدون سالم', phone: '30975232770', residence: 'بغداد', workplace: 'موظف', center_info: 'مدرسة الزهراء الابتدائية', station_number: null, votes_count: 0 },
    { full_name: 'مرتضى ضياء حسن', phone: '53459786770', residence: 'بغداد الكمالية', workplace: 'كاسب', center_info: 'مدرسة المفيد الابتدائية', station_number: null, votes_count: 0 },
    { full_name: 'سجاد محسن سحوري', phone: '73637107770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة القاسم المبرقع', station_number: null, votes_count: 0 },
    { full_name: 'مرتضى محمد عبد الحسن', phone: '138450770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسة الثياب الابتدائية', station_number: null, votes_count: 0 },
    { full_name: 'وسام محمد عطية', phone: '2636699770', residence: 'م الصدر', workplace: 'موظف', center_info: 'مدرسة الزهراء الابتدائية', station_number: '6', votes_count: 0 },
    { full_name: 'هادي عدنان مشرف', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: '3', votes_count: 0 },
    { full_name: 'سعاد خلف قاسم', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'مدرسة الغدير', station_number: null, votes_count: 0 },
    { full_name: 'رباب خلف قاسم', phone: '35035880770', residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'مدرسة الغدير الابتدائية', station_number: '2', votes_count: 0 },
    { full_name: 'ميعاد خلف قاسم', phone: '35035880770', residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'مدرسة الغدير', station_number: '6', votes_count: 0 },
    { full_name: 'محمد خلف قاسم', phone: '7233973770', residence: 'مدينة الصدر', workplace: 'موظف صحة', center_info: 'مدرسة الغدير', station_number: '5', votes_count: 0 },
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
