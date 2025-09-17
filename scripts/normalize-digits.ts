import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const convertIndicDigits = (val?: string | null): string | null => {
  if (val === null || val === undefined) return val ?? null;
  const map: Record<string, string> = {
    '\u0660': '0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
    '\u06F0': '0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9',
  };
  // convert digits
  const converted = String(val).split('').map(ch => map[ch] ?? ch).join('');
  // collapse multiple whitespace into single space and trim ends
  return converted.replace(/\s+/g, ' ').trim();
};

// Normalize various international Iraq number forms to local 0-prefixed form.
// Examples:
//  "+9647xxxxxxxx" -> "07xxxxxxxxx"
//  "009647xxxxxxxx" -> "07xxxxxxxxx"
//  "9647xxxxxxxx" -> "07xxxxxxxxx"
//  "7xxxxxxxx" -> "07xxxxxxxxx"
const normalizeIraqNumber = (val?: string | null): string | null => {
  if (val === null || val === undefined) return val ?? null;
  const s = String(val).trim();
  if (!s) return '';
  // remove non-digit characters
  let digits = s.replace(/\D+/g, '');

  // handle leading international dialing patterns
  if (digits.startsWith('00964')) {
    digits = '0' + digits.slice(5);
    return digits;
  }
  if (digits.startsWith('964')) {
    digits = '0' + digits.slice(3);
    return digits;
  }
  // already local with leading 0
  if (digits.startsWith('0')) return digits;
  // missing leading zero but starts with mobile prefix 7
  if (digits.startsWith('7')) return '0' + digits;
  return digits;
};

async function normalize() {
  console.log('Starting normalization of Arabic-Indic digits -> ASCII');

  let leadersChanged = 0;
  let personsChanged = 0;

  // Leaders
  const leaders = await prisma.leaders.findMany({ select: { id: true, phone: true, station_number: true } });
  for (const l of leaders) {
    const origPhone = l.phone ?? null;
    const origStation = l.station_number ?? null;
  let newPhone = convertIndicDigits(origPhone);
  // normalize Iraqi local/international forms into canonical local form
  newPhone = normalizeIraqNumber(newPhone);
    const newStation = convertIndicDigits(origStation);
    // Only update if something changed
    if ((origPhone ?? null) !== (newPhone ?? null) || (origStation ?? null) !== (newStation ?? null)) {
      await prisma.leaders.update({ where: { id: l.id }, data: { phone: newPhone, station_number: newStation } });
      leadersChanged += 1;
      console.log(`Updated leader id=${l.id} phone: ${origPhone} -> ${newPhone}, station: ${origStation} -> ${newStation}`);
    }
  }

  // Persons
  const persons = await prisma.persons.findMany({ select: { id: true, phone: true, station_number: true } });
  for (const p of persons) {
    const origPhone = p.phone ?? null;
    const origStation = p.station_number ?? null;
    const newPhone = convertIndicDigits(origPhone);
    const newStation = convertIndicDigits(origStation);
    if ((origPhone ?? null) !== (newPhone ?? null) || (origStation ?? null) !== (newStation ?? null)) {
      await prisma.persons.update({ where: { id: p.id }, data: { phone: newPhone, station_number: newStation } });
      personsChanged += 1;
      console.log(`Updated person id=${p.id} phone: ${origPhone} -> ${newPhone}, station: ${origStation} -> ${newStation}`);
    }
  }

  console.log(`Completed. Leaders updated: ${leadersChanged}, Persons updated: ${personsChanged}`);
}

normalize()
  .catch((e) => {
    console.error('Normalization error', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
