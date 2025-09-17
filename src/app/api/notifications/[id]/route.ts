import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';

export async function PATCH(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      const { searchParams } = new URL(req.url);
      const id = req.url.split('/').pop();
      if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
      const body = await req.json();
      const isRead = body.isRead;

      const notif = await db.notification.updateMany({ where: { id: Number(id), userId: user.id }, data: { isRead: Boolean(isRead) } });
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error updating notification:', error);
      return NextResponse.json({ error: 'فشل في تحديث الإشعار' }, { status: 500 });
    }
  })(request);
}

export async function DELETE(request: NextRequest) {
  return requireAuth(async (req, user) => {
    try {
      const id = req.url.split('/').pop();
      if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });
      await db.notification.deleteMany({ where: { id: Number(id), userId: user.id } });
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error deleting notification:', error);
      return NextResponse.json({ error: 'فشل في حذف الإشعار' }, { status: 500 });
    }
  })(request);
}
