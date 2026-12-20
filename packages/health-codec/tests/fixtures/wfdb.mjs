export const text = (s) => new TextEncoder().encode(s);
export function pack(values, format) {
  const out = [];
  const push16 = (n) => out.push(n & 255, (n >>> 8) & 255);
  for (let i = 0; i < values.length;) {
    let n = values[i++];
    if (format === 8 || format === 80) {
      out.push((n + (format === 80 ? 128 : 0)) & 255);
      continue;
    }
    if (format === 16 || format === 160 || format === 61) {
      n += format === 160 ? 32768 : 0;
      if (format === 61) out.push((n >>> 8) & 255, n & 255);
      else push16(n);
      continue;
    }
    if (format === 24 || format === 32) {
      for (let j = 0; j < (format === 24 ? 3 : 4); j++)
        out.push((n >>> (j * 8)) & 255);
      continue;
    }
    if (format === 212) {
      const a = n & 4095,
        b = (values[i++] ?? 0) & 4095;
      out.push(a & 255, (a >>> 8) | ((b >>> 8) << 4), b & 255);
      continue;
    }
    const a = n & 1023,
      b = (values[i++] ?? 0) & 1023,
      c = (values[i++] ?? 0) & 1023;
    if (format === 310) {
      push16((a << 1) | ((c & 31) << 11));
      push16((b << 1) | ((c >>> 5) << 11));
    } else if (format === 311) {
      const v = a | (b << 10) | (c << 20);
      push16(v);
      push16(v >>> 16);
    } else throw Error("fixture format");
  }
  return new Uint8Array(out);
}
export function record({
  format = 16,
  values = [1, 11, 2, 12, 3, 13, 4, 14],
  name = "synthetic",
  spf = [1, 1],
  rate = "250",
  offset = 0,
  skew = [0, 0],
  gains = ["200(0)/mV", "100(10)/uV"],
  checksum = true,
} = {}) {
  const frames = values.length / spf.reduce((a, b) => a + b, 0),
    sums = spf.map(() => 0);
  let k = 0;
  for (let f = 0; f < frames; f++)
    for (let j = 0; j < spf.length; j++)
      for (let a = 0; a < spf[j]; a++)
        sums[j] = ((sums[j] + values[k++]) << 16) >> 16;
  const file = name + ".dat",
    lines = [
      `${name} ${spf.length} ${rate} ${frames}`,
      ...spf.map(
        (n, i) =>
          `${file} ${format}${n > 1 ? "x" + n : ""}${skew[i] ? ":" + skew[i] : ""}${offset ? "+" + offset : ""} ${gains[i] ?? "200(0)/mV"} 16 0 0${checksum ? " " + sums[i] + " 0 Synthetic channel " + i : ""}`,
      ),
    ];
  const encoded = pack(values, format),
    bytes = new Uint8Array(offset + encoded.length);
  bytes.fill(99, 0, offset);
  bytes.set(encoded, offset);
  return {
    header: text(lines.join("\n") + "\n# Synthetic fixture\n"),
    files: { [file]: bytes },
    values,
    frames: BigInt(frames),
    lines,
  };
}
export const annWord = (code, dt = 0) =>
  new Uint8Array([dt & 255, (code << 2) | ((dt >>> 8) & 3)]);
export const annSkip = (n) => {
  const v = Number(n),
    out = new Uint8Array(6);
  out.set(annWord(59));
  out.set([(v >>> 16) & 255, (v >>> 24) & 255, v & 255, (v >>> 8) & 255], 2);
  return out;
};
export const cat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let k = 0;
  for (const b of parts) {
    out.set(b, k);
    k += b.length;
  }
  return out;
};
export const aux = (s) => {
  const b = Uint8Array.from(s, (c) => c.charCodeAt(0)),
    p = new Uint8Array(b.length + (b.length % 2));
  p.set(b);
  return cat(annWord(63, b.length), p);
};

export function flacPrefix({ channels = 2, bits = 16, samples = 8n } = {}) {
  const b = new Uint8Array(42);
  b.set([102, 76, 97, 67, 128, 0, 0, 34]);
  const v = new DataView(b.buffer);
  v.setUint16(8, 16);
  v.setUint16(10, 4096);
  let n =
    (96000n << 44n) |
    (BigInt(channels - 1) << 41n) |
    (BigInt(bits - 1) << 36n) |
    samples;
  for (let i = 25; i >= 18; i--) {
    b[i] = Number(n & 255n);
    n >>= 8n;
  }
  return b;
}

export function aha({
  code = "N",
  time = 0,
  serial = 1,
  tail = [254, 42, 1, 0, 3, 4, 5, 6],
  unused = 0,
} = {}) {
  const b = new Uint8Array(16),
    v = new DataView(b.buffer);
  b[0] = unused;
  b[1] = code.charCodeAt(0);
  v.setUint16(2, time >>> 16, true);
  v.setUint16(4, time & 65535, true);
  v.setUint16(6, serial, true);
  b.set(tail, 8);
  return b;
}
