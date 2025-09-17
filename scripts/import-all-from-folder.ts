#!/usr/bin/env tsx
import fs from 'fs';
import path from 'path';
import * as XLSX from 'xlsx';
import db from '../src/lib/db';
import { normalizeArabicName } from '../src/lib/nameNormalizer';

const DIR = path.join(process.cwd(), 'تفريغ');

function detectKey(obj: any, patterns: string[]) {
  if (!obj) return null;
  const keys = Object.keys(obj);
  for (const p of patterns) {
    const re = new RegExp(p, 'i');
    for (const k of keys) {
      if (re.test(k)) return k;
    }
  }
  return null;
}

async function main() {
  if (!fs.existsSync(DIR)) {
    console.error('Directory not found:', DIR);
    process.exit(1);
  }

  const files = fs.readdirSync(DIR).filter(f => /\.(xlsx?|xls|csv)$/i.test(f));
  console.log(`Found ${files.length} Excel files in ${DIR}`);

  // cache existing leaders by normalized name to avoid repeated DB scans
  const leadersCache: Map<string, any> = new Map();
  const existingLeaders = await db.leaders.findMany();
  for (const l of existingLeaders) {
    leadersCache.set(normalizeArabicName(String(l.full_name || '')), l);
  }

  let totalLeadersCreated = 0;
  let totalPersonsCreated = 0;
  let totalFilesProcessed = 0;
  const errors: string[] = [];

  for (const file of files) {
    const fullPath = path.join(DIR, file);
    totalFilesProcessed++;
    try {
      const workbook = XLSX.readFile(fullPath);
      const sheetNames = workbook.SheetNames || [];
      const firstSheetName = String(sheetNames[0] || '').trim();
      const worksheet = workbook.Sheets[firstSheetName || sheetNames[0]];
      const data = worksheet ? (XLSX.utils.sheet_to_json(worksheet, { defval: '' }) as any[]) : [];

      // derive candidate leader name: prefer sheet name, fallback to filename
      let candidateName = firstSheetName;
      if (!candidateName) {
        candidateName = path.basename(file, path.extname(file)).replace(/^leader_?/i, '').replace(/[_\-]+/g, ' ').trim();
      }

      const normalizedCandidate = normalizeArabicName(candidateName || '');

      // Extract some leader-level metadata from first few rows (phone, residence, workplace, votes, individuals)
      let leaderPhone: string | null = null;
      let leaderResidence: string | null = null;
      let leaderWorkplace: string | null = null;
      let leaderVotes = 0;
      let leaderIndividualsCount: number | null = null;

      for (let i = 0; i < Math.min(8, data.length); i++) {
        const row = data[i] || {};
        for (const k of Object.keys(row)) {
          const v = String(row[k] ?? '').trim();
          if (!v) continue;
          const phoneMatch = v.match(/(?:الهاتف|phone)[:\s]*([0-9\s+\-()]+)/i);
          if (phoneMatch) leaderPhone = phoneMatch[1].trim();
          const resMatch = v.match(/(?:السكن|residence|address)[:\s]*([^\n\r]+)/i);
          if (resMatch) leaderResidence = resMatch[1].trim();
          const workMatch = v.match(/(?:العمل|workplace|place of work)[:\s]*([^\n\r]+)/i);
          if (workMatch) leaderWorkplace = workMatch[1].trim();
          const votesMatch = v.match(/(?:الأصوات|votes|عدد\s*الأصوات|votes_count)[:\s]*([0-9\s,]+)/i);
          if (votesMatch) leaderVotes = parseInt(votesMatch[1].replace(/[^0-9]/g, ''), 10) || leaderVotes;
          const indsMatch = v.match(/(?:الأفراد|individuals|persons|عدد\s*الأفراد)[:\s]*([0-9\s,]+)/i);
          if (indsMatch) leaderIndividualsCount = parseInt(indsMatch[1].replace(/[^0-9]/g, ''), 10) || leaderIndividualsCount;
        }
      }

      // find or create leader
      let leader = leadersCache.get(normalizedCandidate) || null;
      if (!leader) {
        // create
        leader = await db.leaders.create({
          data: {
            full_name: candidateName || 'غير معروف',
            residence: leaderResidence,
            phone: leaderPhone,
            workplace: leaderWorkplace,
            votes_count: leaderVotes
          }
        });
        leadersCache.set(normalizedCandidate, leader);
        totalLeadersCreated++;
        console.log(`Created leader: id=${leader.id} name="${leader.full_name}" from file ${file}`);
      } else {
        console.log(`Leader already exists: id=${leader.id} name="${leader.full_name}" (file ${file})`);
      }

      // load existing persons for this leader to avoid duplicates
      const existingPersons = await db.persons.findMany({ where: { leader_id: leader.id } });
      const personsNormalized = new Set(existingPersons.map(p => normalizeArabicName(String(p.full_name || ''))));

      // Heuristic: create person records from rows
      let personsCreatedForThisLeader = 0;
      for (const row of data) {
        try {
          const rowData = row || {};
          const text = Object.values(rowData).map((v: any) => String(v ?? '').trim()).join(' ').trim();
          if (!text) continue;
          // skip meta key:value lines
          if (/[:]/.test(text)) continue;
          // heuristic: treat multi-word short lines as person full names
          if (text.length >= 3 && text.length <= 200 && /\s/.test(text)) {
            const normalizedPerson = normalizeArabicName(text);
            if (personsNormalized.has(normalizedPerson)) continue; // skip duplicate
            try {
              const person = await db.persons.create({
                data: {
                  full_name: text,
                  leader_id: leader.id,
                  leader_name: leader.full_name
                }
              });
              personsNormalized.add(normalizedPerson);
              personsCreatedForThisLeader++;
              totalPersonsCreated++;
            } catch (e: any) {
              console.warn(`Failed to create person "${text}" for leader id=${leader.id}:`, e?.message || e);
            }
          }
        } catch (e) {
          console.debug('error parsing row for person creation', e);
        }
      }

      if (personsCreatedForThisLeader === 0 && leaderIndividualsCount && leaderIndividualsCount > 0) {
        console.warn(`[import-all] file ${file}: declared individuals=${leaderIndividualsCount} but created 0 person records`);
      } else {
        console.log(`[import-all] file ${file}: persons created=${personsCreatedForThisLeader}`);
      }

    } catch (e: any) {
      const msg = `Error processing file ${file}: ${e?.message || e}`;
      console.error(msg);
      errors.push(msg);
    }
  }

  console.log(`Import complete. Files processed=${totalFilesProcessed}, leaders created=${totalLeadersCreated}, persons created=${totalPersonsCreated}`);
  if (errors.length) {
    console.warn('Errors encountered:', errors.length);
    for (const er of errors) console.warn(er);
  }

  await db.$disconnect();
}

main().catch(err => {
  console.error('Fatal error in import-all script:', err);
  process.exit(1);
});
