// Utilities to normalize Iraqi phone numbers to E.164 (+964)
// Assumptions:
// - Accepts inputs like: 07XXXXXXXX, 9647XXXXXXXX, +9647XXXXXXXX, with spaces/dashes/parentheses
// - Returns: whatsapp:+9647XXXXXXXX (if opts.whatsappPrefix), otherwise +9647XXXXXXXX

export function normalizeIraqiPhone(raw: string, opts?: { whatsappPrefix?: boolean }): string | null {
  if (!raw) return null;
  // keep digits only
  let digits = String(raw).replace(/[^0-9]/g, '');
  if (!digits) return null;

  // Remove leading zeros beyond the Iraqi format handling
  // Cases:
  //  - starts with 00 -> international, remove leading 00
  if (digits.startsWith('00')) digits = digits.slice(2);

  // Normalize to start with country code 964
  if (digits.startsWith('964')) {
    // ok
  } else if (digits.startsWith('7')) {
    // local mobile without 0 prefix -> add 964
    digits = '964' + digits;
  } else if (digits.startsWith('07')) {
    // local mobile 0-prefixed
    digits = '964' + digits.slice(1);
  } else if (digits.startsWith('9')) {
    // rare case missing leading 964 but starts like 9..
    digits = '964' + digits;
  }

  // Validate Iraqi mobile pattern: +9647 followed by 9 digits (total digits = 13)
  if (!/^9647\d{9}$/.test(digits)) {
    return null; // not a valid Iraqi mobile in expected format
  }

  const e164 = `+${digits}`;
  if (opts?.whatsappPrefix) return `whatsapp:${e164}`;
  return e164;
}

export function normalizeMany(rawList: string[], opts?: { whatsappPrefix?: boolean }): string[] {
  const out: string[] = [];
  for (const r of rawList) {
    const n = normalizeIraqiPhone(r, opts);
    if (n) out.push(n);
  }
  return Array.from(new Set(out));
}
