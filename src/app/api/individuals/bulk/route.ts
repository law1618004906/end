import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { normalizeArabicName, normalizeRegionName } from '@/lib/nameNormalizer';
import { Prisma } from '@prisma/client';

interface IncomingRecord {
  full_name: string;
  leader_name: string; // نجعله دائماً نص (قد يكون فارغ)
  residence: string | null;
  phone: string | null;
  workplace: string | null;
  center_info: string | null;
  station_number: string | null;
  votes_count: number;
  _row?: number; // optional original row number
}

// POST /api/individuals/bulk
export async function POST(request: NextRequest) {
  return requireAuth(async (req, _user) => {
    const startTime = Date.now();
    try {
  const body = await req.json();
  const records = Array.isArray(body.records) ? body.records : [];
  const updateMode = Boolean(body.updateMode); // إذا true يقوم بالتحديث بدلاً من تجاهل التطابق

      if (records.length === 0) {
        return NextResponse.json({ 
          error: 'لم يتم استلام أي سجلات - تأكد من إرسال مصفوفة records',
          received: 0
        }, { status: 400 });
      }

      const normalized: IncomingRecord[] = records.map((r: any, idx: number) => ({
        full_name: (r.full_name ?? r.name ?? '').toString().trim(),
        leader_name: ((r.leader_name ?? r.leader ?? '') as string).toString().trim(),
        residence: (r.residence ?? '').toString().trim() || null,
        phone: (r.phone ?? '').toString().trim() || null,
        workplace: (r.workplace ?? '').toString().trim() || null,
        center_info: (r.center_info ?? '').toString().trim() || null,
        station_number: (r.station_number ?? r.station ?? '').toString().trim() || null,
        votes_count: Number.isFinite(Number(r.votes_count)) ? Number(r.votes_count) : 0,
        _row: r._row ?? idx + 1,
      })).filter(r => r.full_name && r.leader_name); // التأكد من وجود الاسم والقائد

      if (normalized.length === 0) {
        return NextResponse.json({ 
          error: 'لا توجد سجلات صالحة - تأكد من وجود الاسم الكامل (full_name) واسم القائد (leader_name) في جميع السجلات',
          received: records.length,
          valid: 0,
          reason: 'missing_required_fields'
        }, { status: 400 });
      }

      // التحقق من وجود القادة المذكورين باستخدام التطبيع العربي
      const leaderNames = Array.from(new Set(normalized.map(r => normalizeArabicName(r.leader_name))));
      
      // البحث عن القادة باستخدام استعلام SQL مع التطبيع
      const existingLeaders = await db.$queryRaw<any[]>(
        Prisma.sql`
          SELECT id, full_name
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
            ) IN (${Prisma.join(leaderNames)})
        `
      );

      const existingLeaderMap = new Map<string, number>();
      for (const leader of existingLeaders) {
        existingLeaderMap.set(normalizeArabicName(leader.full_name), leader.id);
      }

      // التحقق من القادة غير الموجودين
      const missingLeaders = leaderNames.filter(name => !existingLeaderMap.has(name));
      if (missingLeaders.length > 0) {
        console.log('Missing leaders:', missingLeaders);
        console.log('Available leaders:', Array.from(existingLeaderMap.keys()));
        return NextResponse.json({
          error: 'بعض القادة المذكورين غير موجودين في قاعدة البيانات',
          missingLeaders: missingLeaders,
          suggestion: 'يرجى استيراد القادة أولاً أو التأكد من صحة أسمائهم',
          debug: process.env.NODE_ENV === 'development' ? {
            requested: leaderNames,
            found: Array.from(existingLeaderMap.keys())
          } : undefined
        }, { status: 400 });
      }
      
      // جلب الموجود مسبقاً للمقارنة (full_name + leader_name) مع التطبيع
      const uniqueKeys = Array.from(new Set(normalized.map(r => `${normalizeArabicName(r.full_name)}||${normalizeArabicName(r.leader_name)}`)));
      
      // جلب السجلات الموجودة باستخدام استعلام SQL مع التطبيع
      const existing = await db.$queryRaw<any[]>(
        Prisma.sql`
          SELECT id, full_name, leader_name
          FROM persons
          WHERE (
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
            ) || '||' ||
            TRIM(
              REPLACE(
                REPLACE(
                  REPLACE(
                    REPLACE(
                      REPLACE(
                        REPLACE(
                          REPLACE(
                            LOWER(TRIM(COALESCE(leader_name, ''))),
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
            )
          ) IN (${Prisma.join(uniqueKeys)})
        `
      );
      
      // إنشاء خريطة للمقارنة مع التطبيع
      const existingMap = new Map<string, number>();
      for (const e of existing) {
        const normalizedExistingFull = normalizeArabicName(e.full_name);
        const normalizedExistingLeader = normalizeArabicName(e.leader_name || '');
        existingMap.set(`${normalizedExistingFull}||${normalizedExistingLeader}`, e.id);
      }

      const toCreate: IncomingRecord[] = [];
      const toUpdate: (IncomingRecord & { id: number })[] = [];
      const skippedDuplicates: IncomingRecord[] = [];
      const errors: { row: number; reason: string }[] = [];

      console.log(`Processing ${normalized.length} valid records`);
      console.log(`Found ${existingLeaders.length} existing leaders`);
      console.log(`Found ${existing.length} existing persons`);
      
      for (const r of normalized) {
        const normalizedFullName = normalizeArabicName(r.full_name);
        const normalizedLeaderName = normalizeArabicName(r.leader_name);
        const key = `${normalizedFullName}||${normalizedLeaderName}`;
        
        const existingId = existingMap.get(key);
        if (existingId) {
          if (updateMode) {
            toUpdate.push({ ...r, id: existingId });
          } else {
            skippedDuplicates.push(r);
          }
        } else {
          toCreate.push(r);
        }
      }

      console.log(`To create: ${toCreate.length}, To update: ${toUpdate.length}, Duplicates: ${skippedDuplicates.length}`);

      // تنفيذ الإنشاء
      let createdIds: number[] = [];
      if (toCreate.length) {
        // createMany لا يعيد IDs، لذلك ننفذ دفعات إذا كانت صغيرة أو createMany ثم إعادة استعلام
        if (toCreate.length <= 200) {
          const created = await Promise.all(toCreate.map(r => {
            const leaderId = existingLeaderMap.get(normalizeArabicName(r.leader_name));
            console.log(`Creating person: ${r.full_name} with leader: ${r.leader_name} (ID: ${leaderId})`);
              return db.persons.create({
                data: {
                  full_name: r.full_name,
                  leader_name: r.leader_name,
                  leader_id: leaderId,
                  residence: r.residence ? normalizeRegionName(r.residence) : null,
                  phone: r.phone,
                  workplace: r.workplace,
                  center_info: r.center_info,
                  station_number: r.station_number,
                  votes_count: r.votes_count
                }
              });
          }));
          createdIds = created.map(c => c.id);
        } else {
          // للكميات الكبيرة، نستخدم createMany مع البيانات المعدلة
          const dataToCreate = toCreate.map(r => {
            const leaderId = existingLeaderMap.get(normalizeArabicName(r.leader_name));
            console.log(`Bulk creating person: ${r.full_name} with leader: ${r.leader_name} (ID: ${leaderId})`);
            return {
              full_name: r.full_name,
              leader_name: r.leader_name,
              leader_id: leaderId,
              residence: r.residence ? normalizeRegionName(r.residence) : null,
              phone: r.phone,
              workplace: r.workplace,
              center_info: r.center_info,
              station_number: r.station_number,
              votes_count: r.votes_count
            };
          });
          await db.persons.createMany({ data: dataToCreate });
          
          // إعادة جلب المُنشأ للحصول على IDs
          const reFetch = await db.persons.findMany({
            where: {
              OR: toCreate.map(r => ({
                full_name: r.full_name,
                leader_name: r.leader_name
              }))
            },
            select: { id: true, full_name: true, leader_name: true }
          });
          createdIds = reFetch.map(r => r.id);
        }
      }

      // تنفيذ التحديث
      const updatedIds: number[] = [];
      if (toUpdate.length) {
        for (const u of toUpdate) {
          try {
            await db.persons.update({
              where: { id: u.id },
              data: {
                residence: u.residence,
                phone: u.phone,
                workplace: u.workplace,
                center_info: u.center_info,
                station_number: u.station_number,
                votes_count: u.votes_count,
              }
            });
            updatedIds.push(u.id);
          } catch (e: any) {
            errors.push({ row: u._row || 0, reason: 'update_failed' });
          }
        }
      }

      return NextResponse.json({
        success: true,
        message: `تم معالجة ${records.length} سجل بنجاح`,
        summary: {
          totalReceived: records.length,
          validRecords: normalized.length,
          created: createdIds.length,
          updated: updatedIds.length,
          skipped: skippedDuplicates.length,
          errors: errors.length,
          success: createdIds.length + updatedIds.length,
          failed: skippedDuplicates.length + errors.length
        },
        details: {
          createdIds,
          updatedIds,
          skippedDuplicates: skippedDuplicates.map(s => ({ 
            full_name: s.full_name, 
            leader_name: s.leader_name, 
            row: s._row,
            reason: 'مكرر - تم تجاهله'
          })),
          errors: errors.map(e => ({
            row: e.row,
            reason: e.reason === 'update_failed' ? 'فشل في التحديث' : e.reason
          }))
        },
        updateMode,
        processedAt: new Date().toISOString(),
        processingTime: Date.now() - startTime
      });
    } catch (error) {
      console.error('Error bulk creating individuals:', error);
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
