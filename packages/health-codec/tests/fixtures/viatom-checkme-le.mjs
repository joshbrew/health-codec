export const logKinds = ["ecg", "oximetry", "daily-check", "temperature"];
export const logOptions = (kind) => ({
  profile: "checkme-le-fixed-records-v1",
  kind,
  checksum: "preserve",
});
export const recordOptions = {
  profile: "checkme-le-ecg-21-v1",
  checksum: "preserve",
};
export function checkmeLog(kind, { count = 3 } = {}) {
  const stride = { ecg: 10, oximetry: 12, "daily-check": 17, temperature: 11 }[
      kind
    ],
    b = new Uint8Array(count * stride),
    d = new DataView(b.buffer);
  for (let i = 0; i < count; i++) {
    const p = i * stride;
    d.setUint16(p, i ? 65535 : 2024, true);
    b.set([2, 29, 23, 59, 59], p + 2);
    if (kind === "ecg") {
      b.set([254, i ? 255 : 0, 173], p + 7);
    }
    if (kind === "oximetry") {
      b.set([254, i ? 255 : 0, i ? 255 : 0, 255, i ? 254 : 0], p + 7);
    }
    if (kind === "daily-check") {
      d.setUint16(p + 7, i ? 65535 : 0, true);
      b.set([254, 255, 255, 253, 181, 182, 183, 184], p + 9);
    }
    if (kind === "temperature")
      d.setUint32(p + 7, [0x4212999a, 0x7fa12345, 0xff800000][i % 3], true);
  }
  return b;
}
export function checkmeRecording({
  samples = [-32768, -1, 0, 1, 32767, 2048, -2048],
  hrs = [0, 65535, 65],
  result = 128,
} = {}) {
  const b = new Uint8Array(21 + 2 * hrs.length + 2 * samples.length),
    d = new DataView(b.buffer);
  d.setUint16(0, hrs.length * 2, true);
  d.setUint32(2, samples.length * 2, true);
  d.setUint16(6, 65535, true);
  d.setInt16(8, -32768, true);
  d.setUint16(10, 65534, true);
  d.setUint16(12, 65533, true);
  d.setUint16(14, 65532, true);
  b.set([result, 254, 253], 16);
  d.setUint16(19, 65531, true);
  hrs.forEach((n, i) => d.setUint16(21 + 2 * i, n, true));
  samples.forEach((n, i) => d.setInt16(21 + 2 * hrs.length + 2 * i, n, true));
  return b;
}
