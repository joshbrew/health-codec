export function channelFile({
  beams = 2,
  channels = 3,
  samples = 4,
  frames = 2,
  flag = 1,
  subframes = 2,
  subbeams = 2,
  aperture = 4,
  firstSubframe = 1,
  value = (f, b, c, s) => f * 1000 + b * 100 + c * 10 + s,
} = {}) {
  const headerBytes =
      54 +
      aperture * 4 +
      beams * 20 +
      channels * 16 +
      channels * beams * subframes * subbeams * 8 +
      (flag ? 4 + beams * subframes * 12 : 0),
    frameBytes = beams * channels * samples * 2;
  const out = new Uint8Array(headerBytes + frames * frameBytes),
    d = new DataView(out.buffer);
  out.set(new TextEncoder().encode("CH0001"));
  const scalars = [
    flag,
    25,
    beams,
    samples,
    channels,
    16,
    frameBytes,
    subframes,
    subbeams,
    firstSubframe,
    frames,
    aperture,
  ];
  scalars.forEach((v, i) => d.setInt32(6 + i * 4, v, true));
  let p = 54;
  for (let i = 0; i < aperture; i++, p += 4) d.setInt32(p, i % 2, true);
  for (let b = 0; b < beams; b++)
    for (const n of [b, -100 * b, 200 * b, -300 * b, -b]) {
      d.setInt32(p, n, true);
      p += 4;
    }
  for (let c = 0; c < channels; c++)
    for (const n of [c, 10 * c, -20 * c, 30 * c]) {
      d.setInt32(p, n, true);
      p += 4;
    }
  for (let i = 0; i < channels * beams * subframes * subbeams; i++)
    for (const n of [-i, i + 7]) {
      d.setInt32(p, n, true);
      p += 4;
    }
  if (flag) {
    d.setInt32(p, -3, true);
    p += 4;
    for (let i = 0; i < beams * subframes; i++)
      for (const n of [-i * 50, i * 60, -i * 70]) {
        d.setInt32(p, n, true);
        p += 4;
      }
  }
  if (p !== headerBytes) throw Error("Fixture header size");
  for (let f = 0; f < frames; f++)
    for (let b = 0; b < beams; b++)
      for (let c = 0; c < channels; c++)
        for (let s = 0; s < samples; s++) {
          d.setInt16(p, value(f, b, c, s), true);
          p += 2;
        }
  return { bytes: out, headerBytes, frameBytes };
}
