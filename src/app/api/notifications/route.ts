import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { safeLogger } from '@/lib/logger';
// Lazy import `db` here to avoid circular import problems during module init

export async function GET(request: NextRequest) {
  try {
    return await requireAuth(async (req, user) => {
      try {
        const { db } = await import('@/lib/db');
        // support optional pagination/limit via query params ?limit=50&offset=0
        const url = new URL(req.url);
        const limitParam = url.searchParams.get('limit');
        const offsetParam = url.searchParams.get('offset');
        const limit = limitParam ? Math.min(500, Math.max(1, Number(limitParam))) : undefined; // cap to 500
        const offset = offsetParam ? Math.max(0, Number(offsetParam)) : undefined;
        const findArgs: any = { where: { userId: user.id }, orderBy: { createdAt: 'desc' } };
        if (typeof limit === 'number') findArgs.take = limit;
        if (typeof offset === 'number') findArgs.skip = offset;
        const notifs = await (db as any).notification.findMany(findArgs);
        return NextResponse.json(notifs);
      } catch (error) {
        safeLogger.error('Error fetching notifications:', error);
        try {
          // Log stack if available
          safeLogger.error('Error stack:', (error && (error as any).stack) || String(error));
        } catch (e) {
          safeLogger.error('Failed to print error stack:', e);
        }
        try {
          safeLogger.error('Request headers:', JSON.stringify(Object.fromEntries(request.headers.entries())));
          // cookies may be in headers; also log cookie parsing
          safeLogger.error('Request cookies:', JSON.stringify(request.cookies));
        } catch (e) {
          safeLogger.error('Failed to print request info:', e);
        }
        // In development, include the stack in the response to aid debugging.
        if (process.env.NODE_ENV === 'development') {
          const stack = (error && (error as any).stack) || String(error);
          return NextResponse.json({ error: 'فشل في جلب الإشعارات', stack }, { status: 500 });
        }
        return NextResponse.json({ error: 'فشل في جلب الإشعارات' }, { status: 500 });
      }
    })(request);
  } catch (topErr) {
    safeLogger.error('Top-level GET /api/notifications error:', topErr);
    try { safeLogger.error('Top-level stack:', (topErr && (topErr as any).stack) || String(topErr)); } catch (e) {}
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({ error: 'فشل في جلب الإشعارات', stack: (topErr && (topErr as any).stack) || String(topErr) }, { status: 500 });
    }
    return NextResponse.json({ error: 'فشل في جلب الإشعارات' }, { status: 500 });
  }
}

// إنشاء إشعار جديد (مطلوب مصادقة)
export async function POST(request: NextRequest) {
  try {
    return await requireAuth(async (req, user) => {
      try {
        const body = await req.json();
        const { title, body: msg, userId } = body || {};
        if (!title) {
          return NextResponse.json({ error: 'title required' }, { status: 400 });
        }
        // If no userId provided, default to the authenticated user (common client-side case)
        const targetUserId = userId ? String(userId) : String(user.id);
        const { db } = await import('@/lib/db');
        const created = await (db as any).notification.create({ data: { userId: targetUserId, title, body: msg ?? null } });
        return NextResponse.json({ success: true, notification: created });
      } catch (error) {
        safeLogger.error('Error creating notification:', error);
        try { safeLogger.error('Error stack:', (error && (error as any).stack) || String(error)); } catch (e) {}
        if (process.env.NODE_ENV === 'development') {
          return NextResponse.json({ error: 'فشل في إنشاء الإشعار', stack: (error && (error as any).stack) || String(error) }, { status: 500 });
        }
        return NextResponse.json({ error: 'فشل في إنشاء الإشعار' }, { status: 500 });
      }
    })(request);
  } catch (topErr) {
    safeLogger.error('Top-level POST /api/notifications error:', topErr);
    try { safeLogger.error('Top-level stack:', (topErr && (topErr as any).stack) || String(topErr)); } catch (e) {}
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({ error: 'فشل في إنشاء الإشعار', stack: (topErr && (topErr as any).stack) || String(topErr) }, { status: 500 });
    }
    return NextResponse.json({ error: 'فشل في إنشاء الإشعار' }, { status: 500 });
  }
}
