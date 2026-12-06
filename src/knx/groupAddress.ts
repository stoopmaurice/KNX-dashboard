/** Parse "1/2/3", "1/234" of "4660" naar een 16-bit groepsadres. */
export function parseGroupAddress(input: string): number | null {
  const s = input.trim();
  if (!s) return null;
  const parts = s.split('/');
  if (parts.some((p) => !/^\d+$/.test(p))) return null;
  const p = parts.map(Number);
  if (p.length === 3) {
    if (p[0] > 31 || p[1] > 7 || p[2] > 255) return null;
    return (p[0] << 11) | (p[1] << 8) | p[2];
  }
  if (p.length === 2) {
    if (p[0] > 31 || p[1] > 2047) return null;
    return (p[0] << 11) | p[1];
  }
  if (p.length === 1) {
    return p[0] <= 0xffff ? p[0] : null;
  }
  return null;
}

export function formatGroupAddress(raw: number): string {
  return `${raw >> 11}/${(raw >> 8) & 0x07}/${raw & 0xff}`;
}

export function formatIndividualAddress(raw: number): string {
  return `${raw >> 12}.${(raw >> 8) & 0x0f}.${raw & 0xff}`;
}
