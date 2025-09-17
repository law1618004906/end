const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node extract-leader.js <xlsx-file>');
    process.exit(1);
  }
  if (!fs.existsSync(file)) {
    console.error('File not found:', file);
    process.exit(2);
  }

  try {
    const wb = XLSX.readFile(file);
    const sheetNames = wb.SheetNames;
    const out = { file: file, sheets: sheetNames, matches: [] };

    const fileBaseName = path.basename(file, path.extname(file));
    const query = fileBaseName; // "رسول ناظم"

    for (const sheet of sheetNames) {
      const sheetObj = wb.Sheets[sheet];
      const rows = XLSX.utils.sheet_to_json(sheetObj, { defval: null });
      // Try to find rows where any cell contains the query
      for (const row of rows) {
        for (const key of Object.keys(row)) {
          const val = row[key];
          if (val && typeof val === 'string' && val.includes(query)) {
            out.matches.push({ sheet, row });
            break;
          }
        }
      }
      // Also include first few rows as sample if no matches
      if (out.matches.length === 0 && rows.length > 0) {
        out.sample = out.sample || [];
        out.sample.push({ sheet, rows: rows.slice(0, 5) });
      }
    }

    console.log(JSON.stringify(out, null, 2));
  } catch (err) {
    console.error('Error reading file:', err.message || err);
    process.exit(3);
  }
}

main();
