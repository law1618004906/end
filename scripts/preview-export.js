const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'رسول ناظم.json');
const OUT_CSV = path.join(__dirname, '..', 'preview_export.csv');

function load() {
  const raw = fs.readFileSync(FILE, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse JSON', e.message);
    process.exit(2);
  }
}

const headers = ['عمود1','عمود2','عمود3','عمود4','عمود5','عمود6','عمود7','__EMPTY','__EMPTY_1','__EMPTY_2','__EMPTY_3','__EMPTY_4','__EMPTY_5','__EMPTY_6','__EMPTY_7','__EMPTY_8','__EMPTY_9','__EMPTY_10','__EMPTY_11','__EMPTY_12','__EMPTY_13'];

function toExportRow(row) {
  return headers.map(h => {
    const v = row[h];
    if (v === null || v === undefined) return '';
    return String(v);
  });
}

(function main(){
  const doc = load();
  const matches = doc.matches || [];
  if (!matches.length) {
    console.error('No matches found in', FILE);
    process.exit(1);
  }
  const rows = matches.map(m => m.row || {});
  const exported = rows.map(r => {
    const vals = toExportRow(r);
    return vals;
  });

  // Write CSV
  const csvLines = [headers.map(h => `"${h}"`).join(',')];
  for (const vals of exported) {
    csvLines.push(vals.map(v => `"${v.replace(/"/g,'""')}"`).join(','));
  }
  fs.writeFileSync(OUT_CSV, csvLines.join('\n'), 'utf8');
  console.log('Wrote', OUT_CSV);
  console.log('JSON preview of first exported row:');
  const first = exported[0];
  const obj = {};
  headers.forEach((h,i)=> obj[h]= first[i]);
  console.log(JSON.stringify(obj, null, 2));
})();
