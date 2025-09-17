import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'مصطفى خالد حمد';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'كريم حسن كاظم', phone: '87670970770', residence: 'بلديات', workplace: 'منتسب', center_info: 'مدرسة المهند 209011', station_number: null, votes_count: 0 },
    { full_name: 'وداد جوده مناتي', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: null, station_number: '3', votes_count: 0 },
    { full_name: 'مهدي حسن غالي', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: 'تحديث', votes_count: 0 },
    { full_name: 'سجاد حسين غالي', phone: '3779411770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة النسيم 401902', station_number: '6', votes_count: 0 },
    { full_name: 'ضرغام علي خلف', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة أبي ذر 50112', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مرتضى علي حسين', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: '2', votes_count: 0 },
    { full_name: 'مصطفى علي حسين', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: '6', votes_count: 0 },
    { full_name: 'سعد علي حسين', phone: '00431581770', residence: 'م الصدر', workplace: 'وزارة الصحة', center_info: 'مدرسة النسيم 401902', station_number: '3', votes_count: 0 },
    { full_name: 'يونس كريم جبار', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة الفراتين 109111', station_number: null, votes_count: 0 },
    { full_name: 'زهراء علي جبر', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عماد حسين', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'وسامة إبراهيم هاشم', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'ذو الفقار عماد حسين', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: null, station_number: 'تحديث', votes_count: 0 },
    { full_name: 'كاظم عماد حسين', phone: '81497671770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة سبا 512211', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'منتهى حسين مجيد', phone: null, residence: 'بلديات', workplace: 'ربة بيت', center_info: 'مدرسة سمية 308011', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'مرتضى كريم حسن', phone: null, residence: 'بلديات', workplace: 'كاسب', center_info: null, station_number: 'تحديث', votes_count: 0 },
    { full_name: 'حسن كريم حسن', phone: 'حسن كريم حسن', residence: 'بلديات', workplace: 'كاسب', center_info: 'مدرسة سمية 308011', station_number: 'تحديث', votes_count: 0 },
    { full_name: 'ميلاد كريم حسن', phone: null, residence: 'العبيدي', workplace: 'ربة بيت', center_info: null, station_number: '=', votes_count: 0 },
    { full_name: 'علي فاضل عطية', phone: '87670970770', residence: 'العبيدي', workplace: 'موظف', center_info: 'مدرسة الإكرامين 401112', station_number: '6', votes_count: 0 },
    { full_name: 'حسين ستار كريم', phone: '97208662770', residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة عز الدين 401211', station_number: '2', votes_count: 0 },
    { full_name: 'عبد القادر خضير عمران', phone: null, residence: 'م الصدر', workplace: 'كاسب', center_info: 'مدرسة عز الدين 401211', station_number: '2', votes_count: 0 },
    { full_name: 'هاشم عماد حسين', phone: '81497671770', residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'مدرسة سبا 512211', station_number: '3', votes_count: 0 },
    { full_name: 'كاظمية جبار رحيمة', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'مدرسة البشير 01902', station_number: '5', votes_count: 0 },
    { full_name: 'مريم جواد حمدان', phone: null, residence: 'م الصدر', workplace: 'ربة بيت', center_info: 'ذات النطاقين 40302', station_number: 'تحديث', votes_count: 0 },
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
