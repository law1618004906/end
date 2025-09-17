import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import prisma from '@/lib/db';

export async function PATCH(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      const body = await req.json().catch(() => ({}));
      const ids = Array.isArray(body.ids) ? body.ids.map((v: any) => Number(v)).filter((n: number) => Number.isFinite(n)) : [];
      const isRead = typeof body.isRead !== 'undefined' ? Boolean(body.isRead) : true;
      if (!ids.length) return NextResponse.json({ error: 'ids required' }, { status: 400 });

  const result = await (prisma as any).notification.updateMany({ where: { id: { in: ids }, userId: user.id }, data: { isRead } });
  return NextResponse.json({ success: true, count: result.count ?? result });
    } catch (error) {
      console.error('Error marking notifications:', error);
      return NextResponse.json({ error: 'Failed to mark notifications' }, { status: 500 });
    }
  })(request);
}
