import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/middleware';
import db from '@/lib/db';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { BlobServiceClient } from '@azure/storage-blob';

export async function POST(req: NextRequest) {
  return requireAuth(async (request, user: any) => {
    try {
  console.debug('[avatar] parsing form data');
  const form = await request.formData();
      const file = form.get('file') as any;
  console.debug('[avatar] got file from form', !!file, typeof file);
      if (!file || typeof file === 'string') return NextResponse.json({ error: 'file field is required' }, { status: 400 });

      const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
      await fs.promises.mkdir(uploadsDir, { recursive: true });

      const filenameRaw = file.name || `user-${user.id}`;
      const safeBase = String(filenameRaw).replace(/[^a-zA-Z0-9\u0600-\u06FF._-]/g, '_');
      const ext = path.extname(safeBase) || '.jpg';
      const destName = `user_${user.id}_${Date.now()}${ext}`;
      const destPath = path.join(uploadsDir, destName);

  console.debug('[avatar] reading file arrayBuffer');
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  console.debug('[avatar] file size bytes', buffer.length);
      const fileType = (file.type || '').toLowerCase();
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowed.includes(fileType)) return NextResponse.json({ error: 'نوع الملف غير مسموح' }, { status: 400 });

      // process image
      let publicPath = '';
      try {
        console.debug('[avatar] starting sharp processing');
        const img = sharp(buffer);
        const resized = img.resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true });
        let out: Buffer;
        if (fileType === 'image/png') out = await resized.png({ quality: 80 }).toBuffer();
        else if (fileType === 'image/webp') out = await resized.webp({ quality: 80 }).toBuffer();
        else out = await resized.jpeg({ quality: 80 }).toBuffer();
        await fs.promises.writeFile(destPath, out, { mode: 0o644 });
        publicPath = `/uploads/${destName}`;
      } catch (e) {
        await fs.promises.writeFile(destPath, buffer, { mode: 0o644 });
        publicPath = `/uploads/${destName}`;
      }

      const useAzure = Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING && process.env.AZURE_CONTAINER_NAME);
      if (useAzure) {
        console.debug('[avatar] azure upload enabled');
        try {
          const AZ_CONN = process.env.AZURE_STORAGE_CONNECTION_STRING!;
          const container = process.env.AZURE_CONTAINER_NAME!;
          const blobService = BlobServiceClient.fromConnectionString(AZ_CONN);
          const containerClient = blobService.getContainerClient(container);
          await containerClient.createIfNotExists({ access: 'container' });
          const bufferToUpload = await fs.promises.readFile(destPath);
          const blockBlobClient = containerClient.getBlockBlobClient(destName);
          await blockBlobClient.uploadData(bufferToUpload, { blobHTTPHeaders: { blobContentType: fileType || 'application/octet-stream' } });
          publicPath = blockBlobClient.url;
          try { await fs.promises.unlink(destPath).catch(()=>null); } catch(e){}
        } catch (azureErr) {
          console.warn('Azure upload failed, using local path', azureErr);
        }
      }

      // if replacing an existing avatar, try to remove previous resources (local file or Azure blob)
      try {
        const existing = await db.user.findUnique({ where: { id: user.id } });
        const prev = (existing as any)?.avatar as string | null;
        if (prev) {
          // delete local file if previous was local
          if (prev.startsWith('/uploads/')) {
            try {
              const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
              const prevName = prev.replace(/^\/uploads\//, '');
              const prevPath = path.join(uploadsDir, prevName);
              await fs.promises.unlink(prevPath).catch(() => null);
            } catch (e) {
              console.warn('Failed to delete previous local avatar', e);
            }
          }

          // delete Azure blob if previous was uploaded to Azure
          const useAzureForDelete = Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING && process.env.AZURE_CONTAINER_NAME);
          if (useAzureForDelete && /^https?:\/\//i.test(prev)) {
            try {
              const AZ_CONN = process.env.AZURE_STORAGE_CONNECTION_STRING!;
              const container = process.env.AZURE_CONTAINER_NAME!;
              const blobService = BlobServiceClient.fromConnectionString(AZ_CONN);
              const containerClient = blobService.getContainerClient(container);
              // derive blob name from URL (last path segment)
              const prevUrlParts = prev.split('/');
              const blobNameRaw = decodeURIComponent(prevUrlParts[prevUrlParts.length - 1] || '');
              if (blobNameRaw) {
                try {
                  const blobClient = containerClient.getBlobClient(blobNameRaw);
                  await blobClient.deleteIfExists();
                } catch (e) {
                  console.warn('Failed to delete previous Azure blob', e);
                }
              }
            } catch (e) {
              console.warn('Azure cleanup failed', e);
            }
          }
        }
      } catch (e) {
        // don't fail upload if we couldn't cleanup previous avatar
        console.warn('Error while attempting to cleanup previous avatar', e);
      }

      // update user record
      const updated = await db.user.update({ where: { id: user.id }, data: { avatar: publicPath } });

      return NextResponse.json({ success: true, avatar: publicPath, user: updated });
    } catch (err: any) {
      console.error('user avatar upload error', err);
      if (process.env.NODE_ENV !== 'production') {
        return NextResponse.json({ error: 'Failed to upload avatar', message: err?.message, stack: err?.stack }, { status: 500 });
      }
      return NextResponse.json({ error: 'Failed to upload avatar' }, { status: 500 });
    }
  })(req);
}

export async function DELETE(req: NextRequest) {
  return requireAuth(async (_request, user: any) => {
    try {
      // fetch current user to see avatar
      const existing = await db.user.findUnique({ where: { id: user.id } });
      if (!existing) return NextResponse.json({ error: 'User not found' }, { status: 404 });

      const currentAvatar = (existing as any).avatar as string | null;
      // if local path (starts with /uploads/), delete file from disk
      if (currentAvatar && currentAvatar.startsWith('/uploads/')) {
        try {
          const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
          const fileName = currentAvatar.replace(/^\/uploads\//, '');
          const filePath = path.join(uploadsDir, fileName);
          await fs.promises.unlink(filePath).catch(()=>null);
        } catch (e) {
          console.warn('Failed to delete local avatar file', e);
        }
      }

      // if avatar was stored in Azure (URL), attempt to delete blob
      const useAzure = Boolean(process.env.AZURE_STORAGE_CONNECTION_STRING && process.env.AZURE_CONTAINER_NAME);
      if (currentAvatar && useAzure && /^https?:\/\//i.test(currentAvatar)) {
        try {
          const AZ_CONN = process.env.AZURE_STORAGE_CONNECTION_STRING!;
          const container = process.env.AZURE_CONTAINER_NAME!;
          const blobService = BlobServiceClient.fromConnectionString(AZ_CONN);
          const containerClient = blobService.getContainerClient(container);
          const urlParts = currentAvatar.split('/');
          const blobName = decodeURIComponent(urlParts[urlParts.length - 1] || '');
          if (blobName) {
            try { await containerClient.getBlobClient(blobName).deleteIfExists(); } catch(e){ console.warn('Failed to delete azure blob', e); }
          }
        } catch (e) {
          console.warn('Azure cleanup on delete failed', e);
        }
      }

      const updated = await db.user.update({ where: { id: user.id }, data: { avatar: null } });
      return NextResponse.json({ success: true, user: updated });
    } catch (err) {
      console.error('user avatar delete error', err);
      return NextResponse.json({ error: 'Failed to delete avatar' }, { status: 500 });
    }
  })(req);
}
