export function normalizePasswordDigits(s: string): string {
  if (!s || typeof s !== 'string') return s;
  // Normalize Arabic-Indic digits U+0660..U+0669 to ASCII 0-9
    let out = s.replace(/[\u0660-\u0669]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48));
  // Normalize Eastern Arabic-Indic (Persian) digits U+06F0..U+06F9 to ASCII
    out = out.replace(/[\u06F0-\u06F9]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48));
  return out.normalize('NFC');
}
