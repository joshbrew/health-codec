// src/local/devices/types.ts
function bytes(input) {
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function view(input) {
  return new DataView(input.buffer, input.byteOffset, input.byteLength);
}
function int24(v, at) {
  const n = v.getUint8(at) * 65536 + v.getUint16(at + 1);
  return n >= 8388608 ? n - 16777216 : n;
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

// src/integrations/ads131m08/decoder.ts
var eegKeys = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
function decodeAds131m08(input, settings = {}) {
  if (input.byteLength < 225 || input.byteLength > 256) throw new RangeError("ADS131M08 expects nine 25-byte samples and at most 31 status bytes");
  const v = view(input), keys = eegKeys(8), samples = arrays(keys, 9), counters = new Uint8Array(9);
  for (let s = 0; s < 9; s++) {
    for (let c = 0; c < 8; c++) samples[keys[c]][s] = int24(v, s * 25 + c * 3) + (settings.singleEnded ? 8388608 : 0);
    counters[s] = v.getUint8(s * 25 + 24);
  }
  return [{ ...packet(input, "ads131m08", samples, { counters, status: bytes(input).slice(225), representation: settings.singleEnded ? "legacy-offset-binary" : "signed-24-be" }), counter: counters[0], nominalSampleRateHz: 250 }];
}

// src/integrations/ads131m08/profile.ts
var profile = { id: "ads131m08", createDecoder: (_, s) => stateless((p) => decodeAds131m08(p, s)) };
export {
  profile
};
