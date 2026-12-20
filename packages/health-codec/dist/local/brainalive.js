// src/integrations/brainalive/codec.ts
var BrainAliveError = class extends Error {
  constructor(code) {
    super(`BrainAlive ${code}`);
    this.code = code;
    this.name = "BrainAliveError";
  }
  code;
};
function bytes(value) {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new BrainAliveError("input");
}
function createBrainAliveDecoder(options = {}) {
  let scale = null;
  if (options.scale !== void 0) {
    const s = options.scale;
    if (!s || !Number.isFinite(s.referenceVolts) || s.referenceVolts <= 0 || s.referenceVolts > 100 || !Number.isInteger(s.referenceRaw) || s.referenceRaw < 0 || s.referenceRaw > 65535 || !Number.isInteger(s.internalGain) || s.internalGain < 1 || s.internalGain > 255 || !Number.isInteger(s.externalGain) || s.externalGain < 1 || s.externalGain > 255)
      throw new BrainAliveError("input");
    scale = Object.freeze({
      referenceVolts: s.referenceVolts,
      referenceRaw: s.referenceRaw,
      internalGain: s.internalGain,
      externalGain: s.externalGain
    });
  }
  return Object.freeze({
    decode(input) {
      bytes(input);
      if (input.length === 8) {
        if (input[0] !== 10 || input[2] !== 7 || input[7] !== 13)
          throw new BrainAliveError("format");
        const raw2 = new Uint8Array(input), result = Object.freeze({
          kind: "configuration",
          internalGain: raw2[3],
          externalGain: raw2[4],
          referenceRaw: raw2[5] << 8 | raw2[6],
          raw: raw2
        });
        if (scale && (scale.internalGain !== result.internalGain || scale.externalGain !== result.externalGain || scale.referenceRaw !== result.referenceRaw))
          throw new BrainAliveError("configuration");
        return result;
      }
      if (input.length !== 220) throw new BrainAliveError("format");
      const raw = new Uint8Array(input), view = new DataView(raw.buffer), counts = new Int32Array(40), accel = new Int16Array(15), gyro = new Int16Array(15), counters = new Uint8Array(5), markers = new Uint8Array(5), nominalMicrovolts = scale ? new Float64Array(40) : void 0;
      const step = scale ? scale.referenceVolts * 1e6 / (scale.internalGain * scale.externalGain * 8388607) : 0;
      for (let sample = 0; sample < 5; sample++) {
        const offset = sample * 44;
        for (let channel = 0; channel < 8; channel++) {
          const p = offset + 4 + channel * 3, word = raw[p] << 16 | raw[p + 1] << 8 | raw[p + 2], value = word << 8 >> 8, index = sample * 8 + channel;
          counts[index] = value;
          if (nominalMicrovolts) nominalMicrovolts[index] = value * step;
        }
        for (let axis = 0; axis < 3; axis++) {
          accel[sample * 3 + axis] = view.getInt16(
            offset + 28 + axis * 2,
            false
          );
          gyro[sample * 3 + axis] = view.getInt16(
            offset + 34 + axis * 2,
            false
          );
        }
        counters[sample] = raw[offset + 41];
        markers[sample] = raw[offset + 42];
      }
      return Object.freeze({
        kind: "signal",
        sampleCount: 5,
        eeg: Object.freeze({
          layout: "sample-major",
          channels: 8,
          sampleCount: 5,
          counts,
          nominalMicrovolts
        }),
        accelerometer: Object.freeze({
          layout: "sample-major",
          channels: 3,
          sampleCount: 5,
          counts: accel,
          unit: "unknown"
        }),
        gyroscope: Object.freeze({
          layout: "sample-major",
          channels: 3,
          sampleCount: 5,
          counts: gyro,
          unit: "unknown"
        }),
        counters,
        markers,
        scale,
        raw,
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
      const bytes2 = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes2 > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes: bytes2, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes2;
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

// src/api/notification.ts
function notificationDevice(id, options, createDecoder, select) {
  options = { ...options };
  if (typeof options.connect !== "function")
    throw new TypeError("Notification source requires connect");
  const states = /* @__PURE__ */ new WeakMap();
  const routes = Object.fromEntries(
    Object.entries(select).map(([metric, project]) => [
      metric,
      {
        select: project,
        async start(c) {
          const state = states.get(c);
          if (!state) throw new Error("Notification source closed");
          state.decoder.reset?.();
          state.active = true;
          try {
            await c.start?.();
          } catch (error) {
            state.active = false;
            throw error;
          }
        },
        async stop(c) {
          const state = states.get(c);
          if (state) state.active = false;
          const native = await c.stop?.();
          return { native, decoder: state?.decoder.stats?.() };
        }
      }
    ])
  );
  return callbackDevice({
    id: options.id ?? id,
    transport: options.transport ?? "host-notification",
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    // Decoder outputs are fixed-format and <8KiB including all backing arrays; this conservative bound includes metadata.
    retainedBytes: () => 8192,
    routes,
    async connect(input, callbacks, signal) {
      const state = { decoder: createDecoder(), active: false };
      const stopWithError = (error) => {
        state.active = false;
        callbacks.fail(error);
      };
      const fail = (error) => {
        stopWithError(error);
        throw error;
      };
      const c = await options.connect(
        input,
        {
          push(bytes2) {
            if (!state.active) return Promise.resolve();
            try {
              return callbacks.push(state.decoder.decode(bytes2)).catch(fail);
            } catch (error) {
              stopWithError(error);
              return Promise.reject(error);
            }
          },
          fail: stopWithError
        },
        signal
      );
      states.set(c, state);
      return c;
    }
  });
}

// src/integrations/brainalive/device.ts
function brainAliveDevice(options) {
  const config = {
    ...options,
    scale: options.scale ? { ...options.scale } : void 0
  };
  createBrainAliveDecoder(config);
  return notificationDevice(
    "brainalive",
    options,
    () => createBrainAliveDecoder(config),
    {
      eeg: (r) => r.kind === "signal" ? r.eeg : void 0,
      accelerometer: (r) => r.kind === "signal" ? r.accelerometer : void 0,
      gyroscope: (r) => r.kind === "signal" ? r.gyroscope : void 0,
      events: (r) => r
    }
  );
}
export {
  BrainAliveError,
  brainAliveDevice,
  createBrainAliveDecoder
};
