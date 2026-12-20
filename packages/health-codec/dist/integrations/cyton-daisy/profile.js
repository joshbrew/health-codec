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

// src/integrations/cyton/decoder.ts
function decodeCyton(input, daisy = false) {
  const v = exact(input, 33), footer = v.getUint8(32), counter = v.getUint8(1);
  if (v.getUint8(0) !== 160 || (footer & 240) !== 192) throw new RangeError("Invalid Cyton framing");
  const bank = daisy && counter % 2 === 0 ? 8 : 0;
  const samples = arrays(Array.from({ length: 8 }, (_, c) => `eeg${bank + c + 1}`), 1);
  for (let c = 0; c < 8; c++) samples[`eeg${bank + c + 1}`][0] = int24(v, 2 + c * 3);
  const result = packet(input, bank ? "cyton-daisy-bank" : "cyton-board-bank", samples, { packetType: footer & 15, aux: bytes(input).slice(26, 32), bank: bank / 8, firmwareAveraged: daisy, counterZeroMayBeStartupInvalid: daisy && counter === 0 });
  result.counter = counter;
  result.nominalSampleRateHz = daisy ? 125 : 250;
  if ((footer & 15) === 0) {
    for (let a = 0; a < 3; a++) {
      const key = ["ax", "ay", "az"][a];
      result.samples[key] = Float64Array.of(v.getInt16(26 + a * 2));
      result.units[key] = "count";
    }
  } else if ([3, 4, 5, 6].includes(footer & 15)) {
    result.deviceTime = { value: v.getUint32(28), unit: "ms" };
    result.metadata.auxPrefix = bytes(input).slice(26, 28);
  }
  return [result];
}

// src/local/devices/profile-helpers.ts
var text = (s) => new TextEncoder().encode(s);

// src/integrations/cyton-daisy/profile.ts
var profile = { id: "cyton-daisy", serial: { baudRate: 115200, framing: "cyton" }, commands: { start: text("b"), stop: text("s") }, createDecoder: () => stateless((p) => decodeCyton(p, true)) };
export {
  profile
};
