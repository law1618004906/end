#!/usr/bin/env tsx
import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import db from '../src/lib/db';
import { normalizeArabicName } from '../src/lib/nameNormalizer';

// Directory containing the imported Excel files
const DIR = path.join(process.cwd(), 'تفريغ');

async function main() {
  if (!fs.existsSync(DIR)) {
    console.error('Directory not found:', DIR);
    process.exit(1);
  }

  const files = fs.readdirSync(DIR).filter(f => /\.(xlsx?|xls)$/i.test(f));
  console.log(`Found ${files.length} xlsx files in ${DIR}`);

  for (const file of files) {
    const fullPath = path.join(DIR, file);
    try {
      const workbook = XLSX.readFile(fullPath);
      // leader name: try sheet name first, else derive from filename
      const sheetNames = workbook.SheetNames;
      let candidateName = '';
      if (sheetNames && sheetNames.length) candidateName = String(sheetNames[0]).trim();
      if (!candidateName) {
        // filename without extension, remove leading 'leader_' prefix
        candidateName = path.basename(file, path.extname(file)).replace(/^leader_?/i, '').replace(/_/g, ' ').trim();
      }

      const normalized = normalizeArabicName(candidateName || '');

      // query DB for leader with normalized match
      // Use simple approach: compare normalized(lower/charmap) to stored full_name normalized
  const leaders: any[] = await db.$queryRawUnsafe(`SELECT id, full_name FROM leaders`);

  let matched: any = null;
      for (const l of leaders) {
        const n = normalizeArabicName(String(l.full_name || ''));
        if (n === normalized) { matched = l; break; }
      }

      if (matched) {
        // count persons
        const countRes: any = await db.$queryRawUnsafe(`SELECT COUNT(*) as c FROM persons WHERE leader_id = ${matched.id}`);
  const personsCount = Number(countRes?.[0]?.c ?? 0);
  console.log(`${file} -> matched leader id=${matched.id} name="${matched.full_name}" persons=${personsCount}`);
        // delete file
        try {
          fs.unlinkSync(fullPath);
          console.log(`Deleted file: ${file}`);
        } catch (e) {
          console.error('Failed to delete file:', file, e);
        }
      } else {
        console.log(`${file} -> no match for "${candidateName}"`);
      }

    } catch (e) {
      console.error('Error processing file', file, e);
    }
  }

  await db.$disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });
