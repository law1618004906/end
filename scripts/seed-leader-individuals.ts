import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();

async function seed() {
  const leaderName = 'يرالله حسن حسين';

  let leader = await db.leaders.findFirst({ where: { full_name: leaderName } });
  if (!leader) {
    leader = await db.leaders.create({ data: { full_name: leaderName } });
    console.log(`Created leader: ${leaderName} (id=${leader.id})`);
  } else {
    console.log(`Found existing leader: ${leaderName} (id=${leader.id})`);
  }

  const personsData = [
    { full_name: 'فاطمة السراي', phone: null, residence: 'حي البساتين', workplace: 'مقدّمة برامج – مدرسة الإمام المنتظر', center_info: '1100901', station_number: null, votes_count: 0 },
    { full_name: 'حسن حسين موحان', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: null, station_number: '1', votes_count: 0 },
    { full_name: 'علي حسين موحان', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110501', station_number: '1', votes_count: 0 },
    { full_name: 'حسين موحان', phone: '07765205620', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110505', station_number: '1', votes_count: 0 },
    { full_name: 'أحمد محسن', phone: '07733551524', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110505', station_number: '1', votes_count: 0 },
    { full_name: 'مهند حسن رطان', phone: '07749905059', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '209901', station_number: '1', votes_count: 0 },
    { full_name: 'علي حسن رطان', phone: '07749905059', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '209901', station_number: '1', votes_count: 0 },
    { full_name: 'علاء حسن رطان', phone: '07749905059', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '209901', station_number: '1', votes_count: 0 },
    { full_name: 'دجلة علوان حسين', phone: '07749905059', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '209901', station_number: '1', votes_count: 0 },
    { full_name: 'حسين رطان لهمود', phone: '07749905059', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '209901', station_number: '1', votes_count: 0 },
    { full_name: 'علي حسين رطان', phone: '07749905059', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '209901', station_number: '6', votes_count: 0 },
    { full_name: 'منتظر محسن كريم', phone: '07724030315', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110502', station_number: '1', votes_count: 0 },
    { full_name: 'عباس حسام عبود', phone: '07726609550', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110509', station_number: '3', votes_count: 0 },
    { full_name: 'لمياء كاظم رحيم', phone: '07765205620', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110509', station_number: '1', votes_count: 0 },
    { full_name: 'حسام عبود رحيم', phone: '07765205620', residence: 'مدينة الصدر', workplace: 'موظف', center_info: '110509', station_number: '1', votes_count: 0 },
    { full_name: 'ليث حسين موحان', phone: '07765205620', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110501', station_number: '1', votes_count: 0 },
    { full_name: 'محمد عبدالله حسين', phone: '07706324481', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '1', votes_count: 0 },
    { full_name: 'دعاء عبدالله حسين', phone: '07706324481', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '1', votes_count: 0 },
    { full_name: 'عذراء حسين علوان', phone: '077063244810', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '1', votes_count: 0 },
    { full_name: 'عبدالله حسين علوان', phone: '07706324481', residence: 'مدينة الصدر', workplace: 'موظف', center_info: '110401', station_number: '1', votes_count: 0 },
    { full_name: 'يوسف عبدالله حسين', phone: '077063244810', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '1', votes_count: 0 },
    { full_name: 'هاشم سمير إسماعيل', phone: '07703249880', residence: 'مدينة الصدر', workplace: 'عقد', center_info: '110401', station_number: '1', votes_count: 0 },
    { full_name: 'أحمد ثامر حسين', phone: '07831839427', residence: 'المحمودية', workplace: 'كاسب', center_info: '112301', station_number: '1', votes_count: 0 },
    { full_name: 'عبدالله فاضل عباس', phone: '07723353484', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110401', station_number: '1', votes_count: 0 },
    { full_name: 'منتظر عبد الكريم', phone: '07706509674', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110401', station_number: '1', votes_count: 0 },
    { full_name: 'منتظر خالد محسن', phone: '07728617787', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110505', station_number: '1', votes_count: 0 },
    { full_name: 'حسين أحمد محسن', phone: '07733551524', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110505', station_number: '4', votes_count: 0 },
    { full_name: 'علي وساكته حامد', phone: '07730221960', residence: 'المحمودية', workplace: 'كاسب', center_info: '112606', station_number: '3', votes_count: 0 },
    { full_name: 'منتظر وسام حامد', phone: null, residence: 'المحمودية', workplace: 'كاسب', center_info: '112606', station_number: '1', votes_count: 0 },
    { full_name: 'وسام حامد شبلي', phone: null, residence: 'المحمودية', workplace: 'كاسب', center_info: '112606', station_number: '1', votes_count: 0 },
    { full_name: 'محمد خالد حسن', phone: null, residence: 'المحمودية', workplace: 'كاسب', center_info: '212310', station_number: '1', votes_count: 0 },
    { full_name: 'علي خالد حسن', phone: null, residence: 'المحمودية', workplace: 'كاسب', center_info: '212310', station_number: '1', votes_count: 0 },
    { full_name: 'حسن خالد حسن', phone: '07816395326', residence: 'المحمودية', workplace: 'كاسب', center_info: '212310', station_number: '3', votes_count: 0 },
    { full_name: 'نزال حسين لارج', phone: null, residence: 'حي اور', workplace: 'كاسب', center_info: '110001', station_number: '1', votes_count: 0 },
    { full_name: 'مجتبى علي كاظم', phone: null, residence: 'حي اور', workplace: 'كاسب', center_info: '110001', station_number: '1', votes_count: 0 },
    { full_name: 'مقتدى علي كاظم', phone: null, residence: 'حي اور', workplace: 'كاسب', center_info: '110001', station_number: '1', votes_count: 0 },
    { full_name: 'غدير سعد عبد', phone: null, residence: 'حي اور', workplace: 'كاسب', center_info: '110001', station_number: '1', votes_count: 0 },
    { full_name: 'سجاد علي كاظم', phone: null, residence: 'حي اور', workplace: 'كاسب', center_info: '108509', station_number: '1', votes_count: 0 },
    { full_name: 'مصطفى علي كاظم', phone: '07721682969', residence: 'حي اور', workplace: 'كاسب', center_info: '108509', station_number: '10', votes_count: 0 },
    { full_name: 'علي كاظم جساس', phone: null, residence: 'حي اور', workplace: 'كاسب', center_info: '108509', station_number: '1', votes_count: 0 },
    { full_name: 'محمد حسين علاوي', phone: '077195457045', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110407', station_number: '3', votes_count: 0 },
    { full_name: 'خديجة فاضل رحيم', phone: null, residence: 'مدينة الصدر', workplace: 'موظف', center_info: '110407', station_number: '1', votes_count: 0 },
    { full_name: 'حسين علازي كاظم', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110407', station_number: '1', votes_count: 0 },
    { full_name: 'بتول حسن حسين', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '1', votes_count: 0 },
    { full_name: 'أسد الله حسن حسين', phone: '07710309182', residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '3', votes_count: 0 },
    { full_name: 'نور الله حسن حسين', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '1', votes_count: 0 },
    { full_name: 'علي حسن حسين', phone: null, residence: 'مدينة الصدر', workplace: 'عسكري', center_info: '110406', station_number: '2', votes_count: 0 },
    { full_name: 'أحمد حسن حسين', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '3', votes_count: 0 },
    { full_name: 'أحلام داخل كاظم', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '2', votes_count: 0 },
    { full_name: 'حسن حسين علوان', phone: null, residence: 'مدينة الصدر', workplace: 'كاسب', center_info: '110406', station_number: '2', votes_count: 0 },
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
