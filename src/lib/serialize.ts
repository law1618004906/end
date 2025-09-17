// Utilities to safely serialize DB results by converting BigInt to Number
export function toPlainNumber(value: unknown): any {
  if (typeof value === 'bigint') return Number(value);
  if (Array.isArray(value)) return value.map((v) => toPlainNumber(v));
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = toPlainNumber(v);
    }
    return out;
  }
  return value;
}
