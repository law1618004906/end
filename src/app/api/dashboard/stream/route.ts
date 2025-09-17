import { NextRequest } from 'next/server';
import { computeDashboardStatsSafe } from '@/lib/dashboardStats';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { readable, writable } = new TransformStream();
  const writer = writable.getWriter();
  const encoder = new TextEncoder();
  let closed = false;

  const send = async (event: string, data: any) => {
    if (closed) return;
    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    await writer.write(encoder.encode(`event: ${event}\n`));
    await writer.write(encoder.encode(`data: ${payload}\n\n`));
  };

  // إرسال مبدئي
  const pushOnce = async () => {
    try {
      const stats = await computeDashboardStatsSafe();
      await send('stats', stats);
    } catch (e:any) {
      await send('error', { message: e?.message || 'failed' });
    }
  };
  pushOnce();

  // بث متكرر كل 60 ثانية
  const interval = setInterval(pushOnce, 60000);

  // keep-alive ping كل 25 ثانية
  const ping = setInterval(()=>{ send('ping', Date.now()); }, 25000);

  const abort = req.signal;
  abort.addEventListener('abort', () => {
    closed = true;
    clearInterval(interval);
    clearInterval(ping);
    writer.close();
  });

  return new Response(readable, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Transfer-Encoding': 'chunked',
      'Access-Control-Allow-Origin': '*', // يمكن تشديدها إنتاجياً
    },
  });
}
