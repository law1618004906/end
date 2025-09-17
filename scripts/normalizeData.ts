// سكريبت لتطبيع الأسماء الموجودة في قاعدة البيانات
import { PrismaClient, Prisma } from '@prisma/client';
import { normalizeArabicName } from '../src/lib/nameNormalizer';

const db = new PrismaClient();

async function normalizeExistingData() {
  console.log('🚀 بدء تطبيع الأسماء الموجودة في قاعدة البيانات...');

  try {
    // تطبيع أسماء القادة
    console.log('📋 تطبيع أسماء القادة...');
    const leaders = await db.leaders.findMany();
    let leadersUpdated = 0;

    for (const leader of leaders) {
      const normalizedName = leader.full_name.trim();
      if (normalizedName !== leader.full_name) {
        await db.leaders.update({
          where: { id: leader.id },
          data: { full_name: normalizedName }
        });
        leadersUpdated++;
        console.log(`✓ تم تطبيع اسم القائد: "${leader.full_name}" → "${normalizedName}"`);
      }
    }

    // تطبيع أسماء الأفراد وأسماء قادتهم
    console.log('👥 تطبيع أسماء الأفراد وقادتهم...');
    const persons = await db.persons.findMany();
    let personsUpdated = 0;

    for (const person of persons) {
      const normalizedFullName = person.full_name.trim();
      const normalizedLeaderName = person.leader_name ? person.leader_name.trim() : null;
      
      let needsUpdate = false;
      const updateData: any = {};

      if (normalizedFullName !== person.full_name) {
        updateData.full_name = normalizedFullName;
        needsUpdate = true;
      }

      if (person.leader_name && normalizedLeaderName !== person.leader_name) {
        updateData.leader_name = normalizedLeaderName;
        needsUpdate = true;
      }

      if (needsUpdate) {
        await db.persons.update({
          where: { id: person.id },
          data: updateData
        });
        personsUpdated++;
        console.log(`✓ تم تطبيع بيانات الفرد: "${person.full_name}"`);
      }
    }

    // تحديث أسماء القادة في جدول الأفراد لتتطابق مع جدول القادة
    console.log('🔗 مطابقة أسماء القادة بين الجدولين...');
    let matchingUpdated = 0;

    for (const leader of leaders) {
      const normalizedLeaderName = normalizeArabicName(leader.full_name);
      
      // البحث عن الأفراد الذين لديهم نفس اسم القائد (مع التطبيع)
      const matchingPersons = await db.$queryRaw<any[]>(
        Prisma.sql`
          SELECT id, leader_name, full_name
          FROM persons
          WHERE 
            TRIM(
              REPLACE(
                REPLACE(
                  REPLACE(
                    REPLACE(
                      REPLACE(
                        REPLACE(
                          REPLACE(
                            LOWER(TRIM(leader_name)),
                            'أ', 'ا'
                          ),
                          'آ', 'ا'
                        ),
                        'إ', 'ا'
                      ),
                      'ئ', 'ا'
                    ),
                    'ة', 'ه'
                  ),
                  'ى', 'ي'
                ),
                '  ', ' '
              )
            ) = ${normalizedLeaderName}
          AND leader_name != ${leader.full_name}
        `
      );

      for (const person of matchingPersons) {
        await db.persons.update({
          where: { id: person.id },
          data: { 
            leader_name: leader.full_name,
            leader_id: leader.id
          }
        });
        matchingUpdated++;
        console.log(`🔗 تم ربط الفرد "${person.full_name}" بالقائد "${leader.full_name}"`);
      }
    }

    // إحصائيات النتائج
    console.log('\n📊 ملخص العملية:');
    console.log(`✅ تم تطبيع ${leadersUpdated} اسم قائد`);
    console.log(`✅ تم تطبيع ${personsUpdated} اسم فرد`);
    console.log(`✅ تم ربط ${matchingUpdated} فرد بقادتهم الصحيحين`);
    console.log(`📋 إجمالي القادة: ${leaders.length}`);
    console.log(`👥 إجمالي الأفراد: ${persons.length}`);

    // فحص الأسماء المكررة
    console.log('\n🔍 فحص الأسماء المكررة...');
    const duplicateLeaders = await db.$queryRaw<any[]>(
      Prisma.sql`
        SELECT 
          TRIM(
            REPLACE(
              REPLACE(
                REPLACE(
                  REPLACE(
                    REPLACE(
                      REPLACE(
                        REPLACE(
                          LOWER(TRIM(full_name)),
                          'أ', 'ا'
                        ),
                        'آ', 'ا'
                      ),
                      'إ', 'ا'
                    ),
                    'ئ', 'ا'
                  ),
                  'ة', 'ه'
                ),
                'ى', 'ي'
              ),
              '  ', ' '
            )
          ) as normalized_name,
          COUNT(*) as count,
          GROUP_CONCAT(full_name) as names
        FROM leaders
        GROUP BY normalized_name
        HAVING count > 1
      `
    );    if (duplicateLeaders.length > 0) {
      console.log('⚠️  تم العثور على أسماء قادة مكررة (بعد التطبيع):');
      duplicateLeaders.forEach(dup => {
        console.log(`   - "${dup.normalized_name}": ${dup.count} نسخ (${dup.names})`);
      });
    } else {
      console.log('✅ لا توجد أسماء قادة مكررة');
    }

    console.log('\n🎉 تم الانتهاء من تطبيع البيانات بنجاح!');

  } catch (error) {
    console.error('❌ خطأ في تطبيع البيانات:', error);
  } finally {
    await db.$disconnect();
  }
}

// تشغيل السكريبت
if (require.main === module) {
  normalizeExistingData().catch(console.error);
}

export { normalizeExistingData };
