export const bp2Options = { profile: "bp2-sdk139-rt" };
/** Synthetic packet bytes only;no vendor code or patient recordings. */
export function bp2Payload({type = 2, words = [-32768, -1, 0, 1, 32767], declared = 65535} = {}) {
  const bytes = new Uint8Array(32 + 2 * words.length), d = new DataView(bytes.buffer);
  bytes.set([6, 1, 255, 0x74, 0x0e, 2, 3, 1, 254]); bytes[9] = type;
  d.setUint32(10, 0xffffffff, true); d.setUint32(14, 0x80000003, true); d.setUint16(18, 65535, true);
  d.setUint16(30, declared, true); words.forEach((n, i) => d.setInt16(32 + 2 * i, n, true)); return bytes;
}
