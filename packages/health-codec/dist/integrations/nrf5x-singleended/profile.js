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

// src/integrations/bme280/decoder.ts
function decodeEnvironment(input, settings = {}) {
  if (![50, 74].includes(input.byteLength)) throw new RangeError("Custom BMP280/BME280 packet must be 50 or 74 bytes");
  const humidity = input.byteLength === 74, v = view(input), fields = humidity ? ["temperature", "pressure", "humidity"] : ["temperature", "pressure"];
  const raw = arrays(fields.flatMap((k) => [`${k}Integer`, `${k}Fraction`]), 3);
  for (let s = 0; s < 3; s++) for (let f = 0; f < fields.length; f++) {
    raw[`${fields[f]}Integer`][s] = v.getInt32(2 + (s * fields.length + f) * 8, true);
    raw[`${fields[f]}Fraction`][s] = v.getInt32(6 + (s * fields.length + f) * 8, true);
  }
  const result = packet(input, humidity ? "bme280-firmware" : "bmp280-firmware", raw, { header: bytes(input).slice(0, 2), conversion: "integer-fraction-pairs" });
  if (settings.environmentDecimals) {
    const spec = settings.environmentDecimals;
    if (!Number.isFinite(spec.pressureIntegerFactor)) throw new RangeError("pressureIntegerFactor must be finite");
    for (const key of fields) {
      const digits = spec[key];
      if (!Number.isInteger(digits) || digits < 0 || digits > 9) throw new RangeError("Decimal widths must be 0..9");
      const values = new Float64Array(3);
      for (let s = 0; s < 3; s++) values[s] = raw[`${key}Integer`][s] * (key === "pressure" ? spec.pressureIntegerFactor : 1) + raw[`${key}Fraction`][s] / 10 ** digits;
      result.samples[key] = values;
      result.units[key] = key === "temperature" ? "degC" : key === "pressure" ? "hPa" : "%";
    }
    result.metadata.conversion = { ...spec };
  }
  return [result];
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

// src/integrations/mpu6050/decoder.ts
var axes = ["ax", "ay", "az", "gx", "gy", "gz"];
function decodeMpu6050(input) {
  const v = exact(input, 243), samples = arrays(axes, 20);
  for (let s = 0; s < 20; s++) for (let a = 0; a < 6; a++) samples[axes[a]][s] = v.getInt16(1 + s * 12 + a * 2);
  return [{ ...packet(input, "mpu6050", samples, { temperatureRaw: v.getInt16(241), rangeRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: 100 }];
}

// src/integrations/nrf5x/decoder.ts
function decodeNrf5x(input, settings = {}) {
  if (input.byteLength < 2) throw new RangeError("nRF packet missing routing header");
  const data = bytes(input), id = data[0], payload = data.subarray(2);
  const decoded = id === 2 || id === 3 ? decodeAds131m08(payload, settings) : id === 4 ? decodeMpu6050(payload) : id === 5 ? decodeMax3010x(payload, settings) : id === 6 ? decodeEnvironment(payload, settings) : [{ ...packet(input, "nrf5x-unknown"), kind: "unknown" }];
  for (const p of decoded) {
    p.metadata.route = id;
    p.metadata.routeCounter = data[1];
    if (id === 3 && p.samples) {
      p.samples = Object.fromEntries(Object.entries(p.samples).map(([k, value]) => [/^eeg\d+$/.test(k) ? `eeg${Number(k.slice(3)) + 8}` : k, value]));
      p.units = Object.fromEntries(Object.keys(p.samples).map((k) => [k, "count"]));
      p.stream = "ads131m08-bank2";
    }
  }
  return decoded;
}

// src/integrations/nrf5x/profile-factory.ts
var nrfUuid = (n) => `000${n}cafe-b0ba-8bad-f00d-deadbeef0000`;
var nrfBle = { streams: Object.fromEntries([["eeg", 2], ["ppg", 3], ["imu", 4], ["eeg2", 5], ["environment", 6]].map(([key, n]) => [key, { service: nrfUuid(0), characteristic: nrfUuid(Number(n)), delivery: "packet" }])), write: { service: nrfUuid(0), characteristic: nrfUuid(1) } };
function nrf(id, singleEnded = false) {
  return { id, ble: nrfBle, serial: { baudRate: 115200, framing: "nrf5x" }, createDecoder(stream, settings = {}) {
    const s = { ...settings, singleEnded };
    if (stream === "serial") return stateless((p) => decodeNrf5x(p, s));
    if (stream === "eeg" || stream === "eeg2") return stateless((p) => {
      if (stream === "eeg") return decodeAds131m08(p, s);
      return decodeNrf5x(new Uint8Array([3, 0, ...bytes(p)]), s);
    });
    if (stream === "ppg") return stateless((p) => decodeMax3010x(p, s));
    if (stream === "imu") return stateless(decodeMpu6050);
    if (stream === "environment") return stateless((p) => decodeEnvironment(p, s));
    throw new TypeError("Unknown nRF stream");
  } };
}

// src/integrations/nrf5x-singleended/profile.ts
var profile = nrf("nrf5x-singleended", true);
export {
  profile
};
