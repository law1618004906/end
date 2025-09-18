import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import db from '@/lib/db';
import createNotification from '@/lib/notifications';
import * as XLSX from 'xlsx';
import { normalizeRegionName } from '@/lib/nameNormalizer';

const prisma = db;

export async function POST(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch (err: any) {
        console.error('Failed to parse formData:', err?.message || err);
        return NextResponse.json({ error: 'فشل في قراءة بيانات النموذج (form-data)' }, { status: 400 });
      }

      try {
        // Diagnostic: log content-type and keys present
        const ct = request.headers.get('content-type') || request.headers.get('Content-Type') || '<none>';
        console.debug('[import] request content-type:', ct);
        const cl = request.headers.get('content-length') || '<unknown>';
        console.debug('[import] content-length:', cl);
        for (const entry of formData.entries()) {
          const [k, v] = entry as [string, any];
          const kind = v && typeof v.arrayBuffer === 'function' ? 'File' : typeof v;
          console.debug(`[import] formData field: ${k} -> ${kind}`);
        }
      } catch (e) {
        console.debug('[import] failed to enumerate formData entries', e);
      }

      // support a few possible field names and fallback to the first File entry
      let file = formData.get('file') as File | null;
      if (!file) file = formData.get('upload') as File | null;
      if (!file) {
        // try to find first File value in formData
        for (const val of formData.values()) {
          // server File objects implement arrayBuffer and name
          if (val && typeof (val as any).arrayBuffer === 'function') {
            file = val as File;
            break;
          }
        }
      }

      if (!file) {
        return NextResponse.json({ error: 'لم يتم تقديم ملف' }, { status: 400 });
      }

      // Detailed diagnostics about uploaded file
      try {
        const originalName = (file as any).name || '<unknown>';
        const mime = (file as any).type || '<unknown>'; 
        let sizeDesc = '<unknown>';
        try {
          if (typeof (file as any).size === 'number') sizeDesc = String((file as any).size);
        } catch {}
        console.info('[import] uploaded file:', { originalName, mime, size: sizeDesc });
      } catch (e) {
        console.info('[import] failed to log uploaded file metadata', e);
      }

      // التحقق من نوع الملف
      const name = String((file as any).name || '').toLowerCase();
      if (!name.endsWith('.xlsx') && !name.endsWith('.xls') && !name.endsWith('.csv')) {
        return NextResponse.json({ error: 'صيغة الملف غير مدعومة. يرجى استخدام ملف Excel أو CSV' }, { status: 400 });
      }

      // قراءة الملف
      let buffer: ArrayBuffer;
      try {
        buffer = await file.arrayBuffer();
      } catch (err: any) {
        console.error('Failed to read uploaded file arrayBuffer:', err?.message || err);
        return NextResponse.json({ error: 'فشل في قراءة محتوى الملف المرفوع' }, { status: 400 });
      }

      const workbook = XLSX.read(buffer, { type: 'array' });
      // log workbook sheets
      try {
        console.info('[import] workbook sheets:', workbook.SheetNames);
      } catch (e) {
        console.info('[import] failed to enumerate workbook sheets', e);
      }
      // افتراض أن الورقة الأولى تحتوي على البيانات
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      

      // نقرأ الورقة كصفوف بسيطة (مصفوفة من المصفوفات) أولاً لتحديد ما إذا كانت تحتوي على صف رأس
      const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' }) as any[][];

      if (!Array.isArray(rows) || rows.length === 0) {
        return NextResponse.json({ error: 'الملف لا يحتوي على بيانات' }, { status: 400 });
      }

      try {
        console.info('[import] parsed rows count (matrix):', rows.length);
      } catch (e) {
        console.info('[import] failed to log parsed rows count', e);
      }

      const headerRow = Array.isArray(rows[0]) ? rows[0].map((c: any) => String(c || '').trim()) : [];

      try {
        console.info('[import] headerRow sample:', headerRow.slice(0, 10));
      } catch (e) {
        console.info('[import] failed to log headerRow', e);
      }

      // helper to detect header-like tokens
      const headerLooksLikeHeaders = (cells: string[]) => {
        const headerPatterns = ['الاسم', 'الاسم الكامل', 'full', 'name', 'الهاتف', 'phone', 'residence', 'السكن', 'workplace', 'مكان', 'معلومات المركز', 'محطة', 'رقم المحطة', 'votes', 'الأصوات', 'عمود', '__EMPTY'];
        for (const h of cells) {
          if (!h) continue;
          const low = h.toLowerCase();
          for (const p of headerPatterns) {
            if (low.includes(p)) return true;
          }
        }
        return false;
      };

      // If headerRow looks like headers, parse as objects using sheet_to_json default (first row header)
      let data: any[] = [];
      let usedHeaderMode = false;

      if (headerLooksLikeHeaders(headerRow)) {
        usedHeaderMode = true;
        data = XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as any[];
      } else {
        // No clear header row: map columns by index to importer format (عمود1..عمود7)
        data = rows.slice(0).map((r) => {
          const obj: any = {};
          // map up to 7 columns
          for (let i = 0; i < Math.max(1, Math.min(7, r.length)); i++) {
            obj[`عمود${i + 1}`] = String(r[i] ?? '').trim();
          }
          return obj;
        });
      }

      if (!Array.isArray(data) || data.length === 0) {
        return NextResponse.json({ error: 'الملف لا يحتوي على بيانات' }, { status: 400 });
      }

      try {
        console.info('[import] parsed rows (objects):', data.length, 'usedHeaderMode=', usedHeaderMode);
      } catch (e) {
        console.info('[import] failed to log parsed object rows', e);
      }

      // التحقق من وجود الأعمدة المطلوبة
      const firstRow = data[0] as any;

      // Log firstRow keys for diagnostics
      try {
        const keys = Object.keys(firstRow || {});
        console.info('[import] first row keys:', keys.slice(0, 20));
      } catch (e) {
        console.info('[import] failed to enumerate firstRow keys', e);
      }

      try {
        const sample = JSON.stringify(firstRow || {}, Object.keys(firstRow || {}), 2);
        const short = sample.length > 1000 ? sample.slice(0, 1000) + '...[truncated]' : sample;
        console.info('[import] first row sample:', short);
      } catch (e) {
        console.info('[import] failed to stringify firstRow', e);
      }

      // Try to detect a full name column dynamically (supports Arabic/English variants and importer columns)
      const detectKey = (obj: any, patterns: string[]) => {
        if (!obj) return null;
        const keys = Object.keys(obj);
        for (const p of patterns) {
          const re = new RegExp(p, 'i');
          for (const k of keys) {
            if (re.test(k)) return k;
          }
        }
        return null;
      };

      // include importer-friendly column names and empty-column names
      let fullNameKey = detectKey(firstRow, ['full[_ ]?name', '^name$', 'name', 'الاسم', 'الاسم الكامل', 'الاسم_الكامل', '^عمود\\s*1$', '^عمود1$', '^__empty', '^a$']);

      // Fallback: if no header-like key, try to use the sheet name as the leader name
      if (!fullNameKey) {
        const sheetNameCandidate = String(firstSheetName || '').trim();
        if (sheetNameCandidate && !/^sheet\d+$/i.test(sheetNameCandidate)) {
          console.warn('[import] no header-like full name key found; falling back to sheet name');
          fullNameKey = '__sheetName';
        }
      }

      if (!fullNameKey) {
        return NextResponse.json({ 
          error: 'الملف لا يحتوي على العمود المطلوب: الاسم الكامل (مثال: full_name أو الاسم الكامل أو Name)'
        }, { status: 400 });
      }

      console.info('[import] detected fullName column:', fullNameKey);

      // معالجة البيانات وإدخالها في قاعدة البيانات
      const results = {
        success: 0,
        failed: 0,
        errors: [] as string[]
      };

      if (fullNameKey === '__sheetName') {
        // Treat the entire sheet as one leader; create leader once and then try to create persons
        try {
          // derive leader metadata from first few rows
          let leaderPhone: any = null;
          let leaderResidence: any = null;
          let leaderWorkplace: any = null;
          let leaderVotes = 0;
          let leaderIndividualsCount: number | null = null;

          for (let i = 0; i < Math.min(5, data.length); i++) {
            const rowData = data[i] as any;
            for (const k of Object.keys(rowData || {})) {
              const v = String(rowData[k] ?? '').trim();
              const phoneMatch = v.match(/(?:الهاتف|phone)[:\s]*([0-9\s+\-()]+)/i);
              if (phoneMatch) leaderPhone = phoneMatch[1].trim();
              const resMatch = v.match(/(?:السكن|residence|address)[:\s]*([^\n\r]+)/i);
              if (resMatch) leaderResidence = resMatch[1].trim();
              const workMatch = v.match(/(?:العمل|workplace|place of work)[:\s]*([^\n\r]+)/i);
              if (workMatch) leaderWorkplace = workMatch[1].trim();
              const votesMatch = v.match(/(?:الأصوات|votes|عدد\s*الأصوات|votes_count)[:\s]*([0-9\s,]+)/i);
              if (votesMatch) leaderVotes = parseInt(votesMatch[1].replace(/[^0-9]/g, ''), 10) || leaderVotes;
              const indsMatch = v.match(/(?:الأفراد|individuals|persons|عدد\s*الأفراد)[:\s]*([0-9\s,]+)/i);
              if (indsMatch) leaderIndividualsCount = parseInt(indsMatch[1].replace(/[^0-9]/g, ''), 10) || leaderIndividualsCount;
            }
          }

          // create leader once
          const leaderRecord = await prisma.leaders.create({
            data: {
              full_name: String(firstSheetName || '').trim(),
              residence: leaderResidence ? normalizeRegionName(leaderResidence) : null,
              phone: leaderPhone,
              workplace: leaderWorkplace,
              votes_count: leaderVotes
            }
          });


          // Heuristic: find rows that look like person names and insert into persons
          let personsCreated = 0;
          for (const row of data) {
            try {
              const rowData = row as any;
              // combine all values into a single text
              const text = Object.values(rowData || {}).map(v => String(v ?? '').trim()).join(' ').trim();
              if (!text) continue;
              // skip meta lines that contain ':' key:value
              if (/[:]/.test(text)) continue;
              // heuristic: treat short-ish lines with spaces as a person's full name
              if (text.length >= 3 && text.length <= 100 && /\s/.test(text)) {
                try {
                  await prisma.persons.create({
                      data: {
                        full_name: text,
                        leader_id: leaderRecord.id,
                        leader_name: leaderRecord.full_name
                      }
                    });
                  personsCreated++;
                } catch (e) {
                  console.warn('[import] failed to create person:', String(e));
                }
              }
            } catch (e) {
              console.debug('[import] error parsing row for person creation', e);
            }
          }

          if (personsCreated === 0 && leaderIndividualsCount && leaderIndividualsCount > 0) {
            console.warn('[import] counted individuals present but no person names found in sheet rows');
            // We don't create placeholder persons because full_name is required; inform caller
            results.errors.push('تم العثور على عدد أفراد ولكن لم يتم العثور على أسماء الأفراد لإنشائها');
            results.failed += 0; // leader already counted as success
          } else {
            console.info('[import] created persons for leader:', personsCreated);
          }
          // create notification about imported leader (best-effort)
          await createNotification(prisma, {
            userId: user.id,
            title: `تم إنشاء قائد جديد: ${leaderRecord.full_name}`,
            body: `تم استيراد القائد ${leaderRecord.full_name} مع ${personsCreated || 0} أفراد`,
            actor: user.name || user.username || String(user.id),
          });
          results.success++;
        } catch (err: any) {
          results.failed++;
          results.errors.push(`خطأ أثناء استيراد الورقة: ${err?.message || err}`);
        }
      } else {
        for (const row of data) {
          try {
            const rowData = row as any;
            // استخراج البيانات من الصفوف
            let fullName = '';
            const residence = rowData['residence'] || rowData['السكن'] || null;
            let phone = rowData['phone'] || rowData['الهاتف'] || null;
            let workplace = rowData['workplace'] || rowData['مكان العمل'] || null;
            let centerInfo = rowData['center_info'] || rowData['معلومات المركز'] || null;
            const stationNumber = rowData['station_number'] || rowData['رقم المحطة'] || null;
            let votesCount = parseInt(rowData['votes_count'] || rowData['عدد الأصوات'] || '0', 10) || 0;

            // importer-style columns: عمود1..عمود7 or __EMPTY
            const idxMatch = String(fullNameKey || '').match(/عمود\s*(\d+)/i);
            if (idxMatch) {
              const idx = parseInt(idxMatch[1], 10) - 1;
              const key = `عمود${idx + 1}`;
              fullName = String(rowData[key] ?? '').trim();
              // try to pick phone/votes from following columns if present
              phone = phone || String(rowData[`عمود${idx + 2}`] ?? '') || phone;
              centerInfo = centerInfo || String(rowData[`عمود${idx + 3}`] ?? '') || centerInfo;
              workplace = workplace || String(rowData[`عمود${idx + 4}`] ?? '') || workplace;
              votesCount = votesCount || parseInt(String(rowData[`عمود${idx + 5}`] ?? '0').replace(/[^0-9]/g, ''), 10) || votesCount;
            } else if (/^__empty/i.test(String(fullNameKey || ''))) {
              // try to use first non-empty __EMPTY* or first column
              const candidates = Object.keys(rowData).filter(k => /^__empty/i.test(k) || /^عمود/i.test(k) || /^[A-Za-z0-9_]+$/.test(k));
              // choose first non-empty value as full name
              for (const c of candidates) {
                const v = String(rowData[c] ?? '').trim();
                if (v) { fullName = v; break; }
              }
              // also attempt to find phone and votes nearby
              for (const c of candidates) {
                const v = String(rowData[c] ?? '').trim();
                if (!phone && /\d{6,}/.test(v)) phone = v;
                if (!votesCount && /\d+/.test(v) && parseInt(v.replace(/[^0-9]/g, ''), 10) > 0) votesCount = parseInt(v.replace(/[^0-9]/g, ''), 10);
              }
            } else {
              fullName = String(rowData[fullNameKey] ?? '').trim();
            }

            if (!fullName || fullName.trim() === '') {
              results.failed++;
              results.errors.push(`صف ${results.success + results.failed}: الاسم الكامل مطلوب`);
              continue;
            }

            const newLeader = await prisma.leaders.create({
              data: {
                full_name: fullName.trim(),
                residence: residence ? normalizeRegionName(residence) : null,
                phone: phone,
                workplace: workplace,
                center_info: centerInfo,
                station_number: stationNumber,
                votes_count: votesCount
              }
            });

            // create notification about imported leader (best-effort)
            await createNotification(prisma, {
              userId: user.id,
              title: `تم إنشاء قائد جديد: ${newLeader.full_name}`,
              body: `تم استيراد القائد ${newLeader.full_name}`,
              actor: user.name || user.username || String(user.id),
            });

            results.success++;
          } catch (error: any) {
            results.failed++;
            results.errors.push(`صف ${results.success + results.failed}: ${error.message || 'خطأ غير معروف'}`);
          }
        }
      }

      return NextResponse.json({
        message: `تم استيراد ${results.success} قائد بنجاح${results.failed > 0 ? ` مع ${results.failed} أخطاء` : ''}`,
        results
      });
    } catch (error: any) {
      console.error('Error importing leaders:', error);
      return NextResponse.json(
        { 
          error: 'فشل في استيراد القادة',
          details: process.env.NODE_ENV === 'development' ? error?.message : undefined
        },
        { status: 500 }
      );
    }
  })(request);
}