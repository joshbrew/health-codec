// src/integrations/neurosity/sdk/models.ts
var neurosityStreams = Object.freeze(["raw", "rawUnfiltered", "psd", "powerByBand", "accelerometer", "signalQuality", "signalQualityV2", "status", "settings", "focus", "calm", "osVersion", "streamingState"]);

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/neurosity/sdk/validate.ts
var NeurosityError = class extends Error {
  constructor(code) {
    super(`Neurosity ${code}`);
    this.code = code;
    this.name = "NeurosityError";
  }
  code;
};
var bad = () => {
  throw new NeurosityError("invalid-output");
};
var object = (v) => v && typeof v === "object" && !Array.isArray(v) && [Object.prototype, null].includes(Object.getPrototypeOf(v)) ? v : bad();
var finite = (v) => typeof v === "number" && Number.isFinite(v);
var text = (v) => typeof v === "string" && v.length > 0 && v.length <= 256;
var numbers = (v, count) => Array.isArray(v) && v.length === count && v.every(finite);
var fields = (v, keys) => keys.every((k) => finite(v[k]));
function neurosityRetainedBytes(value, maxBytes = 1048576) {
  const seen = /* @__PURE__ */ new Set();
  let bytes = 0, nodes = 0;
  const visit = (v, depth) => {
    if (++nodes > 131072 || depth > 16 || bytes > maxBytes) throw new NeurosityError("capacity");
    if (v === null || v === void 0 || typeof v === "boolean") {
      bytes += 8;
      return;
    }
    if (typeof v === "number") {
      if (!Number.isFinite(v)) bad();
      bytes += 8;
      return;
    }
    if (typeof v === "string") {
      bytes += v.length * 2 + 16;
      return;
    }
    if (typeof v !== "object") bad();
    const obj = v;
    if (seen.has(obj)) bad();
    seen.add(obj);
    if (!Array.isArray(v)) object(v);
    bytes += 32;
    for (const key of Object.keys(obj)) {
      bytes += key.length * 2 + 16;
      const property = Object.getOwnPropertyDescriptor(obj, key);
      if (!property || !("value" in property)) return bad();
      visit(property.value, depth + 1);
    }
    seen.delete(obj);
  };
  visit(value, 0);
  if (bytes > maxBytes) throw new NeurosityError("capacity");
  return bytes;
}
function validateNeurosityDevice(value) {
  neurosityRetainedBytes(value, 65536);
  const v = object(value);
  if (!["deviceId", "deviceNickname", "manufacturer", "model", "modelName", "modelVersion", "osVersion", "apiVersion"].every((k) => text(v[k])) || !Number.isInteger(v.channels) || v.channels < 1 || v.channels > 64 || !finite(v.samplingRate) || v.samplingRate <= 0 || v.samplingRate > 16384 || !Array.isArray(v.channelNames) || v.channelNames.length !== v.channels || !v.channelNames.every(text) || new Set(v.channelNames).size !== v.channelNames.length || v.emulator !== void 0 && typeof v.emulator !== "boolean") bad();
}
function validateNeurosityReading(kind, native, device) {
  const bytes = neurosityRetainedBytes(native);
  if (kind === "osVersion") {
    if (!text(native)) bad();
    return bytes;
  }
  const v = object(native);
  if (["raw", "rawUnfiltered", "psd", "powerByBand"].includes(kind)) {
    const info = object(v.info), n = device.channels;
    if (!Array.isArray(info.channelNames) || info.channelNames.length !== n || info.channelNames.some((name, i) => name !== device.channelNames[i]) || info.samplingRate !== device.samplingRate || !finite(info.startTime) || info.startTime < 0 || info.startTime > 864e13 || info.notchFrequency !== void 0 && !text(info.notchFrequency)) bad();
    if (kind === "powerByBand") {
      if (!["gamma", "beta", "alpha", "theta", "delta"].every((k) => numbers(v[k], n))) bad();
    } else {
      const matrix = kind === "psd" ? v.psd : v.data;
      if (!Array.isArray(matrix) || matrix.length !== n || !Array.isArray(matrix[0]) || !matrix[0].length || matrix[0].length > 8192) return bad();
      const count = matrix[0].length;
      if (!matrix.every((row) => numbers(row, count))) bad();
      if (kind === "psd" && (v.label !== "psd" || !numbers(v.freqs, count) || !text(info.notchFrequency))) bad();
    }
  } else if (kind === "accelerometer") {
    if (!fields(v, ["timestamp", "acceleration", "inclination", "orientation", "pitch", "roll", "x", "y", "z"])) bad();
  } else if (kind === "signalQuality" || kind === "signalQualityV2") {
    const channels = kind === "signalQuality" ? v : object(v.byChannel);
    const quality = (q) => {
      const value = object(q);
      return kind === "signalQuality" ? finite(value.standardDeviation) && ["great", "good", "bad", "noContact"].includes(String(value.status)) : fields(value, ["score", "standardDeviation", "spectrumSlope"]) && ["adequate", "degraded"].includes(String(value.status));
    };
    if (!Object.keys(channels).length || Object.keys(channels).some((name) => !device.channelNames.includes(name) || !quality(channels[name]))) bad();
    if (kind === "signalQualityV2" && (!finite(v.timestamp) || !quality(v.overall))) bad();
  } else if (kind === "status") {
    if (!fields(v, ["battery", "lastHeartbeat"]) || typeof v.charging !== "boolean" || typeof v.sleepMode !== "boolean" || !["online", "offline", "updating", "booting", "shuttingOff"].includes(String(v.state)) || ![null, "updating", "charging"].includes(v.sleepModeReason) || typeof v.ssid !== "string") bad();
  } else if (kind === "settings") {
    if (["lsl", "osc", "supportAccess", "activityLogging", "researchProgram"].some((k) => v[k] !== void 0 && typeof v[k] !== "boolean")) bad();
  } else if (kind === "focus" || kind === "calm") {
    if (v.metric !== "awareness" || v.label !== kind || !fields(v, ["probability", "timestamp"])) bad();
  } else if (kind === "streamingState") {
    if (typeof v.connected !== "boolean" || !["wifi", "bluetooth"].includes(String(v.activeMode)) || !["wifi-only", "wifi-with-bluetooth-fallback", "bluetooth-with-wifi-fallback"].includes(String(v.streamingMode))) bad();
  } else bad();
  return bytes;
}
function neurosityReadingBytes(reading) {
  return neurosityRetainedBytes(reading);
}

// src/integrations/neurosity/sdk/client.ts
var used = /* @__PURE__ */ new WeakSet();
var bounded = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new RangeError("Invalid Neurosity bounds");
  return v;
};
async function connectNeurosity(options) {
  if (typeof options.createClient !== "function" || typeof options.dispose !== "function" || typeof options.authenticate !== "function" || typeof options.onReading !== "function" || typeof options.deviceId !== "string" || !options.deviceId.trim() || options.deviceId.length > 256 || options.expectedUserId !== void 0 && (typeof options.expectedUserId !== "string" || !options.expectedUserId)) throw new TypeError("Explicit Neurosity owner/device lifecycle required");
  const maxCount = bounded(options.maxBufferedReadings ?? 4, 1, 64), maxBytes = bounded(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  let sdk, disposal, closed = false, closing, cleanup;
  const check = () => {
    if (options.signal?.aborted) throw new NeurosityError("aborted");
    if (closed) throw new NeurosityError("closed");
  };
  const dispose = () => {
    if (sdk && !disposal) {
      const owned = sdk;
      disposal = Promise.resolve().then(() => options.dispose(owned));
    }
    return disposal ?? Promise.resolve();
  };
  try {
    check();
    sdk = await options.createClient();
    if (!sdk || typeof sdk !== "object" || used.has(sdk)) {
      sdk = void 0;
      throw new NeurosityError("sdk-reused");
    }
    used.add(sdk);
    check();
    await options.authenticate(sdk);
    check();
    const selected = await sdk.selectDevice((devices) => {
      check();
      if (!Array.isArray(devices) || devices.length > 1024) throw new NeurosityError("invalid-output");
      const matches = devices.filter((d) => d.deviceId === options.deviceId);
      if (matches.length !== 1) throw new NeurosityError("identity-changed");
      return matches[0];
    });
    check();
    validateNeurosityDevice(selected);
    if (selected.deviceId !== options.deviceId) throw new NeurosityError("identity-changed");
    const actual = await sdk.getSelectedDevice();
    check();
    if (actual?.deviceId !== options.deviceId) throw new NeurosityError("identity-changed");
    const info = await sdk.getInfo();
    check();
    validateNeurosityDevice(info);
    if (info.deviceId !== options.deviceId) throw new NeurosityError("identity-changed");
    const format = { ...info, channelNames: [...info.channelNames] };
    const guards = /* @__PURE__ */ new Set(), acquisition = /* @__PURE__ */ new Set();
    let generation = 0, active = false, received = 0, pending = 0, bytes = 0, owner, transport = null;
    let authReadyResolve, authReadyReject;
    const authReady = new Promise((resolve, reject) => {
      authReadyResolve = resolve;
      authReadyReject = reject;
    });
    void authReady.catch(() => {
    });
    const cancel = (slots) => {
      for (const slot of slots) {
        slot.cancelled = true;
        try {
          slot.subscription?.unsubscribe();
        } catch {
        }
      }
      slots.clear();
    };
    const stop = () => {
      generation++;
      active = false;
      cancel(acquisition);
    };
    const close = () => {
      if (closing) return closing;
      closed = true;
      stop();
      cancel(guards);
      options.signal?.removeEventListener("abort", aborted);
      authReadyReject(new NeurosityError("closed"));
      closing = Promise.resolve().then(dispose);
      return closing;
    };
    cleanup = close;
    const fail = (error) => {
      if (closed) return;
      const clean = error instanceof NeurosityError ? error : new NeurosityError("source-error");
      authReadyReject(clean);
      void close().catch(() => {
      });
      try {
        options.onError?.(clean);
      } catch {
      }
    };
    const aborted = () => fail(new NeurosityError("aborted"));
    options.signal?.addEventListener("abort", aborted, { once: true });
    const subscribe = (source, slots, next, terminal = true) => {
      const slot = { cancelled: false };
      slots.add(slot);
      try {
        slot.subscription = source.subscribe({ next: (value) => {
          if (!closed && !slot.cancelled) {
            try {
              next(value);
            } catch (error) {
              fail(error);
            }
          }
        }, error: fail, complete: () => {
          if (terminal && !closed && !slot.cancelled) fail(new NeurosityError("source-error"));
        } });
        if (!slot.subscription || typeof slot.subscription.unsubscribe !== "function") throw new NeurosityError("invalid-output");
        if (closed || slot.cancelled) slot.subscription.unsubscribe();
      } catch (error) {
        fail(error);
      }
    };
    subscribe(sdk.onAuthStateChanged(), guards, (value) => {
      const uid = value && typeof value === "object" ? value.uid : void 0;
      if (typeof uid !== "string" || !uid || owner !== void 0 && uid !== owner || options.expectedUserId !== void 0 && uid !== options.expectedUserId) throw new NeurosityError("identity-changed");
      owner = uid;
      authReadyResolve();
    });
    if (!closed) subscribe(sdk.onDeviceChange(), guards, (value) => {
      if (!value || typeof value !== "object" || value.deviceId !== options.deviceId) throw new NeurosityError("identity-changed");
    });
    if (!closed) subscribe(sdk.streamingState(), guards, (value) => {
      validateNeurosityReading("streamingState", value, format);
      transport = Object.freeze({ ...value });
    });
    await authReady;
    check();
    const resolveStream = (kind) => {
      if (["raw", "rawUnfiltered", "psd", "powerByBand"].includes(kind)) return sdk.brainwaves(kind);
      if (kind === "signalQualityV2" && !sdk.signalQualityV2) throw new NeurosityError("unsupported");
      return sdk[kind].call(sdk);
    };
    return Object.freeze({
      sdk,
      info: Object.freeze({ ...format, channelNames: Object.freeze([...format.channelNames]) }),
      get closed() {
        return closed;
      },
      get streamingState() {
        return transport;
      },
      stop,
      close,
      stats: () => ({ received, pending, retainedBytes: bytes }),
      start(streams) {
        check();
        if (active) throw new NeurosityError("busy");
        if (!Array.isArray(streams) || !streams.length || streams.length > neurosityStreams.length || new Set(streams).size !== streams.length || streams.some((k) => !neurosityStreams.includes(k))) throw new TypeError("Select Neurosity streams explicitly");
        const sources = streams.map((kind) => [kind, resolveStream(kind)]);
        check();
        active = true;
        const epoch = ++generation;
        for (const [kind, source] of sources) {
          if (closed || epoch !== generation) break;
          subscribe(source, acquisition, (value) => {
            if (epoch !== generation || !active) return;
            const cost = validateNeurosityReading(kind, value, format) + 1024;
            if (pending >= maxCount || bytes + cost > maxBytes) throw new NeurosityError("capacity");
            const receivedTimeMs = (options.clock ?? Date.now)();
            if (!Number.isFinite(receivedTimeMs)) throw new NeurosityError("invalid-output");
            const reading = Object.freeze({ kind, native: value, deviceId: format.deviceId, receivedTimeMs, transport });
            received++;
            pending++;
            bytes += cost;
            let result;
            try {
              result = options.onReading(reading);
            } catch (error) {
              pending--;
              bytes -= cost;
              throw error;
            }
            void Promise.resolve(result).catch(fail).finally(() => {
              pending--;
              bytes -= cost;
            });
          });
        }
        check();
      }
    });
  } catch (error) {
    if (cleanup) await cleanup().catch(() => {
    });
    else {
      closed = true;
      await dispose().catch(() => {
      });
    }
    throw error instanceof NeurosityError ? error : new NeurosityError("source-error");
  }
}
function neurosityEpochToSignalBlock(reading, options) {
  if (!["raw", "rawUnfiltered"].includes(reading.kind) || options.source.deviceId !== reading.deviceId || !Number.isSafeInteger(options.sequence) || options.sequence < 0 || typeof options.unit !== "string" || !options.unit.trim()) throw new NeurosityError("invalid-output");
  const epoch = reading.native;
  const device = { channels: epoch.info.channelNames.length, channelNames: epoch.info.channelNames, samplingRate: epoch.info.samplingRate };
  validateNeurosityReading(reading.kind, epoch, device);
  return {
    source: createSource(options.source),
    sequence: options.sequence,
    streamId: `neurosity:${reading.kind}`,
    sampleRateHz: epoch.info.samplingRate,
    startTimeMs: epoch.info.startTime,
    clockId: options.clockId ?? `neurosity:${reading.deviceId}:device-unix-ms`,
    channels: epoch.data.map((row, i) => ({ key: epoch.info.channelNames[i], unit: options.unit, values: Float64Array.from(row) }))
  };
}

// src/integrations/neurosity/bluetooth/codec.ts
function decodeNeurosityBluetooth(input, options) {
  const names = options.channelNames, rate = options.sampleRateHz, max = options.maxSamples ?? 4096;
  if (!Array.isArray(names) || !names.length || names.length > 64 || new Set(names).size !== names.length || names.some((n) => typeof n !== "string" || !n || n.length > 256) || !Number.isFinite(rate) || rate <= 0 || rate > 16384 || !Number.isInteger(max) || max < 1 || max > 65536) throw new NeurosityError("invalid-output");
  let view;
  try {
    if (input instanceof ArrayBuffer) view = new DataView(input);
    else if (ArrayBuffer.isView(input) && input.buffer instanceof ArrayBuffer) view = new DataView(input.buffer, input.byteOffset, input.byteLength);
    else throw new NeurosityError("invalid-output");
  } catch {
    throw new NeurosityError("invalid-output");
  }
  const stride = 10 + 8 * names.length;
  if (!view.byteLength || view.byteLength > 1048576 || view.byteLength % stride) throw new NeurosityError("invalid-output");
  const sampleCount = view.byteLength / stride;
  if (sampleCount > max) throw new NeurosityError("capacity");
  const timestampsMs = new BigUint64Array(sampleCount), markers = new Uint16Array(sampleCount), channels = names.map((name) => ({ name, values: new Float64Array(sampleCount) }));
  for (let i = 0; i < sampleCount; i++) {
    let offset = i * stride;
    timestampsMs[i] = view.getBigUint64(offset, false);
    offset += 8;
    markers[i] = view.getUint16(offset, false);
    offset += 2;
    for (const channel of channels) {
      const v = view.getFloat64(offset, false);
      if (!Number.isFinite(v)) throw new NeurosityError("invalid-output");
      channel.values[i] = v;
      offset += 8;
    }
  }
  return { timestampsMs, markers, channels, sampleCount, sampleRateHz: rate };
}
function neurosityBluetoothToSignalBlock(samples, options) {
  const tolerance = options.timingToleranceMs ?? 1.01;
  if (!(samples.timestampsMs instanceof BigUint64Array) || !(samples.timestampsMs.buffer instanceof ArrayBuffer) || !(samples.markers instanceof Uint16Array) || !(samples.markers.buffer instanceof ArrayBuffer) || !Number.isInteger(samples.sampleCount) || samples.sampleCount < 1 || samples.sampleCount > 65536 || samples.sampleCount !== samples.timestampsMs.length || samples.markers.length !== samples.sampleCount || !Number.isFinite(samples.sampleRateHz) || samples.sampleRateHz <= 0 || samples.sampleRateHz > 16384 || !Number.isFinite(tolerance) || tolerance < 0 || tolerance > 1e3 || !Number.isSafeInteger(options.sequence) || options.sequence < 0 || typeof options.unit !== "string" || !options.unit.trim()) throw new NeurosityError("invalid-output");
  const first = samples.timestampsMs[0];
  if (first > BigInt(Number.MAX_SAFE_INTEGER) || !Array.isArray(samples.channels) || !samples.channels.length || samples.channels.length > 64 || new Set(samples.channels.map((c) => c.name)).size !== samples.channels.length) throw new NeurosityError("invalid-output");
  for (let i = 0; i < samples.sampleCount; i++) {
    const t = samples.timestampsMs[i];
    if (t > BigInt(Number.MAX_SAFE_INTEGER) || t < first || i > 0 && t < samples.timestampsMs[i - 1] || Math.abs(Number(t - first) - i * 1e3 / samples.sampleRateHz) > tolerance) throw new NeurosityError("invalid-output");
  }
  const channels = samples.channels.map((c) => {
    if (typeof c.name !== "string" || !c.name || c.name.length > 256 || !(c.values instanceof Float64Array) || !(c.values.buffer instanceof ArrayBuffer) || c.values.length !== samples.sampleCount || !c.values.every(Number.isFinite)) throw new NeurosityError("invalid-output");
    return { key: c.name, unit: options.unit, values: c.values.slice() };
  });
  return { source: createSource(options.source), sequence: options.sequence, streamId: "neurosity:bluetooth-eeg", sampleRateHz: samples.sampleRateHz, startTimeMs: Number(first), clockId: options.clockId ?? `neurosity:${options.source.deviceId}:device-unix-ms`, channels };
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};
var bound = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError("Invalid local buffer bounds");
  return value;
};
function callbackDevice(options) {
  options = { ...options };
  const capacity = bound(options.maxBufferedReadings ?? 4, 1, 64), byteLimit = bound(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (typeof options.connect !== "function" || typeof options.retainedBytes !== "function" || !options.routes || options.bufferWhileIdle !== void 0 && typeof options.bufferWhileIdle !== "boolean")
    throw new TypeError("Invalid callback source");
  const routes = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes.set(metric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError("At least one local metric is required");
  let current, opening = false;
  const stats = (s) => Object.freeze({
    retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
    retainedBytes: s?.bytes ?? 0,
    received: s?.received ?? 0,
    delivered: s?.delivered ?? 0,
    ignored: s?.ignored ?? 0,
    discarded: s?.discarded ?? 0
  });
  function release(s, entry) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s) {
    if (!s.count) return;
    const entry = s.entries[s.head];
    s.entries[s.head] = void 0;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.wait?.reject(s.error);
    s.wait = void 0;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")).catch(
      () => {
      }
    );
  };
  async function push(s, value) {
    if (s.closed) throw s.error ?? new LocalDeviceError("closed");
    s.received++;
    try {
      if (s.route && s.connection && s.route.select(value, s.connection) === void 0 || !s.route && options.bufferWhileIdle === false) {
        s.ignored++;
        return;
      }
      const bytes = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = void 0;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  }
  async function take(s, route) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    for (; ; ) {
      if (s.closed) throw s.error ?? new LocalDeviceError("closed");
      const entry = shift(s);
      if (entry) {
        let data;
        try {
          data = route.select(entry.value, s.connection);
          if (data && typeof data.then === "function")
            throw new LocalDeviceError("invalid-output");
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === void 0) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise((resolve, reject) => s.wait = { resolve, reject });
    }
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError("closed");
    if (s.busy) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", aborted, { once: true });
    try {
      await route.start?.(s.connection);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError("aborted");
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener("abort", aborted);
        if (s.held) {
          release(s, s.held);
          s.held = void 0;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = void 0;
        s.busy = false;
      }
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError("closed");
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (opening || current && (!current.closed || current.closePending))
        throw new LocalDeviceError("busy");
      opening = true;
      const s = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener("abort", aborted);
      }
    },
    async disconnect(context) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    }
  };
  return Object.freeze(definition);
}

// src/integrations/neurosity/device.ts
function neurosityDevice(options) {
  options = { ...options };
  const eeg = options.eeg ?? "rawUnfiltered";
  const events = [...options.events ?? ["status", "signalQuality", "streamingState"]];
  if (!["raw", "rawUnfiltered", "psd", "powerByBand"].includes(eeg) || !events.length || new Set(events).size !== events.length || events.some((k) => !["signalQuality", "signalQualityV2", "status", "settings", "focus", "calm", "osVersion", "streamingState"].includes(k))) throw new TypeError("Invalid Neurosity routes");
  return callbackDevice({
    id: "neurosity",
    transport: "neurosity-sdk",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    connect: (input, callbacks, signal) => {
      if (options.deviceId !== void 0 && input.deviceId !== void 0 && options.deviceId !== input.deviceId || options.expectedUserId !== void 0 && input.expectedUserId !== void 0 && options.expectedUserId !== input.expectedUserId) throw new NeurosityError("identity-changed");
      const deviceId = options.deviceId ?? input.deviceId, authenticate = options.authenticate ?? input.authenticate;
      if (typeof deviceId !== "string" || typeof authenticate !== "function") throw new TypeError("Configure Neurosity device and authentication in the host factory or setup");
      return connectNeurosity({ ...options, deviceId, authenticate, expectedUserId: options.expectedUserId ?? input.expectedUserId, signal, onReading: callbacks.push, onError: callbacks.fail });
    },
    retainedBytes: neurosityReadingBytes,
    routes: {
      eeg: { select: (r) => r.kind === eeg ? r.native : void 0, start: (c) => c.start([eeg]), stop: (c) => c.stop() },
      accelerometer: { select: (r) => r.kind === "accelerometer" ? r.native : void 0, start: (c) => c.start(["accelerometer"]), stop: (c) => c.stop() },
      events: { select: (r) => events.includes(r.kind) ? r : void 0, start: (c) => c.start(events), stop: (c) => c.stop() }
    }
  });
}
export {
  NeurosityError,
  connectNeurosity,
  decodeNeurosityBluetooth,
  neurosityBluetoothToSignalBlock,
  neurosityDevice,
  neurosityEpochToSignalBlock,
  neurosityStreams
};
