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
function stateless(decode) {
  return { decode, reset() {
  } };
}

// src/integrations/muse/decoder.ts
function decodeMuse(input, stream) {
  const v = view(input);
  if (stream === "control") {
    if (v.byteLength < 1 || v.getUint8(0) > v.byteLength - 1) throw new RangeError("Invalid Muse control fragment length");
    return [{ ...packet(input, "muse-control"), kind: "log", text: new TextDecoder("utf-8", { fatal: true }).decode(bytes(input).subarray(1, 1 + v.getUint8(0))), metadata: { fragment: true, padding: bytes(input).slice(1 + v.getUint8(0)) } }];
  }
  exact(input, stream === "telemetry" ? 10 : 20);
  const samples = {}, units = {};
  if (stream.startsWith("eeg")) {
    const key = ["TP9", "AF7", "AF8", "TP10", "AUX"][Number(stream.slice(3))];
    if (!key) throw new TypeError("Invalid Muse electrode");
    samples[key] = new Float64Array(12);
    units[key] = "count-offset2048";
    for (let i = 0; i < 6; i++) {
      const at = 2 + i * 3, n = uint24(v, at);
      samples[key][i * 2] = (n >> 12) - 2048;
      samples[key][i * 2 + 1] = (n & 4095) - 2048;
    }
  } else if (stream.startsWith("ppg")) {
    const key = ["ambient", "infrared", "red"][Number(stream.slice(3))];
    if (!key) throw new TypeError("Invalid Muse PPG channel");
    samples[key] = Float64Array.from({ length: 6 }, (_, i) => uint24(v, 2 + i * 3));
    units[key] = "count";
  } else if (stream === "accelerometer" || stream === "gyroscope") {
    for (let a = 0; a < 3; a++) {
      const key = ["x", "y", "z"][a];
      samples[key] = Float64Array.from({ length: 3 }, (_, s) => v.getInt16(2 + s * 6 + a * 2));
      units[key] = "count";
    }
  } else if (stream === "telemetry") {
    return [{ ...packet(input, "muse-telemetry"), counter: v.getUint16(0), metadata: { batteryRaw: v.getUint16(2), batteryPercent: v.getUint16(2) / 512, fuelGaugeRaw: v.getUint16(4), fuelGaugeMillivolts: v.getUint16(4) * 2.2, unknownWord: v.getUint16(6), temperatureRaw: v.getUint16(8) } }];
  } else throw new TypeError("Unsupported Muse stream");
  return [{ ...packet(input, `muse-${stream}`, samples, { calibration: stream.startsWith("eeg") ? { microvoltsPerCount: 0.48828125 } : stream === "accelerometer" ? { gPerCount: 610352e-10 } : stream === "gyroscope" ? { degreesPerSecondPerCount: 74768e-7 } : void 0 }), units, counter: v.getUint16(0), nominalSampleRateHz: stream.startsWith("eeg") ? 256 : stream.startsWith("ppg") ? 64 : 52 }];
}
function encodeMuseCommand(command) {
  if (!/^[\x20-\x7e]{1,18}$/.test(command)) throw new TypeError("Muse command must be 1..18 printable ASCII characters");
  const result = new TextEncoder().encode(` ${command}
`);
  result[0] = result.length - 1;
  return result;
}
function createMuseControlDecoder() {
  let text = "", depth = 0, quoted = false, escaped = false;
  const reset = () => {
    text = "";
    depth = 0;
    quoted = escaped = false;
  };
  return { reset, decode(input) {
    const result = decodeMuse(input, "control")[0], messages = [];
    for (const character of result.text) {
      if (!text && character !== "{") continue;
      text += character;
      if (text.length > 4096) {
        reset();
        throw new RangeError("Muse control message exceeds 4096 characters");
      }
      if (quoted) {
        if (escaped) escaped = false;
        else if (character === "\\") escaped = true;
        else if (character === '"') quoted = false;
      } else if (character === '"') quoted = true;
      else if (character === "{" || character === "[") {
        if (++depth > 32) {
          reset();
          throw new RangeError("Muse control nesting exceeds limit");
        }
      } else if (character === "}" || character === "]") {
        if (--depth === 0) {
          const complete = text;
          reset();
          try {
            messages.push(JSON.parse(complete));
          } catch {
            messages.push({ malformedJson: complete });
          }
        }
      }
    }
    result.metadata.messages = messages;
    result.metadata.bufferedCharacters = text.length;
    return [result];
  } };
}

// src/integrations/muse/profile-factory.ts
var museUuid = (n) => `273e${n.toString(16).padStart(4, "0")}-4c4d-454d-96be-f03bac821358`;
var museService = "0000fe8d-0000-1000-8000-00805f9b34fb";

// src/integrations/muse/profile.ts
var profile = { id: "muse", ble: { namePrefix: "Muse", streams: Object.fromEntries([
  ...Array.from({ length: 5 }, (_, i) => [`eeg${i}`, i + 3]),
  ...Array.from({ length: 3 }, (_, i) => [`ppg${i}`, i + 15]),
  ["gyroscope", 9],
  ["accelerometer", 10],
  ["telemetry", 11],
  ["control", 1]
].map(([key, n]) => [key, { service: museService, characteristic: museUuid(n), delivery: "packet" }])), write: { service: museService, characteristic: museUuid(1) } }, commands: { start: encodeMuseCommand("d"), stop: encodeMuseCommand("h") }, createDecoder: (stream) => stream === "control" ? createMuseControlDecoder() : stateless((p) => decodeMuse(p, stream)) };
export {
  profile
};
