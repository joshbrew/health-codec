/** Original synthetic decompressed .raw bytes;no vendor package or recordings. */
export function clariusRawFixture({
  id = 2,
  frames = 3,
  lines = 2,
  samples = 4,
  width = 2,
  time = (i) => 9007199254740993n + BigInt(i),
  value = (i, j) => i * 100 + j,
} = {}) {
  const payload = lines * samples * width,
    b = new Uint8Array(20 + frames * (8 + payload)),
    d = new DataView(b.buffer);
  [id, frames, lines, samples, width].forEach((x, i) =>
    d.setUint32(i * 4, x, true),
  );
  for (let f = 0; f < frames; f++) {
    const at = 20 + f * (8 + payload);
    d.setBigUint64(at, time(f), true);
    for (let j = 0; j < payload / (width === 1 ? 1 : 2); j++)
      if (width === 1) d.setUint8(at + 8 + j, value(f, j) & 255);
      else d.setInt16(at + 8 + j * 2, value(f, j), true);
  }
  return b;
}
export function clariusRangeSource(bytes) {
  const reads = [];
  return {
    size: bytes.length,
    reads,
    async read(offset, length, signal) {
      if (signal?.aborted) throw Error("aborted");
      reads.push([offset, length]);
      return bytes.slice(offset, offset + length);
    },
  };
}
