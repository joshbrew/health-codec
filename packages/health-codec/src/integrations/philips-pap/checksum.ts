// Independent table generation from polynomial facts,not copied vendor/OSCAR tables.
let kermit: Uint16Array | undefined, mpeg: Uint32Array | undefined;
export function prs1PayloadChecksum(version: 2 | 3, bytes: Uint8Array): number {
  if (version === 2) {
    const table = (kermit ??= Uint16Array.from({ length: 256 }, (_, i) => {
      let c = i;
      for (let n = 0; n < 8; n++) c = c & 1 ? 0x8408 ^ (c >>> 1) : c >>> 1;
      return c;
    }));
    let crc = 0;
    for (const b of bytes) crc = (crc >>> 8) ^ table[(crc ^ b) & 255];
    return crc;
  }
  const table = (mpeg ??= Uint32Array.from({ length: 256 }, (_, i) => {
    let c = i << 24;
    for (let n = 0; n < 8; n++)
      c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1;
    return c >>> 0;
  }));
  let crc = 0xffffffff;
  for (const b of bytes) {
    // Each native byte is CRC'd as the big-endian word [0,0,0,b],without allocating words or padding the body.
    crc = table[crc >>> 24] ^ (crc << 8);
    crc = table[crc >>> 24] ^ (crc << 8);
    crc = table[crc >>> 24] ^ (crc << 8);
    crc = table[((crc >>> 24) ^ b) & 255] ^ (crc << 8);
  }
  return crc >>> 0;
}
