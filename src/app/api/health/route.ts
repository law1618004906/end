import { NextResponse } from 'next/server';
import db from '../../../lib/db';

export async function GET() {
  const uptime = process.uptime();

  // Basic DB check
  try {
    // For SQLite a simple SELECT 1 is sufficient
    await db.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: 'ok',
        uptime_seconds: Math.floor(uptime),
        db: 'ok',
      },
      { status: 200 }
    );
  } catch (err) {
    // Don't leak internal error details in production response
    return NextResponse.json(
      {
        status: 'error',
        uptime_seconds: Math.floor(uptime),
        db: 'unavailable',
      },
      { status: 503 }
    );
  }
}
