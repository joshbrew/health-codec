export function compressedFixture(channels = 8) {
  const initial = Array.from({ length: channels }, (_, i) =>
      i === channels - 1 ? 32767 : -1000 + i * 111,
    ),
    delta = Array.from({ length: channels }, (_, i) => i + 1),
    last = initial.map((v, i) => ((v + delta[i]) << 16) >> 16),
    wire = [128, (1 << channels) - 1];
  for (const n of initial) wire.push(n & 255, (n >> 8) & 255);
  wire.push(...delta);
  return {
    wire: Uint8Array.from(wire),
    values: [...initial, ...last],
    frames: 2,
  };
}
export function monitorPayload(
  family = "er3",
  {
    leadType = 0,
    compressionType = 3,
    rateCode = 5,
    declaredLength = 99,
    compressed = compressedFixture(leadType === 0 ? 8 : 4).wire,
  } = {},
) {
  const er3 = family === "er3",
    size = er3 ? 48 : 40,
    header = er3 ? 6 : 10,
    b = new Uint8Array(size + header + compressed.length),
    d = new DataView(b.buffer);
  const calendar = (p) => {
    d.setUint16(p, 2026, true);
    b.set([10, 28, 12, 34, 56], p + 2);
  };
  if (er3) {
    d.setUint16(0, 4660, true);
    d.setUint16(2, 3651, true);
    b[4] = 97;
    b[5] = 23;
    d.setUint16(6, 300, true);
    d.setUint16(8, 18, true);
    b[10] = 0xbf;
    b[11] = 0xa5;
    b[12] = 85;
    d.setUint32(13, 0xfedcba98, true);
    calendar(17);
    b[24] = leadType;
    b.set(new TextEncoder().encode("LEAD-SYNTH00001"), 25);
    b[40] = 0xa5;
    b.set([1, 2, 3, 4, 5, 6, 7], 41);
    d.setUint32(size, 0xf1234567, true);
    d.setUint16(size + 4, declaredLength, true);
  } else {
    b[0] = 3;
    calendar(1);
    d.setUint32(8, 0xfedcba98, true);
    b[12] = 3;
    b[13] = 85;
    b[20] = 1;
    b[21] = leadType;
    b[22] = 0xa5;
    b[23] = 2;
    d.setUint16(24, 4660, true);
    b[26] = 0x81;
    b[27] = 18;
    b[28] = 1;
    b[29] = 97;
    d.setUint16(30, 300, true);
    b[32] = 23;
    b[33] = 0x81;
    b[36] = 1;
    d.setUint16(37, 3651, true);
    b[size] = (compressionType << 4) | rateCode;
    b.set([7, 8, 9], size + 1);
    d.setUint32(size + 4, 0xf1234567, true);
    d.setUint16(size + 8, declaredLength, true);
  }
  b.set(compressed, size + header);
  return b;
}
