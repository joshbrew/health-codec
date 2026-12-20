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

// src/integrations/cognixion-one/decoder.ts
var eegKeys = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
function decodeCognixion(input, settings = {}) {
  if (!input.byteLength || input.byteLength % 26 || input.byteLength > 26 * 7) throw new RangeError("Cognixion expects one to seven 26-byte records");
  const v = view(input), samples = arrays(eegKeys(8), input.byteLength / 26), counters = new Uint8Array(input.byteLength / 26), status = counters.slice();
  for (let s = 0; s < counters.length; s++) {
    counters[s] = v.getUint8(s * 26);
    status[s] = v.getUint8(s * 26 + 25);
    for (let c = 0; c < 8; c++) samples[`eeg${c + 1}`][s] = (settings.cognixionSigned ? int24 : uint24)(v, s * 26 + 1 + c * 3);
  }
  return [{ ...packet(input, "cognixion-one", samples, { counters, status, representation: settings.cognixionSigned ? "signed-24-be-explicit" : "unsigned-24-be-unscaled" }), counter: counters[0], nominalSampleRateHz: 250 }];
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

// src/integrations/cognixion-one/profile.ts
var profile = { id: "cognixion-one", ble: { streams: { data: { service: "82046698-6313-4bb1-9645-6ba28bf86df5", characteristic: "8204669a-6313-4bb1-9645-6ba28bf86df5", delivery: "packet" } }, write: { service: "82e12914-9afa-4648-bd1b-8e2b3dc6daaf", characteristic: "82e12915-9afa-4648-bd1b-8e2b3dc6daaf" } }, reads: { controlResponse: { service: "82e12914-9afa-4648-bd1b-8e2b3dc6daaf", characteristic: "82e12916-9afa-4648-bd1b-8e2b3dc6daaf" } }, serial: { baudRate: 115200, framing: "cyton" }, createDecoder: (stream, s) => stateless((p) => stream === "serial" ? decodeCyton(p) : decodeCognixion(p, s)) };
export {
  profile
};
