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

// src/integrations/freeeeg/decoder.ts
var eegKeys2 = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
var axes = ["ax", "ay", "az", "gx", "gy", "gz"];
function decodeFreeEeg(input, channels) {
  const v = exact(input, 1 + channels * 3 + 12), samples = arrays([...eegKeys2(channels), ...axes], 1);
  for (let c = 0; c < channels; c++) samples[`eeg${c + 1}`][0] = int24(v, 1 + c * 3);
  for (let a = 0; a < axes.length; a++) samples[axes[a]][0] = v.getInt16(1 + channels * 3 + a * 2);
  return [{ ...packet(input, `freeeeg${channels}`, samples, { imu: "native-counts", calibrationRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: channels === 32 ? 512 : 250 }];
}

// src/integrations/cognixion-one/decoder.ts
var eegKeys3 = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
function decodeCognixion(input, settings = {}) {
  if (!input.byteLength || input.byteLength % 26 || input.byteLength > 26 * 7) throw new RangeError("Cognixion expects one to seven 26-byte records");
  const v = view(input), samples = arrays(eegKeys3(8), input.byteLength / 26), counters = new Uint8Array(input.byteLength / 26), status = counters.slice();
  for (let s = 0; s < counters.length; s++) {
    counters[s] = v.getUint8(s * 26);
    status[s] = v.getUint8(s * 26 + 25);
    for (let c = 0; c < 8; c++) samples[`eeg${c + 1}`][s] = (settings.cognixionSigned ? int24 : uint24)(v, s * 26 + 1 + c * 3);
  }
  return [{ ...packet(input, "cognixion-one", samples, { counters, status, representation: settings.cognixionSigned ? "signed-24-be-explicit" : "unsigned-24-be-unscaled" }), counter: counters[0], nominalSampleRateHz: 250 }];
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
var axes2 = ["ax", "ay", "az", "gx", "gy", "gz"];
function decodeMpu6050(input) {
  const v = exact(input, 243), samples = arrays(axes2, 20);
  for (let s = 0; s < 20; s++) for (let a = 0; a < 6; a++) samples[axes2[a]][s] = v.getInt16(1 + s * 12 + a * 2);
  return [{ ...packet(input, "mpu6050", samples, { temperatureRaw: v.getInt16(241), rangeRequired: true }), counter: v.getUint8(0), nominalSampleRateHz: 100 }];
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

// src/integrations/blueberry/decoder.ts
function decodeBlueberry(input, stream = "blueberry") {
  const v = exact(input, 14), red = v.getInt32(2), ir = v.getInt32(6), ir2 = v.getInt32(10), denominator = (ir + ir2) / 2;
  const result = packet(input, stream, { red: Float64Array.of(red), infrared: Float64Array.of(ir), infrared2: Float64Array.of(ir2) }, { prefix: bytes(input).slice(0, 2), ratio: denominator === 0 ? null : red / denominator, ratioValid: denominator !== 0 });
  return [{ ...result, nominalSampleRateHz: 40 }];
}

// src/local/devices/text.ts
var eegKeys4 = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
var numeric = (value) => value.trim() !== "" && Number.isFinite(Number(value));
function decodeText(input, kind) {
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes(input)).replace(/\r?\n$/, ""), parts = text.split(kind === "arduino-ads" ? /[|,\t]/ : "|");
  const log = () => [{ ...packet(input, kind), kind: "log", text }];
  if (kind === "espruino") return log();
  const count = parts.length, valid = parts.every(numeric);
  if (!valid || (kind === "hegduino" ? ![3, 4, 5, 6].includes(count) : kind === "statechanger" ? count !== 10 : count !== 8)) return log();
  const values = parts.map(Number), short = kind === "hegduino" && count === 3;
  const keys = kind === "arduino-ads" ? eegKeys4(8) : kind === "statechanger" ? ["left.red", "left.infrared", "left.heg", "center.red", "center.infrared", "center.heg", "right.red", "right.infrared", "right.heg"] : ["red", "infrared", "heg", "ambient", "temperature"].slice(0, short ? 3 : count - 1);
  const timed = kind !== "arduino-ads" && !short;
  const result = packet(input, kind, Object.fromEntries(keys.map((k, i) => [k, Float64Array.of(values[i + (timed ? 1 : 0)])])), { format: short ? "short-3-fields" : "full" });
  if (timed) result.deviceTime = { value: values[0], unit: "firmware-native" };
  return [result];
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
function createDaisyPairer() {
  let board;
  return {
    reset() {
      board = void 0;
    },
    push(p) {
      if (!p.samples || p.counter === void 0) throw new TypeError("Expected a Cyton bank packet");
      if (p.counter % 2) {
        board = p;
        return;
      }
      const first = board;
      board = void 0;
      if (!first || (first.counter + 1) % 256 !== p.counter) return;
      return {
        ...packet(new Uint8Array([...first.raw, ...p.raw]), "cyton-daisy-pair", Object.fromEntries([...Object.entries(first.samples), ...Object.entries(p.samples)].filter(([k]) => k.startsWith("eeg")))),
        counter: p.counter,
        nominalSampleRateHz: 125,
        metadata: { bankCounters: [first.counter, p.counter], bankDeviceTimes: [first.deviceTime, p.deviceTime], timing: "adjacent-firmware-averaged-banks", auxiliaryPackets: [first.metadata, p.metadata] }
      };
    }
  };
}

// src/integrations/ganglion/decoder.ts
function unpack(v, width) {
  const values = [];
  for (let i = 0; i < 8; i++) {
    let n = 0;
    for (let bit = 0; bit < width; bit++) {
      const at = i * width + bit;
      n = n * 2 + (v.getUint8(1 + (at >> 3)) >> 7 - at % 8 & 1);
    }
    values.push(n & 1 ? n - 2 ** width : n);
  }
  return values;
}
function createGanglionDecoder(settings) {
  const mode = settings.ganglionMode;
  if (mode !== "legacy-delta" && mode !== "msb-absolute") throw new TypeError("ganglionMode is required; never auto-detect incompatible firmware");
  let reference, last, lastWidth;
  const reset = () => {
    reference = void 0;
    last = lastWidth = void 0;
  };
  return { reset, decode(input) {
    if (input.byteLength < 1 || input.byteLength > 20) {
      reset();
      throw new RangeError("Ganglion packet must be 1..20 bytes");
    }
    const v = view(input), id = v.getUint8(0);
    if (id >= 201) {
      reset();
      const p = packet(input, id <= 205 ? "ganglion-impedance" : "ganglion-log");
      p.text = new TextDecoder().decode(bytes(input).subarray(1)).replace(/\0+$/, "");
      if (id <= 205) {
        p.metadata.channel = id === 205 ? "reference" : id - 200;
        const match = /^\s*(\d+)Z?\s*$/.exec(p.text);
        p.metadata.ohms = match ? Number(match[1]) : null;
      } else {
        p.kind = id === 206 || id === 207 ? "log" : "unknown";
        p.metadata.messageComplete = id === 207;
      }
      return [p];
    }
    exact(input, 20);
    const samples = arrays(["eeg1", "eeg2", "eeg3", "eeg4"], mode === "legacy-delta" && id === 0 ? 1 : 2);
    if (mode === "legacy-delta" && id === 0) {
      reference = Array.from({ length: 4 }, (_, c) => int24(v, 1 + c * 3));
      for (let c = 0; c < 4; c++) samples[`eeg${c + 1}`][0] = reference[c];
      last = 0;
      lastWidth = void 0;
      return [{ ...packet(input, "ganglion-eeg", samples, { mode, reference: true }), counter: id, nominalSampleRateHz: 200 }];
    }
    const width = mode === "legacy-delta" ? id <= 100 ? 18 : 19 : id < 100 ? 18 : 19;
    if (mode === "msb-absolute" && id === 200) throw new RangeError("ID 200 is not an absolute-MSB packet");
    const index = width === 19 ? id - 100 : id;
    const contiguous = last === void 0 || (mode === "legacy-delta" ? index === last + 1 : index === (last + 1) % 100);
    const gap = !contiguous || lastWidth !== void 0 && lastWidth !== width;
    const values = unpack(v, width);
    if (mode === "legacy-delta" && (!reference || gap)) {
      reset();
      const p = packet(input, "ganglion-resync-required");
      p.metadata.reason = "Missing reference, changed compression or lost packet; waiting for ID 0";
      p.metadata.packetId = id;
      return [p];
    }
    for (let s = 0; s < 2; s++) for (let c = 0; c < 4; c++) {
      const n = values[s * 4 + c];
      samples[`eeg${c + 1}`][s] = mode === "legacy-delta" ? reference[c] -= n : (n & ~1) * 2 ** (24 - width);
    }
    last = index;
    lastWidth = width;
    const result = packet(input, "ganglion-eeg", samples, { mode, width, gap, precision: mode === "msb-absolute" ? `quantized-to-${2 ** (25 - width)}-adc-counts` : "firmware-delta-counts" });
    result.counter = id;
    result.nominalSampleRateHz = 200;
    if (width === 18 && [1, 2, 3].includes(index % 10)) result.metadata.auxiliary = { kind: settings.ganglionAux ?? "user", axis: ["x", "y", "z"][index % 10 - 1], value: v.getInt8(19), unit: "count", updatedAtPacket: id };
    return [result];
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

// src/integrations/peanut/fields.ts
var peanutFields = Object.freeze({
  2: { key: "poorSignal", bytes: 1 },
  144: { key: "hegRaw", bytes: 4 },
  145: { key: "filteredHegRaw", bytes: 4 },
  147: { key: "rawData4", bytes: 16 },
  148: { key: "rawData6", bytes: 24 },
  160: { key: "sampleNumber", bytes: 4 },
  176: { key: "debug0", bytes: 4 },
  177: { key: "debug1", bytes: 4 },
  178: { key: "debug2", bytes: 4 },
  179: { key: "debug3", bytes: 4 },
  180: { key: "debug4", bytes: 24 },
  181: { key: "debug5", bytes: 24 },
  182: { key: "rawData27", bytes: 105 }
});

// src/integrations/peanut/decoder.ts
function decodePeanut(input) {
  if (input.byteLength > 4096) throw new RangeError("Peanut payload exceeds limit");
  const data = bytes(input), v = view(input), fields = [];
  let at = 0;
  while (at < data.length) {
    const code = data[at++], field = peanutFields[code];
    if (!field) return [{ ...packet(input, "peanut-unrecognized"), kind: "unknown", metadata: { fields, unparsedOffset: at - 1, reason: "Unknown code has no declared length; do not scan its payload for plausible codes" } }];
    if (at + field.bytes > data.length) throw new RangeError(`Truncated Peanut ${field.key}`);
    const values = [];
    if (field.bytes === 1) values.push(data[at]);
    else {
      let start = 0;
      if (code === 182) {
        values.push(data[at]);
        start = 1;
      }
      for (let i = start; i < field.bytes; i += 4) values.push(v.getInt32(at + i, true));
    }
    fields.push({ code, key: field.key, values });
    at += field.bytes;
  }
  const result = packet(input, "peanut", void 0, { fields });
  result.kind = "samples";
  result.samples = {};
  result.units = {};
  for (const f of fields) {
    if (fields.filter((other) => other.key === f.key).length !== 1) continue;
    for (let i = 0; i < f.values.length; i++) {
      const key = f.values.length === 1 ? f.key : `${f.key}.${i}`;
      result.samples[key] = Float64Array.of(f.values[i]);
      result.units[key] = "count";
    }
  }
  return [result];
}

// src/local/devices/framing.ts
function createBinaryFramer(spec) {
  if (!Number.isInteger(spec.maxFrameBytes) || spec.maxFrameBytes < 1 || spec.maxFrameBytes > 65536 || !spec.header.length || spec.header.length > 8) throw new RangeError("Invalid framing limits");
  const buffer = new Uint8Array(spec.maxFrameBytes);
  let used = 0, discarded = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    get discardedBytes() {
      return discarded;
    },
    reset() {
      used = discarded = 0;
    },
    push(chunk, emit, onDiscard) {
      if (chunk.byteLength > 65536) throw new RangeError("Input chunk exceeds 64 KiB");
      const skipped = onDiscard ? new Uint8Array(Math.min(4096, chunk.length + used)) : void 0;
      let skippedCount = 0;
      const flush = () => {
        if (skipped && skippedCount) {
          onDiscard(skipped.slice(0, skippedCount));
          skippedCount = 0;
        }
      };
      const advance = () => {
        if (skipped) {
          skipped[skippedCount++] = buffer[0];
          if (skippedCount === skipped.length) flush();
        }
        buffer.copyWithin(0, 1, used);
        used--;
        discarded++;
      };
      for (const byte of chunk) {
        if (used === buffer.length) throw new RangeError("Framing buffer full");
        buffer[used++] = byte;
        while (used) {
          let match = true;
          for (let i = 0; i < Math.min(used, spec.header.length); i++) if (buffer[i] !== spec.header[i]) {
            match = false;
            break;
          }
          if (!match) {
            advance();
            continue;
          }
          if (used < spec.header.length) break;
          const length = spec.frameLength(buffer.subarray(0, used));
          if (length === void 0) {
            if (used === buffer.length) throw new RangeError("Cannot determine packet length within framing limit");
            break;
          }
          if (!Number.isInteger(length) || length < spec.header.length || length > buffer.length) {
            advance();
            continue;
          }
          if (used < length) break;
          const frame = buffer.subarray(0, length);
          if (spec.valid && !spec.valid(frame)) {
            advance();
            continue;
          }
          const output = (spec.payload ? spec.payload(frame) : frame).slice();
          used = 0;
          flush();
          emit(output);
          break;
        }
      }
      flush();
    },
    finish() {
      if (used) throw new RangeError(`Truncated binary frame: ${used} bytes remain`);
    }
  };
}
function createLineFramer(maxBytes = 4096) {
  if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 65536) throw new RangeError("Invalid line limit");
  const buffer = new Uint8Array(maxBytes);
  let used = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      used = 0;
    },
    push(chunk, emit) {
      if (chunk.byteLength > 65536) throw new RangeError("Input chunk exceeds 64 KiB");
      for (const byte of chunk) {
        if (byte === 10) {
          const length = used && buffer[used - 1] === 13 ? used - 1 : used;
          const line = buffer.slice(0, length);
          used = 0;
          emit(line);
        } else {
          if (used === maxBytes) {
            used = 0;
            throw new RangeError("Device line exceeds limit");
          }
          buffer[used++] = byte;
        }
      }
    },
    finish(emit) {
      if (used) {
        const line = buffer.slice(0, used);
        used = 0;
        emit(line);
      }
    }
  };
}
var cytonFraming = { header: [160], maxFrameBytes: 33, frameLength: () => 33, valid: (p) => (p[32] & 240) === 192 };
function freeEegFraming(channels) {
  const length = 1 + channels * 3 + 12;
  return { header: [192, 160], maxFrameBytes: length + 2, frameLength: () => length + 2, payload: (p) => p.subarray(2) };
}
function nrfFraming(environment = "bmp280") {
  const sizes = { 2: 225, 3: 225, 4: 243, 5: 195, 6: environment === "bme280" ? 74 : 50 };
  return { header: [240, 240], maxFrameBytes: 260, frameLength: (p) => p.length < 4 ? void 0 : sizes[p[2]] ? sizes[p[2]] + 4 : -1, payload: (p) => p.subarray(2) };
}

// src/local/devices/index.ts
export * from "./profiles.js";
export * from "./stream.js";
export * from "./client.js";

// ../dynamic-signal-filter/dist/processing/block.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}
function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function positive(value, name) {
  if (finite(value, name) <= 0) throw new RangeError(`${name} must be positive`);
  return value;
}
function integer(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}
function signalText(value, name) {
  if (typeof value !== "string" || !value.trim() || value.length > 1024) throw new TypeError(`Invalid ${name}`);
}
function validateBlock(block, maxSamples = 1048576) {
  createSource(block.source);
  signalText(block.streamId, "streamId");
  signalText(block.clockId, "clockId");
  integer(block.sequence, 0, Number.MAX_SAFE_INTEGER, "sequence");
  positive(block.sampleRateHz, "sampleRateHz");
  finite(block.startTimeMs, "startTimeMs");
  integer(block.channels.length, 1, 256, "channel count");
  const count = block.channels[0].values.length;
  integer(count, 1, maxSamples, "sample count");
  if (count * block.channels.length > maxSamples) throw new RangeError("Block sample budget exceeded");
  const keys = /* @__PURE__ */ new Set();
  const viewsByBuffer = /* @__PURE__ */ new Map();
  for (const { key, unit, values } of block.channels) {
    signalText(key, "channel key");
    signalText(unit, "channel unit");
    if (keys.has(key)) throw new TypeError("Duplicate channel key");
    keys.add(key);
    if (!(values instanceof Float32Array || values instanceof Float64Array) || !(values.buffer instanceof ArrayBuffer) || values.length !== count) {
      throw new TypeError("Channels require equally sized, non-shared Float32/Float64 arrays");
    }
    const views = viewsByBuffer.get(values.buffer);
    if (Array.isArray(views)) views.push(values);
    else viewsByBuffer.set(values.buffer, views ? [views, values] : values);
  }
  for (const views of viewsByBuffer.values()) {
    if (!Array.isArray(views)) continue;
    views.sort((left, right) => left.byteOffset - right.byteOffset);
    for (let i = 1; i < views.length; i++) {
      const previous = views[i - 1];
      if (previous.byteOffset + previous.byteLength > views[i].byteOffset) {
        throw new TypeError("Overlapping channel views are not supported");
      }
    }
  }
  if (!Number.isFinite(block.startTimeMs + count * 1e3 / block.sampleRateHz)) throw new RangeError("Block duration is not finite");
}

// src/local/devices/signal.ts
function deviceReadingToSignalBlock(reading, timing) {
  if (reading.packet.kind !== "samples" || !reading.packet.samples) throw new TypeError("Expected a decoded sample packet");
  const channels = timing.channels.map(({ key, unit, scale = 1, offset = 0 }) => {
    const input = reading.packet.samples[key];
    if (!input) throw new TypeError(`Missing signal channel: ${key}`);
    if (!Number.isFinite(scale) || !Number.isFinite(offset)) throw new RangeError("Calibration must be finite");
    if ((scale !== 1 || offset !== 0) && !unit) throw new TypeError("Calibrated channels require an explicit output unit");
    return { key, unit: unit ?? reading.packet.units?.[key] ?? "count", values: Float64Array.from(input, (n) => n * scale + offset) };
  });
  const block = { source: reading.source, streamId: `${reading.profileId}/${reading.stream}/${reading.packet.stream}`, sequence: timing.sequence, sampleRateHz: timing.sampleRateHz, startTimeMs: timing.startTimeMs, clockId: timing.clockId, channels };
  validateBlock(block);
  return block;
}
export {
  arrays,
  bytes,
  createBinaryFramer,
  createDaisyPairer,
  createGanglionDecoder,
  createLineFramer,
  createMuseControlDecoder,
  cytonFraming,
  decodeAds131m08,
  decodeBlueberry,
  decodeCognixion,
  decodeCyton,
  decodeEnvironment,
  decodeFreeEeg,
  decodeMax3010x,
  decodeMpu6050,
  decodeMuse,
  decodeNrf5x,
  decodePeanut,
  decodeText,
  deviceReadingToSignalBlock,
  encodeMuseCommand,
  exact,
  freeEegFraming,
  int24,
  nrfFraming,
  packet,
  peanutFields,
  stateless,
  uint24,
  view
};
