import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'علي رشيد مهدي';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'اكرم نعيم كماش', phone: null, residence: 'زعفرانيه', workplace: 'متقاعد', center_info: 'روضه النشى الجديده 2 0 4 7 0 2', station_number: '4 7 0 2', votes_count: 0 },
    { full_name: 'لمياء عبد الرزاق هادي', phone: null, residence: 'الدوره', workplace: 'موظف', center_info: 'اعداديه البحتري 3 0 3 1 0 1', station_number: '3 1 0 1', votes_count: 0 },
    { full_name: 'اكرم عبد محمد', phone: null, residence: 'الدوره', workplace: 'موظف بلديات', center_info: 'متوسطه النجاح 5 0 5 2 0 1', station_number: '5 2 0 1', votes_count: 0 },
    { full_name: 'رائد علي رشيد', phone: null, residence: 'الزعفرانيه', workplace: 'طالب', center_info: 'مدرسه عكاظ 1 0 4 7 0 1', station_number: '4 7 0 1', votes_count: 0 },
    { full_name: 'رانيا علي رشيد', phone: null, residence: 'الزعفرانيه', workplace: 'ربه بيت', center_info: 'مدرسه صناعه الزعفرانيه 4 0 4 7 0 1', station_number: '4 7 0 1', votes_count: 0 },
    { full_name: 'الهاف عبد الامير حسين', phone: null, residence: 'الزعفرانيه', workplace: 'ربه بيت', center_info: 'مدرسه الرافدين 5 0 4 7 0 2', station_number: '4 7 0 2 4 7 0 2', votes_count: 0 },
    { full_name: 'سجاد محمد رشيد', phone: null, residence: 'الزعفرانيه', workplace: 'طالب', center_info: 'مدرسه الرافدين 5 0 4 7 0 2', station_number: '4 7 0 2', votes_count: 0 },
    { full_name: 'محمد رشيد مهدي', phone: null, residence: 'الزعفرانيه', workplace: 'موظف', center_info: 'مدرسه الرافدين 5 0 4 7 0 2', station_number: '4 7 0 2', votes_count: 0 },
    { full_name: 'تغريد فاضل رشيد', phone: null, residence: 'الزعفرانيه', workplace: 'ربه بيت', center_info: 'مدرسه الرافدين 5 0 4 7 0 2', station_number: '4 7 0 2', votes_count: 0 },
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
