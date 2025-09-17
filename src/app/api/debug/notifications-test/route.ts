import { NextRequest, NextResponse } from 'next/server';
import { safeLogger } from '@/lib/logger';

// Temporary debug endpoint (development only)
// Usage: GET /api/debug/notifications-test?userId=<id>
export async function GET(request: NextRequest) {
  try {
    if (process.env.NODE_ENV !== 'development') {
      return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    }

    const url = new URL(request.url);
    const userId = url.searchParams.get('userId');
    if (!userId) {
      return NextResponse.json({ error: 'userId required' }, { status: 400 });
    }

    const { db } = await import('@/lib/db');
    const notifs = await (db as any).notification.findMany({ where: { userId: String(userId) }, orderBy: { createdAt: 'desc' } });

    return NextResponse.json({ success: true, notifications: notifs });
  } catch (error) {
    safeLogger.error('Debug /api/debug/notifications-test error:', error);
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({ error: 'فشل في التنفيذ', stack: (error && (error as any).stack) || String(error) }, { status: 500 });
    }
    return NextResponse.json({ error: 'فشل في التنفيذ' }, { status: 500 });
  }
}
