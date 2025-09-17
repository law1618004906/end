import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'ياسر احمد قاسم لواء';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'همام محمد كاطع', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'ليث علي كاطع', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نور الحسين حيدر سمنار', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي علاء ثامر', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي حسين محمد غازي', phone: '62261163770', residence: 'بغداد، شارع فلسطين', workplace: null, center_info: 'مدرسة الكويت', station_number: null, votes_count: 0 },
    { full_name: 'رسول محمد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حيدر احمد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'حميد احمد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عبد الحميد حميد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'ايه احمد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عباس قاسم حداد', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'قاسم محمد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'محمد قاسم حداد', phone: null, residence: 'شارع فلسطين', workplace: null, center_info: 'مدرسة القدس', station_number: null, votes_count: 0 },
    { full_name: 'محمد الباقر حميد قاسم حداد', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'علي حميد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'عبد الله حميد قاسم', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'ذكرى عبد الله عطيه', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'نور محمد جمال الدين', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'مرهونه عطيه جوي', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'وليد قاسم حداد', phone: null, residence: null, workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'ايثار الحسين احمد قاسم حداد', phone: null, residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'طيبه احمد قاسم', phone: null, residence: 'بغداد، شارع فلسطين', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'احمد قاسم حداد', phone: null, residence: 'بغداد', workplace: null, center_info: null, station_number: null, votes_count: 0 },
    { full_name: 'اسمهان عبد الله عطيه', phone: null, residence: 'بغداد، شارع فلسطين', workplace: null, center_info: 'مدرسة القدس', station_number: null, votes_count: 0 },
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
