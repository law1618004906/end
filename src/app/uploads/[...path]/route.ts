import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';

const mimeMap: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8'
};

export async function GET(_req: Request, ctx: { params: Promise<{ path?: string[] }> }) {
  try {
    const params = await ctx.params;
    const parts = params?.path || [];
    if (!parts || parts.length === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
    const requested = parts.join('/');

    // resolve and protect against traversal
    const resolved = path.resolve(uploadsDir, requested);
    if (!resolved.startsWith(path.resolve(uploadsDir))) {
      return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    }

    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const ext = path.extname(resolved).toLowerCase();
    const mime = mimeMap[ext] || 'application/octet-stream';
  const fileBuffer = await fs.promises.readFile(resolved);
  const body = new Uint8Array(fileBuffer);
  // Use conservative caching for uploaded files to avoid long-lived stale images
  // Clients will revalidate frequently and Service Worker can clear caches on updates.
  return new NextResponse(body, { status: 200, headers: { 'Content-Type': mime, 'Cache-Control': 'public, max-age=0, must-revalidate' } });
  } catch (err) {
    console.error('uploads route error', err);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
