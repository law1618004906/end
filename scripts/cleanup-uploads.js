#!/usr/bin/env node
// Cleanup uploaded files older than N days locally and optionally in Azure Blob
// Usage: node scripts/cleanup-uploads.js [days]

const fs = require('fs');
const path = require('path');

const days = parseInt(process.argv[2] || '30', 10);
const uploadsDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');

async function cleanupLocal() {
  if (!fs.existsSync(uploadsDir)) return;
  const files = await fs.promises.readdir(uploadsDir);
  const now = Date.now();
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  for (const f of files) {
    const fp = path.join(uploadsDir, f);
    try {
      const st = await fs.promises.stat(fp);
      if (st.isFile() && st.mtimeMs < cutoff) {
        await fs.promises.unlink(fp).catch(() => null);
        console.log('deleted', fp);
      }
    } catch (e) {
      console.warn('skip', fp, e.message);
    }
  }
}

async function main() {
  await cleanupLocal();
  // Azure cleanup could be added here if AZURE_STORAGE_CONNECTION_STRING and container provided
}

main().catch(e => { console.error(e); process.exit(1); });
