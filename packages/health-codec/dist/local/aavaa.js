// src/integrations/aavaa/codec.ts
var AavaaV3Error = class extends Error {
  constructor(code) {
    super(`AAVAA V3 ${code}`);
    this.code = code;
    this.name = "AavaaV3Error";
  }
  code;
};
function bytes(value, min, max) {
  if (!(value instanceof Uint8Array) || !(value.buffer instanceof ArrayBuffer))
    throw new AavaaV3Error("input");
  if (value.length < min) throw new AavaaV3Error("format");
  if (value.length > max) throw new AavaaV3Error("capacity");
}
function decodeAavaaV3Status(input) {
  bytes(input, 2, 244);
  if (input[1] !== 64) throw new AavaaV3Error("format");
  const raw = new Uint8Array(input);
  return Object.freeze({ kind: "status", raw, body: raw.subarray(1) });
}
function createAavaaV3Decoder(options) {
  if (!options || !["little", "big"].includes(options.floatByteOrder) || !["little", "big"].includes(options.tickByteOrder))
    throw new AavaaV3Error("input");
  const wireFormat = Object.freeze({
    floatByteOrder: options.floatByteOrder,
    tickByteOrder: options.tickByteOrder,
    rotationByteOrder: "big"
  });
  let scale = null;
  if (options.scale !== void 0) {
    const s = options.scale;
    if (!s || !Number.isFinite(s.referenceVolts) || s.referenceVolts <= 0 || s.referenceVolts > 100 || !Number.isFinite(s.gain) || s.gain <= 0 || s.gain > 1e6)
      throw new AavaaV3Error("input");
    scale = Object.freeze({ referenceVolts: s.referenceVolts, gain: s.gain });
  }
  const floatLittle = wireFormat.floatByteOrder === "little", tickLittle = wireFormat.tickByteOrder === "little", step = scale ? scale.referenceVolts / (8388607 * scale.gain) * 1e6 : 0;
  let pending = new Uint8Array(0), failed = false, notifications = 0, frames = 0;
  function decodeFrames(input) {
    bytes(input, 47, 47 * 256);
    if (input.length % 47) throw new AavaaV3Error("format");
    for (let offset = 0; offset < input.length; offset += 47)
      if (input[offset] !== 160 || input[offset + 46] !== 192)
        throw new AavaaV3Error("format");
    const raw = new Uint8Array(input), view = new DataView(raw.buffer), sampleCount = raw.length / 47, values = new Float32Array(sampleCount * 8), words = new Int16Array(sampleCount * 3), counters = new Uint8Array(sampleCount), batteryBytes = new Uint8Array(sampleCount), imuStatus = new Uint8Array(sampleCount), ticks = new Uint32Array(sampleCount), nominalMicrovolts = scale ? new Float64Array(sampleCount * 8) : void 0;
    for (let sample = 0; sample < sampleCount; sample++) {
      const offset = sample * 47;
      for (let channel = 0; channel < 8; channel++) {
        const index = sample * 8 + channel, value = view.getFloat32(offset + 2 + channel * 4, floatLittle);
        values[index] = value;
        if (nominalMicrovolts) nominalMicrovolts[index] = value * step;
      }
      for (let axis = 0; axis < 3; axis++)
        words[sample * 3 + axis] = view.getInt16(offset + 34 + axis * 2, false);
      counters[sample] = raw[offset + 1];
      batteryBytes[sample] = raw[offset + 40];
      imuStatus[sample] = raw[offset + 41];
      ticks[sample] = view.getUint32(offset + 42, tickLittle);
    }
    return Object.freeze({
      sampleCount,
      electrical: Object.freeze({
        layout: "sample-major",
        sampleCount,
        channels: 8,
        values,
        unit: "unknown",
        nominalMicrovolts
      }),
      rotation: Object.freeze({
        layout: "sample-major",
        sampleCount,
        channels: 3,
        words,
        unit: "unknown"
      }),
      counters,
      batteryBytes,
      imuStatus,
      ticks,
      nominalTickSeconds: 1e-5,
      scale,
      wireFormat,
      raw,
      hardwareLossKnown: false
    });
  }
  return Object.freeze({
    decodeFrames,
    decode(input) {
      if (failed) throw new AavaaV3Error("failed");
      try {
        bytes(input, 2, 244);
        const prefixBytes = input.length === 244 ? 3 : 1, raw = new Uint8Array(input), payload = raw.subarray(prefixBytes), joined = new Uint8Array(pending.length + payload.length);
        joined.set(pending);
        joined.set(payload, pending.length);
        const count = Math.floor(joined.length / 47), length = count * 47;
        if (joined.length && joined[0] !== 160)
          throw new AavaaV3Error("format");
        const batch = count ? decodeFrames(joined.subarray(0, length)) : null;
        const tail = joined.subarray(length);
        if (tail.length && tail[0] !== 160) throw new AavaaV3Error("format");
        pending = tail.slice();
        notifications++;
        frames += count;
        return Object.freeze({
          kind: "signal-notification",
          raw,
          prefixBytes,
          batch,
          pendingBytes: pending.length
        });
      } catch (error) {
        failed = true;
        pending = new Uint8Array(0);
        throw error;
      }
    },
    /** Validate a finite capture. A common getter may stop mid-record; inspect stop diagnostics instead of silently treating it as complete. */
    finish() {
      if (failed) throw new AavaaV3Error("failed");
      if (pending.length) {
        failed = true;
        pending = new Uint8Array(0);
        throw new AavaaV3Error("truncated");
      }
    },
    /** Only reset at an explicit source acquisition boundary; never use this to hide corrupt live data. */
    reset() {
      pending = new Uint8Array(0);
      failed = false;
      notifications = 0;
      frames = 0;
    },
    stats() {
      return Object.freeze({
        pendingBytes: pending.length,
        failed,
        notifications,
        frames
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

// src/integrations/aavaa/device.ts
function aavaaV3Device(metric, options) {
  if (!["eeg", "emg", "ecg", "eog"].includes(metric))
    throw new AavaaV3Error("input");
  const config = {
    floatByteOrder: options.floatByteOrder,
    tickByteOrder: options.tickByteOrder,
    scale: options.scale ? { ...options.scale } : void 0
  };
  createAavaaV3Decoder(config);
  const selected = (r) => r.batch?.electrical;
  const routes = {
    [metric]: selected,
    events: (r) => r
  };
  return notificationDevice(
    "aavaa-v3",
    options,
    () => createAavaaV3Decoder(config),
    routes
  );
}
export {
  AavaaV3Error,
  aavaaV3Device,
  createAavaaV3Decoder,
  decodeAavaaV3Status
};
