import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../../../../lib/middleware';
import prisma from '../../../../../lib/db';
import fs from 'fs';
import path from 'path';
// sharp used for image resize/compress. Install with `npm install sharp`
import sharp from 'sharp';
// Azure Blob SDK
// Install with: npm install @azure/storage-blob
import { BlobServiceClient, StorageSharedKeyCredential } from '@azure/storage-blob';

// POST /api/leaders/:id/avatar
export async function POST(req: NextRequest, ctx: { params: { id: string } }) {
  return requireAuth(async (request, user) => {
    try {
      const id = Number(ctx.params.id);
      if (!Number.isFinite(id)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

      // Ensure leader exists
      const leader = await prisma.leaders.findUnique({ where: { id } });
      if (!leader) return NextResponse.json({ error: 'Leader not found' }, { status: 404 });

      // parse multipart/form-data via native formData
      const form = await request.formData();
      const file = form.get('file') as any;
      if (!file || typeof file === 'string') {
        return NextResponse.json({ error: 'file field is required' }, { status: 400 });
      }

  const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
  // ensure dir exists
  await fs.promises.mkdir(uploadsDir, { recursive: true });

  const useAzure = Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING && process.env.AZURE_CONTAINER_NAME);
  let publicPath = '';

      // determine filename safe
      const filenameRaw = file.name || `leader-${id}`;
      const safeBase = String(filenameRaw).replace(/[^a-zA-Z0-9\u0600-\u06FF._-]/g, '_');
      const ext = path.extname(safeBase) || '.jpg';
      const destName = `leader_${id}_${Date.now()}${ext}`;
      const destPath = path.join(uploadsDir, destName);

      // file is a Blob-like object; obtain buffer
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Server-side validation
      const MAX_BYTES = Number(process.env.AVATAR_MAX_BYTES || 3 * 1024 * 1024); // default 3MB
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      const fileType = (file.type || '').toLowerCase();
      if (!allowed.includes(fileType)) {
        return NextResponse.json({ error: 'نوع الملف غير مسموح. الرجاء رفع صورة (jpg/png/webp).' }, { status: 400 });
      }
      if (buffer.byteLength > MAX_BYTES) {
        // attempt to still process by resizing/compressing, but if too large, proceed to resize
        // continue to processing step below
      }

      // Use sharp to resize/compress image to a reasonable size
      try {
        const img = sharp(buffer);
        const metadata = await img.metadata();
        // Resize to max 1024x1024 preserving aspect ratio
        const resized = img.resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true });
        // choose output format
        let outBuffer: Buffer;
        if (fileType === 'image/png') {
          outBuffer = await resized.png({ quality: 80 }).toBuffer();
        } else if (fileType === 'image/webp') {
          outBuffer = await resized.webp({ quality: 80 }).toBuffer();
        } else {
          outBuffer = await resized.jpeg({ quality: 80 }).toBuffer();
        }

          // write processed buffer (local fallback)
          await fs.promises.writeFile(destPath, outBuffer, { mode: 0o644 });
          // also prepare publicPath
          publicPath = `/uploads/${destName}`;
      } catch (procErr) {
        // fallback: write original buffer if processing failed
          await fs.promises.writeFile(destPath, buffer, { mode: 0o644 });
          publicPath = `/uploads/${destName}`;
      }

        // If Azure configured, try upload the processed file to Azure Blob Storage and set publicPath accordingly
        if (useAzure) {
          try {
            const AZ_CONN = process.env.AZURE_STORAGE_CONNECTION_STRING!;
            const container = process.env.AZURE_CONTAINER_NAME!;
            const blobService = BlobServiceClient.fromConnectionString(AZ_CONN);
            const containerClient = blobService.getContainerClient(container);
            // ensure container exists
            await containerClient.createIfNotExists({ access: 'container' });

            // read file from local destPath (written above)
            const bufferToUpload = await fs.promises.readFile(destPath);
            const blockBlobClient = containerClient.getBlockBlobClient(destName);
            const uploadResp = await blockBlobClient.uploadData(bufferToUpload, { blobHTTPHeaders: { blobContentType: fileType || 'application/octet-stream' } });
            // public URL (assuming container public access)
            const blobUrl = blockBlobClient.url;
            publicPath = blobUrl;

            // after successful upload to Azure, optionally remove local file
            try { await fs.promises.unlink(destPath).catch(() => null); } catch (e) {}
          } catch (azureErr) {
            console.warn('Azure upload failed, will keep local file', azureErr);
            // fallback to local publicPath already set
          }
        }

        // update DB avatar field (store relative path /uploads/<file> or Azure URL)
        const updated = await prisma.leaders.update({ where: { id }, data: { avatar: publicPath } });

      // delete old avatar file if it was stored locally and is different
      try {
        const oldAvatar = leader.avatar || '';
        if (oldAvatar && oldAvatar.startsWith('/uploads/') && oldAvatar !== publicPath) {
          const oldPath = path.join(process.cwd(), oldAvatar.replace(/^\//, ''));
          // ensure oldPath is inside uploadsDir
          if (oldPath.startsWith(uploadsDir)) {
            await fs.promises.unlink(oldPath).catch(() => null);
          }
        }
      } catch (e) {
        // non-fatal
        console.warn('failed to remove old avatar', e);
      }

      return NextResponse.json({ success: true, avatar: publicPath, leader: updated });
    } catch (err) {
      console.error('avatar upload error', err);
      return NextResponse.json({ error: 'Failed to upload avatar' }, { status: 500 });
    }
  })(req);
}
