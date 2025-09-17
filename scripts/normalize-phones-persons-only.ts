import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const convertIndicDigits = (val?: string | null): string => {
  if (val === null || val === undefined) return '';
  const map: Record<string, string> = {
    '\u0660': '0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
    '\u06F0': '0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9',
  };
  const converted = String(val).split('').map(ch => map[ch] ?? ch).join('');
  return converted.replace(/\s+/g, ' ').trim();
};

const normalizeIraqNumber = (val?: string | null): string => {
  if (val === null || val === undefined) return '';
  const s = String(val).trim();
  if (!s) return '';
  // remove non-digit characters
  let digits = s.replace(/\D+/g, '');

  if (digits.startsWith('00964')) {
    digits = '0' + digits.slice(5);
    return digits;
  }
  if (digits.startsWith('964')) {
    digits = '0' + digits.slice(3);
    return digits;
  }
  if (digits.startsWith('0')) return digits;
  if (digits.startsWith('7')) return '0' + digits;
  return digits;
};

async function run() {
  console.log('Normalize persons.phone: convertIndicDigits -> normalizeIraqNumber');
  const rows = await prisma.persons.findMany({ select: { id: true, full_name: true, phone: true } });
  let changed = 0;
  const samples: Array<{id:number, name:string, before:string|null, after:string}> = [];

  for (const r of rows) {
    const before = r.phone ?? null;
    const step1 = convertIndicDigits(before);
    const after = normalizeIraqNumber(step1);
    const beforeStr = before ?? '';
    if (after !== (beforeStr)) {
      await prisma.persons.update({ where: { id: r.id }, data: { phone: after } });
      changed += 1;
      if (samples.length < 10) samples.push({ id: r.id, name: r.full_name, before: before, after });
    }
  }

  console.log(`Completed. Persons updated: ${changed}`);
  if (samples.length) {
    console.log('Examples:');
    for (const s of samples) console.log(`id=${s.id} name="${s.name}" before="${s.before}" -> after="${s.after}"`);
  }
}

run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
}).finally(async () => {
  await prisma.$disconnect();
});
