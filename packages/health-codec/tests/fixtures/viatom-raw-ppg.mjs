import { oxyModelPeer } from "./viatom-oxy-models.mjs";
/** Independent arithmetic LE encoding,not the implementation decoder. */
export function rawPpgPayload(
  rows = [
    [0xffffffff, 0x80000000, 255],
    [156, 246, 0],
  ],
) {
  const b = new Uint8Array(2 + rows.length * 9);
  b[0] = rows.length & 255;
  b[1] = rows.length >>> 8;
  rows.forEach(([ir, red, motion], i) => {
    let p = 2 + i * 9;
    for (const n of [ir, red])
      for (let j = 0; j < 4; j++) b[p++] = Math.floor(n / 256 ** j) % 256;
    b[p] = motion;
  });
  return b;
}
export function rawPpgPeer(options = {}) {
  return oxyModelPeer({
    ...options,
    respond: (q) => (q.command === 28 ? rawPpgPayload() : undefined),
  });
}
