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

// src/integrations/mpu6050/decoder.ts
var axes = ["ax", "ay", "az", "gx", "gy", "gz"];
function decodeMpu6050(input) {
  const v = exact(input, 243), samples = arrays(axes, 20);
  for (let s = 0; s < 20; s++) for (let a = 0; a < 6; a++) samples[axes[a]][s] = v.getInt16(1 + s * 12 + a * 2);
  return [{ ...packet(input, "mpu6050", samples, { temperatureRaw: v.getInt16(241), rangeRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: 100 }];
}

// src/integrations/mpu6050/profile.ts
var profile = { id: "mpu6050", createDecoder: () => stateless(decodeMpu6050) };
export {
  profile
};
