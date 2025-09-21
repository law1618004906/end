import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/password-manager';
import createNotification from '@/lib/notifications';

// Unified and minimal implementation for change-password route following "طبق الافضل".
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  return requireAuth(async (req: NextRequest, user: any) => {
    try {
      const { id } = params;
      if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

      const body = await request.json().catch(() => ({}));
      const password = typeof body.password === 'string' ? body.password : undefined;
      if (!password) return NextResponse.json({ error: 'Password required' }, { status: 400 });
      if (password.length < 8 || password.length > 128) return NextResponse.json({ error: 'Password length invalid' }, { status: 400 });

      const isAdmin = user && (user.role === 'مدير' || user.role === 'root' || user.permissions?.includes('users:write'));
      if (!isAdmin && user.id !== id) return NextResponse.json({ error: 'غير مصرح' }, { status: 403 });

      // Normalize digits and hash
      const { normalizePasswordDigits } = await import('@/lib/passwordUtils');
      const normalized = normalizePasswordDigits(password);
      const hashed = await hashPassword(normalized);

      await db.user.update({ where: { id }, data: { password: hashed } });

      // Gather distinct sessionIds
      let sessionIds: string[] = [];
      try {
        const sessions = await db.sessionLog.findMany({ where: { userId: id }, select: { sessionId: true } });
        sessionIds = Array.from(new Set(sessions.map(s => s.sessionId))).filter(Boolean);
      } catch (e) {
        console.error('[users/change-password] failed to list sessions', e);
      }

      // Determine current sessionId
      let currentSessionId: string | undefined;
      try {
        const cookieToken = req.cookies.get('__Host-session')?.value || req.cookies.get('session')?.value;
        if (cookieToken) {
          const { verifyToken } = await import('@/lib/auth');
          const payload = verifyToken(cookieToken as string);
          if (payload && payload.sessionId) currentSessionId = payload.sessionId;
        }
      } catch (e) {
        // ignore
      }

      const isSelf = user.id === id;
      for (const sid of sessionIds) {
        if (!sid) continue;
        if (isSelf && currentSessionId && sid === currentSessionId) continue; // keep current session
        try {
          await db.sessionLog.create({ data: {
            id: `${sid}:revoked:${Date.now()}:${Math.random().toString(36).slice(2)}`,
            userId: id,
            sessionId: sid,
            action: 'revoked',
            details: JSON.stringify({ revokedBy: user.username, reason: isSelf ? 'self_password_change' : 'admin_password_change' }),
          } });
        } catch (e) {
          console.error('[users/change-password] failed to create revoke', e);
        }
      }

      try {
        await createNotification(db, {
          userId: user.id,
          title: `تغيير كلمة المرور للمستخدم ${id}`,
          body: `تم تغيير كلمة مرور المستخدم ${id} بواسطة ${user.username}`,
          actor: user.name || user.username || String(user.id),
        });
      } catch (e) {
        console.warn('failed to create notification', e);
      }

      return NextResponse.json({ success: true, message: 'Password changed' });
    } catch (err: any) {
      console.error('change-password error', err);
      return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
    }
  })(request);
}
