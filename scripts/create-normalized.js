const fs = require('fs');
const path = require('path');

const IN = path.join(__dirname, '..', 'رسول ناظم.json');
const OUT = path.join(__dirname, '..', 'ناظم.normalized.json');

function load() {
  const raw = fs.readFileSync(IN, 'utf8');
  return JSON.parse(raw);
}

function normalizeRow(row) {
  // mapping based on importer/exporter format
  const full_name = (row['عمود1'] ?? row['الاسم الكامل'] ?? row['full_name'] ?? '').toString();
  const phone = (row['عمود2'] ?? row['الهاتف'] ?? row['phone'] ?? '')?.toString();
  const residence = (row['عمود3'] ?? row['مكان الإقامة'] ?? row['residence'] ?? '')?.toString();
  const center_info = (row['عمود4'] ?? row['معلومات المركز'] ?? row['center_info'] ?? '')?.toString();
  const workplace = (row['عمود5'] ?? row['مكان العمل'] ?? row['workplace'] ?? '')?.toString();
  const votes_count_raw = row['عمود6'] ?? row['عدد الأصوات'] ?? row['votes_count'] ?? 0;
  const votes_count = Number(String(votes_count_raw).replace(/\D/g, '') || 0);
  const leader_name = (row['عمود7'] ?? row['القائد'] ?? row['leader_name'] ?? '')?.toString();

  return {
    full_name: full_name || undefined,
    phone: phone || undefined,
    residence: residence || undefined,
    center_info: center_info || undefined,
    workplace: workplace || undefined,
    votes_count: Number.isNaN(votes_count) ? 0 : votes_count,
    leader_name: leader_name || undefined
  };
}

(function main(){
  const doc = load();
  const matches = doc.matches || [];
  if (!matches.length) {
    console.error('no matches'); process.exit(1);
  }
  const rows = matches.map(m => m.row || {});
  const normalized = rows.map(normalizeRow);
  fs.writeFileSync(OUT, JSON.stringify({ file: doc.file, normalized }, null, 2), 'utf8');
  console.log('Wrote', OUT);
})();
