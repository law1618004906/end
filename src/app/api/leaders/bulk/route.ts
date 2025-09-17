import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../../../lib/middleware';
import prisma from '../../../../lib/db';
import createNotification from '@/lib/notifications';
import { Prisma } from '@prisma/client';
import { toPlainNumber } from '../../../../lib/serialize';
import { normalizeArabicName, normalizeRegionName } from '../../../../lib/nameNormalizer';

type IncomingLeader = {
  full_name?: string;
  residence?: string | null;
  phone?: string | null;
  workplace?: string | null;
  center_info?: string | null;
  station_number?: string | null;
  votes_count?: number;
};

export async function POST(request: NextRequest) {
  return requireAuth(async (request, user) => {
    const startTime = Date.now();
    try {
      const body = await request.json();
      const rows: IncomingLeader[] = Array.isArray(body.rows) ? body.rows : [];
      if (!rows.length) {
        return NextResponse.json({
          error: 'لم يتم استلام أي صفوف - تأكد من إرسال مصفوفة rows',
          received: 0
        }, { status: 400 });
      }

      const results: { created: number; skipped: number; details: any[] } = { created: 0, skipped: 0, details: [] };

      for (const r of rows) {
        const nameRaw = (r.full_name || '').toString().trim();
        if (!nameRaw) {
          results.skipped++;
          results.details.push({ 
            reason: 'missing_name', 
            row: r,
            message: 'الاسم مطلوب - تم تجاهل السجل'
          });
          continue;
        }

        // تطبيع الاسم العربي للتحقق من التكرار
        const normalizedName = normalizeArabicName(nameRaw);
        
        // التحقق من عدم وجود قائد بنفس الاسم المطبّع
        const exists = await prisma.$queryRaw<{ c: number }[]>(
          Prisma.sql`
            SELECT COUNT(*) as c 
            FROM leaders 
            WHERE 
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
              ) = ${normalizedName}
          `
        );
        if ((exists[0]?.c ?? 0) > 0) {
          results.skipped++;
          results.details.push({ 
            reason: 'duplicate', 
            name: nameRaw,
            message: `القائد "${nameRaw}" موجود مسبقاً` 
          });
          continue;
        }

        const normalizedResidence = r.residence ? normalizeRegionName(r.residence) : null;
        await prisma.$executeRaw(
          Prisma.sql`
            INSERT INTO leaders (full_name, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at)
            VALUES (${nameRaw}, ${normalizedResidence ?? null}, ${r.phone ?? null}, ${r.workplace ?? null}, ${r.center_info ?? null}, ${r.station_number ?? null}, ${Number(r.votes_count ?? 0)}, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          `
        );

        results.created++;
        results.details.push({ 
          reason: 'created', 
          name: nameRaw,
          message: `تم إنشاء القائد "${nameRaw}" بنجاح`
        });
        // notify actor about created leader (best-effort)
        await createNotification(prisma, {
          userId: user.id,
          title: `تم إنشاء قائد جديد: ${nameRaw}`,
          body: `تم إنشاء القائد ${nameRaw} ضمن عملية الاستيراد الجماعي`,
          actor: user.name || user.username || String(user.id),
        });
      }

  return NextResponse.json(toPlainNumber({
    success: true,
    message: `تم معالجة ${rows.length} سجل بنجاح`,
    summary: {
      totalReceived: rows.length,
      created: results.created,
      skipped: results.skipped,
      success: results.created,
      failed: results.skipped
    },
    details: results.details,
    processedAt: new Date().toISOString(),
    processingTime: Date.now() - startTime
  }));
    } catch (error) {
      console.error('bulk leaders import error', error);
      return NextResponse.json({
        error: 'خطأ داخلي في الخادم',
        details: process.env.NODE_ENV === 'development' ? {
          message: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined
        } : undefined,
        timestamp: new Date().toISOString()
      }, { status: 500 });
    }
  })(request);
}

export async function DELETE(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      const body = await req.json().catch(() => null) as any;
      const leaderIds: number[] = Array.isArray(body?.leaderIds) ? body.leaderIds : [];
      const transferToLeaderId = body?.transferToLeaderId ?? null;

      if (!leaderIds || leaderIds.length === 0) {
        return NextResponse.json({ error: 'لم يتم تمرير أي معرفات لقادة للحذف' }, { status: 400 });
      }

      if (transferToLeaderId) {
        if (leaderIds.includes(transferToLeaderId)) {
          return NextResponse.json({ error: 'القائد المستهدف للنقل لا يمكن أن يكون من بين المعرفات المحذوفة' }, { status: 400 });
        }

        // نقل الأشخاص ثم حذف القادة المحددين
        await prisma.persons.updateMany({ where: { leader_id: { in: leaderIds } }, data: { leader_id: transferToLeaderId, leader_name: '' } });
        await prisma.leaders.deleteMany({ where: { id: { in: leaderIds } } });

        await createNotification(prisma, {
          userId: user.id,
          title: `تم حذف ونقل قادة (${leaderIds.length})`,
          body: `تم نقل الأفراد للقائد ${transferToLeaderId} وحذف ${leaderIds.length} قائدًا`,
          actor: user.name || user.username || String(user.id),
        });

        return NextResponse.json({ message: `تم نقل الأفراد وحذف ${leaderIds.length} قائدًا` });
      }

      // حذف الأشخاص ثم حذف القادة
      await prisma.persons.deleteMany({ where: { leader_id: { in: leaderIds } } });
      await prisma.leaders.deleteMany({ where: { id: { in: leaderIds } } });

      await createNotification(prisma, {
        userId: user.id,
        title: `تم حذف ${leaderIds.length} قائدًا`,
        body: `تم حذف ${leaderIds.length} قائدًا مع جميع أفراده ضمن عملية جماعية`,
        actor: user.name || user.username || String(user.id),
      });

      return NextResponse.json({ message: `تم حذف ${leaderIds.length} قائدًا مع جميع أفراده` });
    } catch (error: any) {
      console.error('bulk delete leaders error', error);
      return NextResponse.json({ error: 'فشل في حذف القادة' }, { status: 500 });
    }
  })(request);
}
