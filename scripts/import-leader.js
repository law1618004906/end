const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

function pickFirstStringValue(obj) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return null;
}

function pickFirstNumberValue(obj) {
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'number' && !Number.isNaN(v)) return v;
    if (typeof v === 'string') {
      const digits = v.replace(/[^0-9+]/g, '');
      if (digits.length >= 6) return digits; // likely phone
      const n = parseInt(v, 10);
      if (!Number.isNaN(n)) return n;
    }
  }
  return null;
}

function mapRowToLeader(row) {
  // Heuristics mapping
  const full_name = row.full_name || row['الاسم'] || row['name'] || row['عمود1'] || pickFirstStringValue(row) || null;
  const phoneRaw = row.phone || row['الهاتف'] || row['عمود2'] || pickFirstNumberValue(row) || null;
  const phone = phoneRaw !== null ? String(phoneRaw) : null;
  const residence = row.residence || row['المحافظة'] || row['عمود7'] || row['عمود3'] || null;
  const center_info = row.center_info || row['المركز'] || row['عمود4'] || null;
  const workplace = row.workplace || row['العمل'] || null;
  const station_number = row.station_number || row['محطة'] || row['station'] || null;
  const votes_count_raw = row.votes_count || row['الأصوات'] || row['عمود6'] || null;
  const votes_count = typeof votes_count_raw === 'number' ? votes_count_raw : (votes_count_raw ? parseInt(String(votes_count_raw).replace(/[^0-9]/g, ''), 10) : 0);

  return {
    full_name,
    phone,
    residence,
    center_info,
    workplace,
    station_number,
    votes_count: Number.isNaN(votes_count) ? 0 : votes_count,
  };
}

async function main() {
  console.log('Using DATABASE_URL=', process.env.DATABASE_URL);
  const file = process.argv[2] || './رسول ناظم.json';
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) {
    console.error('File not found:', abs);
    process.exit(1);
  }

  const raw = fs.readFileSync(abs, 'utf8');
  const json = JSON.parse(raw);
  const matches = json.matches || [];
  if (matches.length === 0) {
    console.log('No matches found in JSON.');
    process.exit(0);
  }

  const prisma = new PrismaClient();

  try {
    for (const m of matches) {
      const row = m.row || {};
      const mapped = mapRowToLeader(row);

      if (!mapped.full_name) {
        console.warn('Skipping row without a name:', row);
        continue;
      }

      // Try to find existing leader by full_name
      const existing = await prisma.leaders.findFirst({ where: { full_name: mapped.full_name } });
      if (existing) {
        const updated = await prisma.leaders.update({
          where: { id: existing.id },
          data: {
            residence: mapped.residence || existing.residence,
            phone: mapped.phone || existing.phone,
            workplace: mapped.workplace || existing.workplace,
            center_info: mapped.center_info || existing.center_info,
            station_number: mapped.station_number || existing.station_number,
            votes_count: mapped.votes_count || existing.votes_count,
          },
        });
        console.log('Updated leader:', updated.full_name, 'id=', updated.id);
      } else {
        const created = await prisma.leaders.create({
          data: {
            full_name: mapped.full_name,
            residence: mapped.residence,
            phone: mapped.phone,
            workplace: mapped.workplace,
            center_info: mapped.center_info,
            station_number: mapped.station_number,
            votes_count: mapped.votes_count || 0,
          },
        });
        console.log('Created leader:', created.full_name, 'id=', created.id);
      }
    }
  } catch (err) {
    console.error('Error importing:', err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
