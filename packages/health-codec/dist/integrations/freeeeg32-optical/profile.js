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

// src/integrations/freeeeg/decoder.ts
var eegKeys = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
var axes = ["ax", "ay", "az", "gx", "gy", "gz"];
function decodeFreeEeg(input, channels) {
  const v = exact(input, 1 + channels * 3 + 12), samples = arrays([...eegKeys(channels), ...axes], 1);
  for (let c = 0; c < channels; c++) samples[`eeg${c + 1}`][0] = int24(v, 1 + c * 3);
  for (let a = 0; a < axes.length; a++) samples[axes[a]][0] = v.getInt16(1 + channels * 3 + a * 2);
  return [{ ...packet(input, `freeeeg${channels}`, samples, { imu: "native-counts", calibrationRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: channels === 32 ? 512 : 250 }];
}

// src/local/devices/profile-helpers.ts
var nus = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
var nusWrite = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
var nusRead = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
var nusBle = (delivery, namePrefix) => ({ namePrefix, streams: { data: { service: nus, characteristic: nusRead, delivery } }, write: { service: nus, characteristic: nusWrite, chunkBytes: 20 } });

// src/integrations/freeeeg/profile-factory.ts
function free(channels, optical = false) {
  return { id: `freeeeg${channels}${optical ? "-optical" : ""}`, ble: channels === 16 ? nusBle("freeeeg16") : void 0, serial: { baudRate: optical ? 1e6 : channels === 16 ? 115200 : 921600, framing: `freeeeg${channels}` }, createDecoder(stream) {
    if (!["data", "serial"].includes(stream)) throw new TypeError("Unknown FreeEEG stream");
    return stateless((p) => decodeFreeEeg(p, channels));
  } };
}

// src/integrations/freeeeg32-optical/profile.ts
var profile = free(32, true);
export {
  profile
};
