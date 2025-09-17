const fs = require('fs');
const path = require('path');
const child = require('child_process');

function quote(v) {
  if (v === null || v === undefined) return 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

function mapRowToLeader(row) {
  const full_name = row['عمود1'] || row['full_name'] || null;
  const phone = row['عمود2'] ? String(row['عمود2']) : null;
  const residence = row['عمود7'] || null;
  const center_info = row['عمود4'] || null;
  const workplace = row['عمود3'] || null;
  const station_number = row['عمود6'] ? String(row['عمود6']) : null;
  const votes_count = row['عمود6'] && typeof row['عمود6'] === 'number' ? row['عمود6'] : 0;
  return { full_name, phone, residence, center_info, workplace, station_number, votes_count };
}

async function main() {
  const file = process.argv[2] || 'رسول ناظم.json';
  const dbPath = process.env.DB || 'prisma-data/production.db';
  const absJson = path.resolve(file);
  if (!fs.existsSync(absJson)) {
    console.error('JSON not found:', absJson);
    process.exit(1);
  }
  const raw = fs.readFileSync(absJson, 'utf8');
  const json = JSON.parse(raw);
  const matches = json.matches || [];
  if (matches.length === 0) {
    console.log('No matches in JSON');
    return;
  }

  for (const m of matches) {
    const row = m.row || {};
    const mapped = mapRowToLeader(row);
    if (!mapped.full_name) {
      console.warn('No name, skip', row);
      continue;
    }

    // Check if exists
    const checkCmd = `sqlite3 ${quote(dbPath)} "SELECT id FROM leaders WHERE full_name = ${quote(mapped.full_name)} LIMIT 1;"`;
    try {
      const existingId = child.execSync(checkCmd, { encoding: 'utf8' }).trim();
      if (existingId) {
        const updateSql = `UPDATE leaders SET residence=${quote(mapped.residence)}, phone=${quote(mapped.phone)}, workplace=${quote(mapped.workplace)}, center_info=${quote(mapped.center_info)}, station_number=${quote(mapped.station_number)}, votes_count=${mapped.votes_count || 0} WHERE id=${existingId};`;
        child.execSync(`sqlite3 ${quote(dbPath)} "${updateSql}"`);
        console.log('Updated leader id=', existingId, 'name=', mapped.full_name);
      } else {
        const insertSql = `INSERT INTO leaders (full_name, residence, phone, workplace, center_info, station_number, votes_count) VALUES (${quote(mapped.full_name)}, ${quote(mapped.residence)}, ${quote(mapped.phone)}, ${quote(mapped.workplace)}, ${quote(mapped.center_info)}, ${quote(mapped.station_number)}, ${mapped.votes_count || 0});`;
        child.execSync(`sqlite3 ${quote(dbPath)} "${insertSql}"`);
        const newId = child.execSync(`sqlite3 ${quote(dbPath)} "SELECT last_insert_rowid();"`, { encoding: 'utf8' }).trim();
        console.log('Inserted leader id=', newId, 'name=', mapped.full_name);
      }
    } catch (err) {
      console.error('Error upserting:', err.message || err);
    }
  }
}

main();
