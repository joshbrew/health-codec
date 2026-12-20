/** Original synthetic vectors derived from NDT2009 §§4.2–4.5;not a vendor capture. */
export const layout = () => ({
  sampleRateHz: 1000,
  indexBasis: "base-frames",
  channels: [
    {
      channel: { type: "analog", index: 0 },
      format: { type: "short", endian: "little" },
      divider: 1,
      label: "PPG",
      unit: "source-unit",
      scaling: { scale: 0.25, offset: -1 },
    },
    {
      channel: { type: "analog", index: 1 },
      format: { type: "float", endian: "big" },
      divider: 2,
      label: "EMG",
      unit: "source-unit",
    },
    {
      channel: { type: "calc", index: 0 },
      format: { type: "double", endian: "little" },
      divider: 1,
      label: "Calculation",
    },
  ],
});
export function frames(start = 0, count = 5) {
  const parts = [];
  for (let i = start; i < start + count; i++) {
    const b = new Uint8Array(i % 2 === 0 ? 14 : 10),
      v = new DataView(b.buffer);
    v.setInt16(0, 100 + i, true);
    let at = 2;
    if (i % 2 === 0) {
      v.setFloat32(at, i * 0.5, false);
      at += 4;
    }
    v.setFloat64(at, i === 0 ? -0 : i === 1 ? Infinity : -i * 0.125, true);
    parts.push(b);
  }
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let p = 0;
  for (const b of parts) {
    out.set(b, p);
    p += b.length;
  }
  return out;
}
export function datagram(start = 0, count = 2, size = 64) {
  const data = frames(start, count),
    out = new Uint8Array(size);
  out.fill(0xaa);
  const view = new DataView(out.buffer);
  view.setUint32(0, start, false);
  view.setUint32(4, data.length, false);
  out.set(data, 8);
  return out;
}
export const source = () => ({
  targetUserId: "fixture-owner",
  connectionId: "fixture-ndt-stream",
  deviceId: "fixture-board",
  transport: "biopac-ndt",
});
