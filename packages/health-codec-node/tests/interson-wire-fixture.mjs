import { openIgtCrc64 } from "health-codec/clinical/openigtlink";
/** Original complete protocol1 IMAGE or opaque message for real loopback tests. */
export function intersonWire({
  format = "simpli-array-sdk2-rf",
  endian = "little",
  deviceName = "SelectedRF",
  scalar = 4,
  partial = false,
  event = false,
} = {}) {
  const lines = format === "seemore-sdk1-rf" ? 241 : 127,
    pixels = lines * 2048 * (scalar === 4 ? 2 : 1),
    body = new Uint8Array(event ? 4 : 72 + pixels),
    d = new DataView(body.buffer);
  if (!event) {
    d.setUint16(0, 1, false);
    body[2] = 1;
    body[3] = scalar;
    body[4] = endian === "little" ? 2 : 1;
    body[5] = 1;
    for (const [at, n] of [
      [6, 2048],
      [8, lines],
      [10, 1],
      [66, 2048],
      [68, lines],
      [70, 1],
    ])
      d.setUint16(at, n, false);
    if (partial) {
      d.setUint16(8, lines + 1, false);
    }
    for (const [at, n] of [
      [12, 1],
      [28, 1],
      [44, 1],
    ])
      d.setFloat32(at, n, false);
    if (scalar === 4) {
      d.setInt16(72, -32768, endian === "little");
      d.setInt16(body.length - 2, 32767, endian === "little");
    }
  }
  const out = new Uint8Array(58 + body.length),
    h = new DataView(out.buffer);
  h.setUint16(0, 1, false);
  out.set(new TextEncoder().encode(event ? "STATUS" : "IMAGE"), 2);
  out.set(new TextEncoder().encode(deviceName), 14);
  h.setBigUint64(34, 0x12345678ffffffffn, false);
  h.setBigUint64(42, BigInt(body.length), false);
  h.setBigUint64(50, openIgtCrc64(body), false);
  out.set(body, 58);
  return out;
}
