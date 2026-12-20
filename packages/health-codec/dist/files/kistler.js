// src/integrations/kistler/types.ts
var KistlerError = class extends Error {
  constructor(code, offset = 0) {
    super(`Kistler ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "KistlerError";
  }
  code;
  offset;
};

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/kistler/options.ts
function kistlerObject(v, keys) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new KistlerError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new KistlerError("input");
    if (d.value !== void 0) out[k] = d.value;
  }
  return out;
}
function bound(v, fallback, min, max) {
  const n = v === void 0 ? fallback : v;
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new KistlerError("input");
  return n;
}
function validateKistlerDatOptions(input) {
  const o = kistlerObject(input, [
    "profile",
    "source",
    "signal",
    "batchRows",
    "maxRows",
    "maxFileBytes",
    "maxMemoryBytes",
    "maxBatchBytes",
    "timeoutMs",
    "closeTimeoutMs"
  ]);
  if (o.profile !== "observed-dll1-planar-f32-le" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new KistlerError("input");
  const s = kistlerObject(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  for (const k of ["targetUserId", "connectionId", "deviceId", "transport"])
    if (typeof s[k] !== "string" || !s[k].trim() || s[k].length > 256 || /[\x00-\x1f\x7f]/.test(s[k]))
      throw new KistlerError("input");
  return Object.freeze({
    profile: "observed-dll1-planar-f32-le",
    source: createSource(s),
    signal: o.signal,
    batchRows: bound(o.batchRows, 256, 1, 4096),
    maxRows: bound(o.maxRows, 1e6, 0, 1e7),
    maxFileBytes: bound(o.maxFileBytes, 268435456, 32, 8 * 1024 ** 3),
    maxMemoryBytes: bound(o.maxMemoryBytes, 67108864, 32, 268435456),
    maxBatchBytes: bound(o.maxBatchBytes, 1048576, 32, 16777216),
    timeoutMs: bound(o.timeoutMs, 15e3, 1, 3e5),
    closeTimeoutMs: bound(o.closeTimeoutMs, 2e3, 1, 3e4)
  });
}

// src/integrations/kistler/reader.ts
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
      sanitize: (error) => error instanceof HealthImportError || error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")
    }
  );
}

// src/integrations/kistler/header.ts
import { HealthImportError as E } from "./binary.js";
var view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
var text = (b) => Array.from(b, (n) => String.fromCharCode(n)).join("");
async function readKistlerHeader(read, maxRows) {
  const chunks = [];
  let at = 0;
  const take = async (n) => {
    if (!Number.isSafeInteger(n) || n < 0 || at + n > 65536)
      throw new E("capacity", at);
    const b = await read(at, n);
    chunks.push(b);
    at += n;
    return b;
  };
  const prefix = await take(32), pv = view(prefix);
  if (pv.getInt32(0, true) !== 2) throw new E("unsupported");
  if (pv.getInt32(16, true) !== 1 || pv.getInt32(20, true) !== 3)
    throw new E("unsupported", 16);
  const middle = await take(34), general = await take(56), g = view(general);
  const channels2 = g.getInt32(0, true), rows = g.getInt32(4, true), rate = g.getFloat64(16, true), resolution = g.getInt32(12, true);
  if (channels2 !== 8) throw new E("unsupported", 66);
  if (rows < 0 || !Number.isFinite(rate) || rate <= 0)
    throw new E("format", 66);
  if (rows > maxRows) throw new E("capacity", 70);
  const generalText = text(await take(g.getUint16(54, true))), deviceOffset = at, fixed = await take(64), d = view(fixed);
  if (d.getInt32(12, true) !== channels2 || d.getInt32(16, true) !== rows || d.getInt32(24, true) !== resolution || !Object.is(d.getFloat64(28, true), rate))
    throw new E("format", deviceOffset);
  const string = async () => text(await take((await take(1))[0]));
  const strings = Object.freeze([
    await string(),
    await string(),
    await string()
  ]);
  const geometry = await take(92), q = view(geometry);
  const amplifierStrings = Object.freeze([
    await string(),
    await string(),
    await string()
  ]);
  const tail = await take(368), t = view(tail), raw = new Uint8Array(at);
  let offset = 0;
  for (const b of chunks) {
    raw.set(b, offset);
    offset += b.length;
  }
  const words = (v, n, start = 0) => Object.freeze(
    Array.from({ length: n }, (_, i) => v.getInt32(start + i * 4, true))
  );
  const doubles = (start) => Object.freeze(
    Array.from({ length: 16 }, (_, i) => t.getFloat64(start + i * 8, true))
  );
  return Object.freeze({
    profile: "observed-dll1-planar-f32-le",
    marker: 2,
    tableDimensions: Object.freeze([1, 3]),
    prefixWords: words(pv, 4),
    tableValues: Object.freeze([
      pv.getInt32(28, true),
      view(middle).getInt32(0, true),
      view(middle).getInt32(4, true)
    ]),
    channels: 8,
    sampleCount: rows,
    sampleRate: rate,
    resolutionWord: resolution,
    generalWord8: g.getInt32(8, true),
    generalWords24: words(g, 7, 24),
    generalWord52: g.getUint16(52, true),
    generalText,
    deviceOffset,
    device: Object.freeze({
      fixedWords: words(d, 16),
      strings,
      contactStart: q.getInt32(0, true),
      contactEnd: q.getInt32(4, true),
      valueAfterContact: q.getFloat64(8, true),
      wordAfterContact: q.getInt32(16, true),
      geometryValues: Object.freeze([
        q.getFloat64(20, true),
        q.getFloat64(28, true),
        q.getFloat64(36, true),
        q.getFloat64(44, true)
      ]),
      zValues: Object.freeze([
        q.getFloat64(76, true),
        q.getFloat64(84, true)
      ]),
      amplifierStrings,
      outputValue: t.getFloat64(0, true),
      scaleValues: doubles(8),
      rangeValues: doubles(136),
      raw: raw.subarray(deviceOffset)
    }),
    dataOffset: at,
    layout: "channel-major",
    raw
  });
}

// src/integrations/kistler/reader.ts
var safe = (e) => {
  if (e instanceof KistlerError) return e;
  const code = e?.code;
  return new KistlerError(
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
async function openKistlerDat(input, options) {
  const o = validateKistlerDatOptions(options), signal = o.signal ?? new AbortController().signal;
  if (signal.aborted) throw new KistlerError("aborted");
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
        const size = file.size;
        if (size > o.maxFileBytes) throw new E2("capacity");
        const read = async (at, n) => {
          if (file.size !== size) throw new E2("format", at);
          const b = await fileBytes(file, at, n, signal2);
          if (file.size !== size || b.buffer.byteLength > 65536)
            throw new E2("format", at);
          return b.slice();
        };
        const header = await readKistlerHeader(read, o.maxRows), end = header.dataOffset + header.sampleCount * 32;
        if (end !== size)
          throw new E2(
            end > size ? "truncated" : "unsupported",
            header.dataOffset
          );
        return { file, size, header, row: 0 };
      }
    },
    signal
  );
  try {
    await owner.ready;
  } catch (e) {
    await owner.close();
    throw safe(e);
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
        throw safe(e);
      }
    },
    async read() {
      try {
        return await owner.run(async (s, signal2) => {
          if (s.row === s.header.sampleCount) return null;
          const rows = Math.min(
            o.batchRows,
            Math.floor(o.maxBatchBytes / 32),
            s.header.sampleCount - s.row
          ), raw = new Uint8Array(rows * 32), ranges = [];
          for (let channel = 0; channel < 8; channel++) {
            const fileOffset = s.header.dataOffset + (channel * s.header.sampleCount + s.row) * 4, length = rows * 4, batchByteOffset = channel * length;
            if (s.file.size !== s.size) throw new E2("format", fileOffset);
            const b = await fileBytes(s.file, fileOffset, length, signal2);
            if (s.file.size !== s.size || b.buffer.byteLength > o.maxBatchBytes)
              throw new E2("format", fileOffset);
            raw.set(b, batchByteOffset);
            ranges.push(
              Object.freeze({ channel, fileOffset, length, batchByteOffset })
            );
          }
          const v = new DataView(raw.buffer), values = new Float32Array(rows * 8), finite = new Uint8Array(rows * 8);
          for (let j = 0; j < values.length; j++) {
            values[j] = v.getFloat32(j * 4, true);
            finite[j] = Number.isFinite(values[j]) ? 1 : 0;
          }
          const rowStart = s.row;
          s.row += rows;
          return {
            source: o.source,
            header: s.header,
            rowStart,
            rows,
            shape: Object.freeze([8, rows]),
            layout: "channel-major",
            values,
            finite,
            raw,
            ranges: Object.freeze(ranges),
            done: s.row === s.header.sampleCount
          };
        });
      } catch (e) {
        const error = safe(e);
        if (error.code !== "busy") await owner.close();
        throw error;
      }
    },
    async close() {
      return { ...await owner.close(), hostSourceClosed: false };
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

// src/integrations/kistler/device.ts
function channels(v, units) {
  if (!Array.isArray(v) || Object.getPrototypeOf(v) !== Array.prototype || v.length < 1 || v.length > 8 || Reflect.ownKeys(v).length !== v.length + 1)
    throw new KistlerError("input");
  const seen = /* @__PURE__ */ new Set(), out = [];
  for (let j = 0; j < v.length; j++) {
    const d = Object.getOwnPropertyDescriptor(v, String(j));
    if (!d?.enumerable || !("value" in d)) throw new KistlerError("input");
    const b = kistlerObject(d.value, ["channel", "unit", "axis"]);
    if (!Number.isSafeInteger(b.channel) || b.channel < 0 || b.channel > 7 || seen.has(b.channel) || !units.includes(b.unit) || b.axis !== void 0 && (typeof b.axis !== "string" || !b.axis.length || b.axis.length > 32 || /[\x00-\x1f\x7f]/.test(b.axis)))
      throw new KistlerError("input");
    seen.add(b.channel);
    out.push(
      Object.freeze({
        channel: b.channel,
        unit: b.unit,
        ...b.axis === void 0 ? {} : { axis: b.axis }
      })
    );
  }
  return Object.freeze(out);
}
function identity(h) {
  if (!h || !Array.isArray(h.tableDimensions) || h.tableDimensions.length !== 2 || !h.device || !Array.isArray(h.device.strings) || h.device.strings.length !== 3)
    throw new KistlerError("format");
  for (let j = 0; j < 3; j++)
    if (typeof h.device.strings[j] !== "string" || h.device.strings[j].length > 255)
      throw new KistlerError("format");
  return [
    h.profile,
    h.marker,
    h.tableDimensions[0],
    h.tableDimensions[1],
    h.channels,
    h.sampleCount,
    h.sampleRate,
    h.resolutionWord,
    h.deviceOffset,
    h.dataOffset,
    h.layout,
    h.device.strings[0],
    h.device.strings[1],
    h.device.strings[2]
  ];
}
async function metadata(h) {
  const raw = h?.raw;
  if (!(raw instanceof Uint8Array) || !(raw.buffer instanceof ArrayBuffer) || raw.buffer.byteLength > 65536 || raw.length > 65536)
    throw new KistlerError("format");
  const parsed = await readKistlerHeader(async (at, n) => {
    if (at + n > raw.length) throw new KistlerError("format");
    return raw.slice(at, at + n);
  }, 1e7);
  const same = (a, b) => {
    if (b instanceof Uint8Array)
      return a instanceof Uint8Array && a.buffer instanceof ArrayBuffer && a.buffer.byteLength <= 65536 && a.length === b.length && b.every((n, j) => a[j] === n);
    if (Array.isArray(b))
      return Array.isArray(a) && a.length === b.length && b.every((n, j) => same(a[j], n));
    if (b && typeof b === "object")
      return !!a && typeof a === "object" && Object.entries(b).every(
        ([k, v]) => same(a[k], v)
      );
    return Object.is(a, b);
  };
  if (!same(h, parsed)) throw new KistlerError("format");
  return h;
}
function kistlerDatDevice(mapping, options) {
  const selected = kistlerObject(mapping, [
    "activity",
    "profile",
    "force",
    "torque"
  ]), o = kistlerObject(options, ["connect"]);
  if (!Object.keys(selected).length || typeof o.connect !== "function")
    throw new KistlerError("input");
  for (const k of ["activity", "profile"])
    if (k in selected && selected[k] !== true) throw new KistlerError("input");
  const binds = {};
  if ("force" in selected)
    binds.force = channels(selected.force, ["N", "kN", "lbf", "kgf"]);
  if ("torque" in selected)
    binds.torque = channels(selected.torque, [
      "N*m",
      "N*mm",
      "lbf*in",
      "lbf*ft"
    ]);
  if (binds.force?.some((f) => binds.torque?.some((t) => t.channel === f.channel)))
    throw new KistlerError("input");
  const states = /* @__PURE__ */ new WeakMap();
  const next = async (c) => {
    const s = states.get(c), r = await c.read();
    if (!r)
      throw new KistlerError(
        s.nextRow === s.header.sampleCount ? "closed" : "format"
      );
    const id = identity(r.header);
    if (id.length !== s.identity.length || id.some((n, j) => !Object.is(n, s.identity[j])) || ["targetUserId", "connectionId", "deviceId", "transport"].some(
      (k) => r.source[k] !== s.source[k]
    ) || r.layout !== "channel-major" || !Number.isSafeInteger(r.rows) || r.rows < 1 || r.rows > 4096 || r.rowStart !== s.nextRow || s.nextRow + r.rows > s.header.sampleCount || r.done !== (s.nextRow + r.rows === s.header.sampleCount) || !Array.isArray(r.shape) || r.shape.length !== 2 || r.shape[0] !== 8 || r.shape[1] !== r.rows || !(r.values instanceof Float32Array) || !(r.values.buffer instanceof ArrayBuffer) || r.values.buffer.byteLength > 16777216 || r.values.length !== 8 * r.rows || !(r.finite instanceof Uint8Array) || !(r.finite.buffer instanceof ArrayBuffer) || r.finite.buffer.byteLength > 16777216 || r.finite.length !== r.values.length || !(r.raw instanceof Uint8Array) || !(r.raw.buffer instanceof ArrayBuffer) || r.raw.buffer.byteLength > 16777216 || r.raw.length !== r.rows * 32 || !Array.isArray(r.ranges) || r.ranges.length !== 8)
      throw new KistlerError("format");
    for (let ch = 0; ch < 8; ch++) {
      const q = r.ranges[ch];
      if (!q || q.channel !== ch || q.fileOffset !== s.header.dataOffset + (ch * s.header.sampleCount + s.nextRow) * 4 || q.length !== r.rows * 4 || q.batchByteOffset !== ch * r.rows * 4)
        throw new KistlerError("format");
    }
    s.nextRow += r.rows;
    return r;
  };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      k === "profile" ? {
        read: async (c) => states.get(c).header,
        select: (h) => h
      } : {
        read: next,
        select: (r) => k === "activity" ? r : {
          source: r.source,
          header: r.header,
          rowStart: r.rowStart,
          rows: r.rows,
          layout: r.layout,
          stride: r.rows,
          values: r.values,
          finite: r.finite,
          ranges: r.ranges,
          channels: binds[k],
          done: r.done
        }
      }
    ])
  );
  return pullDevice({
    id: "kistler-dat",
    transport: "file",
    connect: o.connect,
    routes,
    validate: async (c) => {
      const h = await metadata(c.metadata()), source = validateKistlerDatOptions({
        profile: "observed-dll1-planar-f32-le",
        source: c.source
      }).source;
      states.set(c, {
        header: h,
        identity: Object.freeze(identity(h)),
        source,
        nextRow: 0
      });
    },
    isDone: (r) => "done" in r && r.done
  });
}
export {
  KistlerError,
  kistlerDatDevice,
  openKistlerDat,
  validateKistlerDatOptions
};
