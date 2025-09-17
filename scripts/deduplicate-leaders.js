const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function deduplicateLeaders() {
  console.log('DATABASE_URL:', process.env.DATABASE_URL);
  console.log('بدء عملية إزالة التكرار للقادة...');

  // احصل على جميع الأسماء المكررة
  const allLeaders = await prisma.leaders.findMany({
    select: { id: true, full_name: true },
  });

  const nameGroups = {};
  allLeaders.forEach(leader => {
    if (!nameGroups[leader.full_name]) {
      nameGroups[leader.full_name] = [];
    }
    nameGroups[leader.full_name].push(leader.id);
  });

  const duplicates = Object.keys(nameGroups).filter(name => nameGroups[name].length > 1);

  console.log(`تم العثور على ${duplicates.length} اسم قائد مكرر`);

  for (const name of duplicates) {
    console.log(`\nمعالجة القائد: ${name}`);

    const leaderIds = nameGroups[name];

    // احصل على القادة مع عدد الأفراد
    const leaders = await prisma.leaders.findMany({
      where: { id: { in: leaderIds } },
      include: { _count: { select: { persons: true } } },
      orderBy: { created_at: 'asc' }
    });

    // رتب حسب عدد الأفراد (الأكثر أفراد أولاً)
    leaders.sort((a, b) => b._count.persons - a._count.persons);

    const keep = leaders[0]; // احتفظ بالأكثر أفراد
    const toDelete = leaders.slice(1); // احذف الباقي

    console.log(`احتفظ بـ ID ${keep.id} (أفراد: ${keep._count.persons})`);
    console.log(`سيتم حذف ${toDelete.length} قائد آخر`);

    // أعد توجيه الأفراد من القادة المحذوفين إلى القائد المحتفظ به
    for (const delLeader of toDelete) {
      const updated = await prisma.persons.updateMany({
        where: { leader_id: delLeader.id },
        data: { leader_id: keep.id }
      });
      console.log(`تم نقل ${updated.count} فرد من ID ${delLeader.id} إلى ID ${keep.id}`);
    }

    // احذف القادة المكررين
    for (const delLeader of toDelete) {
      await prisma.leaders.delete({ where: { id: delLeader.id } });
      console.log(`تم حذف القائد ID ${delLeader.id}`);
    }
  }

  console.log('\nتم الانتهاء من عملية إزالة التكرار');

  // تحقق من النتيجة
  const finalCount = await prisma.leaders.count();
  const personsCount = await prisma.persons.count();
  console.log(`عدد القادة النهائي: ${finalCount}`);
  console.log(`عدد الأفراد النهائي: ${personsCount}`);

  await prisma.$disconnect();
}

deduplicateLeaders().catch(console.error);