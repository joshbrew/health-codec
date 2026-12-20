/** Synthetic independently written native header/body;no vendor bytes or recordings. */
export const ppgFilePolicy = {
  profile: "oxy2-sdk139-ppg138",
  expectedVersion: 3,
  expectedType: 7,
};
export function ppgFile({
  version = 3,
  width = 4,
  words = [0, 2 ** (8 * width - 1), 2 ** (8 * width) - 1],
  mask,
} = {}) {
  const b = new Uint8Array(138 + words.length * width),
    d = new DataView(b.buffer);
  b.fill(0xa7);
  b[0] = version;
  b[1] = 7;
  d.setUint16(10, 128, true);
  d.setUint32(12, 0xfedcba98, true);
  d.setUint16(16, 150, true);
  d.setUint32(18, 0xffffffff, true);
  b.set([4, 2, 5, 9, 255], 22);
  [1, 0x8000, 0xffff, 0x1234].forEach((v, i) =>
    d.setUint16(27 + 2 * i, v, true),
  );
  if (version === 3) {
    d.setUint32(35, mask ?? 2 ** (width * 8) - 1, true);
    d.setUint32(39, 0xf1234567, true);
    d.setUint32(43, 0x80000000, true);
    b[47] = 254;
    b.fill(0, 48, 80);
    b.set(new TextEncoder().encode("SYNTHETIC-PPG"), 48);
  } else {
    d.setUint16(35, mask ?? 0xffff, true);
    d.setUint16(37, 0xf123, true);
    d.setUint16(39, 0x8000, true);
    b[41] = 253;
    b.fill(0, 42, 74);
    b.set(new TextEncoder().encode("SYNTHETIC-PPG"), 42);
  }
  words.forEach((word, i) => {
    let n = BigInt(word);
    for (let j = 0; j < width; j++) {
      b[138 + i * width + j] = Number(n & 255n);
      n >>= 8n;
    }
  });
  return b;
}
