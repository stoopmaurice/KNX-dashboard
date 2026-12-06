/** Inhoud van een groepstelegram: kleine waarde (≤ 6 bit) of losse databytes. */
export type Payload = { small: number } | { bytes: number[] };

export type DPT = '1.001' | '5.001' | '5.010' | '7.001' | '9.001' | '14.xxx';

export const DPTS: { id: DPT; label: string }[] = [
  { id: '1.001', label: '1.001 Schakelen' },
  { id: '5.001', label: '5.001 Procent' },
  { id: '5.010', label: '5.010 Waarde 0-255' },
  { id: '7.001', label: '7.001 Teller' },
  { id: '9.001', label: '9.xxx Float 2 byte' },
  { id: '14.xxx', label: '14.xxx Float 4 byte' },
];

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function encode(dpt: DPT, v: number): Payload {
  switch (dpt) {
    case '1.001':
      return { small: v ? 1 : 0 };
    case '5.001':
      return { bytes: [Math.round((clamp(v, 0, 100) * 255) / 100)] };
    case '5.010':
      return { bytes: [clamp(Math.round(v), 0, 255)] };
    case '7.001': {
      const n = clamp(Math.round(v), 0, 65535);
      return { bytes: [n >> 8, n & 0xff] };
    }
    case '9.001':
      return { bytes: encodeFloat16(v) };
    case '14.xxx': {
      const view = new DataView(new ArrayBuffer(4));
      view.setFloat32(0, v, false);
      return { bytes: [view.getUint8(0), view.getUint8(1), view.getUint8(2), view.getUint8(3)] };
    }
  }
}

export function decode(dpt: DPT, d: number[]): number | null {
  if (!d.length) return null;
  const last = d[d.length - 1];
  switch (dpt) {
    case '1.001':
      return last & 0x01;
    case '5.001':
      return (last * 100) / 255;
    case '5.010':
      return last;
    case '7.001':
      return d.length >= 2 ? (d[d.length - 2] << 8) | last : null;
    case '9.001':
      return d.length >= 2 ? decodeFloat16(d[d.length - 2], last) : null;
    case '14.xxx': {
      if (d.length < 4) return null;
      const view = new DataView(new ArrayBuffer(4));
      d.slice(-4).forEach((b, i) => view.setUint8(i, b));
      return view.getFloat32(0, false);
    }
  }
}

export function format(dpt: DPT, d: number[] | undefined): string {
  if (!d) return '–';
  const v = decode(dpt, d);
  if (v === null) return '–';
  switch (dpt) {
    case '1.001':
      return v ? 'Aan' : 'Uit';
    case '9.001':
      return v.toFixed(1);
    case '14.xxx':
      return v.toFixed(2);
    default:
      return v.toFixed(0);
  }
}

/** DPT 9: KNX 2-byte float (S EEEE MMMMMMMMMMM, waarde = 0.01 · M · 2^E). */
export function encodeFloat16(value: number): number[] {
  let m = Math.round(value * 100);
  let e = 0;
  while ((m < -2048 || m > 2047) && e < 15) {
    m = Math.round(m / 2);
    e++;
  }
  m = clamp(m, -2048, 2047);
  let raw = (e << 11) | (m & 0x7ff);
  if (m < 0) raw |= 0x8000;
  return [(raw >> 8) & 0xff, raw & 0xff];
}

export function decodeFloat16(hi: number, lo: number): number {
  const raw = (hi << 8) | lo;
  let m = raw & 0x7ff;
  if (raw & 0x8000) m -= 2048;
  const e = (raw >> 11) & 0x0f;
  return 0.01 * m * Math.pow(2, e);
}
