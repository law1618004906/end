import { NextRequest, NextResponse } from 'next/server';
import { requireAuth, getAuthenticatedUser } from '@/lib/middleware';
import { db } from '@/lib/db';
import createNotification from '@/lib/notifications';
import { toPlainNumber } from '../../../lib/serialize';
import { Prisma } from '@prisma/client';
import { normalizeArabicName } from '../../../lib/nameNormalizer';
import { normalizeRegionName } from '../../../lib/nameNormalizer';

// أنواع مبسطة متوافقة مع الاستعمال الحالي في الواجهة
type RowPerson = {
  id: number;
  leader_name: string | null;
  full_name: string;
  notes?: string | null;
  residence: string | null;
  phone: string | null;
  workplace: string | null;
  center_info: string | null;
  station_number: string | null;
  votes_count: number;
  // created_at/updated_at أزلناها من الاستجابة لتقليل الحجم
};

type PersonPayload = RowPerson & {
  leader?: {
    full_name: string;
  } | null;
};

// === واجهات Metrics/Response خفيفة للاستخدام الداخلي ===
type Metrics = {
  dbQueryMs: number;
  serializeMs: number;
  totalMs: number;
  count: number;
};

type IndividualsResponse = {
  success: boolean;
  data: PersonPayload[];
  page: {
    hasNext: boolean;
    nextCursor: string | null;
    pageSize: number;
  };
  total?: number;
  meta?: {
    metrics: Metrics;
  };
};
// === نهاية الواجهات ===

// Helper: تحويل أي BigInt محتمل إلى Number، مع ضمان الحقول المطلوبة فقط
function mapPerson(p: any): PersonPayload {
  const idNum =
    typeof p.id === 'bigint' ? Number(p.id) :
    typeof p.id === 'number' ? p.id : Number(p.id);

  const votesNum =
    typeof p.votes_count === 'bigint' ? Number(p.votes_count) :
    typeof p.votes_count === 'number' ? p.votes_count : Number(p.votes_count ?? 0);

  const leaderName = p.leader_name ?? null;

  return {
    id: idNum,
    full_name: p.full_name,
    leader_name: leaderName,
  notes: p.notes ?? null,
    residence: p.residence ?? null,
    phone: p.phone ?? null,
    workplace: p.workplace ?? null,
    center_info: p.center_info ?? null,
    station_number: p.station_number ?? null,
    votes_count: votesNum,
    leader: leaderName ? { full_name: leaderName } : null,
  };
}

// GET all individuals - مع Keyset Pagination + فلاتر - Prisma
export async function GET(request: NextRequest) {
  // Try to authenticate but allow public read if no session (useful for dev / public listing)
  const maybeUser = await getAuthenticatedUser(request).catch(() => null);
    const t0 = Date.now();
    try {
    const { searchParams } = new URL(request.url);

      // فلاتر
      const q = (searchParams.get('q') || '').trim(); // بحث عام: الاسم/السكن/المركز/الهاتف
      const leaderName = (searchParams.get('leader_name') || '').trim();
      const station = (searchParams.get('station_number') || '').trim();

    // Keyset Pagination
  const cursor = searchParams.get('cursor'); // id أقل من هذا
      const pageSizeRaw = Number(searchParams.get('pageSize') || 30);
      const pageSize = Number.isFinite(pageSizeRaw) ? Math.min(Math.max(pageSizeRaw, 1), 100) : 30;
  const showAllParam = (searchParams.get('showAll') || '').toLowerCase();
  const showAll = showAllParam === '1' || showAllParam === 'true';

      // فرز
      const sortByParam = (searchParams.get('sortBy') || 'id').trim().toLowerCase();
      const sortDirParam = (searchParams.get('sortDir') || 'desc').trim().toLowerCase();
      const sortBy: 'id' | 'votes_count' = sortByParam === 'votes_count' ? 'votes_count' : 'id';
      const sortDir: 'asc' | 'desc' = sortDirParam === 'asc' ? 'asc' : 'desc';

      // where clause
      const where: any = { };
      if (q) {
        // OR على حقول نصية مدعومة
        where.OR = [
          { full_name: { contains: q } },
          { residence: { contains: q } },
          { center_info: { contains: q } },
          { phone: { contains: q } },
        ];
      }
      if (leaderName) {
        where.leader_name = leaderName;
      }
      if (station) {
        where.station_number = station;
      }
      if (cursor) {
        const cNum = Number(cursor);
        if (Number.isFinite(cNum)) {
          // keyset: إذا كان الفرز by id
          if (sortBy === 'id') {
            // للاتجاه desc نستخدم lt، ولـ asc نستخدم gt
            where.id = sortDir === 'desc' ? { lt: cNum } : { gt: cNum };
          } else {
            // عند الفرز على votes_count لا يمكننا ضمان keyset مستقر بدون tie-break،
            // سنسقط إلى ترقيم الصفحات التقريبي عبر id في where للمحافظة على تناسق نسبي
            // ملاحظة: يمكن لاحقاً اعتماد cursor مركّب (votes_count,id)
            where.id = { lt: cNum };
          }
        }
      }

      const q0 = Date.now();

      // إذا توفر leader_name نستخدم TRIM في الاستعلام لضمان التطابق مع العد والتجميع
      let totalCount: number;
      let personsPlusOne: any[];

      if (leaderName) {
        const normalizedLeaderName = normalizeArabicName(leaderName);
        const like = `%${normalizeArabicName(q)}%`;
        const limitNum = pageSize + 1;
        const orderDir = sortDir === 'asc' ? 'ASC' : 'DESC';
        const cursorSql = cursor && Number.isFinite(Number(cursor))
          ? (sortDir === 'desc'
              ? Prisma.sql` AND id < ${Number(cursor)}`
              : Prisma.sql` AND id > ${Number(cursor)}`)
          : Prisma.empty;
        const maxAll = 5000; // سقف آمن عند طلب الكل

        // count with التطبيع المحسن للأسماء العربية (بدون cursor)
        const countRows = await db.$queryRaw<{ c: number }[]>`
          SELECT COUNT(*) as c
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
          ${q ? Prisma.sql` AND (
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
            ) LIKE ${like} OR 
            residence LIKE ${like} OR 
            center_info LIKE ${like} OR 
            phone LIKE ${like} OR 
            notes LIKE ${like}
          )` : Prisma.empty}
          ${station ? Prisma.sql` AND station_number = ${station}` : Prisma.empty}
        `;
        totalCount = Number(countRows?.[0]?.c || 0);

        personsPlusOne = await db.$queryRaw<any[]>`
          SELECT id, full_name, leader_name, residence, phone, workplace, center_info, station_number, votes_count, notes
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
          ${q ? Prisma.sql` AND (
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
            ) LIKE ${like} OR 
            residence LIKE ${like} OR 
            center_info LIKE ${like} OR 
            phone LIKE ${like} OR 
            notes LIKE ${like}
          )` : Prisma.empty}
          ${station ? Prisma.sql` AND station_number = ${station}` : Prisma.empty}
          ${showAll ? Prisma.empty : cursorSql}
          ORDER BY id ${Prisma.raw(orderDir)}
          LIMIT ${showAll ? Prisma.sql`${maxAll}` : Prisma.sql`${limitNum}`}
        `;
      } else {
        // المسار الافتراضي عبر Prisma
        totalCount = await db.persons.count({ where });
        // fetch all fields to include `notes`
        personsPlusOne = await db.persons.findMany({
          where,
          orderBy: [{ [sortBy]: sortDir }, { id: 'desc' }], // tie-break لضمان ترتيب ثابت
          take: pageSize + 1,
        });
      }
      const q1 = Date.now();

  const hasNext = showAll ? false : personsPlusOne.length > pageSize;
  const slice = showAll ? personsPlusOne : (hasNext ? personsPlusOne.slice(0, pageSize) : personsPlusOne);

  // تطبيع المنطقة في مستوى الـ API قبل الإرجاع
  const data: PersonPayload[] = slice.map(p => {
    const mapped = mapPerson(p);
    mapped.residence = normalizeRegionName(mapped.residence ?? '');
    return mapped;
  });

      // احسب nextCursor بناءً على آخر عنصر ظاهر
      const lastVisible = slice[slice.length - 1];
  const nextCursor = showAll ? null : (hasNext && lastVisible ? String(mapPerson(lastVisible).id) : null);

      const t1 = Date.now();
      const metrics: Metrics = {
        dbQueryMs: q1 - q0,
        serializeMs: t1 - q1,
        totalMs: t1 - t0,
        count: data.length,
      };

      // لوج أداء محسّن مع أرقام واضحة
      if (process.env.NODE_ENV === 'development') {
        console.log(
          '[api/individuals] dbQueryMs=%d serializeMs=%d totalMs=%d count=%d hasNext=%s sortBy=%s sortDir=%s',
          metrics.dbQueryMs,
          metrics.serializeMs,
          metrics.totalMs,
          metrics.count,
          String(hasNext),
          sortBy,
          sortDir
        );
      }

      const responseBody: IndividualsResponse = {
        success: true,
        data,
        page: { hasNext, nextCursor, pageSize },
        total: totalCount,
        meta: { metrics },
      };

  return NextResponse.json(toPlainNumber(responseBody));
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching individuals:', error);
      } else {
        console.error('Error fetching individuals');
      }
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST create new individual - Prisma
export async function POST(request: NextRequest) {
  // debug log removed
  return requireAuth(async (req, _user) => {
  // debug log removed
    try {
      const body = await req.json();
  // debug log removed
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

      // منع إضافة أفراد بدون قائد منعاً باتاً
      if (!leader_name || typeof leader_name !== 'string' || !leader_name.trim()) {
        return NextResponse.json({ 
          error: 'يجب تحديد القائد - لا يمكن إضافة فرد بدون قائد',
          isLeaderRequired: true 
        }, { status: 400 });
      }

      const votes = Number.isFinite(Number(votes_count)) ? Number(votes_count) : 0;
      
      // تطبيع اسم القائد إذا تم توفيره
      const normalizedLeaderName = leader_name ? leader_name.trim() : null;

      // حاول الحصول على معرف القائد إن وُجد (لربط person.leader_id)
      let leaderId: number | null = null;
      if (normalizedLeaderName) {
        try {
          const leaderRecord = await db.leaders.findFirst({ where: { full_name: normalizedLeaderName }, select: { id: true } });
          leaderId = leaderRecord?.id ?? null;
        } catch (e) {
          if (process.env.NODE_ENV === 'development') {
            console.warn('[api/individuals] failed to resolve leader id for', normalizedLeaderName, e);
          } else {
            console.warn('[api/individuals] failed to resolve leader id for', normalizedLeaderName);
          }
          leaderId = null;
        }
      }
      
      // تطبيع اسم الفرد للفحص
      const normalizedFullName = normalizeArabicName(full_name.trim());
      
      // التحقق من عدم وجود فرد بنفس الاسم المطبع تحت نفس القائد
      const existingPersons = await db.persons.findMany({
        where: {
          leader_name: normalizedLeaderName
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

      // الإنشاء
      const created = await db.persons.create({
        data: {
          leader_name: normalizedLeaderName,
          leader_id: leaderId,
          full_name: full_name.trim(),
          residence: residence ? normalizeRegionName(residence) : null,
          phone: phone ?? null,
          workplace: workplace ?? null,
          center_info: center_info ?? null,
          station_number: station_number ?? null,
          votes_count: votes,
          notes: notes ?? null,
        } as any,
      });

      // create notification (best-effort)
      await createNotification(db, {
        userId: _user.id,
        title: `تم إضافة فرد: ${created.full_name}`,
        body: `تم إضافة ${created.full_name} تحت القائد ${created.leader_name}`,
        actor: _user.name || _user.username || String(_user.id),
      });
      // handled by helper for logging/fail-safety if needed

      const payload: PersonPayload = mapPerson(created);

  // person created successfully

      return NextResponse.json({
        success: true,
        message: 'Person created successfully',
        data: payload,
      });
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('POST /api/individuals - error:', error);
      } else {
        console.error('POST /api/individuals - error occurred');
      }
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}

// DELETE /api/individuals - support deleting by id OR by (leader_name + full_name)
export async function DELETE() {
  // Do not support DELETE on the collection path anymore.
  // Deleting must be done against the id-specific route: DELETE /api/individuals/{id}
  return NextResponse.json({ error: 'Method Not Allowed. Use DELETE /api/individuals/{id}' }, { status: 405 });
}
