import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

// Minimal Infobip webhook endpoint to capture delivery and inbound events.
// Configure in Infobip portal to POST to /api/webhooks/infobip
// For now we just log the payload. Later we can persist to DB and update 24h window indicators.

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    console.log('[Infobip Webhook] payload:', JSON.stringify(body));

    const events = Array.isArray(body?.results) ? body.results : [];

    for (const event of events) {
      await db.infobipEvent.create({
        data: {
          eventType: event.eventType || 'UNKNOWN',
          messageId: event.messageId || null,
          externalId: event.externalId || null,
          payload: JSON.stringify(event),
          timestamp: new Date(event.timestamp),
        },
      });

      // تحديث lastInteractionAt بناءً على نوع الحدث ورقم الهاتف
      if (event.to) { // رقم هاتف المستلم
        const normalizedPhone = event.to; // نفترض أنه رقم عراقي عادي
        const now = new Date();

        // تحديث جدول persons
        await db.persons.updateMany({
          where: { phone: normalizedPhone },
          data: { lastInteractionAt: now },
        });

        // تحديث جدول leaders
        await db.leaders.updateMany({
          where: { phone: normalizedPhone },
          data: { lastInteractionAt: now },
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('[Infobip Webhook] error:', e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
