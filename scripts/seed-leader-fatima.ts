import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'فاطمة السراي';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: {
      full_name: leaderName,
      residence: 'حي البساتين',
      workplace: 'مقدّمة برامج',
      center_info: 'مدرسة الإمام المنتظر',
      station_number: '1100901',
    } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    // ensure leader info is updated
    await db.leaders.update({ where: { id: leader.id }, data: {
      residence: 'حي البساتين',
      workplace: 'مقدّمة برامج',
      center_info: 'مدرسة الإمام المنتظر',
      station_number: '1100901',
    } });
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'هميم ابرهيم عبد', phone: '07708158547', residence: 'حي البساتين', workplace: 'ربيت بيت', center_info: 'النبويه', station_number: '٢٠٨٢٠٦', votes_count: 0 },
    { full_name: 'سهام محمد داود', phone: '07708158547', residence: 'حي البساتين', workplace: 'ربت بيت', center_info: 'مدرسه الهجرة', station_number: '٢٠٨٢٠٨', votes_count: 0 },
    { full_name: 'سليمه جبر سليم', phone: '07742334567', residence: 'البياع', workplace: 'موظفه', center_info: 'مدرسة سودد', station_number: '١١٠٦٠١', votes_count: 0 },
    { full_name: 'كاضم فليح حوار', phone: '07742334567', residence: 'حي البساتين', workplace: 'موضف', center_info: 'مدرسه تمهيد', station_number: '١١١٠٠١', votes_count: 0 },
    { full_name: 'حسن عبد الكريم', phone: '07817985285', residence: 'حي البساتين', workplace: 'طالب', center_info: 'هجرة الابتدائية', station_number: '٢٠٨٠٢٦', votes_count: 0 },
    { full_name: 'محمد احمد نعمه', phone: '07817985285', residence: 'حي البساتين', workplace: 'طالب', center_info: 'هجرة الابتدائية', station_number: '٢٠٨٠٢٦', votes_count: 0 },
    { full_name: 'حسنه قاسم باري', phone: '07867335742', residence: 'حي البساتين', workplace: '-', center_info: 'هجرة الابتدائية', station_number: '٢٠٨٠٢٦', votes_count: 0 },
    { full_name: 'ابتسام صبري احمد', phone: '07723685408', residence: 'حي البساتين', workplace: '-', center_info: 'صالح العكيلي', station_number: '٢١٠٠٠١', votes_count: 0 },
    { full_name: 'كريم حسن علي', phone: '07723685408', residence: 'حي البساتين', workplace: 'كاسب', center_info: 'اعداديه سهيم', station_number: '٢١٠٠٠١', votes_count: 0 },
    { full_name: 'شنه موات عبد', phone: '07715905223', residence: 'حي البساتين', workplace: 'ربت بيت', center_info: 'مدرسه الاسوار', station_number: '٢٠٨٢٠٧', votes_count: 0 },
    { full_name: 'طيله حسن برهان', phone: '07715905223', residence: 'حي البساتين', workplace: 'ربت بيت', center_info: 'مدرسه الاسوار', station_number: '٢٠٨٢٠٧', votes_count: 0 },
    { full_name: 'ثائر ابرهيم عبد', phone: null, residence: 'حي البساتين', workplace: 'امانه', center_info: 'الابتدائي', station_number: '٢٠٨٢٠٦', votes_count: 0 },
    { full_name: 'احسن عدي طعمه', phone: '0771323664', residence: 'حي البساتين', workplace: 'كاسب', center_info: 'الابتدائي', station_number: '208206', votes_count: 0 },
    { full_name: 'عبدالله عدي طعمه', phone: '0771323664', residence: 'حي البساتين', workplace: 'كاسب', center_info: '٢٠٨٢٠٦', station_number: null, votes_count: 0 },
    { full_name: 'زينب عدي طعمه', phone: '0771323664', residence: 'حي البساتين', workplace: 'ربت بيت', center_info: '١٠٨٣٠٥', station_number: null, votes_count: 0 },
    { full_name: 'فاطمه ارحمه جلود', phone: '07721080755', residence: 'المحموديه', workplace: 'طالبه', center_info: '٢٠٨٢٠٦', station_number: 'الهجره', votes_count: 0 },
    { full_name: 'إحسان فرحان عبد', phone: '07725271507', residence: 'المحموديه', workplace: 'طالب', center_info: 'الهجره', station_number: '٢٠٨٢٠٦', votes_count: 0 },
    { full_name: 'مهدي جبار كاظم', phone: '07734799866', residence: 'حي البساتين', workplace: 'طالب', center_info: null, station_number: null, votes_count: 0 },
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
