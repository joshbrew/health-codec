import { bp2Native } from "./viatom-bp2-native.mjs";
export const profile = { profile: "lpbp2w-sdk139-rt" };
export const filePolicy = {
  profile: "lpbp2w-sdk139-stored",
  expectedVersion: 7,
  expectedType: 2,
};
export const recordingPolicy = { ...filePolicy, expectedUid: 0xfedcba98 };
// Independent native vectors,not constructed through production codecs. Distinct tags/UIDs/high unsigned words
// catch accidental use of BP2W19/48-byte layouts or applying Java signed/timezone conversion to native fields.
export function indexBytes(
  kind = "blood-pressure",
  uids = [0xfedcba98, 123, 0xfedcba98],
) {
  const width = kind === "blood-pressure" ? 37 : kind === "ecg" ? 46 : 100,
    b = new Uint8Array(10 + width * uids.length),
    d = new DataView(b.buffer);
  b.fill(0xa5);
  b[0] = 7;
  b[1] = 2;
  uids.forEach((uid, i) => {
    const at = 10 + width * i;
    if (kind === "users") {
      d.setUint16(at, width, true);
      d.setUint32(at + 2, 0x89abcdef, true);
      d.setUint32(at + 6, uid, true);
      b.fill(0, at + 10, at + 74);
      b.set(new TextEncoder().encode(" Zoë_"), at + 10);
      b.set(new TextEncoder().encode("李"), at + 42);
      d.setUint32(at + 74, 20240229, true);
      d.setUint16(at + 78, 1752, true);
      d.setUint16(at + 80, 680, true);
      b[at + 82] = 255;
      return;
    }
    d.setUint32(at, 0xf1234567 + i, true);
    d.setUint32(at + 4, uid, true);
    b[at + 8] = 254;
    b[at + 9] = i === 0 ? 1 : 255;
    if (kind === "blood-pressure") {
      d.setUint16(at + 10, 600, true);
      b[at + 12] = 251;
      d.setUint16(at + 13, 300, true);
      d.setUint16(at + 15, 200, true);
      d.setUint16(at + 17, 230, true);
      b[at + 19] = 80 + i;
      b[at + 20] = 0x83;
      b[at + 21] = 127;
    } else {
      d.setUint32(at + 10, 0xffffffff, true);
      d.setUint32(at + 14, 0xfffffffe, true);
      d.setUint16(at + 18, 300 + i, true);
      d.setUint16(at + 20, 600, true);
      d.setUint16(at + 22, 22, true);
      d.setUint16(at + 24, 700, true);
    }
  });
  return b;
}
export function recordingBytes({
  uid = recordingPolicy.expectedUid,
  result = 0xffffffff,
  samples = [-32768, -1, 0, 1, 32767],
} = {}) {
  const b = new Uint8Array(56 + samples.length * 2),
    d = new DataView(b.buffer);
  b.fill(0xa5);
  b[0] = 7;
  b[1] = 2;
  d.setUint32(10, 0xf1234567, true);
  d.setUint32(14, uid, true);
  b[18] = 254;
  b[19] = 1;
  d.setUint32(20, 0xffffffff, true);
  d.setUint32(24, result, true);
  d.setUint16(28, 65535, true);
  d.setUint16(30, 650, true);
  d.setUint16(32, 23, true);
  d.setUint16(34, 800, true);
  samples.forEach((v, i) => d.setInt16(56 + 2 * i, v, true));
  return b;
}
export function lpPeer({
  files,
  chunkBytes = 17,
  endStatus = 1,
  sizeTail = false,
  respond,
  ...opts
} = {}) {
  let active,
    ends = 0;
  const requests = [],
    names = [];
  const peer = bp2Native({
    ...opts,
    respond(r) {
      requests.push(r.command);
      const custom = respond?.(r);
      if (custom !== undefined) return custom;
      if (r.command === 242) {
        const name = new TextDecoder()
          .decode(r.payload.slice(0, 16))
          .replace(/\0+$/, "");
        names.push(name);
        active = files?.[name];
        if (!active) return { status: 2 };
        const size = new Uint8Array(sizeTail ? 5 : 4);
        new DataView(size.buffer).setUint32(0, active.length, true);
        return size;
      }
      if (r.command === 243) {
        const at = new DataView(
          r.payload.buffer,
          r.payload.byteOffset,
        ).getUint32(0, true);
        return active.slice(at, at + chunkBytes);
      }
      if (r.command === 244) {
        ends++;
        return { payload: new Uint8Array(), status: endStatus };
      }
    },
  });
  return {
    ...peer,
    options: { ...peer.options, ...profile },
    requests,
    names,
    get ends() {
      return ends;
    },
  };
}
