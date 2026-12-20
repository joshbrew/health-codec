// ../dynamic-signal-filter/dist/processing/filters.js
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

// ../dynamic-signal-filter/dist/processing/tools.js
function readInt24(view, offset, littleEndian = false) {
  const u = littleEndian ? view.getUint8(offset) | view.getUint8(offset + 1) << 8 | view.getUint8(offset + 2) << 16 : view.getUint8(offset) << 16 | view.getUint8(offset + 1) << 8 | view.getUint8(offset + 2);
  return u & 8388608 ? u - 16777216 : u;
}

// src/integrations/polar/bluetooth/protocol.ts
var polarUuids = Object.freeze({
  service: "fb005c80-02e7-f387-1cad-8acd2d8df0c8",
  control: "fb005c81-02e7-f387-1cad-8acd2d8df0c8",
  data: "fb005c82-02e7-f387-1cad-8acd2d8df0c8"
});
var polarMeasurements = Object.freeze({
  ecg: 0,
  ppg: 1,
  accelerometer: 2,
  gyroscope: 5,
  magnetometer: 6,
  skinTemperature: 7,
  pressure: 11,
  temperature: 12
});
var fields = [
  "sampleRateHz",
  "resolutionBits",
  "range",
  "rangeMilliunit",
  "channels",
  "factor"
];
var widths = [2, 2, 2, 4, 1, 4];
function measurementId(measurement) {
  if (!Object.hasOwn(polarMeasurements, measurement))
    throw new TypeError("Unsupported Polar measurement");
  return polarMeasurements[measurement];
}
function decodePolarFeatures(view) {
  if (view.byteLength < 3 || view.byteLength > 17 || view.getUint8(0) !== 15)
    throw new RangeError("Invalid or unsupported Polar feature response");
  const types = [];
  for (let i = 1; i < view.byteLength; i++)
    for (let bit = 0; bit < 8; bit++)
      if (view.getUint8(i) & 2 ** bit) types.push((i - 1) * 8 + bit);
  return Object.freeze({
    measurements: Object.freeze(
      Object.keys(polarMeasurements).filter(
        (m) => types.includes(polarMeasurements[m])
      )
    ),
    ppiSupported: types.includes(3),
    sdkModeSupported: types.includes(9),
    unhandledTypes: Object.freeze(
      types.filter(
        (t) => t !== 9 && t !== 3 && !Object.values(polarMeasurements).includes(t)
      )
    )
  });
}
function decodePolarSettings(view) {
  integer(view.byteLength, 0, 4096, "settings bytes");
  const result = {};
  for (let at = 0; at < view.byteLength; ) {
    if (at + 2 > view.byteLength)
      throw new RangeError("Truncated Polar setting header");
    const id = view.getUint8(at++), count = view.getUint8(at++), width = widths[id];
    if (!width || !count || at + width * count > view.byteLength)
      throw new RangeError("Unknown, empty or truncated Polar setting");
    const key = fields[id];
    if (result[key]) throw new RangeError("Duplicate Polar setting");
    const values = [];
    for (let n = 0; n < count; n++, at += width)
      values.push(
        id === 5 ? positive(view.getFloat32(at, true), "Polar factor") : width === 1 ? view.getUint8(at) : width === 2 ? view.getUint16(at, true) : view.getUint32(at, true)
      );
    result[key] = Object.freeze(values);
  }
  return Object.freeze(result);
}
function encodePolarStart(input, advertised) {
  const id = measurementId(input.measurement), expectedChannels = id === 0 || [7, 11, 12].includes(id) ? 1 : 3;
  integer(input.sampleRateHz, 1, 65535, "sampleRateHz");
  if (input.channels !== void 0 && id !== 1 && id !== 0 && input.channels !== expectedChannels)
    throw new RangeError("Unsupported Polar channel layout");
  const bytes = [2, id];
  for (let field = 0; field < 5; field++) {
    const key = fields[field], value = input[key], supported = advertised[key];
    if (supported && value === void 0)
      throw new TypeError(`Select advertised Polar setting ${key}`);
    if (value === void 0) continue;
    integer(
      value,
      1,
      widths[field] === 1 ? 255 : widths[field] === 2 ? 65535 : 4294967295,
      key
    );
    if (!supported?.includes(value))
      throw new RangeError(`Polar setting ${key} was not advertised`);
    bytes.push(field, 1);
    for (let b = 0; b < widths[field]; b++)
      bytes.push(Math.floor(value / 2 ** (8 * b)) & 255);
  }
  return Uint8Array.from(bytes);
}
var PolarCommandError = class extends Error {
  constructor(opcode, measurementType, status) {
    super(
      `Polar command ${opcode}/${measurementType} failed with status ${status}`
    );
    this.opcode = opcode;
    this.measurementType = measurementType;
    this.status = status;
    this.name = "PolarCommandError";
  }
  opcode;
  measurementType;
  status;
};
function decodePolarResponse(view) {
  if (view.byteLength < 4 || view.getUint8(0) !== 240)
    throw new RangeError("Invalid Polar control response");
  const opcode = view.getUint8(1), measurementType = view.getUint8(2), status = view.getUint8(3);
  if (status) throw new PolarCommandError(opcode, measurementType, status);
  if (view.byteLength < 5 || view.getUint8(4) > 1)
    throw new RangeError("Missing or invalid Polar continuation flag");
  return {
    opcode,
    measurementType,
    more: view.getUint8(4) === 1,
    payload: new Uint8Array(
      view.buffer,
      view.byteOffset + 5,
      view.byteLength - 5
    )
  };
}
var signed = (view, at, bytes) => bytes === 1 ? view.getInt8(at) : bytes === 2 ? view.getInt16(at, true) : bytes === 4 ? view.getInt32(at, true) : readInt24(view, at, true);
function decodePolarPacket(view, options = {}) {
  integer(view.byteLength, 11, 4096, "Polar packet bytes");
  const maxSamples = integer(
    options.maxSamples ?? 4096,
    1,
    65536,
    "maxSamples"
  ), factor = positive(options.factor ?? 1, "factor");
  const id = view.getUint8(0), measurement = Object.keys(polarMeasurements).find(
    (m) => polarMeasurements[m] === id
  );
  if (!measurement) throw new TypeError("Unsupported Polar packet measurement");
  const deviceTimeNs = view.getBigUint64(1, true), frameType = view.getUint8(9) & 127, compressed = Boolean(view.getUint8(9) & 128);
  if (measurement === "ecg" && !compressed && [1, 2, 3].includes(frameType))
    return decodePolarTaggedEcg(view, frameType, deviceTimeNs, maxSamples);
  let bytes, keys, unit, scale = 1, floating = false, statusIndex = -1;
  if (measurement === "ecg") {
    if (compressed || frameType !== 0)
      throw new TypeError("Unsupported Polar ECG frame");
    bytes = 3;
    keys = ["ecg"];
    unit = "uV";
  } else if (measurement === "ppg") {
    if (frameType === 0) keys = ["ppg0", "ppg1", "ppg2", "ambient"];
    else if (compressed && [7, 8, 10, 13].includes(frameType)) {
      const n = frameType === 7 ? 16 : frameType === 8 ? 24 : frameType === 10 ? 20 : 2;
      keys = Array.from(
        { length: n },
        (_, i) => frameType === 10 ? i < 8 ? "red" + i : i < 14 ? "green" + (i - 8) : "ir" + (i - 14) : "ppg" + i
      );
      statusIndex = n;
      keys.push("ppgStatus");
    } else throw new TypeError("Unsupported Polar PPG frame");
    bytes = 3;
    unit = "count";
    if (compressed) scale = factor;
  } else if (measurement === "accelerometer") {
    if (compressed ? frameType > 1 : frameType > 2)
      throw new TypeError("Unsupported Polar accelerometer frame");
    bytes = compressed ? 2 : frameType + 1;
    keys = ["accX", "accY", "accZ"];
    unit = "mg";
    if (compressed) scale = factor * (frameType === 0 ? 1e3 : 1);
  } else if (measurement === "gyroscope") {
    if (!compressed || frameType > 1)
      throw new TypeError("Unsupported Polar gyroscope frame");
    bytes = frameType === 0 ? 2 : 4;
    floating = frameType === 1;
    keys = ["gyroX", "gyroY", "gyroZ"];
    unit = "deg/s";
    scale = factor;
  } else if (measurement === "magnetometer") {
    if (!compressed || frameType > 1)
      throw new TypeError("Unsupported Polar magnetometer frame");
    bytes = 2;
    keys = ["magX", "magY", "magZ"];
    if (frameType === 1) {
      statusIndex = 3;
      keys.push("magCalibrationStatus");
    }
    unit = "Gauss";
    scale = factor / (frameType === 1 ? 1e3 : 1);
  } else {
    if (frameType !== 0) throw new TypeError("Unsupported Polar scalar frame");
    bytes = 4;
    floating = true;
    keys = [measurement];
    unit = measurement === "pressure" ? "bar" : "degC";
    if (compressed) scale = factor;
  }
  finite(scale, "Polar scale");
  const countChannels = keys.length, stride = bytes * countChannels;
  let sampleCount;
  if (!compressed) {
    if ((view.byteLength - 10) % stride)
      throw new RangeError("Truncated Polar raw sample");
    sampleCount = (view.byteLength - 10) / stride;
  } else {
    if (view.byteLength < 10 + stride)
      throw new RangeError("Truncated Polar reference sample");
    sampleCount = 1;
    for (let at = 10 + stride; at < view.byteLength; ) {
      if (at + 2 > view.byteLength)
        throw new RangeError("Truncated Polar delta header");
      const bits = view.getUint8(at++), count = view.getUint8(at++);
      integer(bits, 1, 32, "delta bits");
      integer(count, 1, 255, "delta count");
      at += Math.ceil(bits * count * countChannels / 8);
      sampleCount += count;
      if (at > view.byteLength)
        throw new RangeError("Truncated Polar delta samples");
      if (sampleCount > maxSamples)
        throw new RangeError("Polar sample budget exceeded");
    }
  }
  integer(sampleCount, 1, maxSamples, "Polar samples");
  const output = keys.map(() => new Float64Array(sampleCount));
  if (!compressed) {
    let at = 10;
    for (let sample = 0; sample < sampleCount; sample++)
      for (let channel = 0; channel < countChannels; channel++, at += bytes)
        output[channel][sample] = floating ? finite(view.getFloat32(at, true), "Polar float sample") : signed(view, at, bytes);
  } else {
    const previous = new Float64Array(countChannels);
    let at = 10, sample = 1;
    for (let c = 0; c < countChannels; c++, at += bytes)
      output[c][0] = previous[c] = signed(view, at, bytes);
    while (at < view.byteLength) {
      const bits = view.getUint8(at++), count = view.getUint8(at++), byteCount = Math.ceil(bits * count * countChannels / 8);
      let bit = 0;
      for (let n = 0; n < count; n++, sample++)
        for (let c = 0; c < countChannels; c++) {
          let value = 0, used = 0;
          while (used < bits) {
            const shift = bit % 8, take = Math.min(8 - shift, bits - used);
            value += (view.getUint8(at + Math.floor(bit / 8)) >>> shift & 2 ** take - 1) * 2 ** used;
            bit += take;
            used += take;
          }
          if (value >= 2 ** (bits - 1)) value -= 2 ** bits;
          previous[c] += value;
          if (floating) previous[c] = previous[c] | 0;
          else
            integer(
              previous[c],
              -2147483648,
              2147483647,
              "Polar delta accumulator"
            );
          output[c][sample] = previous[c];
        }
      at += byteCount;
    }
    const floatBits = floating ? new DataView(new ArrayBuffer(4)) : void 0;
    for (let c = 0; c < output.length; c++)
      for (let i = 0; i < output[c].length; i++) {
        if (c === statusIndex) {
          if (measurement === "ppg") output[c][i] = output[c][i] & 16777215;
          continue;
        }
        let value = output[c][i];
        if (floatBits) {
          floatBits.setInt32(0, value, true);
          value = finite(floatBits.getFloat32(0, true), "Polar float sample");
        }
        output[c][i] = finite(
          floating ? Math.fround(value * scale) : value * scale,
          "Polar scaled sample"
        );
      }
  }
  return {
    measurement,
    deviceTimeNs,
    frameType,
    compressed,
    sampleCount,
    channels: keys.map((key, i) => ({
      key,
      unit: i === statusIndex ? "code" : unit,
      values: output[i]
    }))
  };
}
function decodePolarTaggedEcg(view, type, deviceTimeNs, maxSamples) {
  const stride = type === 3 ? 7 : 3;
  if ((view.byteLength - 10) % stride)
    throw new RangeError("Truncated Polar tagged ECG");
  const n = integer(
    (view.byteLength - 10) / stride,
    1,
    maxSamples,
    "Polar ECG samples"
  );
  const keys = type === 1 ? [
    "ecg",
    "oversampling",
    "skinContactCode",
    "contactImpedanceCode",
    "ecgPackedWord"
  ] : type === 2 ? ["ecg", "ecgDataTag", "paceDataTag", "ecgPackedWord"] : ["ecgData0", "ecgData1", "ecgStatus"];
  const arrays = keys.map(() => new Float64Array(n));
  for (let i = 0, at = 10; i < n; i++, at += stride) {
    if (type === 3) {
      arrays[0][i] = readInt24(view, at, true);
      arrays[1][i] = readInt24(view, at + 3, true);
      arrays[2][i] = view.getUint8(at + 6);
    } else {
      const a = view.getUint8(at), b = view.getUint8(at + 1), c = view.getUint8(at + 2), word = a + (b << 8) + (c << 16);
      if (type === 1) {
        arrays[0][i] = a + ((b & 63) << 8);
        arrays[1][i] = c & 1;
        arrays[2][i] = c >> 1 & 3;
        arrays[3][i] = c >> 3 & 3;
        arrays[4][i] = word;
      } else {
        arrays[0][i] = a + (b << 8) + ((c & 3) << 16);
        arrays[1][i] = c >> 2 & 7;
        arrays[2][i] = c >> 5 & 7;
        arrays[3][i] = word;
      }
    }
  }
  return {
    measurement: "ecg",
    deviceTimeNs,
    frameType: type,
    compressed: false,
    sampleCount: n,
    channels: keys.map((key, i) => ({
      key,
      unit: type === 3 ? i < 2 ? "count" : "code" : i === 0 ? "uV" : "code",
      values: arrays[i]
    }))
  };
}
function decodePolarPpiPacket(view, options = {}) {
  integer(view.byteLength, 16, 4096, "Polar PPI bytes");
  if (view.getUint8(0) !== 3 || view.getUint8(9) !== 0)
    throw new TypeError("Unsupported Polar PPI frame");
  if ((view.byteLength - 10) % 6)
    throw new RangeError("Truncated Polar PPI sample");
  const n = integer(
    (view.byteLength - 10) / 6,
    1,
    integer(options.maxSamples ?? 4096, 1, 65536, "maxSamples"),
    "Polar PPI samples"
  ), deviceTimeNs = view.getBigUint64(1, true), heartRateBpm = new Uint8Array(n), intervalMs = new Uint16Array(n), errorEstimateMs = new Uint16Array(n), flags = new Uint8Array(n), blocker = new Uint8Array(n), skinContactStatus = new Uint8Array(n), skinContactSupported = new Uint8Array(n), sampleTimesNs = Array(n).fill(null);
  for (let i = 0, at = 10; i < n; i++, at += 6) {
    heartRateBpm[i] = view.getUint8(at);
    intervalMs[i] = view.getUint16(at + 1, true);
    errorEstimateMs[i] = view.getUint16(at + 3, true);
    flags[i] = view.getUint8(at + 5);
    blocker[i] = flags[i] & 1;
    skinContactStatus[i] = flags[i] >> 1 & 1;
    skinContactSupported[i] = flags[i] >> 2 & 1;
  }
  if (deviceTimeNs !== 0n) {
    let time = deviceTimeNs;
    for (let i = n - 1; i >= 0; i--) {
      sampleTimesNs[i] = time;
      if (i > 0) {
        time -= BigInt(intervalMs[i]) * 1000000n;
        if (time < 0n) throw new RangeError("Polar PPI timestamp underflow");
      }
    }
  }
  return {
    measurement: "ppi",
    deviceTimeNs,
    frameType: 0,
    compressed: false,
    sampleCount: n,
    heartRateBpm,
    intervalMs,
    errorEstimateMs,
    flags,
    blocker,
    skinContactStatus,
    skinContactSupported,
    sampleTimesNs: Object.freeze(sampleTimesNs)
  };
}
function decodePolarPpgMetadata(view, options = {}) {
  integer(view.byteLength, 11, 4096, "Polar metadata bytes");
  const type = view.getUint8(9);
  if (view.getUint8(0) !== 1 || ![4, 5, 6, 9, 14].includes(type))
    throw new TypeError("Unsupported Polar PPG metadata");
  const stride = type === 4 || type === 9 ? 36 : type === 14 ? 3 : type === 5 ? 4 : 8;
  if ((view.byteLength - 10) % stride)
    throw new RangeError("Truncated Polar PPG metadata");
  const count = integer(
    (view.byteLength - 10) / stride,
    1,
    integer(options.maxSamples ?? 4096, 1, 65536, "maxSamples"),
    "Polar metadata samples"
  );
  if (type === 6 && count !== 1)
    throw new RangeError("Ambiguous Polar sport metadata");
  const samples = [];
  for (let at = 10; at < view.byteLength; at += stride) {
    if (type === 5)
      samples.push({
        kind: "operation-mode",
        operationMode: view.getUint32(at, true)
      });
    else if (type === 6)
      samples.push({ kind: "sport-id", sportId: view.getBigUint64(at, true) });
    else {
      const n = type === 14 ? 1 : 12, numIntTs = [], channel1GainTs = [], channel2GainTs = [];
      for (let i = 0; i < n; i++) {
        numIntTs.push(view.getUint8(at + i));
        channel1GainTs.push(view.getUint8(at + n + 2 * i) & 7);
        channel2GainTs.push(view.getUint8(at + n + 2 * i + 1) & 7);
      }
      samples.push({
        kind: "gains",
        numIntTs: Object.freeze(numIntTs),
        channel1GainTs: Object.freeze(channel1GainTs),
        channel2GainTs: Object.freeze(channel2GainTs)
      });
    }
  }
  return {
    measurement: "ppg",
    deviceTimeNs: view.getBigUint64(1, true),
    frameType: type,
    samples: Object.freeze(samples),
    raw: Uint8Array.from(
      new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
    )
  };
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/polar/bluetooth/client.ts
var PolarBusyError = class extends Error {
  constructor() {
    super(
      "A Polar control operation is pending; await it before another command"
    );
    this.name = "PolarBusyError";
  }
};
async function connectPolar(options) {
  options = {
    ...options,
    transport: options.transport ?? options.bluetooth?.transport ?? options.device?.transport
  };
  const { signal, onBlock, onPpi, onPpgMetadata, onError, onDisconnect } = options, clock = options.clock ?? Date.now;
  createSource({
    ...options,
    deviceId: "pending",
    transport: options.transport ?? "web-bluetooth"
  });
  if (typeof onBlock !== "function") throw new TypeError("onBlock is required");
  if (onPpi !== void 0 && typeof onPpi !== "function" || onPpgMetadata !== void 0 && typeof onPpgMetadata !== "function")
    throw new TypeError("Invalid Polar event callback");
  const timeout = integer(
    options.operationTimeoutMs ?? 1e4,
    1,
    6e4,
    "operationTimeoutMs"
  );
  const maxPending = integer(
    options.maxPendingBlocks ?? 4,
    1,
    64,
    "maxPendingBlocks"
  ), maxSamples = integer(
    options.maxSamplesPerPacket ?? 4096,
    1,
    65536,
    "maxSamplesPerPacket"
  );
  const routing = {
    targetUserId: options.targetUserId,
    connectionId: options.connectionId,
    transport: options.transport ?? "web-bluetooth"
  };
  const cancelled = () => new DOMException("Polar connection closed", "AbortError");
  if (signal?.aborted) throw cancelled();
  const bluetooth = options.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!options.device && (!bluetooth || !options.bluetooth && globalThis.isSecureContext !== true))
    throw new Error(
      "Polar acquisition needs Web Bluetooth in a secure context, or an explicit transport"
    );
  let device, control, data, source, features;
  let closed = false, owned = false, busy = false, pending, clockOrigin, generation = 0;
  let consumerBusy = false;
  const streams = /* @__PURE__ */ new Map(), sequences = /* @__PURE__ */ new Map(), queue = [];
  let ppiStream, ppiSequence = 0, metadataSequence = 0;
  let sdkModeState = "unknown";
  const ppgMetadata = /* @__PURE__ */ new Map();
  const waits = /* @__PURE__ */ new Set();
  const report = (error) => {
    try {
      onError?.(error);
    } catch {
    }
  };
  const countPending = () => {
    let count = queue.length + (ppiStream?.early.length ?? 0);
    for (const stream of streams.values()) count += stream.early.length;
    return count;
  };
  function close(reason = "requested", error = cancelled()) {
    if (closed) return;
    closed = true;
    signal?.removeEventListener("abort", abort);
    device?.removeEventListener("gattserverdisconnected", disconnected);
    control?.removeEventListener("characteristicvaluechanged", response);
    data?.removeEventListener("characteristicvaluechanged", notification);
    pending?.reject(error);
    pending = void 0;
    for (const reject of [...waits]) reject(error);
    waits.clear();
    for (const stream of streams.values()) stream.early.length = 0;
    streams.clear();
    queue.length = 0;
    if (ppiStream) ppiStream.early.length = 0;
    ppiStream = void 0;
    ppgMetadata.clear();
    try {
      if (owned && device?.gatt?.connected) device.gatt.disconnect();
    } catch (error2) {
      report(error2);
    }
    try {
      onDisconnect?.(reason);
    } catch (error2) {
      report(error2);
    }
  }
  function abort() {
    close("aborted");
  }
  function disconnected() {
    close("device");
  }
  function fatal(error) {
    if (closed) return;
    report(error);
    close("error", error);
  }
  const assertOpen = () => {
    if (closed || signal?.aborted) throw cancelled();
  };
  function bounded(promise, label, deadline = timeout) {
    if (closed) {
      void promise.catch(() => {
      });
      return Promise.reject(cancelled());
    }
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = (error, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        waits.delete(fail);
        if (error) reject(error);
        else resolve(value);
      };
      const fail = (error) => finish(error);
      const timer = deadline === null ? void 0 : setTimeout(() => {
        const error = new Error(
          `Polar ${label} timed out; reconnect before retrying`
        );
        finish(error);
        fatal(error);
      }, deadline);
      waits.add(fail);
      promise.then((value) => finish(void 0, value), fail);
    });
  }
  function response() {
    if (closed || !control?.value || !pending) return;
    try {
      const input = control.value;
      if (input.byteLength < 4 || input.getUint8(1) !== pending.opcode || input.getUint8(2) !== pending.measurement)
        throw new Error(
          "Unexpected Polar control response; reconnect required"
        );
      const part = decodePolarResponse(input);
      if (++pending.chunks > 64 || pending.bytes.length + part.payload.length > 4096)
        throw new RangeError("Polar control response budget exceeded");
      for (const byte of part.payload) pending.bytes.push(byte);
      if (!part.more) {
        const current = pending;
        pending = void 0;
        current.resolve(new DataView(Uint8Array.from(current.bytes).buffer));
      }
    } catch (error) {
      const current = pending;
      pending = void 0;
      current?.reject(error);
      if (!(error instanceof Error && error.name === "PolarCommandError"))
        fatal(error);
    }
  }
  async function command(bytes) {
    assertOpen();
    if (pending) throw new PolarBusyError();
    let transaction;
    const reply = new Promise((resolve, reject) => {
      pending = transaction = {
        opcode: bytes[0],
        measurement: bytes[1],
        bytes: [],
        chunks: 0,
        resolve,
        reject
      };
    });
    try {
      const write = Promise.resolve().then(() => {
        assertOpen();
        return control.writeValueWithResponse(bytes);
      });
      const [, result] = await bounded(Promise.all([write, reply]), "command");
      assertOpen();
      return result;
    } catch (error) {
      transaction.reject(error);
      if (pending === transaction) pending = void 0;
      if (!(error instanceof Error && error.name === "PolarCommandError") && !closed)
        fatal(error);
      throw error;
    }
  }
  async function exclusive(work) {
    assertOpen();
    if (busy) throw new PolarBusyError();
    busy = true;
    try {
      return await work();
    } finally {
      busy = false;
    }
  }
  function pump(deliver) {
    if (closed) return;
    if (deliver) {
      if (countPending() >= maxPending) {
        fatal(
          new RangeError(
            "Polar consumer queue full; acquisition closed without silently dropping data"
          )
        );
        return;
      }
      queue.push(deliver);
    }
    if (consumerBusy) return;
    while (!closed && queue.length) {
      try {
        const result = queue.shift()();
        if (result && typeof result.then === "function") {
          consumerBusy = true;
          void Promise.resolve(result).then(
            () => {
              consumerBusy = false;
              pump();
            },
            (error) => {
              consumerBusy = false;
              fatal(error);
            }
          );
          return;
        }
      } catch (error) {
        fatal(error);
      }
    }
  }
  function notification() {
    if (closed || !data?.value || data.value.byteLength < 1) return;
    const view = data.value;
    if (view.getUint8(0) === 3) {
      const stream2 = ppiStream;
      if (!stream2) return;
      try {
        const receivedTimeMs = finite(clock(), "receipt time");
        if (!stream2.confirmed) {
          if (countPending() >= maxPending || view.byteLength > 4096)
            throw new RangeError("Polar PPI start queue full");
          const copy = Uint8Array.from(
            new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
          );
          stream2.early.push({
            view: new DataView(copy.buffer),
            receivedTimeMs
          });
        } else emitPpi(stream2, view, receivedTimeMs);
      } catch (error) {
        fatal(error);
      }
      return;
    }
    const measurement = Object.keys(polarMeasurements).find((m) => polarMeasurements[m] === view.getUint8(0));
    const stream = measurement && streams.get(measurement);
    if (!stream) return;
    try {
      const receivedTimeMs = finite(clock(), "receipt time");
      if (!stream.confirmed) {
        if (countPending() >= maxPending || view.byteLength > 4096)
          throw new RangeError("Polar start response queue full");
        const copy = new Uint8Array(view.byteLength);
        copy.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
        stream.early.push({ view: new DataView(copy.buffer), receivedTimeMs });
        return;
      }
      emitPacket(stream, view, receivedTimeMs);
    } catch (error) {
      fatal(error);
    }
  }
  function emitPacket(stream, view, receivedTimeMs) {
    if (view.byteLength >= 10 && stream.settings.measurement === "ppg" && [4, 5, 6, 9, 14].includes(view.getUint8(9))) {
      const block2 = {
        ...decodePolarPpgMetadata(view, { maxSamples }),
        source,
        receivedTimeMs,
        sequence: metadataSequence++
      };
      ppgMetadata.set(block2.frameType, block2);
      if (onPpgMetadata) pump(() => onPpgMetadata(block2));
      return;
    }
    const packet = decodePolarPacket(view, {
      factor: stream.factor,
      maxSamples
    });
    if (stream.lastTime !== void 0 && packet.deviceTimeNs <= stream.lastTime)
      throw new RangeError(
        "Polar device timestamp did not increase; reconnect after a clock reset"
      );
    stream.lastTime = packet.deviceTimeNs;
    clockOrigin ??= packet.deviceTimeNs;
    const offset = packet.deviceTimeNs - clockOrigin;
    if (offset > BigInt(Number.MAX_SAFE_INTEGER) || offset < BigInt(-Number.MAX_SAFE_INTEGER))
      throw new RangeError(
        "Polar clock discontinuity exceeds this session range"
      );
    const sampleRateHz = stream.settings.sampleRateHz, sequence = sequences.get(packet.measurement) ?? 0;
    sequences.set(packet.measurement, sequence + 1);
    const block = {
      source,
      streamId: `polar:${packet.measurement}`,
      sequence,
      sampleRateHz,
      clockId: `polar-device:${source.connectionId}:${stream.generation}`,
      startTimeMs: Number(offset) / 1e6 - (packet.sampleCount - 1) * 1e3 / sampleRateHz,
      channels: packet.channels,
      polar: {
        measurement: packet.measurement,
        frameType: packet.frameType,
        compressed: packet.compressed,
        deviceTimeNs: packet.deviceTimeNs,
        clockOriginNs: clockOrigin,
        receivedTimeMs,
        timing: "nominal-rate-ending-at-device-timestamp"
      }
    };
    pump(() => onBlock(block));
  }
  function emitPpi(stream, view, receivedTimeMs) {
    const packet = decodePolarPpiPacket(view, { maxSamples });
    if (packet.deviceTimeNs !== 0n) {
      if (stream.lastTime !== void 0 && packet.deviceTimeNs <= stream.lastTime)
        throw new RangeError("Polar PPI clock reset; reconnect required");
      stream.lastTime = packet.deviceTimeNs;
    }
    const block = {
      ...packet,
      source,
      streamId: "polar:ppi",
      sequence: ppiSequence++,
      receivedTimeMs,
      clockId: `polar-device:${source.connectionId}:ppi:${stream.generation}`,
      timing: "native-intervals-ending-at-device-timestamp-or-unavailable"
    };
    pump(() => onPpi(block));
  }
  function supported(measurement) {
    measurementId(measurement);
    if (!features.measurements.includes(measurement))
      throw new Error("Polar measurement is not advertised by this device");
  }
  async function settings(measurement) {
    supported(measurement);
    return decodePolarSettings(
      await command(Uint8Array.of(1, measurementId(measurement)))
    );
  }
  signal?.addEventListener("abort", abort, { once: true });
  try {
    device = options.device ?? await bounded(
      bluetooth.requestDevice({
        filters: [{ namePrefix: "Polar" }],
        optionalServices: [polarUuids.service]
      }),
      "device chooser",
      null
    );
    assertOpen();
    if (!device.id || !device.gatt)
      throw new Error("Polar device has no accessible GATT server");
    if (device.gatt.connected)
      throw new Error(
        "Polar GATT is already connected; close its existing session first"
      );
    source = createSource({ ...routing, deviceId: device.id });
    device.addEventListener("gattserverdisconnected", disconnected);
    owned = true;
    const connection = device.gatt.connect();
    void connection.then(
      () => {
        if (closed && device?.gatt?.connected) device.gatt.disconnect();
      },
      () => {
      }
    );
    const server = await bounded(connection, "connect");
    assertOpen();
    const service = await bounded(
      server.getPrimaryService(polarUuids.service),
      "service discovery"
    );
    assertOpen();
    control = await bounded(
      service.getCharacteristic(polarUuids.control),
      "control discovery"
    );
    assertOpen();
    data = await bounded(
      service.getCharacteristic(polarUuids.data),
      "data discovery"
    );
    assertOpen();
    features = decodePolarFeatures(
      await bounded(control.readValue(), "features")
    );
    assertOpen();
    control.addEventListener("characteristicvaluechanged", response);
    data.addEventListener("characteristicvaluechanged", notification);
    await bounded(control.startNotifications(), "control notifications");
    assertOpen();
    await bounded(data.startNotifications(), "data notifications");
    assertOpen();
    return Object.freeze({
      source,
      features,
      deviceName: device.name,
      get closed() {
        return closed;
      },
      get activeStreams() {
        return Object.freeze(
          [...streams.values()].filter((s) => s.confirmed).map((s) => s.settings)
        );
      },
      get ppiActive() {
        return ppiStream?.confirmed === true;
      },
      get sdkModeState() {
        return sdkModeState;
      },
      /** Explicit global mode change. Stop all streams first; never turns SDK mode on implicitly. */
      setSdkMode: (enabled) => exclusive(async () => {
        if (typeof enabled !== "boolean")
          throw new TypeError("SDK mode must be boolean");
        if (!features.sdkModeSupported)
          throw new Error("Polar SDK mode is not advertised");
        if (streams.size || ppiStream) throw new PolarBusyError();
        await command(Uint8Array.of(enabled ? 2 : 3, 9));
        sdkModeState = enabled ? "enabled" : "disabled";
        ppgMetadata.clear();
      }),
      get latestPpgMetadata() {
        return Object.freeze([...ppgMetadata.values()]);
      },
      get pendingBlocks() {
        return countPending() + (consumerBusy ? 1 : 0);
      },
      settings: (measurement) => exclusive(() => settings(measurement)),
      start(input) {
        const selected = Object.freeze({ ...input });
        return exclusive(async () => {
          supported(selected.measurement);
          if (streams.has(selected.measurement))
            throw new Error("Polar stream already started");
          const advertised = await settings(selected.measurement), bytes = encodePolarStart(selected, advertised);
          const stream = {
            settings: selected,
            factor: 1,
            confirmed: false,
            early: [],
            generation: ++generation
          };
          streams.set(selected.measurement, stream);
          if (selected.measurement === "ppg") ppgMetadata.clear();
          try {
            const response2 = decodePolarSettings(await command(bytes));
            for (const [key, values] of Object.entries(response2))
              if (values.length !== 1 || key !== "factor" && values[0] !== selected[key])
                throw new Error(
                  "Polar start response changed selected settings"
                );
            stream.factor = response2.factor?.[0] ?? 1;
            stream.confirmed = true;
            const saved = stream.early.splice(0);
            for (const entry of saved) {
              if (!closed) emitPacket(stream, entry.view, entry.receivedTimeMs);
            }
            assertOpen();
            return selected;
          } catch (error) {
            streams.delete(selected.measurement);
            stream.early.length = 0;
            if (!(error instanceof Error && error.name === "PolarCommandError") && !closed)
              fatal(error);
            throw error;
          }
        });
      },
      stop: (measurement) => exclusive(async () => {
        supported(measurement);
        if (!streams.has(measurement)) return;
        await command(Uint8Array.of(3, measurementId(measurement)));
        streams.delete(measurement);
      }),
      startPpi: () => exclusive(async () => {
        if (!features.ppiSupported)
          throw new Error("Polar PPI is not advertised");
        if (!onPpi)
          throw new TypeError(
            "onPpi is required for irregular interval acquisition"
          );
        if (ppiStream) throw new Error("Polar PPI already started");
        const stream = {
          confirmed: false,
          early: [],
          generation: ++generation
        };
        ppiStream = stream;
        try {
          decodePolarSettings(await command(Uint8Array.of(2, 3)));
          stream.confirmed = true;
          for (const entry of stream.early.splice(0))
            if (!closed) emitPpi(stream, entry.view, entry.receivedTimeMs);
          assertOpen();
        } catch (error) {
          ppiStream = void 0;
          stream.early.length = 0;
          if (!(error instanceof Error && error.name === "PolarCommandError") && !closed)
            fatal(error);
          throw error;
        }
      }),
      stopPpi: () => exclusive(async () => {
        if (!ppiStream) return;
        await command(Uint8Array.of(3, 3));
        ppiStream.early.length = 0;
        ppiStream = void 0;
      }),
      async close() {
        close();
      }
    });
  } catch (error) {
    close(signal?.aborted ? "aborted" : "error");
    throw error;
  }
}
export {
  PolarBusyError,
  PolarCommandError,
  connectPolar,
  decodePolarFeatures,
  decodePolarPacket,
  decodePolarPpgMetadata,
  decodePolarPpiPacket,
  decodePolarResponse,
  decodePolarSettings,
  encodePolarStart,
  measurementId,
  polarMeasurements,
  polarUuids
};
