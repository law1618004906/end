import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/middleware';
import { hashPassword } from '@/lib/password-manager';
import { authenticateUser } from '@/lib/auth';

const bodySchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(64),
});

export const POST = requireAuth(async (request: NextRequest, user: any) => {
  try {
    const body = await request.json();
    const { currentPassword, newPassword } = bodySchema.parse(body);

    // Re-authenticate using the central authenticateUser function to ensure
    // the same lookup/normalization/fallback logic is used as in login.
    const reauth = await authenticateUser(user.username, currentPassword);
    if (!reauth || reauth.id !== user.id) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 403 });
    }

    // Normalize digits then hash new password and update
  const { normalizePasswordDigits } = await import('@/lib/passwordUtils');
  const normalizedNew = normalizePasswordDigits(newPassword);
  const hashed = await hashPassword(normalizedNew);
    // perform direct DB update via imported module to avoid circular import
    const dbModule2 = await import('@/lib/db');
    await dbModule2.db.user.update({ where: { id: user.id }, data: { password: hashed } });

    // Revoke all existing sessions for this user by creating revoked entries
    // Exclude the current sessionId (if present) so the session used to change
    // the password remains active.
    try {
      const sessions = await dbModule2.db.sessionLog.findMany({ where: { userId: user.id }, select: { sessionId: true } });
      const distinct = Array.from(new Set(sessions.map(s => s.sessionId))).filter(Boolean);
      // determine current sessionId from token cookie in the request
      const cookieToken =
        request.cookies.get('__Host-session')?.value ||
        request.cookies.get('session')?.value;
      let currentSessionId: string | undefined = undefined;
      if (cookieToken) {
        try {
          const { verifyToken } = await import('@/lib/auth');
          const payload = verifyToken(cookieToken as string);
          if (payload && payload.sessionId) currentSessionId = payload.sessionId;
        } catch (e) {
          void e;
          // ignore token parse errors; we'll fallback to revoking all
        }
      }
      for (const sid of distinct) {
        if (!sid) continue;
        if (currentSessionId && sid === currentSessionId) continue; // keep current session
        try {
          await dbModule2.db.sessionLog.create({ data: {
            id: sid + ':revoked:' + Date.now() + ':' + Math.random().toString(36).slice(2),
            userId: user.id,
            sessionId: sid,
            action: 'revoked',
            details: JSON.stringify({ revokedBy: user.username, reason: 'password_change' }),
          } });
        } catch (e) {
          void e;
          console.error('[auth/change-password] failed to write revoke for', sid);
        }
      }
    } catch (e) {
      void e;
      console.error('[auth/change-password] failed to list sessions for revoke');
    }

    return NextResponse.json({ success: true, message: 'Password updated' });
  } catch (e: any) {
    void e;
    console.error('change-password error');
    return NextResponse.json({ error: String(e?.message || e) }, { status: 400 });
  }
});
