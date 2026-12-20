// src/integrations/cephasonics/types.ts
var CephasonicsCodecError = class extends Error {
  constructor(code) {
    super(`Cephasonics CHCAP ${code}`);
    this.code = code;
    this.name = "CephasonicsCodecError";
  }
  code;
};

// src/integrations/cephasonics/packed12.ts
function integer(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new CephasonicsCodecError("input");
  return n;
}
function shared(buffer) {
  return typeof SharedArrayBuffer !== "undefined" && buffer instanceof SharedArrayBuffer;
}
function decodeCephasonicsChcap12(data, input) {
  if (!(data instanceof Uint8Array) || shared(data.buffer) || !input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new CephasonicsCodecError("input");
  const o = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || !["beams", "samples", "output", "maxValues", "maxRetainedBytes"].includes(
      k
    ) || !("value" in d))
      throw new CephasonicsCodecError("input");
    o[k] = d.value;
  }
  const beams = integer(o.beams, 0, 2147483647), samples = integer(o.samples, 0, 2147483647), maxValues = integer(
    o.maxValues === void 0 ? 4194304 : o.maxValues,
    0,
    67108864
  ), maxRetainedBytes = integer(
    o.maxRetainedBytes === void 0 ? 67108864 : o.maxRetainedBytes,
    0,
    268435456
  );
  const count = BigInt(beams) * 64n * BigInt(samples), bytes = count * 3n / 2n;
  if (count > BigInt(maxValues)) throw new CephasonicsCodecError("capacity");
  if (BigInt(data.byteLength) !== bytes) throw new CephasonicsCodecError("format");
  const supplied = o.output;
  if (supplied !== void 0 && (!(supplied instanceof Int16Array) || shared(supplied.buffer) || BigInt(supplied.length) !== count))
    throw new CephasonicsCodecError("input");
  const outputBytes = supplied instanceof Int16Array ? BigInt(supplied.buffer.byteLength) : count * 2n;
  if (bytes + outputBytes > BigInt(maxRetainedBytes)) throw new CephasonicsCodecError("capacity");
  const raw = new Uint8Array(data), out = supplied instanceof Int16Array ? supplied : new Int16Array(Number(count));
  if (count) {
    const offsets = new Int32Array(16);
    for (let g = 0; g < 16; g++)
      offsets[g] = (g < 4 ? g : g < 8 ? g + 4 : g < 12 ? g - 4 : g) * 4 * samples;
    let source = 0;
    for (let beam = 0; beam < beams; beam++) {
      const base = beam * 64 * samples;
      for (let sample = 0; sample < samples; sample++) {
        for (let group = 0; group < 16; group++, source += 6) {
          const at = base + offsets[group] + sample;
          out[at] = (raw[source] | (raw[source + 1] & 15) << 8) << 20 >> 20;
          out[at + samples] = (raw[source + 1] >> 4 | raw[source + 2] << 4) << 20 >> 20;
          out[at + 2 * samples] = (raw[source + 3] | (raw[source + 4] & 15) << 8) << 20 >> 20;
          out[at + 3 * samples] = (raw[source + 4] >> 4 | raw[source + 5] << 4) << 20 >> 20;
        }
      }
    }
  }
  return Object.freeze({
    format: "supra-cephasonics-chcap64-packed12",
    beams,
    channels: 64,
    samplesPerChannel: samples,
    shape: Object.freeze([beams, 64, samples]),
    order: "beam-channel-sample",
    unit: "native-adc-counts",
    samples: out,
    raw,
    retainedBytes: raw.byteLength + out.buffer.byteLength,
    reusedOutput: supplied !== void 0
  });
}
export {
  CephasonicsCodecError,
  decodeCephasonicsChcap12
};
