import { openIgtCrc64 } from "health-codec/clinical/openigtlink";
/** Synthetic data only; labels are demo provenance,not a modality declaration in OpenIGTLink IMAGE. */
export function syntheticImage(volume = false) {
  const size = volume ? [4, 3, 2] : [8, 8, 1],
    width = volume ? 2 : 1,
    count = size.reduce((a, b) => a * b, 1),
    body = new Uint8Array(72 + count * width),
    b = new DataView(body.buffer);
  b.setUint16(0, 1);
  b.setUint8(2, 1);
  b.setUint8(3, volume ? 4 : 3);
  b.setUint8(4, 2);
  b.setUint8(5, 2);
  size.forEach((n, i) => {
    b.setUint16(6 + i * 2, n);
    b.setUint16(66 + i * 2, n);
  });
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0].forEach((n, i) =>
    b.setFloat32(12 + i * 4, n),
  );
  for (let i = 0; i < count; i++)
    if (volume) b.setInt16(72 + i * 2, i - 12, true);
    else b.setUint8(72 + i, (i * 4) & 255);
  const raw = new Uint8Array(58 + body.length),
    h = new DataView(raw.buffer);
  h.setUint16(0, 1);
  raw.set(new TextEncoder().encode("IMAGE"), 2);
  raw.set(
    new TextEncoder().encode(
      volume ? "synthetic-mr-volume" : "synthetic-us-image",
    ),
    14,
  );
  h.setBigUint64(34, 1700000000n << 32n);
  h.setBigUint64(42, BigInt(body.length));
  h.setBigUint64(50, openIgtCrc64(body));
  raw.set(body, 58);
  return raw;
}
