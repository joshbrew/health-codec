// src/integrations/amti/reader.ts
import {
  binaryFile,
  fileBytes,
  HealthImportError as E2
} from "./binary.js";

// src/files/owned-input.ts
import {
  HealthImportError,
  importInteger,
  checkImportAbort
} from "./binary.js";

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

// src/api/owned-input.ts
function createOwnedInputSession(input, configuration, signal, errors) {
  const bound2 = (n, d, max) => {
    const value = n === void 0 ? d : n;
    if (!Number.isSafeInteger(value) || value < 1 || value > max)
      throw errors.create("input");
    return value;
  };
  if (signal.aborted) throw errors.create("aborted");
  const options = { ...configuration }, timeout = bound2(options.timeoutMs, 5e3, 3e5), closeTimeout = bound2(options.closeTimeoutMs, 2e3, 3e4), life = new AbortController();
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

// src/files/owned-input.ts
function createOwnedFileSession(input, configuration, signal) {
  checkImportAbort(signal);
  return createOwnedInputSession(
    input,
    {
      ...configuration,
      timeoutMs: importInteger(configuration.timeoutMs ?? 5e3, 1, 3e5),
      closeTimeoutMs: importInteger(
        configuration.closeTimeoutMs ?? 2e3,
        1,
        3e4
      )
    },
    signal,
    {
      create: (code) => code === "closed" || code === "busy" || code === "source-error" ? new LocalDeviceError(code) : new HealthImportError(code),
      sanitize: (error2) => error2 instanceof HealthImportError || error2 instanceof LocalDeviceError ? error2 : new LocalDeviceError("source-error")
    }
  );
}

// src/integrations/amti/header.ts
import { HealthImportError as E } from "./binary.js";
var view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
var text = (b, at, n) => {
  let s = "";
  for (const v of b.subarray(at, at + n)) {
    if (v === 0) break;
    s += String.fromCharCode(v);
  }
  return s;
};
function amtiMain(raw) {
  if (raw.length !== 968) throw new E("format");
  const v = view(raw), i = (n) => v.getInt32(n, true), d = (n) => v.getFloat64(n, true);
  if (i(0) !== 968) throw new E("unsupported");
  return Object.freeze({
    size_header: 968,
    num_of_plats: i(4),
    num_of_instrs: i(8),
    name: text(raw, 12, 100),
    test_date: text(raw, 112, 12),
    sub_dob: text(raw, 124, 12),
    weight: d(136),
    height: d(144),
    sex: text(raw, 152, 4),
    trl_num: i(156),
    trl_lth: d(160),
    zmth: i(168),
    wtmth: i(172),
    delayks: i(176),
    trigmth: i(180),
    trigchan: i(184),
    pre_trig: i(188),
    post_trig: i(192),
    trigval: d(196),
    rate: i(208),
    protocol: text(raw, 212, 150),
    test_type: text(raw, 362, 200),
    cmnfl: text(raw, 562, 150),
    trldscfl: text(raw, 712, 150),
    test_by: text(raw, 862, 100),
    units: i(964),
    raw
  });
}
function instrument(raw) {
  const v = view(raw), i = (n) => v.getInt32(n, true), f = (n) => v.getFloat32(n, true), a = (at, n, int = false) => Object.freeze(
    Array.from(
      { length: n },
      (_, j) => int ? i(at + 4 * j) : f(at + 4 * j)
    )
  );
  if (i(0) !== 948) throw new E("unsupported");
  if (i(32) < 1 || i(32) > 32) throw new E("format");
  return Object.freeze({
    size_header: 948,
    ser_num: i(4),
    layout_num: i(8),
    model: text(raw, 12, 20),
    num_chans: i(32),
    tr_strt_chan: i(36),
    tr_end_chan: i(40),
    data_strt_chan: i(44),
    data_end_chan: i(48),
    length: f(52),
    width: f(56),
    offset: a(60, 3),
    sens: a(72, 32),
    chans: a(200, 32, true),
    coord: a(328, 16),
    interdist: a(392, 3),
    ampgain: a(404, 32),
    extvoltage: a(532, 32),
    acqrange: a(660, 32),
    zero_period: f(788),
    latency_period: f(792),
    trigger_time: f(796),
    end_time: f(800),
    post_trig_time: f(804),
    zero: a(808, 32, true),
    rate: i(936),
    trig_val: f(940),
    end_val: f(944),
    raw
  });
}
function amtiHeader(raw, maxRows) {
  if (!(raw instanceof Uint8Array) || !(raw.buffer instanceof ArrayBuffer) || raw.length < 1920 || raw.length > 61644 || raw.buffer.byteLength > 61644)
    throw new E("format");
  if (view(raw).getInt32(0, true) !== 105) throw new E("unsupported");
  const main = amtiMain(raw.subarray(4, 972)), count = main.num_of_plats + main.num_of_instrs;
  if (main.num_of_plats < 0 || main.num_of_instrs < 0 || count < 1 || count > 64 || raw.length !== 972 + 948 * count)
    throw new E("format");
  const instruments = Object.freeze(
    Array.from(
      { length: count },
      (_, j) => instrument(raw.subarray(972 + j * 948, 972 + (j + 1) * 948))
    )
  );
  const sampleCount = main.trl_lth * main.rate;
  if (main.rate <= 0 || !Number.isFinite(main.trl_lth) || main.trl_lth < 0 || !Number.isSafeInteger(sampleCount))
    throw new E("format");
  if (sampleCount > maxRows) throw new E("capacity");
  return Object.freeze({
    profile: "bsf105-968-948-le",
    version: 105,
    main,
    instruments,
    channels: instruments.reduce((n, i) => n + i.num_chans, 0),
    sampleCount,
    dataOffset: raw.length,
    raw
  });
}
function validateAmtiBsfHeader(h) {
  let parsed;
  try {
    parsed = amtiHeader(h?.raw, 1e7);
  } catch {
    throw new E("format");
  }
  const same = (a, b) => {
    if (b instanceof Uint8Array)
      return a instanceof Uint8Array && a.buffer instanceof ArrayBuffer && a.buffer.byteLength <= 61644 && a.length === b.length && b.every((n, j) => a[j] === n);
    if (Array.isArray(b))
      return Array.isArray(a) && a.length === b.length && b.every((n, j) => same(a[j], n));
    if (b && typeof b === "object")
      return !!a && typeof a === "object" && Object.entries(b).every(
        ([k, v]) => same(a[k], v)
      );
    return Object.is(a, b);
  };
  if (!same(h, parsed)) throw new E("format");
  return h;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/amti/types.ts
var AmtiError = class extends Error {
  constructor(code, offset = 0) {
    super(`AMTI ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "AmtiError";
  }
  code;
  offset;
};

// src/integrations/amti/options.ts
function amtiObject(value, keys) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new AmtiError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new AmtiError("input");
    if (d.value !== void 0) out[k] = d.value;
  }
  return out;
}
var bound = (v, fallback, min, max) => {
  const n = v === void 0 ? fallback : v;
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new AmtiError("input");
  return n;
};
function validateAmtiBsfOptions(input) {
  const o = amtiObject(input, [
    "profile",
    "source",
    "signal",
    "batchRows",
    "maxFileBytes",
    "maxMemoryBytes",
    "maxBatchBytes",
    "maxInstruments",
    "maxRows",
    "timeoutMs",
    "closeTimeoutMs"
  ]);
  if (o.profile !== "bsf105-968-948-le" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new AmtiError("input");
  const s = amtiObject(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (typeof s[key] !== "string" || !s[key].trim() || s[key].length > 256 || /[\x00-\x1f\x7f]/.test(s[key]))
      throw new AmtiError("input");
  return Object.freeze({
    profile: "bsf105-968-948-le",
    source: createSource(s),
    signal: o.signal,
    batchRows: bound(o.batchRows, 256, 1, 4096),
    maxFileBytes: bound(o.maxFileBytes, 268435456, 972, 8 * 1024 ** 3),
    maxMemoryBytes: bound(o.maxMemoryBytes, 67108864, 972, 268435456),
    maxBatchBytes: bound(o.maxBatchBytes, 1048576, 256, 16777216),
    maxInstruments: bound(o.maxInstruments, 16, 1, 64),
    maxRows: bound(o.maxRows, 1e6, 0, 1e7),
    timeoutMs: bound(o.timeoutMs, 15e3, 1, 3e5),
    closeTimeoutMs: bound(o.closeTimeoutMs, 2e3, 1, 3e4)
  });
}

// src/integrations/amti/reader.ts
var error = (e) => {
  if (e instanceof AmtiError) return e;
  const code = e?.code;
  return new AmtiError(
    [
      "input",
      "format",
      "capacity",
      "truncated",
      "unsupported",
      "aborted",
      "deadline",
      "closed",
      "busy",
      "transport"
    ].includes(code ?? "") ? code : "transport",
    e instanceof E2 && Number.isSafeInteger(e.offset) && e.offset >= 0 ? e.offset : 0
  );
};
async function openAmtiBsf(input, options) {
  const o = validateAmtiBsfOptions(options), signal = o.signal ?? new AbortController().signal;
  if (signal.aborted) throw new AmtiError("aborted");
  const owner = createOwnedFileSession(
    input,
    {
      open: () => ({ input }),
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (input2, signal2) => {
        let file;
        if (input2 instanceof Uint8Array) {
          if (!(input2.buffer instanceof ArrayBuffer) || input2.buffer.byteLength > o.maxMemoryBytes || input2.length > o.maxFileBytes)
            throw new E2("capacity");
          file = binaryFile(input2);
        } else if (typeof Blob !== "undefined" && input2 instanceof Blob) {
          if (input2.size > o.maxFileBytes) throw new E2("capacity");
          file = binaryFile(input2);
        } else file = input2;
        if (!file || typeof file.read !== "function" || !Number.isSafeInteger(file.size) || file.size < 0)
          throw new E2("input");
        if (file.size < 972) throw new E2("truncated");
        const size = file.size;
        if (size > o.maxFileBytes) throw new E2("capacity");
        const read = async (at, n2) => {
          const b = await fileBytes(file, at, n2, signal2);
          if (file.size !== size || b.buffer.byteLength > Math.max(972 + 948 * o.maxInstruments, o.maxBatchBytes))
            throw new E2("format", at);
          return b.slice();
        };
        const prefix = await read(0, 972), v = new DataView(prefix.buffer);
        if (v.getInt32(0, true) !== 105) throw new E2("unsupported");
        const m = amtiMain(prefix.subarray(4)), count = m.num_of_plats + m.num_of_instrs;
        if (m.num_of_plats < 0 || m.num_of_instrs < 0 || count < 1)
          throw new E2("format");
        if (count > o.maxInstruments) throw new E2("capacity");
        const n = 972 + 948 * count;
        if (n > size) throw new E2("truncated");
        const raw = new Uint8Array(n);
        raw.set(prefix);
        raw.set(await read(972, 948 * count), 972);
        const header = amtiHeader(raw, o.maxRows), dataBytes = header.sampleCount * header.channels * 8;
        if (!Number.isSafeInteger(dataBytes) || header.channels * 8 > o.maxBatchBytes)
          throw new E2("capacity");
        if (n + dataBytes !== size)
          throw new E2(n + dataBytes > size ? "truncated" : "format", n);
        return { file, size, header, row: 0 };
      }
    },
    signal
  );
  try {
    await owner.ready;
  } catch (e) {
    await owner.close();
    throw error(e);
  }
  return Object.freeze({
    source: o.source,
    get closed() {
      return owner.closed;
    },
    metadata() {
      try {
        return owner.state().header;
      } catch (e) {
        throw error(e);
      }
    },
    async read() {
      try {
        return await owner.run(async (s, signal2) => {
          if (s.row === s.header.sampleCount) return null;
          if (s.file.size !== s.size) throw new E2("format");
          const rows = Math.min(
            o.batchRows,
            Math.floor(o.maxBatchBytes / (s.header.channels * 8)),
            s.header.sampleCount - s.row
          ), length = rows * s.header.channels * 8, at = s.header.dataOffset + s.row * s.header.channels * 8;
          const b = await fileBytes(s.file, at, length, signal2);
          if (s.file.size !== s.size || b.buffer.byteLength > o.maxBatchBytes)
            throw new E2("format", at);
          const raw = b.slice(), v = new DataView(raw.buffer), values = new Float64Array(rows * s.header.channels), finite = new Uint8Array(values.length);
          for (let j = 0; j < values.length; j++) {
            values[j] = v.getFloat64(j * 8, true);
            finite[j] = Number.isFinite(values[j]) ? 1 : 0;
          }
          const rowStart = s.row;
          s.row += rows;
          return {
            source: o.source,
            header: s.header,
            rowStart,
            rows,
            shape: Object.freeze([rows, s.header.channels]),
            values,
            finite,
            raw,
            done: s.row === s.header.sampleCount
          };
        });
      } catch (e) {
        const failure = error(e);
        if (failure.code !== "busy") await owner.close();
        throw failure;
      }
    },
    async close() {
      const r = await owner.close();
      return { ...r, hostSourceClosed: false };
    }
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
  function close(s, error2 = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error2;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error2) => {
    void close(
      s,
      error2 instanceof LocalDeviceError ? error2 : new LocalDeviceError("source-error")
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
    } catch (error2) {
      fail(s, error2);
      throw error2;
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
      } catch (error2) {
        if (!s.connection && error2 && typeof error2 === "object") {
          const receipt = Object.getOwnPropertyDescriptor(error2, "closeResult");
          if (receipt && "value" in receipt) s.lastClose = receipt.value;
        }
        await close(s).catch(() => {
        });
        throw error2;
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

// src/integrations/amti/device.ts
function columns(value, units) {
  if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype || value.length < 1 || value.length > 2048 || Reflect.ownKeys(value).length !== value.length + 1)
    throw new AmtiError("input");
  const seen = /* @__PURE__ */ new Set(), out = [];
  for (let j = 0; j < value.length; j++) {
    const d = Object.getOwnPropertyDescriptor(value, String(j));
    if (!d?.enumerable || !("value" in d)) throw new AmtiError("input");
    const b = amtiObject(d.value, ["column", "unit", "axis"]);
    if (!Number.isSafeInteger(b.column) || b.column < 0 || b.column > 2047 || seen.has(b.column) || !units.includes(b.unit) || b.axis !== void 0 && (typeof b.axis !== "string" || !b.axis.length || b.axis.length > 32 || /[\x00-\x1f\x7f]/.test(b.axis)))
      throw new AmtiError("input");
    seen.add(b.column);
    out.push(
      Object.freeze({
        column: b.column,
        unit: b.unit,
        ...b.axis === void 0 ? {} : { axis: b.axis }
      })
    );
  }
  return Object.freeze(out);
}
function identity(h) {
  return [
    h.profile,
    h.version,
    h.channels,
    h.sampleCount,
    h.dataOffset,
    h.main.rate,
    h.main.trl_lth,
    h.main.units,
    ...h.instruments.flatMap((i) => [
      i.ser_num,
      i.layout_num,
      i.model,
      i.num_chans,
      i.data_strt_chan,
      i.data_end_chan
    ])
  ];
}
function amtiBsfDevice(mapping, options) {
  const selected = amtiObject(mapping, [
    "activity",
    "profile",
    "force",
    "torque"
  ]), o = amtiObject(options, ["connect"]);
  if (!Object.keys(selected).length || typeof o.connect !== "function")
    throw new AmtiError("input");
  for (const key of ["activity", "profile"])
    if (key in selected && selected[key] !== true) throw new AmtiError("input");
  const binds = {};
  if ("force" in selected)
    binds.force = columns(selected.force, ["N", "kN", "lbf", "kgf"]);
  if ("torque" in selected)
    binds.torque = columns(selected.torque, [
      "N*m",
      "N*mm",
      "lbf*in",
      "lbf*ft"
    ]);
  if (binds.force?.some((f) => binds.torque?.some((t) => t.column === f.column)))
    throw new AmtiError("input");
  const states = /* @__PURE__ */ new WeakMap();
  const next = async (c) => {
    const s = states.get(c), r = await c.read();
    if (!r)
      throw new AmtiError(
        s.nextRow === s.header.sampleCount ? "closed" : "format"
      );
    const id = identity(r.header);
    if (id.length !== s.identity.length || id.some((v, j) => !Object.is(v, s.identity[j])) || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => r.source[k] !== s.source[k]
    ) || !Number.isSafeInteger(r.rows) || r.rows < 1 || r.rows > 4096 || r.rowStart !== s.nextRow || s.nextRow + r.rows > s.header.sampleCount || r.done !== (s.nextRow + r.rows === s.header.sampleCount) || !Array.isArray(r.shape) || r.shape.length !== 2 || r.shape[0] !== r.rows || r.shape[1] !== s.header.channels || !(r.values instanceof Float64Array) || !(r.values.buffer instanceof ArrayBuffer) || r.values.buffer.byteLength > 16777216 || r.values.length !== r.rows * s.header.channels || !(r.finite instanceof Uint8Array) || !(r.finite.buffer instanceof ArrayBuffer) || r.finite.buffer.byteLength > 16777216 || r.finite.length !== r.values.length || !(r.raw instanceof Uint8Array) || !(r.raw.buffer instanceof ArrayBuffer) || r.raw.buffer.byteLength > 16777216 || r.raw.length !== r.values.length * 8)
      throw new AmtiError("format");
    s.nextRow += r.rows;
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((key) => [
      key,
      key === "profile" ? {
        read: async (c) => states.get(c).header,
        select: (h) => h
      } : {
        read: next,
        select: (r) => key === "activity" ? r : {
          source: r.source,
          header: r.header,
          rowStart: r.rowStart,
          rows: r.rows,
          stride: r.header.channels,
          values: r.values,
          finite: r.finite,
          channels: binds[key],
          done: r.done
        }
      }
    ])
  );
  return pullDevice({
    id: "amti-bsf105",
    transport: "file",
    connect: o.connect,
    routes,
    validate: (c) => {
      const h = validateAmtiBsfHeader(c.metadata());
      if (h.profile !== "bsf105-968-948-le" || h.version !== 105 || !Number.isSafeInteger(h.channels) || h.channels < 1 || h.channels > 2048 || !Number.isSafeInteger(h.sampleCount) || h.sampleCount < 0 || h.sampleCount > 1e7 || h.instruments.reduce((n, i) => n + i.num_chans, 0) !== h.channels)
        throw new AmtiError("format");
      for (const b of [...binds.force ?? [], ...binds.torque ?? []])
        if (b.column >= h.channels) throw new AmtiError("input");
      states.set(c, {
        header: h,
        identity: Object.freeze(identity(h)),
        source: createSource(c.source),
        nextRow: 0
      });
    },
    isDone: (r) => "done" in r && r.done
  });
}
export {
  AmtiError,
  amtiBsfDevice,
  openAmtiBsf,
  validateAmtiBsfOptions
};
