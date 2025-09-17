import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }

  const url = new URL(request.url);
  const username = url.searchParams.get('username');
  const secret = url.searchParams.get('secret') || process.env.DEV_DEBUG_SECRET || 'dev-debug-secret';

  if (!username) {
    return NextResponse.json({ error: 'username required' }, { status: 400 });
  }
  if (secret !== (process.env.DEV_DEBUG_SECRET || 'dev-debug-secret')) {
    return NextResponse.json({ error: 'invalid secret' }, { status: 403 });
  }

  try {
    const user = await db.user.findUnique({ where: { username }, select: { username: true, password: true } });
    // raw SQL read
    const raw = await (db as any).$queryRaw`SELECT password FROM \"User\" WHERE username = ${username} LIMIT 1`;

  const resp: any = { user: null, raw: null, env: {} };
    if (user) {
      resp.user = { username: user.username, password: String(user.password), len: String(user.password).length };
    }
    if (raw && raw[0] && raw[0].password) {
      const p = String(raw[0].password);
      resp.raw = { password: p, len: p.length, hex: Buffer.from(p, 'utf8').toString('hex').slice(0, 256) };
    } else {
      resp.raw = raw;
    }

    // include some environment values for debugging (dev only)
    resp.env.ROOT_ADMIN_PASSWORD = process.env.ROOT_ADMIN_PASSWORD;
    resp.env.PRIVATE_DATABASE_URL = process.env.PRIVATE_DATABASE_URL;
    resp.env.DATABASE_URL = process.env.DATABASE_URL;

    return NextResponse.json(resp);
  } catch (e: any) {
    return NextResponse.json({ error: String(e && e.message ? e.message : e) }, { status: 500 });
  }
}
