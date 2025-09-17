const fs = require('fs');
const path = require('path');

const input = path.join(__dirname, '../يرالله_حسن_حسين_individuals.csv');
const output = path.join(__dirname, '../يرالله_حسن_حسين_individuals.cleaned.csv');

const data = fs.readFileSync(input, 'utf8');
const lines = data.split(/\r?\n/).filter(Boolean);
const header = lines.shift();

const phoneRegex = /(07[0-9]{8}|01[0-9]{8}|7[0-9]{8}|[0-9]{10,12})/g;

const rows = [header];
for (const line of lines) {
  // parse CSV line naive (fields quoted)
  const parts = line.match(/("[^"]*(""[^"]*)*"|[^,]+)/g) || [];
  // assume second field is full_name
  const full = (parts[1] || '').replace(/^"|"$/g, '').trim();
  if (full.startsWith('#')) continue;
  let phone = (parts[2] || '').replace(/^"|"$/g, '').trim();
  const phonesFound = full.match(phoneRegex) || [];
  if (!phone && phonesFound.length) phone = phonesFound[0];
  let cleanedFull = full.replace(phoneRegex, '').replace(/\s+\d+(\s+\d+)*\s*$/g, '').trim();
  if (!cleanedFull) cleanedFull = 'لايوجد';
  const residence = 'لايوجد';
  const workplace = 'لايوجد';
  const center_info = 'لايوجد';
  const station_number = 'لايوجد';
  const votes = '0';
  const notes = 'لايوجد';
  const cols = [parts[0].replace(/^"|"$/g, ''), cleanedFull, phone || 'لايوجد', residence, workplace, center_info, station_number, votes, notes];
  const esc = cols.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',');
  rows.push(esc);
}
fs.writeFileSync(output, '\uFEFF' + rows.join('\n'), 'utf8');
console.log('Wrote cleaned:', output);
