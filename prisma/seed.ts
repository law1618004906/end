import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { hashPassword } from '../src/lib/password-manager';
const db = new PrismaClient();

async function seed() {
  if (process.env.NODE_ENV === 'development') {
    console.log('Seeding (simplified) ...');
  }

  // إنشاء الأدوار الأساسية
  const roles = ['الجذر', 'مدير', 'مشرف', 'مستخدم'];
  for (const roleName of roles) {
    const existingRole = await db.role.findUnique({ where: { name: roleName } });
    if (!existingRole) {
      await db.role.create({
        data: {
          name: roleName,
          description: `دور ${roleName}`,
        }
      });
      console.log(`✅ Role created: ${roleName}`);
    }
  }

  // إنشاء مستخدم admin افتراضي إن لم يوجد (باستخدام username فقط)
  const adminUsers = [
    { username: 'admin', password: process.env.DEFAULT_ADMIN_PASSWORD || 'CHANGE_THIS_DEFAULT_PASSWORD', name: 'مدير النظام' },
    { username: 'فقار', password: process.env.ROOT_ADMIN_PASSWORD || 'CHANGE_THIS_DEFAULT_PASSWORD', name: 'فقار' },
  ];

  for (const adminData of adminUsers) {
    const existingAdmin = await db.user.findUnique({ where: { username: adminData.username } });
    if (!existingAdmin) {
      const hashed = await hashPassword(adminData.password);
      await db.user.create({
        data: {
          id: crypto.randomUUID(),
          username: adminData.username,
          password: hashed,
          name: adminData.name,
          role: adminData.username === 'فقار' ? 'الجذر' : 'مدير', // assign الجذر to 'فقار'
          isActive: true,
        }
      });
      console.log(`✅ Admin user created (username=${adminData.username} / password=HIDDEN)`);
    } else {
      if (process.env.NODE_ENV === 'development') {
        console.log(`ℹ️ Admin user already exists: ${adminData.username}`);
      }
    }
  }

  // عينات لجدول القادة leaders
  const leadersData = [
    {
      full_name: 'رسول ناظم',
      residence: 'بغداد',
      phone: '+9641111111111',
      workplace: 'مجتمع محلي',
      center_info: 'المركز الرئيسي - رقم 1',
      station_number: 'محطة 101',
      votes_count: 150,
    },
    {
      full_name: 'قائد تجريبي',
      residence: 'النجف',
      phone: '+9643333333333',
      workplace: 'منظمة محلية',
      center_info: 'مركز رقم 3',
      station_number: 'محطة 303',
      votes_count: 75,
    },
    {
      full_name: 'الفقار',
      residence: 'بغداد',
      phone: '+9645555555555',
      workplace: 'مجتمع محلي',
      center_info: 'مركز الفقار',
      station_number: 'محطة 505',
      votes_count: 5,
    },
  ];

  // upsert للقادة عبر full_name كمعرّف منطقي مؤقت (SQLite لا يفرض uniqueness هنا، لكن للاختبار نستخدم where by full_name)
  for (const l of leadersData) {
    // حاول إيجاد قائد بنفس الاسم الكامل ثم حدثه أو أنشئه
    const existingLeader = await db.leaders.findFirst({ where: { full_name: l.full_name } });
    if (existingLeader) {
      await db.leaders.update({
        where: { id: existingLeader.id },
        data: {
          residence: l.residence,
          phone: l.phone,
          workplace: l.workplace,
          center_info: l.center_info,
          station_number: l.station_number,
          votes_count: l.votes_count ?? 0,
        },
      });
    } else {
      await db.leaders.create({
        data: {
          full_name: l.full_name,
          residence: l.residence,
          phone: l.phone,
          workplace: l.workplace,
          center_info: l.center_info,
          station_number: l.station_number,
          votes_count: l.votes_count ?? 0,
        },
      });
    }
  }

  // عينات لجدول الأفراد persons
  const personsData = [
    {
      leader_name: 'رسول ناظم',
      full_name: 'فرد عادي',
      residence: 'بغداد',
      phone: '+9642222222222',
      workplace: 'قطاع خاص',
      center_info: 'المركز الفرعي - رقم 2',
      station_number: 'محطة 202',
      votes_count: 25,
    },
    {
      leader_name: 'قائد تجريبي',
      full_name: 'فرد تجريبي',
      residence: 'النجف',
      phone: '+9644444444444',
      workplace: 'قطاع عام',
      center_info: 'مركز رقم 4',
      station_number: 'محطة 404',
      votes_count: 10,
    },
    {
      leader_name: 'الفقار',
      full_name: 'فرد تجريبي الفقار',
      residence: 'بغداد',
      phone: '+9646666666666',
      workplace: 'قطاع خاص',
      center_info: 'مركز الفقار فرعي',
      station_number: 'محطة 506',
      votes_count: 2,
    },
  ];

  // لإدراج أو تحديث الأفراد، سنستخدم upsert لكل عنصر لتفادي التكرارات
  for (const p of personsData) {
    // بما أنه لا يوجد حقل فريد سوى id، سنحاول أسلوبين:
    // 1) محاولة العثور على سجل مطابق بالاسم الكامل والـ leader_name (تقريب منطقي للاختبار)
    const existing = await db.persons.findFirst({
      where: {
        full_name: p.full_name,
        leader_name: p.leader_name,
      },
    });

    // الحصول على leader_id إذا وجد القائد
    let leaderId: number | null = null;
    if (p.leader_name) {
      const leader = await db.leaders.findFirst({ where: { full_name: p.leader_name } });
      leaderId = leader?.id ?? null;
    }

    if (existing) {
      await db.persons.update({
        where: { id: existing.id },
        data: {
          residence: p.residence,
          phone: p.phone,
          workplace: p.workplace,
          center_info: p.center_info,
          station_number: p.station_number,
          votes_count: p.votes_count ?? 0,
          leader_id: leaderId,
        },
      });
    } else {
      await db.persons.create({
        data: {
          leader_name: p.leader_name,
          leader_id: leaderId,
          full_name: p.full_name,
          residence: p.residence,
          phone: p.phone,
          workplace: p.workplace,
          center_info: p.center_info,
          station_number: p.station_number,
          votes_count: p.votes_count ?? 0,
        },
      });
    }
  }

  if (process.env.NODE_ENV === 'development') {
    console.log('✅ Database seeded successfully!');
  }
}

seed()
  .catch((e) => {
    if (process.env.NODE_ENV === 'development') {
      console.error(e);
    } else {
      console.error('Database seeding failed');
    }
    process.exit(1);
  })
