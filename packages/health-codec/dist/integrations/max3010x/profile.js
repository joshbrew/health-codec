// src/local/devices/types.ts
function bytes(input) {
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function view(input) {
  return new DataView(input.buffer, input.byteOffset, input.byteLength);
}
function exact(input, size) {
  if (input.byteLength !== size) throw new RangeError(`Expected ${size} bytes, received ${input.byteLength}`);
  return view(input);
}
function uint24(v, at) {
  return v.getUint8(at) * 65536 + v.getUint16(at + 1);
}
function packet(input, stream, samples, metadata = {}) {
  return { kind: samples ? "samples" : "status", stream, samples, units: samples ? Object.fromEntries(Object.keys(samples).map((k) => [k, "count"])) : void 0, metadata, raw: bytes(input).slice() };
}
function arrays(keys, length) {
  const data = new Float64Array(keys.length * length);
  return Object.fromEntries(keys.map((k, i) => [k, data.subarray(i * length, (i + 1) * length)]));
}
function stateless(decode) {
  return { decode, reset() {
  } };
}

// src/integrations/max3010x/decoder.ts
function decodeMax3010x(input, settings = {}) {
  const v = exact(input, 195), samples = arrays(["red", "infrared"], 32), bits = settings.adcBits ?? 24;
  if (![18, 19, 24].includes(bits)) throw new RangeError("adcBits must be 18, 19 or 24");
  const mask = 2 ** bits - 1, legacy = settings.max3010xLayout === "legacy-alternating-pairs";
  if (settings.max3010xLayout && !["red-ir", "legacy-alternating-pairs"].includes(settings.max3010xLayout)) throw new TypeError("Unknown MAX3010x layout");
  for (let i = 0; i < 32; i++) {
    const a = uint24(v, 1 + i * 6) & mask, b = uint24(v, 4 + i * 6) & mask;
    if (legacy) {
      const key = i % 2 ? "red" : "infrared", at = i % 2 ? i - 1 : i;
      samples[key][at] = a;
      samples[key][at + 1] = b;
    } else {
      samples.red[i] = a;
      samples.infrared[i] = b;
    }
  }
  return [{ ...packet(input, "max3010x", samples, { adcBits: bits, layout: legacy ? "legacy-alternating-pairs" : "red-ir", dieTemperatureC: v.getUint8(194) <= 15 ? v.getInt8(193) + v.getUint8(194) / 16 : null, temperatureIntegerRaw: v.getInt8(193), temperatureFractionRaw: v.getUint8(194) }), counter: v.getUint8(0), nominalSampleRateHz: 96 }];
}

// src/integrations/max3010x/profile.ts
var profile = { id: "max3010x", createDecoder: (_, s) => stateless((p) => decodeMax3010x(p, s)) };
export {
  profile
};
