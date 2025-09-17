import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { toPlainNumber } from '@/lib/serialize';
import { normalizeArabicName, normalizeRegionName } from '@/lib/nameNormalizer';
import createNotification from '@/lib/notifications';

// Payload shape returned to clients
function mapPerson(p: any) {
  const idNum = typeof p.id === 'bigint' ? Number(p.id) : Number(p.id);
  const votesNum = typeof p.votes_count === 'bigint' ? Number(p.votes_count) : Number(p.votes_count ?? 0);
  return {
    id: idNum,
    full_name: p.full_name,
    leader_name: p.leader_name ?? null,
  notes: p.notes ?? null,
  residence: normalizeRegionName(p.residence ?? '' ) || null,
    phone: p.phone ?? null,
    workplace: p.workplace ?? null,
    center_info: p.center_info ?? null,
    station_number: p.station_number ?? null,
    votes_count: votesNum,
  };
}

// PUT /api/individuals/[id] - update an individual
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req, _user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const id = Number(resolvedParams.id);
      if (!Number.isFinite(id)) {
        return NextResponse.json({ error: 'Invalid person id' }, { status: 400 });
      }

      const body = await req.json();
      const {
        leader_name,
        full_name,
        residence,
        phone,
        workplace,
        center_info,
        station_number,
  votes_count,
  notes,
      } = body || {};

      if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
        return NextResponse.json({ error: 'full_name is required' }, { status: 400 });
      }

      // منع تحديث فرد بحيث يصبح بدون قائد منعاً باتاً
      if (!leader_name || typeof leader_name !== 'string' || !leader_name.trim()) {
        return NextResponse.json({ 
          error: 'يجب تحديد القائد - لا يمكن ترك فرد بدون قائد',
          isLeaderRequired: true 
        }, { status: 400 });
      }

      const votes = Number.isFinite(Number(votes_count)) ? Number(votes_count) : 0;
      
      // تطبيع اسم القائد إذا تم توفيره
      const normalizedLeaderName = leader_name ? leader_name.trim() : null;
      
      // تطبيع اسم الفرد للفحص
      const normalizedFullName = normalizeArabicName(full_name.trim());
      
      // التحقق من عدم وجود فرد آخر بنفس الاسم المطبع تحت نفس القائد (باستثناء الفرد المُحدَث)
      const existingPersons = await db.persons.findMany({
        where: {
          leader_name: normalizedLeaderName,
          id: { not: id } // استثناء الفرد المُحدَث
        },
        select: {
          id: true,
          full_name: true
        }
      });
      
      // فحص التكرار باستخدام التطبيع
      const isDuplicate = existingPersons.some(person => 
        normalizeArabicName(person.full_name) === normalizedFullName
      );
      
      if (isDuplicate) {
        return NextResponse.json({ 
          error: 'هذا الفرد مضاف مسبقاً تحت نفس القائد',
          isDuplicate: true 
        }, { status: 409 });
      }

      // تأكد من أن السجل موجود قبل محاولة التحديث — يمنع خطأ P2025 عند عدم وجود السجل
      const personExists = await db.persons.findUnique({ where: { id }, select: { id: true } });
      if (!personExists) {
        console.warn('Attempted to update person but no record found with id:', id, { body: { full_name } });
        return NextResponse.json({ error: 'Person not found' }, { status: 404 });
      }

  const updated = await db.persons.update({
        where: { id },
        data: {
          leader_name: normalizedLeaderName,
          full_name: full_name.trim(),
          residence: residence ? normalizeRegionName(residence) : null,
          phone: phone ?? null,
          workplace: workplace ?? null,
          center_info: center_info ?? null,
          notes: (body as any).notes ?? null,
          station_number: station_number ?? null,
          votes_count: votes,
        },
        select: {
          id: true,
          full_name: true,
          leader_name: true,
          notes: true,
          residence: true,
          phone: true,
          workplace: true,
          center_info: true,
          station_number: true,
          votes_count: true,
        },
      });

      // notify actor about the update (best-effort)
      await createNotification(db, {
        userId: _user.id,
        title: `تم تعديل بيانات الفرد: ${updated.full_name}`,
        body: `تم تعديل ${updated.full_name} (القائد: ${updated.leader_name})`,
        actor: _user.name || _user.username || String(_user.id),
      });

      return NextResponse.json(toPlainNumber({ success: true, data: mapPerson(updated) }));
    } catch (error: any) {
      // إذا كان خطأ Prisma يشير إلى عدم وجود السجل (P2025)، أعد 404 بدلاً من 500
      if (error && error.code === 'P2025') {
        // Attempt to pull id from params if in scope
        const idForLog = params?.id ?? '(unknown)';
        console.warn('Prisma P2025 while updating person id=' + idForLog + ':', error);
        return NextResponse.json({ error: 'Person not found' }, { status: 404 });
      }
      // Log full error and stack to help debug runtime exceptions
      console.error('Error updating person:', error, error?.stack);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}

// DELETE /api/individuals/[id] - delete an individual
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (_req, _user) => {
    try {
      const resolvedParams = await Promise.resolve(params);
      const id = Number(resolvedParams.id);
      if (!Number.isFinite(id)) {
        return NextResponse.json({ error: 'Invalid person id' }, { status: 400 });
      }

      await db.persons.delete({ where: { id } });
      // notify actor about deletion
      await createNotification(db, {
        userId: _user.id,
        title: `تم حذف فرد: ${id}`,
        body: `تم حذف الشخص ذو المعرف ${id} بواسطة ${_user.username}`,
        actor: _user.name || _user.username || String(_user.id),
      });
      return NextResponse.json({ success: true, message: 'Person deleted successfully' });
    } catch (error: any) {
    // Log full error and stack to help debug runtime exceptions
    console.error('Error deleting person:', error, error?.stack);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}
