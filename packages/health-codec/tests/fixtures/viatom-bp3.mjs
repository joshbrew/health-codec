import { indexBytes, lpPeer } from "./viatom-lpbp2w.mjs";
import { bp2Payload } from "./viatom-bp2.mjs";
export const bp3Profile = { profile: "bp3-sdk139-rt" };
export const bp3StoredPolicy = {
  profile: "bp3-sdk139-stored",
  expectedVersion: 7,
  expectedType: 2,
};
export const bp3Context = { uid: 0xfedcba98, timeRawSeconds: 0xf1234567 };
export function bp3Payload(type = 4) {
  const b = bp2Payload({ type }),
    d = new DataView(b.buffer);
  if (type === 4) {
    b[10] = 1;
    d.setUint16(11, 65535, true);
    b[13] = 1;
    d.setUint16(14, 255, true);
    d.setUint32(16, 0xffffffff, true);
    d.setUint32(20, 0x80000003, true);
    d.setUint16(24, 300, true);
  }
  return b;
}
export function bp3Index(
  kind = "blood-pressure",
  uids = [0xfedcba98, 123, 0xfedcba98],
) {
  if (kind === "users") return indexBytes("users", uids);
  if (kind === "ecg") {
    const b = indexBytes("ecg", uids),
      d = new DataView(b.buffer);
    uids.forEach((_, i) => {
      const at = 10 + i * 46;
      b[at + 26] = 255;
      b.fill(0, at + 27, at + 37);
      b.set(new TextEncoder().encode("AI-1234567"), at + 27);
      d.setUint32(at + 37, 0xfedcba98, true);
    });
    return b;
  }
  const b = new Uint8Array(10 + 38 * uids.length),
    base = indexBytes("blood-pressure", uids),
    d = new DataView(b.buffer);
  b.set(base.slice(0, 10));
  uids.forEach((_, i) => {
    const at = 10 + i * 38;
    b.set(base.slice(10 + i * 37, 47 + i * 37), at);
    d.setUint16(at + 22, 65535, true);
    d.setUint32(at + 24, 0xfedcba98, true);
    b[at + 37] = i === 0 ? 1 : 255;
  });
  return b;
}
export function bp3EcgFile(samples = [-32768, -1, 0, 1, 32767]) {
  const b = new Uint8Array(10 + samples.length * 2),
    d = new DataView(b.buffer);
  b.fill(0xa5);
  b[0] = 7;
  b[1] = 2;
  d.setUint32(2, bp3Context.timeRawSeconds, true);
  samples.forEach((v, i) => d.setInt16(10 + i * 2, v, true));
  return b;
}
export function bp3PressureFile({ version = 3, width = 4, samples } = {}) {
  const values = samples ?? [0, 2 ** (8 * width - 1), 2 ** (8 * width) - 1],
    b = new Uint8Array(138 + values.length * width),
    d = new DataView(b.buffer);
  b.fill(0xa5);
  b[0] = version;
  b[1] = 3;
  d.setUint16(10, 123, true);
  d.setUint32(12, bp3Context.timeRawSeconds, true);
  d.setUint16(16, 321, true);
  d.setUint32(18, 0xffffffff, true);
  b.set([3, 1, 2, 3, 4], 22);
  [11, 22, 33, 44].forEach((n, i) => d.setUint16(27 + 2 * i, n, true));
  if (version === 3) {
    d.setUint32(35, 2 ** (width * 8) - 1, true);
    d.setUint32(39, 0xfedcba98, true);
    d.setUint32(43, 0x80000000, true);
    b[47] = 255;
    b.fill(0, 48, 80);
    b.set(new TextEncoder().encode("SYNTHETIC"), 48);
  } else {
    d.setUint16(35, 65535, true);
    d.setUint16(37, 60000, true);
    d.setUint16(39, 50000, true);
    b[41] = 255;
    b.fill(0, 42, 74);
    b.set(new TextEncoder().encode("SYNTHETIC"), 42);
  }
  values.forEach((n, i) => {
    for (let j = 0; j < width; j++)
      b[138 + i * width + j] = Math.floor(n / 2 ** (8 * j)) & 255;
  });
  return b;
}
export function bp3Peer(options = {}) {
  const p = lpPeer({ payload: bp3Payload(), ...options });
  return {
    ...p,
    get ends() {
      return p.ends;
    },
    options: { ...p.options, ...bp3Profile, model: "BP3A" },
  };
}
