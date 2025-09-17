import { NextRequest, NextResponse } from 'next/server';
// استخدمنا مسارًا نسبيًا لتجنّب مشاكل alias في هذا المجلد المستبعد من tsconfig
import { requireAuth } from '../../../lib/middleware';
import prisma from '../../../lib/db';
import { Prisma } from '@prisma/client';
import { toPlainNumber } from '../../../lib/serialize';
import { normalizeArabicName, createNormalizedSearchQuery, normalizeRegionName } from '../../../lib/nameNormalizer';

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

type PersonPreviewRow = {
  full_name: string;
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
  counts?: number;
  totalIndividualsVotes?: number;
}

// using central toPlainNumber from lib/serialize

// GET all leaders
export async function GET(request: NextRequest) {
  return requireAuth(async (request, user) => {
    try {
      const { searchParams } = new URL(request.url);
      const search = (searchParams.get('search') || '').trim();
      const q = (searchParams.get('q') || '').trim(); // للبحث في القائمة المنسدلة

      // إذا كان هناك معامل q، فهذا طلب للقائمة المنسدلة
      if (searchParams.has('q')) {
        const normalizedQ = normalizeArabicName(q);
        
        // استخدام البحث المطبّع للأسماء العربية مع حماية من SQL injection
        const leaders = await prisma.$queryRaw<{id: number, full_name: string}[]>(
          q ? Prisma.sql`
            SELECT id, full_name
            FROM leaders
            WHERE TRIM(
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
            ) LIKE ${`%${normalizedQ}%`}
            ORDER BY full_name ASC
            LIMIT 50
          ` : Prisma.sql`
            SELECT id, full_name
            FROM leaders
            WHERE 1=1
            ORDER BY full_name ASC
            LIMIT 50
          `
        );

        const simplifiedLeaders = leaders.map(l => ({
          id: l.id.toString(),
          full_name: l.full_name
        }));

        return NextResponse.json({ 
          success: true, 
          data: simplifiedLeaders 
        });
      }

      // جلب القادة مع عدّ الأفراد المرتبطين عبر leader_id
      const leaders = await prisma.leaders.findMany({
        orderBy: { id: 'desc' },
        include: {
          persons: {
            select: { id: true },
          },
        },
      });

      // individualsPreview: جلب أول 5 أفراد لكل قائد
      const previewsByLeader: Record<number, any[]> = {};
      for (const leader of leaders) {
        try {
          const personsPreview = await prisma.persons.findMany({
            where: { leader_id: leader.id },
            orderBy: { id: 'desc' },
            take: 5,
          });
          previewsByLeader[leader.id] = personsPreview ?? [];
        } catch (subErr) {
          console.error('[api/leaders] preview query failed for leader', leader.full_name, subErr);
          previewsByLeader[leader.id] = [];
        }
      }

      const payload = leaders.map((l) => ({
        id: l.id,
        full_name: l.full_name,
        residence: normalizeRegionName(l.residence ?? ''),
        phone: l.phone,
        workplace: l.workplace,
        center_info: l.center_info,
        station_number: l.station_number,
        votes_count: Number(l.votes_count ?? 0),
  counts: Array.isArray(l.persons) ? l.persons.length : 0,
        individualsPreview: (previewsByLeader[l.id] ?? []).map((p) => ({
          id: Number(p.id),
          leader_name: p.leader_name,
          full_name: p.full_name,
          residence: p.residence ?? 'لايوجد',
          phone: p.phone ?? 'لايوجد',
          workplace: p.workplace ?? 'لايوجد',
          center_info: p.center_info ?? 'لايوجد',
          station_number: p.station_number ?? 'لايوجد',
          votes_count: Number(p.votes_count ?? 0),
        })),
      }));

      const plain = toPlainNumber(payload);
      if (process.env.NODE_ENV !== 'production') {
        try {
          JSON.stringify(plain);
          console.log('[api/leaders] result serialized successfully (BigInt->Number)');
        } catch (e) {
          console.warn('[api/leaders] serialization check failed:', e);
        }
      }
      return NextResponse.json({ success: true, data: plain });
    } catch (error: any) {
      console.error('Error fetching leaders:', error?.stack || error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}

// POST create new leader
export async function POST(request: NextRequest) {
  return requireAuth(async (request, user) => {
    try {
      const body = await request.json();
      const {
        full_name,
        residence,
        phone,
        workplace,
        center_info,
        station_number,
      } = body;

      if (!full_name || typeof full_name !== 'string' || !full_name.trim()) {
        return NextResponse.json(
          { error: 'full_name is required' },
          { status: 400 }
        );
      }

      const normalizedName = normalizeArabicName(full_name);
      
      // البحث عن قادة بنفس الاسم المطبّع
      const existingLeaders = await prisma.$queryRaw<RowLeader[]>(
        Prisma.sql`
          SELECT id, full_name, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at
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
          ORDER BY created_at ASC
        `
      );

      if (existingLeaders.length > 0) {
        // إذا وجد قادة بنفس الاسم، احتفظ بالأكثر أفراد وأعد توجيه الأفراد الآخرين إليه
        const leadersWithCounts = await Promise.all(
          existingLeaders.map(async (leader) => {
            const count = await prisma.$queryRaw<{ cnt: number }[]>(
              Prisma.sql`SELECT COUNT(*) as cnt FROM persons WHERE leader_id = ${leader.id}`
            );
            return { ...leader, personCount: count[0]?.cnt ?? 0 };
          })
        );

        // رتب حسب عدد الأفراد (الأكثر أفراد أولاً)
        leadersWithCounts.sort((a, b) => b.personCount - a.personCount);
        
        const keepLeader = leadersWithCounts[0];
        const toDelete = leadersWithCounts.slice(1);

        // أعد توجيه الأفراد من القادة المحذوفين إلى القائد المحتفظ به
        for (const delLeader of toDelete) {
          await prisma.$executeRaw(
            Prisma.sql`UPDATE persons SET leader_id = ${keepLeader.id} WHERE leader_id = ${delLeader.id}`
          );
          await prisma.$executeRaw(
            Prisma.sql`DELETE FROM leaders WHERE id = ${delLeader.id}`
          );
        }

        // أعد توجيه الأفراد الذين يستخدمون leader_name بدلاً من leader_id
        for (const delLeader of toDelete) {
          await prisma.$executeRaw(
            Prisma.sql`UPDATE persons SET leader_id = ${keepLeader.id} WHERE leader_name = ${delLeader.full_name}`
          );
        }

        console.log(`تم دمج ${toDelete.length} قائد مكرر في قائد واحد (ID: ${keepLeader.id})`);

        // أعد البيانات المحدثة للقائد المحتفظ به
        const agg = await prisma.$queryRaw<RowPersonAgg[]>(
          Prisma.sql`
            SELECT COUNT(*) as cnt, COALESCE(SUM(votes_count), 0) as sum_votes
            FROM persons
            WHERE leader_id = ${keepLeader.id}
          `
        );
        const individuals = agg[0]?.cnt ?? 0;
        const sumVotes = agg[0]?.sum_votes ?? 0;

        const payload: LeaderWithCount = {
          ...keepLeader,
          _count: { individuals },
          totalIndividualsVotes: sumVotes,
        };

        return NextResponse.json({
          success: true,
          message: 'القائد قد تمت إضافته',
          data: toPlainNumber(payload),
        });
      }

      // إذا لم يوجد مكرر، أنشئ قائد جديد
      // نطبّع المنطقة قبل الحفظ في الـ API (لا نغيّر DB مباشرة هنا)
      const normalizedResidence = residence ? normalizeRegionName(residence) : null;
      await prisma.$executeRaw(
        Prisma.sql`
          INSERT INTO leaders (full_name, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at)
          VALUES (${normalizedName}, ${normalizedResidence ?? null}, ${phone ?? null}, ${workplace ?? null}, ${center_info ?? null}, ${station_number ?? null}, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      );

      // جلب السجل المُنشأ للتو
      const created = await prisma.$queryRaw<RowLeader[]>(
        Prisma.sql`
          SELECT id, full_name, residence, phone, workplace, center_info, station_number, votes_count, created_at, updated_at
          FROM leaders
          WHERE full_name = ${full_name.trim()}
          ORDER BY id DESC
          LIMIT 1
        `
      );
      const newLeader = created[0];

      const agg = await prisma.$queryRaw<RowPersonAgg[]>(
        Prisma.sql`
          SELECT COUNT(*) as cnt, COALESCE(SUM(votes_count), 0) as sum_votes
          FROM persons
          WHERE leader_name = ${newLeader.full_name}
        `
      );
      const individuals = agg[0]?.cnt ?? 0;
      const sumVotes = agg[0]?.sum_votes ?? 0;

      const payload: LeaderWithCount = {
        ...newLeader,
        _count: { individuals },
        totalIndividualsVotes: sumVotes,
      };

      return NextResponse.json({
        success: true,
        message: 'Leader created successfully',
        data: toPlainNumber(payload),
      });
    } catch (error) {
      console.error('Error creating leader:', error);
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
  })(request);
}
