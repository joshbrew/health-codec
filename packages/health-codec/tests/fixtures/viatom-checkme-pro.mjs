export const proStrides = { users: 27, ecg: 10, oximetry: 12, temperature: 11, sleep: 18, "blood-pressure": 11, "daily-check": 17, pedometer: 29, glucose: 32 };
export const proKinds = Object.keys(proStrides);
export const proSelection = (kind, deviceUserId = 7) => ["blood-pressure", "daily-check", "pedometer", "glucose"].includes(kind) ? { kind, deviceUserId } : { kind };
export const proOptions = (kind, deviceUserId) => ({ profile: "checkme-pro-fixed-records-v1", selection: proSelection(kind, deviceUserId), checksum: "preserve" });
export function proLog(kind, count = 3) {
  const stride = proStrides[kind], b = new Uint8Array(stride * count), d = new DataView(b.buffer);
  for (let i = 0; i < count; i++) {
    const p = i * stride;
    b.fill(0xfd, p, p + stride);
    d.setUint16(p, i === 1 ? 2023 : 2024, true); b.set([2, 29, 23, 59, 59], p + 2);
    if (kind === "users") {
      b[p] = [0, 255, 7][i % 3]; b.fill(0, p + 1, p + 17);
      b.set(new TextEncoder().encode(i === 1 ? " A\u0000tail" : "José"), p + 1);
      b[p + 17] = 255; b[p + 18] = 254; d.setUint16(p + 19, i === 1 ? 2023 : 2024, true); b.set([2, 29], p + 21);
      d.setUint16(p + 23, i ? 65535 : 0, true); d.setUint16(p + 25, 65535, true);
    } else if (kind === "ecg") b.set([254, i ? 255 : 0, i], p + 7);
    else if (kind === "oximetry") b.set([254, 255, i ? 255 : 0, 255, i ? 255 : 0], p + 7);
    else if (kind === "temperature") { b[p + 7] = 254; d.setUint16(p + 8, i ? 65535 : 0, true); b[p + 10] = i ? 255 : 0; }
    else if (kind === "sleep") { d.setUint32(p + 7, [0xffffffff, 0x80000000, 0x7fffffff][i % 3], true); d.setUint16(p + 11, 65535, true); d.setUint16(p + 13, 65534, true); b.set([0, 255, i ? 255 : 0], p + 15); }
    else if (kind === "blood-pressure") { d.setUint16(p + 7, 65535, true); b.set([255, 254], p + 9); }
    else if (kind === "daily-check") { d.setUint16(p + 7, 65535, true); b.set([254, 255, 255, 253, [0, 255, 70][i % 3], 120, 252, i], p + 9); }
    else if (kind === "pedometer") { for (const n of [7, 11, 15, 19]) d.setUint32(p + n, 0xffffffff, true); d.setUint16(p + 23, 65535, true); d.setUint16(p + 25, 65534, true); b.set([0xae, 0xbf], p + 27); }
    else if (kind === "glucose") d.setUint16(p + 7, 65535, true);
  }
  return b;
}
