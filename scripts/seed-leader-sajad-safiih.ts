import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

function extractDigits(s?: string | null) {
  if (!s) return null;
  const m = String(s).match(/\d+/g);
  if (!m) return null;
  return m.join('');
}

async function seed() {
  const leaderName = 'سجاد سفيح';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'حسين أحمد محسن', phone: '0 7 7 3 3 5 5 1 5 2 4', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'الغفران 1 1 0 5 0 5', station_number: '-', votes_count: 0 },
    { full_name: 'علي وسام حامد', phone: '0 3 7 7 3 0 2 2 1 9 6', residence: 'المحمودية', workplace: 'كاسب', center_info: 'الكانة 1 1 2 6 0 6', station_number: '-', votes_count: 0 },
    { full_name: 'منتظر وسام حامد', phone: '0 7 8 1 6 3 9 5 3 2 6', residence: 'المحمودية', workplace: 'كاسب', center_info: 'الكانة 1 2 6 0 6', station_number: '-', votes_count: 0 },
    { full_name: 'وسام حامد شبلي', phone: '0 7 8 1 6 3 9 5 3 2 6', residence: 'محمودية', workplace: 'كاسب', center_info: 'كنانة 1 1 2 6 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'محمد خالد حسن', phone: '0 7 8 1 6 3 9 5 3 2 6', residence: 'المحمودية', workplace: 'كاسب', center_info: 'أم القرى 2 1 2 3 1 0', station_number: '2', votes_count: 0 },
    { full_name: 'علي خالد حسن', phone: '0 7 8 1 6 3 9 5 3 2 6', residence: 'المحمودية', workplace: 'كاسب', center_info: 'أم القرى 2 1 2 3 1 0', station_number: '2', votes_count: 0 },
    { full_name: 'حسن خالد حسن', phone: '0 7 8 1 6 3 9 5 3 2 6', residence: 'المحمودية', workplace: 'كاسب', center_info: 'أم القرى 2 1 2 3 1 0', station_number: '2', votes_count: 0 },
    { full_name: 'نضال حسين لارج', phone: '0 7 7 2 1 6 8 2 9 6 9', residence: 'حي أور', workplace: 'كاسب', center_info: 'البتول 1 1 0 0 0 1', station_number: '2', votes_count: 0 },
    { full_name: 'مجتبى علي كاظم', phone: '0 7 7 2 1 6 8 2 9 6 9', residence: 'حي اور', workplace: 'كاسب', center_info: 'البتول 1 1 0 0 0 1', station_number: '2', votes_count: 0 },
    { full_name: 'مقتدى علي كاظم', phone: '0 0 7 2 1 6 8 2 9 6 9', residence: 'حي اور', workplace: 'كاسب', center_info: 'البول 1 1 0 0 0 1', station_number: '2', votes_count: 0 },
    { full_name: 'غدير سعد عبد', phone: '0 7 7 2 1 6 8 2 9 6 9', residence: 'حي اور', workplace: 'كاسب', center_info: 'البتول 1 1 0 0 0 1', station_number: '2', votes_count: 0 },
    { full_name: 'سجاد علي كاظم', phone: '0 7 7 2 1 6 8 2 9 6 9', residence: 'حي اور', workplace: 'كاسب', center_info: 'الاستقامة 1 0 8 5 0 9', station_number: '2', votes_count: 0 },
    { full_name: 'مصطفى علي كاظم', phone: '0 7 7 2 1 6 8 2 9 6 9', residence: 'حي أور', workplace: 'كاسب', center_info: 'الاستقامة 1 0 8 5 0 9', station_number: '2', votes_count: 0 },
    { full_name: 'علي كاظم جساس', phone: '0 7 7 1 9 5 4 5 0 7 4 5', residence: 'حي أور', workplace: 'كاسب', center_info: 'الاستقامة 1 0 8 5 0 9', station_number: '2', votes_count: 0 },
    { full_name: 'محمد حسين علاوي', phone: '0 7 7 1 9 5 4 5 7 0 4', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'الإبحار 1 1 0 4 0 7', station_number: '2', votes_count: 0 },
    { full_name: 'خديجة فاضل رحيم', phone: '0 7 7 1 0 3 0 9 1 8 2', residence: 'مدينة الصدر', workplace: 'موظف', center_info: 'الإبحار 1 1 0 4 0 7', station_number: '2', votes_count: 0 },
    { full_name: 'حسين علاوي كاظم', phone: '0 7 7 1 0 3 0 9 1 8 2', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'الإبحار 1 1 0 4 0 7', station_number: '2', votes_count: 0 },
    { full_name: 'بتول حسن حسين', phone: '0 7 7 1 0 3 0 9 1 8 2', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'أسد الله حسن حسين', phone: '0 7 7 1 0 3 0 9 1 8 2', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'يد الله حسن حسين', phone: '0 7 7 1 0 3 0 9 1 8 2', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'نور الله حسن حسين', phone: '-', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'علي حسن حسين', phone: '-', residence: 'مدينة الصدر', workplace: 'عسكري', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'أحمد حسن حسين', phone: '-', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'أحلام داخل كاظم', phone: '-', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
    { full_name: 'حسن حسين علوان', phone: '-', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: 'مدينة المدن 1 1 0 4 0 6', station_number: '2', votes_count: 0 },
  ];

  let created = 0;
  for (const p of personsData) {
    const phone = p.phone && p.phone !== '-' ? extractDigits(p.phone) : null;
    const center = extractDigits(p.center_info);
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
