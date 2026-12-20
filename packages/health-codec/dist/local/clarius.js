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
function healthReading(data, raw2 = data, standard) {
  return { data, raw: raw2, ...standard === void 0 ? {} : { standard } };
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

// src/integrations/clarius/cast.ts
var bad = () => {
  throw new LocalDeviceError("invalid-output");
};
var cap = () => {
  throw new LocalDeviceError("capacity");
};
var int = (n, min = -2147483648, max = 2147483647) => typeof n === "number" && Number.isInteger(n) && n >= min && n <= max ? n : bad();
function number(n) {
  return typeof n === "number" ? n : bad();
}
function stamp(n) {
  return typeof n === "bigint" && n >= -(1n << 63n) && n < 1n << 63n ? n : bad();
}
function object(v, keys) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return bad();
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return bad();
  const out = /* @__PURE__ */ Object.create(null);
  if (Reflect.ownKeys(v).length !== keys.length) return bad();
  for (const k of keys) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (!d || !("value" in d)) return bad();
    out[k] = d.value;
  }
  return out;
}
function list(v, max) {
  if (!Array.isArray(v) || v.length > max) return bad();
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) return bad();
    out.push(d.value);
  }
  return out;
}
function castLimits(o = {}) {
  const bounded2 = (n, d, max) => {
    if (n === void 0) return d;
    return int(n, 1, max);
  };
  return Object.freeze({
    maxFrameBytes: bounded2(o.maxFrameBytes, 16 * 1024 ** 2, 64 * 1024 ** 2),
    maxPositions: bounded2(o.maxPositions, 256, 8192),
    maxTextBytes: bounded2(o.maxTextBytes, 16384, 1048576)
  });
}
function pos(v) {
  const n = object(v, [
    "tm",
    "gx",
    "gy",
    "gz",
    "ax",
    "ay",
    "az",
    "mx",
    "my",
    "mz",
    "qw",
    "qx",
    "qy",
    "qz"
  ]);
  for (const k of Object.keys(n))
    n[k] = k === "tm" ? stamp(n[k]) : number(n[k]);
  return Object.freeze(n);
}
function tgc(v) {
  const a = list(v, 10);
  if (a.length !== 10) return bad();
  return Object.freeze(
    a.map((v2) => {
      const n = object(v2, ["depth", "gain"]);
      return Object.freeze({ depth: number(n.depth), gain: number(n.gain) });
    })
  );
}
var processed = [
  "width",
  "height",
  "bitsPerPixel",
  "imageSize",
  "micronsPerPixel",
  "originX",
  "originY",
  "tm",
  "angle",
  "fps",
  "overlay",
  "format",
  "tgc"
];
var raw = [
  "lines",
  "samples",
  "bitsPerSample",
  "axialSize",
  "lateralSize",
  "samplingRate",
  "vsound",
  "tm",
  "jpeg",
  "rf",
  "angle",
  "fps",
  "tgc"
];
var spectral = [
  "lines",
  "samples",
  "bitsPerSample",
  "period",
  "micronsPerSample",
  "velocityPerSample",
  "pw"
];
var integerKeys = /* @__PURE__ */ new Set([
  "width",
  "height",
  "bitsPerPixel",
  "imageSize",
  "overlay",
  "format",
  "lines",
  "samples",
  "bitsPerSample",
  "jpeg",
  "rf",
  "pw"
]);
function captureClariusCastEvent(event, limits = {}) {
  const lim = castLimits(limits);
  const d = event && typeof event === "object" ? Object.getOwnPropertyDescriptor(event, "kind") : void 0;
  if (!d || !("value" in d)) return bad();
  const kind = d.value;
  if (kind === "processed" || kind === "raw" || kind === "spectral") {
    const e = object(
      event,
      kind === "spectral" ? ["kind", "info", "data"] : ["kind", "info", "data", "positions"]
    );
    const n = object(
      e.info,
      kind === "processed" ? processed : kind === "raw" ? raw : spectral
    );
    for (const k of Object.keys(n))
      n[k] = k === "tgc" ? tgc(n[k]) : k === "tm" ? stamp(n[k]) : integerKeys.has(k) ? int(n[k]) : number(n[k]);
    let bytes;
    if (kind === "processed") {
      int(n.width, 0);
      int(n.height, 0);
      int(n.imageSize, 0);
      int(n.format, 0, 3);
      if (n.format === 0 || n.format === 1) {
        const bpp = n.format === 0 ? 32 : 8;
        if (n.bitsPerPixel !== bpp) return bad();
        bytes = BigInt(n.width) * BigInt(n.height) * BigInt(bpp / 8);
        if (bytes !== BigInt(n.imageSize)) return bad();
      } else bytes = BigInt(n.imageSize);
    } else {
      int(n.lines, 0);
      int(n.samples, 0);
      const bits = int(n.bitsPerSample, 1, 64);
      if (bits % 8 !== 0) return bad();
      if (kind === "raw") int(n.jpeg, 0);
      bytes = kind === "raw" && n.jpeg > 0 ? BigInt(n.jpeg) : BigInt(n.lines) * BigInt(n.samples) * BigInt(bits / 8);
    }
    if (bytes > BigInt(lim.maxFrameBytes)) return cap();
    if (!(e.data instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && e.data.buffer instanceof SharedArrayBuffer)
      return bad();
    if (e.data.byteLength !== Number(bytes)) return bad();
    const positions = kind === "spectral" ? void 0 : Object.freeze(list(e.positions, lim.maxPositions).map(pos));
    const out = {
      kind,
      info: Object.freeze(n),
      data: new Uint8Array(e.data),
      ...positions ? { positions } : {}
    };
    return Object.freeze(out);
  }
  if (kind === "imu") {
    const e = object(event, ["kind", "position"]);
    return Object.freeze({ kind, position: pos(e.position) });
  }
  if (kind === "ready") {
    const e = object(event, ["kind", "stream", "timestamp", "size"]);
    return Object.freeze({
      kind,
      stream: int(e.stream),
      timestamp: stamp(e.timestamp),
      size: int(e.size, 0)
    });
  }
  if (kind === "freeze") {
    const e = object(event, ["kind", "state"]);
    return Object.freeze({ kind, state: int(e.state) });
  }
  if (kind === "button") {
    const e = object(event, ["kind", "button", "clicks"]);
    return Object.freeze({
      kind,
      button: int(e.button),
      clicks: int(e.clicks)
    });
  }
  if (kind === "progress") {
    const e = object(event, ["kind", "progress"]);
    return Object.freeze({ kind, progress: int(e.progress) });
  }
  if (kind === "error") {
    const e = object(event, ["kind", "message"]);
    if (typeof e.message !== "string") return bad();
    if (e.message.length > lim.maxTextBytes || new TextEncoder().encode(e.message).byteLength > lim.maxTextBytes)
      return cap();
    return Object.freeze({ kind, message: e.message });
  }
  return bad();
}
function clariusCastEventBytes(e) {
  if (e.kind === "processed" || e.kind === "raw")
    return e.data.buffer.byteLength + 1024 + e.positions.length * 128;
  if (e.kind === "spectral") return e.data.buffer.byteLength + 1024;
  if (e.kind === "error") return 128 + e.message.length * 2;
  return 256;
}

// src/integrations/clarius/cast-device.ts
function clariusCastDevice(options) {
  if (typeof options?.connect !== "function") throw new LocalDeviceError("invalid-output");
  const lim = castLimits(options), connect = options.connect;
  const routes = castRoutes();
  return callbackDevice({
    id: "clarius:cast13.1",
    transport: "native",
    routes,
    retainedBytes: clariusCastEventBytes,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes ?? 32 * 1024 ** 2,
    bufferWhileIdle: options.bufferWhileIdle,
    async connect(input, sink, signal) {
      let failed = false;
      const fail = (error) => {
        failed = true;
        sink.fail(error);
      };
      const emit = (event) => {
        if (failed || signal.aborted) return;
        try {
          const snapshot = captureClariusCastEvent(event, lim);
          void sink.push(snapshot).catch(fail);
        } catch (error) {
          fail(error);
        }
      };
      const image = (kind, data, info, npos, positions) => {
        if (failed || signal.aborted) return;
        try {
          if (!Number.isInteger(npos) || npos < 0 || npos > lim.maxPositions || npos === 0 && positions !== null && (!Array.isArray(positions) || positions.length !== 0) || npos > 0 && (!Array.isArray(positions) || positions.length !== npos)) {
            fail(new LocalDeviceError("invalid-output"));
            return;
          }
          emit({
            kind,
            data,
            info,
            positions: positions ?? []
          });
        } catch (error) {
          fail(error);
        }
      };
      const callbacks = Object.freeze({
        newProcessedImageFn: (data, info, n, pos2) => image("processed", data, info, n, pos2),
        newRawImageFn: (data, info, n, pos2) => image("raw", data, info, n, pos2),
        newSpectralImageFn: (data, info) => emit({ kind: "spectral", data, info }),
        newImuDataFn: (position) => emit({ kind: "imu", position }),
        newImageReadyFn: (stream, timestamp, size) => emit({ kind: "ready", stream, timestamp, size }),
        freezeFn: (state) => emit({ kind: "freeze", state }),
        buttonFn: (button, clicks) => emit({ kind: "button", button, clicks }),
        progressFn: (progress) => emit({ kind: "progress", progress }),
        errorFn: (message) => emit({ kind: "error", message }),
        fail
      });
      const c = await connect(input, callbacks, signal);
      if (c.headerVersion !== "13.1.0" || c.closed) {
        await c.close();
        throw new LocalDeviceError("invalid-output");
      }
      return c;
    }
  });
}
function castRoutes() {
  return {
    events: { select: (e) => e },
    imaging: {
      select: (e) => e.kind === "processed" || e.kind === "raw" || e.kind === "spectral" ? e : void 0
    },
    accelerometer: {
      select: (e) => e.kind === "imu" ? axes(e, "a", "g-normalized") : void 0
    },
    gyroscope: {
      select: (e) => e.kind === "imu" ? axes(e, "g", "rad/s") : void 0
    },
    magnetometer: {
      select: (e) => e.kind === "imu" ? axes(e, "m", "earth-field-normalized") : void 0
    }
  };
}
function axes(e, key, unit) {
  return Object.freeze({
    x: e.position[`${key}x`],
    y: e.position[`${key}y`],
    z: e.position[`${key}z`],
    unit,
    timestampNs: e.position.tm
  });
}

// src/api/pull.ts
var bounded = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RangeError("Invalid pull source limits");
  return n;
};
function pullDevice(options) {
  options = { ...options };
  const firstWait = bounded(options.emptyPollMs ?? 10, 1, 1e3), maxWait = bounded(options.maxEmptyPollMs ?? 250, firstWait, 5e3), maxSkip = bounded(options.maxSkippedReadings ?? 64, 1, 4096);
  if (typeof options.connect !== "function" || options.validate !== void 0 && typeof options.validate !== "function" || options.isDone !== void 0 && typeof options.isDone !== "function")
    throw new TypeError("Invalid pull source");
  const routes = /* @__PURE__ */ new Map();
  for (const [key, value] of Object.entries(options.routes ?? {})) {
    if (!Object.hasOwn(healthGetters, key) || !value || typeof value.read !== "function" || typeof value.select !== "function" || value.raw !== void 0 && typeof value.raw !== "function" || value.readerKey !== void 0 && (typeof value.readerKey !== "string" || !value.readerKey.length || value.readerKey.length > 256 || value.readerKey.includes("\0")))
      throw new TypeError("Invalid pull route");
    routes.set(key, Object.freeze({ ...value }));
  }
  if (!routes.size) throw new TypeError("At least one pull route required");
  let current;
  function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(
      s,
      error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    ).catch(() => {
    });
  };
  const check = (s) => {
    if (s.closed || s.connection?.closed)
      throw s.error ?? new LocalDeviceError("closed");
  };
  function wait(s, ms) {
    return new Promise((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        s.life.signal.removeEventListener("abort", abort);
        reject(s.error ?? new LocalDeviceError("aborted"));
      };
      const timer = setTimeout(() => {
        s.life.signal.removeEventListener("abort", abort);
        resolve();
      }, ms);
      s.life.signal.addEventListener("abort", abort, { once: true });
      if (s.life.signal.aborted) abort();
    });
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.connection !== context.session || !route)
      throw new LocalDeviceError("closed");
    check(s);
    const readerKey = route.readerKey ?? "";
    if (s.readers.has(readerKey)) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.readers.add(readerKey);
    const abort = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      let pause = firstWait, skipped = 0;
      for (; ; ) {
        check(s);
        s.pulls++;
        const raw2 = await route.read(s.connection);
        check(s);
        if (raw2 === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw2);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw2, s.connection);
        if (data && typeof data.then === "function")
          throw new LocalDeviceError("invalid-output");
        if (data === void 0) {
          s.ignored++;
          if (done) return;
          if (++skipped > maxSkip) throw new LocalDeviceError("capacity");
          continue;
        }
        skipped = 0;
        s.delivered++;
        yield healthReading(data, route.raw ? route.raw(raw2) : raw2);
        if (done) return;
      }
    } catch (error) {
      fail(s, error);
      throw error;
    } finally {
      context.signal.removeEventListener("abort", abort);
      s.readers.delete(readerKey);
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
      if (!current?.connection) throw new LocalDeviceError("closed");
      check(current);
      return current.connection;
    },
    stats: () => Object.freeze({
      pulls: current?.pulls ?? 0,
      emptyPulls: current?.emptyPulls ?? 0,
      ignored: current?.ignored ?? 0,
      delivered: current?.delivered ?? 0
    }),
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  return Object.freeze({
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (current && (current.opening || current.closePending || !current.closed))
        throw new LocalDeviceError("busy");
      const s = {
        closed: false,
        readers: /* @__PURE__ */ new Set(),
        opening: true,
        closePending: false,
        life: new AbortController(),
        pulls: 0,
        emptyPulls: 0,
        ignored: 0,
        delivered: 0
      };
      current = s;
      const abort = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", abort, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const result = options.connect(input, s.life.signal);
        s.connection = result && typeof result.then === "function" ? await result : result;
        if (s.closed || context.signal.aborted) {
          s.lastClose = await s.connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.life.signal.addEventListener(
          "abort",
          () => {
            void close(s).catch(() => {
            });
          },
          { once: true }
        );
        await s.connection.ready;
        check(s);
        await options.validate?.(s.connection, input);
        check(s);
        return healthReady(s.connection);
      } catch (error) {
        if (!s.connection && error && typeof error === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        s.opening = false;
        context.signal.removeEventListener("abort", abort);
      }
    },
    async disconnect(context) {
      if (current?.connection === context.session) await close(current);
    }
  });
}

// src/integrations/clarius/cast-source.ts
function clariusCastSourceDevice(options) {
  if (typeof options?.connect !== "function") throw new LocalDeviceError("invalid-output");
  const connect = options.connect;
  const routes = Object.fromEntries(
    Object.entries(castRoutes()).map(([k, route]) => [
      k,
      { read: (c) => c.read(), select: route.select }
    ])
  );
  return pullDevice({
    id: "clarius:cast13.1-source",
    transport: "native",
    routes,
    connect,
    validate(c) {
      if (c.headerVersion !== "13.1.0") throw new LocalDeviceError("invalid-output");
    }
  });
}
export {
  captureClariusCastEvent,
  clariusCastDevice,
  clariusCastEventBytes,
  clariusCastSourceDevice
};
