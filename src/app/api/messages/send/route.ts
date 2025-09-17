import { NextRequest, NextResponse } from 'next/server';
import { requirePermission } from '../../../../lib/middleware';
import prisma from '../../../../lib/db';
import { normalizeIraqiPhone } from '../../../../lib/phone';
import { sendBatchWhatsApp, sendBatchSms } from '../../../../lib/wa';

// Body format examples:
// { scope: 'person', phone: '07XXXXXXXX' }
// { scope: 'leader', leaderId: 1 }
// { scope: 'persons', personIds: [1,2], phones: ['07..'] }
// { scope: 'leaders', leaderIds: [1,2] }
// { scope: 'all' }
// Common fields: title (default), body (required)

type Scope = 'person' | 'leader' | 'persons' | 'leaders' | 'all';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

export const POST = requirePermission('messages:send')(async (request: NextRequest, user) => {
  try {
    const json = await request.json();
    const scope: Scope = json.scope;
    const title: string = (json.title && String(json.title).trim()) || 'رسالة من مدير التطبيق';
    const bodyText: string = (json.body && String(json.body).trim()) || '';
    if (!scope) return NextResponse.json({ error: 'scope is required' }, { status: 400 });
    if (!bodyText) return NextResponse.json({ error: 'body is required' }, { status: 400 });

    // Infobip-only: use plain E.164 numbers (no whatsapp: prefix)
    const useWhatsappPrefix = false;

    // Resolve recipients
    let phones: string[] = [];

    const pushPhones = (list: (string | null | undefined)[]) => {
      for (const p of list) {
        if (!p) continue;
        const n = normalizeIraqiPhone(p, { whatsappPrefix: useWhatsappPrefix });
        if (n) phones.push(n);
      }
    };

    switch (scope) {
      case 'person': {
        const phone = json.phone as string;
        if (!phone) return NextResponse.json({ error: 'phone is required for person scope' }, { status: 400 });
        const n = normalizeIraqiPhone(phone, { whatsappPrefix: useWhatsappPrefix });
        if (!n) return NextResponse.json({ error: 'invalid phone' }, { status: 400 });
        phones = [n];
        break;
      }
      case 'leader': {
        const leaderId = Number(json.leaderId);
        if (!leaderId) return NextResponse.json({ error: 'leaderId is required' }, { status: 400 });
        const leader = await prisma.leaders.findUnique({ where: { id: leaderId }, select: { phone: true } });
        pushPhones([leader?.phone ?? null]);
        break;
      }
      case 'persons': {
        const personIds: number[] = Array.isArray(json.personIds) ? json.personIds.map((x: any) => Number(x)).filter(Boolean) : [];
        const extraPhones: string[] = Array.isArray(json.phones) ? json.phones : [];
        if (personIds.length > 0) {
          const list = await prisma.persons.findMany({ where: { id: { in: personIds } }, select: { phone: true } });
          pushPhones(list.map((x) => x.phone));
        }
        pushPhones(extraPhones);
        break;
      }
      case 'leaders': {
        const leaderIds: number[] = Array.isArray(json.leaderIds) ? json.leaderIds.map((x: any) => Number(x)).filter(Boolean) : [];
        if (leaderIds.length > 0) {
          const list = await prisma.leaders.findMany({ where: { id: { in: leaderIds } }, select: { phone: true } });
          pushPhones(list.map((x) => x.phone));
        }
        break;
      }
      case 'all': {
        const persons = await prisma.persons.findMany({ select: { phone: true } });
        const leaders = await prisma.leaders.findMany({ select: { phone: true } });
        pushPhones(persons.map((x) => x.phone));
        pushPhones(leaders.map((x) => x.phone));
        break;
      }
      default:
        return NextResponse.json({ error: 'invalid scope' }, { status: 400 });
    }

    // unique
    phones = Array.from(new Set(phones));
    if (phones.length === 0) {
      return NextResponse.json({ success: true, message: 'لا يوجد أرقام صالحة للإرسال', data: { total: 0, sent: 0, failed: 0 } });
    }

    // Build composed body with title
    const composed = title ? `${title}\n\n${bodyText}` : bodyText;

    // 1) Try WhatsApp first
    const waResults = await sendBatchWhatsApp(phones, composed, { concurrency: 5, throttleMs: 100 });
    const waSent = waResults.filter((r) => r.status === 'sent').length;
    const waFailed = waResults.length - waSent;

    let smsResults: any[] = [];
    let smsSent = 0;
    let smsFailed = 0;

    // 2) SMS fallback strategy
    // env ALWAYS_SMS_FALLBACK:
    //   'all'    -> send SMS to all recipients regardless of WA result
    //   'failed' -> send SMS only to numbers where WA did not return 'sent'
    //   'off'    -> legacy behavior (SMS only if waSent === 0)
    // Default to 'all' so SMS is sent دائمًا مع واتساب لضمان الوصول
    const smsMode = String(process.env.ALWAYS_SMS_FALLBACK || 'all').toLowerCase();
    let smsTargets: string[] = [];
    if (smsMode === 'all') {
      smsTargets = phones;
    } else if (smsMode === 'failed') {
      const failedSet = new Set(
        waResults.filter((r) => r.status !== 'sent').map((r) => r.to)
      );
      smsTargets = phones.filter((p) => failedSet.has(p));
    } else if (waSent === 0) {
      smsTargets = phones;
    }

    if (smsTargets.length > 0) {
      try {
        smsResults = await sendBatchSms(smsTargets, composed, { concurrency: 5, throttleMs: 100 });
        smsSent = smsResults.filter((r) => r.status === 'sent').length;
        smsFailed = smsResults.length - smsSent;
      } catch (e) {
        // swallow; will be reflected as zero sent
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        total: phones.length,
        whatsapp: { sent: waSent, failed: waFailed, results: waResults },
        sms: { sent: smsSent, failed: smsFailed, results: smsResults },
      },
    });
  } catch (e: any) {
    console.error('[messages/send] error', e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});
