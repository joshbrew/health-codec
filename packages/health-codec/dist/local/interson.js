// src/integrations/interson/types.ts
var IntersonRfError = class extends Error {
  constructor(code) {
    super(`Interson RF ${code}`);
    this.code = code;
    this.name = "IntersonRfError";
  }
  code;
};

// src/integrations/interson/rf.ts
var littleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
function decodeIntersonRf(data, input) {
  if (!(data instanceof Uint8Array) || !(data.buffer instanceof ArrayBuffer) || !input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new IntersonRfError("input");
  const o = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || !["format", "maxRetainedBytes"].includes(k) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new IntersonRfError("input");
    o[k] = d.value;
  }
  const format = o.format;
  if (format !== "seemore-sdk1-rf" && format !== "simpli-array-sdk2-rf")
    throw new IntersonRfError("input");
  const lines = format === "seemore-sdk1-rf" ? 241 : 127, values = lines * 2048, bytes = values * 2, max = o.maxRetainedBytes === void 0 ? 2 * 1024 ** 2 : o.maxRetainedBytes;
  if (typeof max !== "number" || !Number.isSafeInteger(max) || max < 0 || max > 4 * 1024 ** 2)
    throw new IntersonRfError("input");
  if (data.byteLength !== bytes) throw new IntersonRfError("format");
  const retainedBytes = bytes * (littleEndian ? 1 : 2);
  if (retainedBytes > max) throw new IntersonRfError("capacity");
  const raw = new Uint8Array(data);
  let samples;
  if (littleEndian) samples = new Int16Array(raw.buffer);
  else {
    samples = new Int16Array(values);
    const view = new DataView(raw.buffer);
    for (let i = 0; i < values; i++) samples[i] = view.getInt16(i * 2, true);
  }
  return Object.freeze({
    format,
    kind: "rf",
    lines,
    samplesPerLine: 2048,
    shape: Object.freeze([lines, 2048]),
    order: "line-sample",
    unit: "native-digital-counts",
    samples,
    raw,
    retainedBytes
  });
}

// src/api/owned-input.ts
function createOwnedInputSession(input, configuration, signal, errors) {
  const bound = (n, d, max) => {
    const value = n === void 0 ? d : n;
    if (!Number.isSafeInteger(value) || value < 1 || value > max)
      throw errors.create("input");
    return value;
  };
  if (signal.aborted) throw errors.create("aborted");
  const options = { ...configuration }, timeout = bound(options.timeoutMs, 5e3, 3e5), closeTimeout = bound(options.closeTimeoutMs, 2e3, 3e4), life = new AbortController();
  if (typeof options.open !== "function" || typeof options.initialize !== "function")
    throw errors.create("input");
  let cleanupConfirmed = false, upstreamUnconfirmed = false, closed = false, busy = false, owned, state, initialized = false, pending, closing, releasing;
  const release = () => releasing ??= Promise.resolve().then(async () => {
    try {
      const receipt = await owned?.close?.();
      if (receipt && typeof receipt === "object" && "forced" in receipt && receipt.forced !== false)
        throw errors.create("source-error");
    } finally {
      owned = void 0;
    }
  });
  const run = async (operation) => {
    if (closed) throw errors.create("closed");
    if (busy) throw errors.create("busy");
    busy = true;
    const until = performance.now() + timeout;
    let failure, timer, abort = () => {
    };
    const stopped = new Promise((_, reject) => {
      abort = () => {
        failure ??= errors.create("aborted");
        reject(failure);
      };
      life.signal.addEventListener("abort", abort, { once: true });
      timer = setTimeout(() => {
        failure ??= errors.create("deadline");
        closed = true;
        life.abort();
        reject(failure);
      }, timeout);
    });
    const work = (async () => {
      try {
        const value = await operation();
        if (performance.now() >= until) throw errors.create("deadline");
        if (life.signal.aborted) throw failure ?? errors.create("aborted");
        return value;
      } catch (e) {
        if (e && typeof e === "object") {
          const receipt = Object.getOwnPropertyDescriptor(e, "closeResult");
          if (receipt && "value" in receipt && receipt.value && typeof receipt.value === "object") {
            const forced = Object.getOwnPropertyDescriptor(
              receipt.value,
              "forced"
            );
            if (forced && "value" in forced && forced.value === true)
              upstreamUnconfirmed = true;
          }
        }
        throw errors.sanitize(e);
      } finally {
        if (closed && owned) await release();
      }
    })();
    pending = work;
    try {
      return await Promise.race([work, stopped]);
    } catch (e) {
      closed = true;
      life.abort();
      void work.catch(() => {
      });
      throw errors.sanitize(e);
    } finally {
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      void work.then(
        () => {
          busy = false;
          if (pending === work) pending = void 0;
        },
        () => {
          busy = false;
          if (pending === work) pending = void 0;
        }
      );
    }
  };
  const close = () => {
    if (closing) return closing;
    closed = true;
    life.abort();
    signal.removeEventListener("abort", abortOuter);
    const cleanup = (async () => {
      await Promise.resolve();
      const work = pending;
      await work?.catch(() => {
      });
      try {
        if (initialized) await options.finalize?.(state);
      } finally {
        try {
          await release();
        } finally {
          state = void 0;
          initialized = false;
        }
      }
    })();
    return closing = new Promise((resolve) => {
      const timer = setTimeout(() => resolve({ forced: true }), closeTimeout);
      cleanup.then(
        () => {
          clearTimeout(timer);
          cleanupConfirmed = !upstreamUnconfirmed;
          resolve({ forced: upstreamUnconfirmed });
        },
        () => {
          clearTimeout(timer);
          resolve({ forced: true });
        }
      );
    });
  };
  const abortOuter = () => {
    void close();
  };
  signal.addEventListener("abort", abortOuter, { once: true });
  const ready = run(async () => {
    owned = await options.open(input, life.signal);
    if (!owned || !("input" in owned) || owned.close !== void 0 && typeof owned.close !== "function")
      throw errors.create("input");
    if (life.signal.aborted) {
      await release();
      throw errors.create("aborted");
    }
    state = await options.initialize(owned.input, life.signal);
    initialized = true;
  });
  if (signal.aborted) abortOuter();
  return Object.freeze({
    ready,
    get cleanupConfirmed() {
      return cleanupConfirmed;
    },
    get closed() {
      return closed;
    },
    state: () => {
      if (closed || !initialized) throw errors.create("closed");
      return state;
    },
    run: (operation) => run(async () => operation(state, life.signal)),
    close
  });
}

// src/integrations/interson/source-value.ts
function intersonNativeSnapshot(input, limits) {
  let bytes = 0, nodes = 0;
  const active = /* @__PURE__ */ new Set(), buffers = /* @__PURE__ */ new Map();
  const abBytes = Object.getOwnPropertyDescriptor(
    ArrayBuffer.prototype,
    "byteLength"
  ).get, typed = Object.getPrototypeOf(Uint8Array.prototype);
  const tg = (key, v) => Object.getOwnPropertyDescriptor(typed, key).get.call(v);
  const dg = (key, v) => Object.getOwnPropertyDescriptor(DataView.prototype, key).get.call(v);
  const cloneBuffer = (buffer) => {
    let owned = buffers.get(buffer);
    if (!owned) {
      const size = abBytes.call(buffer);
      charge(size);
      owned = new ArrayBuffer(size);
      new Uint8Array(owned).set(new Uint8Array(buffer));
      buffers.set(buffer, owned);
    }
    return owned;
  };
  const charge = (n) => {
    bytes += n;
    if (bytes > limits.bytes) throw new IntersonRfError("capacity");
  };
  const walk = (v, depth) => {
    if (++nodes > limits.nodes || depth > limits.depth) throw new IntersonRfError("capacity");
    if (v === void 0) return v;
    if (v === null || typeof v === "boolean" || typeof v === "number") {
      charge(8);
      return v;
    }
    if (typeof v === "bigint") {
      if (v >= -0x8000000000000000n && v <= 0xffffffffffffffffn) {
        charge(16);
        return v;
      }
      const remaining = limits.bytes - bytes - 8;
      if (remaining < 0) throw new IntersonRfError("capacity");
      const boundary = 1n << BigInt(remaining * 8);
      if (v >= boundary || v <= -boundary) throw new IntersonRfError("capacity");
      charge(8 + Math.ceil(v.toString(16).length / 2));
      return v;
    }
    if (typeof v === "string") {
      charge(v.length * 2 + 16);
      return v;
    }
    if (typeof v !== "object") throw new IntersonRfError("invalid-output");
    if (v instanceof ArrayBuffer) {
      if (Object.getPrototypeOf(v) !== ArrayBuffer.prototype)
        throw new IntersonRfError("invalid-output");
      charge(32);
      return cloneBuffer(v);
    }
    if (ArrayBuffer.isView(v)) {
      const dv = Object.getPrototypeOf(v) === DataView.prototype, buffer = dv ? dg("buffer", v) : tg("buffer", v), offset = dv ? dg("byteOffset", v) : tg("byteOffset", v), size = dv ? dg("byteLength", v) : tg("byteLength", v);
      if (!(buffer instanceof ArrayBuffer)) throw new IntersonRfError("invalid-output");
      charge(32);
      if (dv) return new DataView(cloneBuffer(buffer), offset, size);
      const constructors = [
        Int8Array,
        Uint8Array,
        Uint8ClampedArray,
        Int16Array,
        Uint16Array,
        Int32Array,
        Uint32Array,
        Float32Array,
        Float64Array,
        BigInt64Array,
        BigUint64Array
      ];
      const ctor = constructors.find(
        (c) => Object.getPrototypeOf(v) === c.prototype
      );
      if (!ctor) throw new IntersonRfError("invalid-output");
      return new ctor(
        cloneBuffer(buffer),
        offset,
        size / ctor.BYTES_PER_ELEMENT
      );
    }
    if (active.has(v)) throw new IntersonRfError("invalid-output");
    active.add(v);
    try {
      const array = Array.isArray(v), proto = Object.getPrototypeOf(v);
      if (array ? proto !== Array.prototype : proto !== Object.prototype && proto !== null)
        throw new IntersonRfError("invalid-output");
      const length = array ? v.length : 0;
      if (array && length > limits.nodes - nodes) throw new IntersonRfError("capacity");
      const keys = Reflect.ownKeys(v);
      if (keys.length > limits.nodes - nodes + 1) throw new IntersonRfError("capacity");
      charge(32);
      const out = array ? [] : Object.create(proto);
      if (array) {
        if (length > limits.nodes - nodes) throw new IntersonRfError("capacity");
        if (keys.length !== length + 1) throw new IntersonRfError("invalid-output");
      }
      for (const key of keys) {
        if (array && key === "length") continue;
        const d = Object.getOwnPropertyDescriptor(v, key);
        if (typeof key !== "string" || !d.enumerable || !("value" in d) || array && (!Number.isSafeInteger(Number(key)) || Number(key) < 0 || Number(key) >= length || String(Number(key)) !== key))
          throw new IntersonRfError("invalid-output");
        charge(key.length * 2 + 16);
        Object.defineProperty(out, key, {
          value: walk(d.value, depth + 1),
          enumerable: true,
          writable: false,
          configurable: false
        });
      }
      return Object.freeze(out);
    } finally {
      active.delete(v);
    }
  };
  return { value: walk(input, 0), bytes };
}

// src/integrations/interson/source.ts
function intersonFields(input, allowed) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw new IntersonRfError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !allowed.includes(key) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new IntersonRfError("input");
    out[key] = d.value;
  }
  return out;
}
var intersonSourceKeys = [
  "format",
  "open",
  "maxRetainedBytes",
  "timeoutMs",
  "closeTimeoutMs",
  "maxNativeBytes",
  "maxNativeNodes",
  "maxNativeDepth"
];
var intersonBound = (n, d, max, min = 1) => {
  const value = n === void 0 ? d : n;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max)
    throw new IntersonRfError("input");
  return value;
};
function intersonSourceOptions(input) {
  const o = intersonFields(input, intersonSourceKeys);
  if (typeof o.open !== "function" || o.format !== "seemore-sdk1-rf" && o.format !== "simpli-array-sdk2-rf")
    throw new IntersonRfError("input");
  return Object.freeze({
    format: o.format,
    open: o.open,
    maxRetainedBytes: intersonBound(o.maxRetainedBytes, 2097152, 4194304, 0),
    timeoutMs: intersonBound(o.timeoutMs, 15e3, 3e5),
    closeTimeoutMs: intersonBound(o.closeTimeoutMs, 2e3, 3e4),
    maxNativeBytes: intersonBound(o.maxNativeBytes, 65536, 16777216, 0),
    maxNativeNodes: intersonBound(o.maxNativeNodes, 1024, 16384),
    maxNativeDepth: intersonBound(o.maxNativeDepth, 8, 16, 0)
  });
}
async function openIntersonRfSource(input, configuration, signal = new AbortController().signal) {
  const o = intersonSourceOptions(configuration);
  let framesRead = 0, emptyPulls = 0, ended = false;
  const profile = Object.freeze({
    format: o.format,
    kind: "rf",
    lines: o.format === "seemore-sdk1-rf" ? 241 : 127,
    samplesPerLine: 2048,
    byteOrder: "little-endian",
    unit: "native-digital-counts",
    route: "supplied-source"
  });
  const owner = createOwnedInputSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (setup, life) => {
        const source = await o.open(setup, life);
        return {
          input: source,
          ...source && typeof source.close === "function" ? { close: () => source.close() } : {}
        };
      },
      initialize: async (source) => {
        if (!source || typeof source.read !== "function" || typeof source.close !== "function" || source.format !== o.format)
          throw new IntersonRfError("invalid-output");
        return source;
      }
    },
    signal,
    {
      create: (code) => new IntersonRfError(code),
      sanitize: (error) => error instanceof IntersonRfError ? error : new IntersonRfError("source-error")
    }
  );
  let closing, lastCloseResult;
  const close = () => closing ??= owner.close().then((r) => lastCloseResult = r);
  try {
    await owner.ready;
  } catch (error) {
    const receipt = await close();
    const failure = new IntersonRfError(error instanceof IntersonRfError ? error.code : "source-error");
    Object.defineProperty(failure, "closeResult", { value: receipt });
    Object.defineProperty(failure, "cleanupConfirmed", {
      get: () => owner.cleanupConfirmed
    });
    throw failure;
  }
  const end = () => Object.freeze({
    kind: "end",
    profile,
    frame: null,
    native: void 0,
    nativeRetainedBytes: 0,
    done: true
  });
  return Object.freeze({
    profile,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state(),
      get lastCloseResult() {
        return lastCloseResult;
      },
      get cleanupConfirmed() {
        return owner.cleanupConfirmed;
      }
    }),
    close,
    async read() {
      let result;
      try {
        result = await owner.run(async (source, life) => {
          if (ended) return end();
          if (source.format !== o.format) throw new IntersonRfError("invalid-output");
          const packet = await source.read(life);
          if (life.aborted) throw new IntersonRfError("aborted");
          if (packet === null) return null;
          if (!packet || typeof packet !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(packet)))
            throw new IntersonRfError("invalid-output");
          const data = /* @__PURE__ */ Object.create(null);
          for (const key of Reflect.ownKeys(packet)) {
            const d = Object.getOwnPropertyDescriptor(packet, key);
            if (typeof key !== "string" || !["kind", "data", "native", "done"].includes(key) || !d.enumerable || !("value" in d))
              throw new IntersonRfError("invalid-output");
            data[key] = d.value;
          }
          if (data.kind === "end") {
            if (Reflect.ownKeys(data).length !== 1)
              throw new IntersonRfError("invalid-output");
            return end();
          }
          if (data.kind !== "rf" && data.kind !== "event" || Object.hasOwn(data, "done") && typeof data.done !== "boolean" || data.kind === "event" && (Reflect.ownKeys(data).length !== 2 || !Object.hasOwn(data, "native")))
            throw new IntersonRfError("invalid-output");
          const frame = data.kind === "rf" ? decodeIntersonRf(data.data, {
            format: o.format,
            maxRetainedBytes: o.maxRetainedBytes
          }) : null, native = intersonNativeSnapshot(
            data.native,
            {
              bytes: o.maxNativeBytes,
              nodes: o.maxNativeNodes,
              depth: o.maxNativeDepth
            }
          );
          if (life.aborted) throw new IntersonRfError("aborted");
          return Object.freeze({
            kind: data.kind,
            profile,
            frame,
            native: native.value,
            nativeRetainedBytes: native.bytes,
            done: data.done === true
          });
        });
      } catch (error) {
        if (owner.closed) await close();
        throw error;
      }
      if (owner.closed) throw new IntersonRfError("closed");
      if (result === null) emptyPulls++;
      else {
        if (result.frame) framesRead++;
        if (result.done) ended = true;
      }
      return result;
    },
    stats: () => Object.freeze({
      framesRead,
      emptyPulls,
      ended,
      cachedFrames: 0,
      closed: owner.closed
    })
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
        const raw = await route.read(s.connection);
        check(s);
        if (raw === null) {
          s.emptyPulls++;
          await wait(s, pause);
          pause = Math.min(pause * 2, maxWait);
          continue;
        }
        pause = firstWait;
        const end = options.isDone?.(raw);
        if (end !== void 0 && typeof end !== "boolean") {
          void Promise.resolve(end).catch(() => {
          });
          throw new LocalDeviceError("invalid-output");
        }
        const done = end === true;
        const data = route.select(raw, s.connection);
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
        yield healthReading(data, route.raw ? route.raw(raw) : raw);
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

// src/integrations/interson/device.ts
function intersonRfDevice(input) {
  const selected = intersonFields(input, [
    ...intersonSourceKeys,
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSkippedReadings"
  ]);
  const { emptyPollMs, maxEmptyPollMs, maxSkippedReadings, ...sourceOptions } = selected;
  const options = intersonSourceOptions(
    sourceOptions
  ), firstWait = intersonBound(emptyPollMs, 10, 1e3);
  let previous, failed;
  return pullDevice({
    id: "interson-rf-source",
    transport: "native",
    emptyPollMs: firstWait,
    maxEmptyPollMs: intersonBound(maxEmptyPollMs, 250, 5e3, firstWait),
    maxSkippedReadings: intersonBound(maxSkippedReadings, 64, 4096),
    connect: async (setup, signal) => {
      if (failed && !failed.cleanupConfirmed || previous?.closed && previous.api.lastCloseResult?.forced && !previous.api.cleanupConfirmed) {
        const busy = new IntersonRfError("busy");
        Object.defineProperty(busy, "closeResult", { value: { forced: true } });
        throw busy;
      }
      try {
        const connection = await openIntersonRfSource(setup, options, signal);
        previous = connection;
        failed = void 0;
        return connection;
      } catch (error) {
        if (error instanceof IntersonRfError && error.closeResult?.forced) failed = error;
        throw error;
      }
    },
    isDone: (reading) => reading.done,
    routes: {
      imaging: {
        read: (c) => c.read(),
        select: (r) => r.kind === "rf" || r.done ? r.frame : void 0
      },
      events: { read: (c) => c.read(), select: (r) => r },
      profile: {
        readerKey: "profile",
        read: async (c) => ({
          kind: "profile",
          profile: c.profile,
          frame: null,
          native: void 0,
          nativeRetainedBytes: 0,
          done: true
        }),
        select: (r) => r.profile
      }
    }
  });
}
export {
  IntersonRfError,
  decodeIntersonRf,
  intersonRfDevice,
  openIntersonRfSource
};
