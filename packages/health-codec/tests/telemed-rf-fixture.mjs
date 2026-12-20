export function rfRecord(
  format,
  {
    rows = 2,
    samples = 3,
    source = 1,
    bits = 16,
    count = 0,
    seed = 0,
    timestamps,
    tx = 7500000,
    fps = 5251,
    period = 25,
    start = -7,
    value = (plane, row, s) => seed + plane * 1000 + row * 100 + s,
  } = {},
) {
  const tagged = format !== "untagged-rf",
    timed = format === "RF0003" || format === "RF0004",
    planes = tagged && format !== "RF0001" && source === 4 ? 2 : 1,
    fixed = tagged ? 44 : 28,
    headerBytes = fixed + rows * (timed ? 16 : 12),
    payloadBytes = rows * samples * planes * 2;
  const bytes = new Uint8Array(headerBytes + payloadBytes),
    d = new DataView(bytes.buffer),
    words = [
      ...(tagged ? [count, headerBytes, payloadBytes, source] : []),
      tx,
      fps,
      samples,
      rows,
      period,
      bits,
      start,
    ];
  words.forEach((v, i) => d.setInt32(i * 4, v, true));
  let at = fixed;
  for (let r = 0; r < rows; r++)
    for (const n of [-10 * r - seed, 20 * r + seed, -30 * r]) {
      d.setInt32(at, n, true);
      at += 4;
    }
  if (timed)
    for (let r = 0; r < rows; r++, at += 4)
      d.setUint32(
        at,
        timestamps?.[r] ?? [0xffffffff, 0x80000000, 0, 0][r % 4],
        true,
      );
  for (let p = 0; p < planes; p++)
    for (let r = 0; r < rows; r++)
      for (let s = 0; s < samples; s++, at += 2)
        d.setInt16(at, value(p, r, s), true);
  return { bytes, headerBytes, payloadBytes, planes };
}
export function rfFile(format, records = [{}]) {
  const frames = records.map((o) => rfRecord(format, o)),
    start = format === "untagged-rf" ? 0 : 6,
    bytes = new Uint8Array(
      start + frames.reduce((s, f) => s + f.bytes.length, 0),
    );
  if (start) bytes.set(new TextEncoder().encode(format));
  let at = start;
  for (const f of frames) {
    bytes.set(f.bytes, at);
    at += f.bytes.length;
  }
  return { bytes, frames, start };
}
