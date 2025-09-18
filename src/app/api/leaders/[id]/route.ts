import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../../../lib/middleware';
import prisma from '../../../../lib/db';
import createNotification from '@/lib/notifications';
import { Prisma } from '@prisma/client';
import { toPlainNumber } from '../../../../lib/serialize';
import { getLeaderByIdWithAggregates } from '../../../../lib/leaderRepo';
import { normalizeRegionName } from '../../../../lib/nameNormalizer';

type RowLeader = {
  id: number;
  full_name: string;
  residence: string | null;
  phone: string | null;
  workplace: string | null;
  center_info: string | null;
  station_number: string | null;
  votes_count: number;
  created_at: string;
  updated_at: string;
};

type RowPersonAgg = {
  cnt: number;
  sum_votes: number | null;
};

interface LeaderWithCount {
  id: number;
  full_name: string;
  residence?: string | null;
  phone?: string | null;
  workplace?: string | null;
  center_info?: string | null;
  station_number?: string | null;
  votes_count: number;
  created_at: string;
  updated_at: string;
  _count: {
    individuals: number;
  };
  totalIndividualsVotes?: number;
}

// GET leader by ID
export async function GET(
  request: NextRequest,
  context: { params: { id: string } }
) {
  // إضافة منع التخزين المؤقت لهذه النقطة النهائية
  const responseHeaders = new Headers();
  responseHeaders.set('Cache-Control', 'no-store, max-age=0');
  responseHeaders.set('Expires', '0');
  responseHeaders.set('Pragma', 'no-cache');

  try {
    const { id: leaderId } = await Promise.resolve(context.params);
    const id = Number(leaderId);
    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: 'Invalid id' }, { status: 400, headers: responseHeaders });
    }

    const payload = await getLeaderByIdWithAggregates(id);
    // تطبيع المنطقة في الـ API قبل الإرجاع
    if (payload && typeof payload === 'object') {
      payload.residence = normalizeRegionName(payload.residence ?? '');
    }
    return NextResponse.json({ 
      success: true, 
      data: toPlainNumber(payload), 
      timestamp: Date.now() 
    }, { headers: responseHeaders });
  } catch (err) {
    console.error('/api/leaders/[id] GET error', err);
    return NextResponse.json({ 
      error: 'Failed to fetch leader', 
      timestamp: Date.now() 
    }, { status: 500, headers: responseHeaders });
  }
}

// PUT update leader
export async function PUT(
  request: NextRequest,
  context: { params: { id: string } }
) {
  return requireAuth(async (request, user) => {
    try {
      // انتظار params قبل استخدام خصائصها
      const { id: leaderId } = await Promise.resolve(context.params);
      
      const id = parseInt(leaderId);
      if (isNaN(id)) {
        return NextResponse.json(
          { error: 'Invalid leader ID' },
          { status: 400 }
        );
      }

      const body = await request.json();
      const {
        full_name,
        residence,
        phone,
        workplace,
        center_info,
        station_number,
        votes_count,
      } = body;

      if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
        return NextResponse.json(
          { error: 'full_name is required' },
          { status: 400 }
        );
      }

      // تحقق وجود القائد
      const existing = await prisma.$queryRaw<RowLeader[]>(
        Prisma.sql`SELECT * FROM leaders WHERE id = ${id}`
      );

      if (existing.length === 0) {
        return NextResponse.json(
          { error: 'Leader not found' },
          { status: 404 }
        );
      }

      // تحقق عدم تكرار الاسم (إلا إذا كان نفس القائد)
      const nameExists = await prisma.$queryRaw<{ c: number }[]>(
        Prisma.sql`SELECT COUNT(*) as c FROM leaders WHERE full_name = ${full_name.trim()} AND id != ${id}`
      );
      if ((nameExists[0]?.c ?? 0) > 0) {
        return NextResponse.json({ error: 'Leader with this name already exists' }, { status: 400 });
      }
      // تطبيع المنطقة في مستوى الـ API قبل التحديث
      const normalizedResidence = residence ? normalizeRegionName(residence) : null;
      // تحديث القائد
      await prisma.$executeRaw(
        Prisma.sql`
          UPDATE leaders
          SET full_name = ${full_name.trim()},
              residence = ${normalizedResidence ?? null},
              phone = ${phone ?? null},
              workplace = ${workplace ?? null},
              center_info = ${center_info ?? null},
              station_number = ${station_number ?? null},
              votes_count = ${votes_count ?? 0},
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ${id}
        `
      );

      // إذا تم تغيير اسم القائد، يجب تحديث أسماء القائد في جدول الأشخاص
      // ونأخذ بالاعتبار الأشخاص المرتبطين عبر leader_id أو عبر leader_name
      const oldName = existing[0].full_name;
      if (oldName !== full_name.trim()) {
        await prisma.persons.updateMany({
          where: {
            OR: [
              { leader_id: id },
              { leader_name: oldName }
            ]
          },
          data: {
            leader_name: full_name.trim()
          }
        });
      }

      // جلب البيانات المحدثة
      const updated = await prisma.$queryRaw<RowLeader[]>(
        Prisma.sql`SELECT * FROM leaders WHERE id = ${id}`
      );
      const updatedLeader = updated[0];

      // جلب إحصائيات الأفراد
      // اجمع عبر leader_id أو leader_name لضمان عدّ الأفراد المرتبطين بدقة
      const agg = await prisma.$queryRaw<RowPersonAgg[]>(
        Prisma.sql`
          SELECT COUNT(*) as cnt, COALESCE(SUM(votes_count), 0) as sum_votes
          FROM persons
          WHERE leader_id = ${updatedLeader.id} OR leader_name = ${updatedLeader.full_name}
        `
      );
      const individuals = agg[0]?.cnt ?? 0;
      const sumVotes = agg[0]?.sum_votes ?? 0;

      const payload: LeaderWithCount = {
        ...updatedLeader,
        _count: { individuals },
        totalIndividualsVotes: sumVotes,
      };

      return NextResponse.json(toPlainNumber({
        success: true,
        message: 'Leader updated successfully',
        data: payload,
      }));
    } catch (error) {
      console.error('Error updating leader:', error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}

// DELETE - Delete leader
export async function DELETE(
  request: NextRequest,
  context: { params: { id: string } }
) {
  return requireAuth(async (request, user) => {
    try {
      // انتظار params قبل استخدام خصائصها
      const { id: leaderId } = await Promise.resolve(context.params);
      
      const id = parseInt(leaderId);
      if (isNaN(id)) {
        return NextResponse.json(
          { error: 'Invalid leader ID' },
          { status: 400 }
        );
      }

      // الحصول على بيانات الطلب (إذا كان هناك نقل للأفراد)
      const body = await request.json().catch(() => ({}));
      const { transferToLeaderId } = body;

      // الحصول على اسم القائد المراد حذفه
      const leaderToDelete = await prisma.leaders.findUnique({
        where: { id },
        select: { full_name: true }
      });

      if (!leaderToDelete) {
        return NextResponse.json({ error: 'Leader not found' }, { status: 404 });
      }

      // التحقق من وجود أفراد تابعين لهذا القائد (نبحث عبر leader_id أو leader_name)
      const individualsCount = await prisma.persons.count({
        where: {
          OR: [
            { leader_id: id },
            { leader_name: leaderToDelete.full_name.trim() }
          ]
        }
      });

      if (individualsCount > 0) {
        if (transferToLeaderId) {
          // التحقق من وجود القائد المستقبل
          const targetLeader = await prisma.leaders.findUnique({
            where: { id: parseInt(transferToLeaderId) },
            select: { id: true, full_name: true }
          });

          if (!targetLeader) {
            return NextResponse.json({ 
              error: 'القائد المستقبل غير موجود' 
            }, { status: 400 });
          }

          // نقل جميع الأفراد للقائد الجديد — حدّث كل من leader_id و leader_name
          await prisma.persons.updateMany({
            where: {
              OR: [
                { leader_id: id },
                { leader_name: leaderToDelete.full_name.trim() }
              ]
            },
            data: {
              leader_id: targetLeader.id,
              leader_name: targetLeader.full_name.trim()
            }
          });

          // حذف القائد بعد نقل الأفراد
          await prisma.leaders.delete({
            where: { id }
          });

          await createNotification(prisma, {
            userId: user.id,
            title: `تم حذف القائد: ${leaderToDelete.full_name}`,
            body: `نُقِل ${individualsCount} فرد/أفراد إلى "${targetLeader.full_name}" ثم حُذف القائد ${leaderToDelete.full_name}`,
            actor: user.name || user.username || String(user.id),
          });

          return NextResponse.json({
            success: true,
            message: `تم نقل ${individualsCount} فرد/أفراد إلى "${targetLeader.full_name}" وحذف القائد بنجاح`,
            transferredCount: individualsCount,
            targetLeader: targetLeader.full_name
          });
        } else {
          // حذف القائد مع جميع الأفراد — حذف كل الأشخاص المرتبطين عبر leader_id أو leader_name
          await prisma.persons.deleteMany({
            where: {
              OR: [
                { leader_id: id },
                { leader_name: leaderToDelete.full_name.trim() }
              ]
            }
          });

          await prisma.leaders.delete({
            where: { id }
          });

          await createNotification(prisma, {
            userId: user.id,
            title: `تم حذف القائد ومرافقيه: ${leaderToDelete.full_name}`,
            body: `حُذف القائد ${leaderToDelete.full_name} مع ${individualsCount} فرد/أفراد`,
            actor: user.name || user.username || String(user.id),
          });

          return NextResponse.json({
            success: true,
            message: `تم حذف القائد و ${individualsCount} فرد/أفراد بنجاح`,
            deletedIndividualsCount: individualsCount
          });
        }
      } else {
        // لا يوجد أفراد تابعين، حذف عادي
        await prisma.leaders.delete({
          where: { id }
        });

        await createNotification(prisma, {
          userId: user.id,
          title: `تم حذف القائد: ${leaderToDelete.full_name}`,
          body: `حُذف القائد ${leaderToDelete.full_name}`,
          actor: user.name || user.username || String(user.id),
        });

        return NextResponse.json({
          success: true,
          message: 'تم حذف القائد بنجاح'
        });
      }
    } catch (error) {
      console.error('Error deleting leader:', error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}
