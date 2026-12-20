// src/integrations/ads1299/decoder.ts
var Ads1299Error = class extends Error {
  constructor(code) {
    super(`ADS1299 ${code}`);
    this.code = code;
    this.name = "Ads1299Error";
  }
  code;
};
var gains = /* @__PURE__ */ new Set([1, 2, 4, 6, 8, 12, 24]);
function createAds1299Decoder(config) {
  if (!config || ![4, 6, 8].includes(config.channels))
    throw new Ads1299Error("input");
  const channels = config.channels, frameBytes = 3 + channels * 3;
  let scale = null;
  let steps;
  if (config.scale !== void 0) {
    if (!config.scale || typeof config.scale !== "object")
      throw new Ads1299Error("input");
    const { referenceVolts, gain } = config.scale;
    const selected = typeof gain === "number" ? Array(channels).fill(gain) : Array.isArray(gain) && gain.length === channels ? Array.from({ length: channels }, (_, i) => gain[i]) : [];
    if (!Number.isFinite(referenceVolts) || referenceVolts <= 0 || selected.length !== channels || selected.some((n) => !gains.has(n)))
      throw new Ads1299Error("input");
    steps = selected.map((n) => referenceVolts / n / 8388608);
    if (steps.some((n) => !Number.isFinite(n) || n <= 0))
      throw new Ads1299Error("input");
    scale = Object.freeze({ referenceVolts, gains: Object.freeze(selected) });
  }
  const validate = (bytes) => {
    if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length !== frameBytes || bytes[0] >>> 4 !== 12)
      throw new Ads1299Error("format");
  };
  const read = (raw, base, counts, volts, row) => {
    for (let i = 0, offset = base + 3; i < channels; i++, offset += 3) {
      const word = raw[offset] << 16 | raw[offset + 1] << 8 | raw[offset + 2];
      counts[row + i] = word << 8 >> 8;
      if (volts) volts[row + i] = counts[row + i] * steps[i];
    }
    return raw[base] << 16 | raw[base + 1] << 8 | raw[base + 2];
  };
  return Object.freeze({
    channels,
    frameBytes,
    scale,
    decode(bytes) {
      validate(bytes);
      const raw = new Uint8Array(frameBytes), counts = new Int32Array(channels), nominalVolts = steps ? new Float64Array(channels) : void 0;
      raw.set(bytes);
      const word = read(raw, 0, counts, nominalVolts, 0);
      return Object.freeze({
        channels,
        counts,
        nominalVolts,
        scale,
        status: Object.freeze({
          word,
          leadOffPositive: word >>> 12 & 255,
          leadOffNegative: word >>> 4 & 255,
          gpio: word & 15
        }),
        raw,
        nativeClock: null
      });
    },
    decodeBatch(transactions) {
      if (!Array.isArray(transactions) || !transactions.length || transactions.length > 256)
        throw new Ads1299Error("capacity");
      for (const bytes of transactions) validate(bytes);
      const sampleCount = transactions.length, raw = new Uint8Array(frameBytes * sampleCount), counts = new Int32Array(channels * sampleCount), nominalVolts = steps ? new Float64Array(counts.length) : void 0;
      const words = new Uint32Array(sampleCount), leadOffPositive = new Uint8Array(sampleCount), leadOffNegative = new Uint8Array(sampleCount), gpio = new Uint8Array(sampleCount);
      for (let sample = 0; sample < sampleCount; sample++) {
        const bytes = transactions[sample], base = sample * frameBytes;
        raw.set(bytes, base);
        const word = read(raw, base, counts, nominalVolts, sample * channels);
        words[sample] = word;
        leadOffPositive[sample] = word >>> 12 & 255;
        leadOffNegative[sample] = word >>> 4 & 255;
        gpio[sample] = word & 15;
      }
      return Object.freeze({
        channels,
        sampleCount,
        layout: "sample-major",
        counts,
        nominalVolts,
        scale,
        status: Object.freeze({
          words,
          leadOffPositive,
          leadOffNegative,
          gpio
        }),
        raw,
        frameBytes,
        nativeClock: null,
        hardwareLossKnown: false
      });
    }
  });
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

// src/integrations/ads1299/device.ts
function ads1299Device(metric, options) {
  options = { ...options };
  if (!["eeg", "emg", "ecg", "eog"].includes(metric))
    throw new Ads1299Error("input");
  const decoder = createAds1299Decoder(options), max = options.maxBatchFrames ?? 64;
  if (!Number.isInteger(max) || max < 1 || max > 256 || typeof options.connect !== "function")
    throw new Ads1299Error("input");
  const route = {
    select: (batch) => batch,
    start: (c) => c.start?.(),
    stop: (c) => c.stop?.()
  };
  return callbackDevice({
    id: options.id ?? "ads1299-spi",
    transport: options.transport ?? "spi",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    retainedBytes: (batch) => 2048 + batch.raw.byteLength + batch.counts.byteLength + (batch.nominalVolts?.byteLength ?? 0) + batch.status.words.byteLength + batch.status.leadOffPositive.byteLength + batch.status.leadOffNegative.byteLength + batch.status.gpio.byteLength + (batch.capture?.timestamps.byteLength ?? 0),
    connect: (input, callbacks, signal) => {
      const rejected = (error) => {
        callbacks.fail(error);
        throw error;
      };
      let format;
      return options.connect(
        input,
        {
          push(value) {
            try {
              const inputs = value?.transactions;
              if (!Array.isArray(inputs) || inputs.length < 1 || inputs.length > max)
                throw new Ads1299Error("capacity");
              let capture = null;
              if (value.timing !== void 0) {
                const t = value.timing, times = t?.timestamps;
                if (!t || typeof t.clockId !== "string" || !t.clockId.length || t.clockId.length > 256 || ![
                  "host-unix",
                  "host-monotonic",
                  "device",
                  "sample-counter"
                ].includes(t.basis) || ![
                  "seconds",
                  "milliseconds",
                  "nanoseconds",
                  "ticks",
                  "samples"
                ].includes(t.unit) || !(times instanceof Float64Array || times instanceof BigInt64Array) || !(times.buffer instanceof ArrayBuffer) || times.length !== inputs.length || times instanceof Float64Array && !times.every(Number.isFinite))
                  throw new Ads1299Error("input");
                const timestamps = times instanceof Float64Array ? new Float64Array(times) : new BigInt64Array(times);
                capture = Object.freeze({
                  clockId: t.clockId,
                  basis: t.basis,
                  unit: t.unit,
                  timestamps
                });
              }
              const next = capture ? JSON.stringify([
                capture.clockId,
                capture.basis,
                capture.unit,
                capture.timestamps instanceof BigInt64Array ? "int64" : "float64"
              ]) : null;
              if (format !== void 0 && format !== next)
                throw new Ads1299Error("format");
              const batch = decoder.decodeBatch(inputs);
              format = next;
              return callbacks.push(Object.freeze({ ...batch, capture })).catch(rejected);
            } catch (error) {
              callbacks.fail(error);
              return Promise.reject(error);
            }
          },
          fail: callbacks.fail
        },
        signal
      );
    },
    routes: { [metric]: route }
  });
}
export {
  Ads1299Error,
  ads1299Device,
  createAds1299Decoder
};
