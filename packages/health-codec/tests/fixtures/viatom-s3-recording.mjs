import { fileFixture } from "./viatom-files.mjs";
import { oxyModelPins } from "./viatom-oxy-models.mjs";
import { info } from "./viatom.mjs";
export function s3StoredPolicy(layout = "header80") {
  return {
    profile: "oxy-s3-stored-sdk139",
    layout,
    expectedVersion: 7,
    expectedType: 3,
    ...(layout === "trailer88"
      ? {
          expectedDeviceModel: 199,
          expectedChannelType: 5,
          expectedChannelBytes: 4,
          checksum: "preserve",
        }
      : {}),
  };
}
/** Independent synthetic native rows/headers;no device recording or SDK code. */
export function s3StoredFile(
  layout = "header80",
  rows = [
    [97, 65, 0xc1, 0x21],
    [255, 255, 0xff, 0xfe],
    [0, 0, 0x80, 0x0f],
  ],
) {
  const modern = layout === "trailer88",
    start = modern ? 10 : 80,
    b = new Uint8Array(start + rows.length * 4 + (modern ? 88 : 0)),
    d = new DataView(b.buffer),
    tail = start + rows.length * 4;
  b.fill(0xa5);
  b[0] = 7;
  b[1] = 3;
  if (modern) {
    d.setUint16(8, 199, true);
    d.setUint32(tail, 0xfedcba98, true);
    d.setUint32(tail + 4, 0xda5a1248, true);
    d.setUint32(tail + 8, 0xf1234567, true);
    d.setUint32(tail + 12, rows.length, true);
    b[tail + 16] = 4;
    b[tail + 17] = 5;
    b[tail + 18] = 4;
  } else {
    d.setUint16(2, 2026, true);
    b.set([10, 29, 22, 33, 44], 4);
    d.setUint32(9, b.length, true);
    d.setUint16(13, 65535, true);
  }
  d.setUint16(modern ? tail + 32 : 15, 60000, true);
  [96, 51, 200, 201].forEach((v, i) => (b[(modern ? tail + 34 : 17) + i] = v));
  b[modern ? tail + 38 : 24] = 97;
  d.setUint16(modern ? tail + 39 : 21, 50000, true);
  b[modern ? tail + 41 : 23] = 202;
  b[modern ? tail + 42 : 25] = 255;
  d.setUint32(modern ? tail + 43 : 26, 0xfedcba98, true);
  if (modern) b[tail + 47] = 254;
  else d.setUint16(30, 65535, true);
  for (let i = 0; i < 6; i++)
    d.setUint32((modern ? tail + 48 : 40) + i * 4, 0x80000000 + i, true);
  b[modern ? tail + 72 : 64] = 253;
  rows.forEach((row, i) => b.set(row, start + i * 4));
  return b;
}
export function s3FilePeer(
  wireFamily = "oxy2",
  layout = "trailer88",
  options = {},
) {
  const p = fileFixture(wireFamily, {
      bytes: s3StoredFile(layout),
      ...options,
    }),
    { family, expectedSerial, waveform, ...base } = p.options;
  return {
    ...p,
    options: {
      ...base,
      profile: "oxy-s3-files-sdk139-plaintext",
      model: "BBSM S3",
      wireFamily,
      ...(wireFamily === "oxy"
        ? { expectedInfo: oxyModelPins(), writePauseMs: 0 }
        : { expectedInfoPayload: info("oxy2") }),
    },
  };
}
