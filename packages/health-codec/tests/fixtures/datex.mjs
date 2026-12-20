export const options = { profile: "datex-dri-40byte" };
export function waveform(
  words = [1, -2, 0x7d, 0x7e],
  { status = 0x8001, reserved = 0x1234, trailing = [] } = {},
) {
  const b = new Uint8Array(6 + words.length * 2 + trailing.length),
    v = new DataView(b.buffer);
  v.setInt16(0, words.length, true);
  v.setUint16(2, status, true);
  v.setUint16(4, reserved, true);
  words.forEach((w, i) => v.setInt16(6 + i * 2, w, true));
  b.set(trailing, 6 + words.length * 2);
  return b;
}
export function record(
  parts = [{ type: 8, bytes: waveform() }],
  { mainType = 1, prefix = [] } = {},
) {
  const len =
      40 + prefix.length + parts.reduce((n, p) => n + p.bytes.length, 0),
    b = new Uint8Array(len),
    v = new DataView(b.buffer);
  v.setUint16(0, len, true);
  b[2] = 0xf3;
  b[3] = 10;
  v.setUint16(4, 0x8123, true);
  v.setUint32(6, 0xfedcba98, true);
  b[10] = 0x7e;
  b[11] = 0x7d;
  v.setUint16(12, 0xabcd, true);
  v.setUint16(14, mainType, true);
  b.set(prefix, 40);
  let offset = prefix.length;
  for (let i = 0; i < 8; i++) {
    const p = parts[i];
    v.setUint16(16 + i * 3, p ? offset : 0, true);
    b[18 + i * 3] = p ? p.type : 255;
    if (p) {
      b.set(p.bytes, 40 + offset);
      offset += p.bytes.length;
    }
  }
  return b;
}
export function serial(b) {
  const body = [...b],
    sum = body.reduce((a, b) => (a + b) & 255, 0),
    out = [126];
  for (const x of [...body, sum])
    if (x === 125 || x === 126) out.push(125, x ^ 32);
    else out.push(x);
  out.push(126);
  return Uint8Array.from(out);
}
export function join(...parts) {
  const b = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    b.set(p, offset);
    offset += p.length;
  }
  return b;
}
