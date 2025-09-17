import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'عبدالله حسين';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'جاسم محمد', phone: '07713844569', residence: null, workplace: 'كاسب', center_info: 'جابر بن حيان', station_number: null, votes_count: 0 },
    { full_name: 'مؤمل جاسم', phone: '07713844569', residence: null, workplace: 'كاسب', center_info: 'جابر بن حيان', station_number: null, votes_count: 0 },
    { full_name: 'موسى صباح', phone: null, residence: null, workplace: 'كاسب', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'صباح عبد الرزاق', phone: '07773053186', residence: null, workplace: 'كاسب', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'نور الرضاء صباح', phone: '07773053186', residence: null, workplace: 'كاسب', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'عباس القريشي', phone: '07711168867', residence: null, workplace: 'كاسب', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'فوزيه حميد', phone: '07721831890', residence: null, workplace: 'ربة منزل', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'حسين حميد', phone: '07721831890', residence: null, workplace: 'موظف', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'علي حسين حميد', phone: '07721831890', residence: null, workplace: 'موظف', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'علي جمعة', phone: '07709287462', residence: null, workplace: null, center_info: null, station_number: 'اكد', votes_count: 0 },
    { full_name: 'احمد جمعة', phone: '07709287462', residence: null, workplace: 'كاسب', center_info: 'اكد', station_number: null, votes_count: 0 },
    { full_name: 'جمعة عبد الرضاء', phone: '07709287462', residence: null, workplace: 'متقاعد', center_info: 'اكد', station_number: null, votes_count: 0 },
    { full_name: 'حسن جمعة', phone: '07709287462', residence: null, workplace: null, center_info: 'اكد', station_number: null, votes_count: 0 },
    { full_name: 'شذى سالم', phone: '07709287462', residence: null, workplace: 'ربة منزل', center_info: null, station_number: 'الرسول الاعظم', votes_count: 0 },
    { full_name: 'جواد عبد الكاظم', phone: '07709287462', residence: null, workplace: 'عاطل', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'موسى حيدر', phone: '07736692944', residence: null, workplace: 'موظف', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'مومل جاسم', phone: '07713844569', residence: null, workplace: 'عاطل', center_info: 'جبل حمرين', station_number: null, votes_count: 0 },
    { full_name: 'سميرة كاظم', phone: '07718019620', residence: null, workplace: 'ربة منزل', center_info: 'جبل حمرين', station_number: null, votes_count: 0 },
    { full_name: 'سرمد علي حسين', phone: '07718019620', residence: null, workplace: 'كاسب', center_info: 'جبل حمرين', station_number: null, votes_count: 0 },
    { full_name: 'عبد الأمير جودة', phone: '07732410617', residence: null, workplace: 'كاسب', center_info: 'الخنساء', station_number: null, votes_count: 0 },
    { full_name: 'سجاد عبد الأمير', phone: '07732410617', residence: null, workplace: 'منتسب', center_info: 'الخنساء', station_number: null, votes_count: 0 },
    { full_name: 'ابراهيم شياع', phone: '07744840241', residence: null, workplace: 'متقاعد', center_info: 'اكد', station_number: null, votes_count: 0 },
    { full_name: 'عباس ابراهيم', phone: '07744840241', residence: null, workplace: null, center_info: 'اكد', station_number: null, votes_count: 0 },
    { full_name: 'علي ابراهيم', phone: '07744840241', residence: null, workplace: 'كاسب', center_info: 'اكد', station_number: null, votes_count: 0 },
    { full_name: 'سلام عبد الأمير', phone: '07724011262', residence: null, workplace: 'كاسب', center_info: 'الدورة', station_number: null, votes_count: 0 },
    { full_name: 'رفل عبد الأمير', phone: '07724011262', residence: null, workplace: null, center_info: 'الدورة', station_number: null, votes_count: 0 },
    { full_name: 'بينين عبد الأمير', phone: '07724011262', residence: null, workplace: 'ربة منزل', center_info: 'الدورة', station_number: null, votes_count: 0 },
    { full_name: 'زهراء عبد الأمير', phone: '07724011262', residence: null, workplace: 'كاسبة', center_info: null, station_number: 'الدورة', votes_count: 0 },
    { full_name: 'ميعاد حسن', phone: '07724011262', residence: null, workplace: 'موظفة', center_info: 'للدورة', station_number: null, votes_count: 0 },
    { full_name: 'عبد الرضا', phone: '07737264758', residence: null, workplace: 'موظف', center_info: 'الاحسان', station_number: null, votes_count: 0 },
    { full_name: 'حسين عبد الرضا', phone: '07737264758', residence: null, workplace: 'موظف', center_info: 'الاحسان', station_number: null, votes_count: 0 },
    { full_name: 'علي عبد الرضا', phone: '07737264758', residence: null, workplace: 'موظف', center_info: 'الاحسان', station_number: null, votes_count: 0 },
    { full_name: 'اسماعيل كريدي', phone: '07718985996', residence: null, workplace: 'كاسب', center_info: null, station_number: 'الإحسان', votes_count: 0 },
    { full_name: 'سيف ايماعيل', phone: '07718985996', residence: null, workplace: 'منتسب', center_info: 'الإحسان', station_number: null, votes_count: 0 },
    { full_name: 'زينب علي', phone: '07724011262', residence: 'م الصدر', workplace: null, center_info: 'الربيع', station_number: null, votes_count: 0 },
    { full_name: 'ديانا علي', phone: '07724011262', residence: 'م الصدر', workplace: 'ربة منزل', center_info: 'الربيع', station_number: null, votes_count: 0 },
    { full_name: 'ازهار حسين', phone: '07724011262', residence: 'م الصدر', workplace: 'ربة منزل', center_info: 'الربيع', station_number: null, votes_count: 0 },
    { full_name: 'حياة حسين', phone: '07724011262', residence: 'م الصدر', workplace: 'موظفة', center_info: 'الكريعات', station_number: null, votes_count: 0 },
    { full_name: 'سجئ ياسر', phone: '07724011262', residence: 'م الصدر', workplace: null, center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'علي حسين', phone: '07724011262', residence: 'م الصدر', workplace: null, center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'اسراء حسين', phone: '07724011262', residence: 'م الصدر', workplace: null, center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'زينب حسين', phone: '07724011262', residence: 'م الصدر', workplace: null, center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'سامية عليو', phone: '07724011262', residence: 'م الصدر', workplace: 'ربة منزل', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'مويد حسين', phone: '07724011262', residence: 'م الصدر', workplace: null, center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'علي حسين عبد', phone: '07724011262', residence: 'م الصدر', workplace: 'موظف', center_info: 'م الصدر', station_number: null, votes_count: 0 },
    { full_name: 'محمد حسين عبد', phone: '07724011262', residence: 'م الصدر', workplace: 'كاسب', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
    { full_name: 'حسين عبد', phone: '07724011262', residence: 'م الصدر', workplace: 'متقاعد', center_info: 'الرسول الاعظم', station_number: null, votes_count: 0 },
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
