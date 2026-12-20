// src/integrations/procomp/biograph/reader.ts
import {
  binaryFile,
  fileBytes,
  checkImportAbort,
  importInteger,
  HealthImportError as E,
  utf8
} from "./binary.js";
import { readCsvStream, CsvImportError } from "./csv.js";
function bioGraphSettings(input) {
  if (!input || !["channel", "interval"].includes(input.mode) || input.sampleRateHz !== void 0 && (!Number.isFinite(input.sampleRateHz) || input.sampleRateHz <= 0 || input.sampleRateHz > 1e7) || input.toleranceSeconds !== void 0 && (input.sampleRateHz === void 0 || !Number.isFinite(input.toleranceSeconds) || input.toleranceSeconds < 0) || input.expectedHeader !== void 0 && (!Array.isArray(input.expectedHeader) || input.expectedHeader.length !== 9 || input.expectedHeader.some(
    (l) => typeof l !== "string" || /[\r\n\0]/.test(l)
  )))
    throw new E("input");
  return Object.freeze({
    ...input,
    expectedHeader: input.expectedHeader === void 0 ? void 0 : Object.freeze([...input.expectedHeader]),
    maxFileBytes: importInteger(
      input.maxFileBytes ?? 256 * 1024 ** 2,
      1,
      8 * 1024 ** 3
    ),
    maxHeaderBytes: importInteger(input.maxHeaderBytes ?? 65536, 9, 1048576),
    maxRows: importInteger(input.maxRows ?? 1e7, 1, 1e9),
    chunkBytes: importInteger(input.chunkBytes ?? 32768, 1, 1048576),
    maxCellChars: importInteger(input.maxCellChars ?? 128, 1, 4096)
  });
}
var numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
async function openBioGraph(input, options) {
  const o = bioGraphSettings(options);
  checkImportAbort(o.signal);
  if (!input || !Number.isSafeInteger(
    input instanceof Uint8Array ? input.byteLength : input.size
  ))
    throw new E("input");
  const size = input instanceof Uint8Array ? input.byteLength : input.size;
  if (size < 1) throw new E("truncated");
  if (size > o.maxFileBytes || input instanceof Uint8Array && size > 64 * 1024 ** 2)
    throw new E("capacity");
  const source = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  if (typeof source.read !== "function") throw new E("input");
  const range = async (offset2, length) => {
    importInteger(offset2, 0, size);
    importInteger(length, 0, Math.min(o.chunkBytes, size - offset2));
    try {
      return new Uint8Array(await fileBytes(source, offset2, length, o.signal));
    } catch (error) {
      if (error instanceof E) throw error;
      throw new E("format", offset2);
    }
  };
  const storage = new Uint8Array(Math.min(size, o.maxHeaderBytes));
  let offset = 0, lines = 0;
  while (lines < 9) {
    if (offset === storage.length)
      throw new E(offset === size ? "truncated" : "capacity", offset);
    const bytes = await range(
      offset,
      Math.min(o.chunkBytes, storage.length - offset)
    );
    let n = 0;
    for (; n < bytes.length; n++)
      if (bytes[n] === 10 && ++lines === 9) {
        n++;
        break;
      }
    storage.set(bytes.subarray(0, n), offset);
    offset += n;
  }
  const headerRaw = storage.slice(0, offset), text = utf8(headerRaw).replace(/^\uFEFF/, ""), headerLines = text.slice(0, -1).split("\n").map((s) => s.endsWith("\r") ? s.slice(0, -1) : s);
  if (headerLines.length !== 9 || headerLines.some((s) => /[\r\0]/.test(s)))
    throw new E("format");
  const markers = ["Export Channel Data", "Interval Data Export"], expected = o.mode === "channel" ? 0 : 1;
  if (!text.includes(markers[expected]) || text.includes(markers[1 - expected]) || o.expectedHeader?.some((l, i) => l !== headerLines[i]))
    throw new E("format");
  const header = Object.freeze({
    layout: "biograph-nine-line-two-column",
    mode: o.mode,
    lines: Object.freeze(headerLines),
    dataOffset: offset,
    fileBytes: size,
    sampleRateHz: o.sampleRateHz ?? null,
    toleranceSeconds: o.toleranceSeconds ?? null,
    encoding: "utf-8"
  });
  let used = false;
  async function* chunks() {
    for (let at = offset; at < size; ) {
      const bytes = await range(at, Math.min(o.chunkBytes, size - at));
      at += bytes.length;
      yield bytes;
    }
  }
  return Object.freeze({
    header,
    headerBytes: () => headerRaw.slice(),
    readBytes: range,
    async *rows() {
      if (used) throw new E("input");
      used = true;
      let previous;
      try {
        for await (const row of readCsvStream(chunks(), {
          kind: "biograph",
          header: false,
          maxBytes: o.maxFileBytes,
          maxRows: o.maxRows,
          maxChunkBytes: o.chunkBytes,
          maxColumns: 2,
          maxCellChars: o.maxCellChars,
          maxRowChars: o.maxCellChars * 2 + 16,
          signal: o.signal
        })) {
          if (row.type !== "row" || row.cells.length !== 2)
            throw new E("format");
          const cells = row.cells, numbers = cells.map(
            (c) => numeric.test(c.trim()) ? Number(c.trim()) : NaN
          );
          if (!numbers.every(Number.isFinite)) throw new E("format");
          const [timeSeconds, value] = numbers;
          if (previous !== void 0 && (timeSeconds < previous || o.toleranceSeconds !== void 0 && Math.abs(timeSeconds - previous - 1 / o.sampleRateHz) > o.toleranceSeconds))
            throw new E("format");
          previous = timeSeconds;
          yield Object.freeze({
            index: row.rowIndex,
            lineStart: row.lineStart + 9,
            lineEnd: row.lineEnd + 9,
            cells,
            timeSeconds,
            value
          });
        }
      } catch (error) {
        if (error instanceof E) throw error;
        if (error instanceof CsvImportError)
          throw new E(error.code === "worker" ? "worker" : error.code);
        throw new E("format");
      }
    }
  });
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/files/owned-input.ts
import {
  HealthImportError,
  importInteger as importInteger2,
  checkImportAbort as checkImportAbort2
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

// src/files/owned-input.ts
function createOwnedFileSession(input, configuration, signal) {
  checkImportAbort2(signal);
  return createOwnedInputSession(
    input,
    {
      ...configuration,
      timeoutMs: importInteger2(configuration.timeoutMs ?? 5e3, 1, 3e5),
      closeTimeoutMs: importInteger2(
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

// src/integrations/procomp/biograph/device.ts
import {
  HealthImportError as E2,
  importInteger as importInteger3
} from "./binary.js";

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

// src/integrations/procomp/biograph/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function settings(input) {
  const o = {
    ...input,
    source: createSource(input.source),
    parser: bioGraphSettings(input.parser),
    blockRows: importInteger3(input.blockRows ?? 256, 1, 4096)
  };
  if (![
    "eeg",
    "emg",
    "ecg",
    "ppg",
    "eda",
    "temperature",
    "respiration",
    "heartRate",
    "hrv"
  ].includes(o.metric) || o.unit !== null && (typeof o.unit !== "string" || !o.unit.trim() || o.unit.length > 256 || o.unit.includes("\0")) || typeof o.open !== "function")
    throw new E2("input");
  return Object.freeze(o);
}
function connectBioGraph(input, options, signal) {
  const o = settings(options);
  const session = createOwnedFileSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (v, life) => {
        const owned = await o.open(v, life);
        if (!owned?.input) throw new E2("input");
        const resource = owned.input instanceof Uint8Array || typeof Blob !== "undefined" && owned.input instanceof Blob ? owned.close === void 0 ? void 0 : owned : owned.input;
        if (resource) {
          if (claimed.has(resource)) throw new LocalDeviceError("busy");
          claimed.add(resource);
        }
        return owned;
      },
      initialize: async (input2, life) => {
        const file = await openBioGraph(input2, { ...o.parser, signal: life });
        return { file, iterator: file.rows(), exhausted: false };
      },
      finalize: async (state) => {
        await state.iterator.return(void 0);
      }
    },
    signal
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().file.header,
    headerBytes: () => session.state().file.headerBytes(),
    readBytes: (offset, length) => session.run((s) => s.file.readBytes(offset, length)),
    read: () => session.run(async (s) => {
      if (s.exhausted) throw new LocalDeviceError("closed");
      const rows = [];
      for (let i = 0; i < o.blockRows; i++) {
        const row = await s.iterator.next();
        if (row.done) {
          s.exhausted = true;
          break;
        }
        rows.push(row.value);
      }
      return {
        source: o.source,
        header: s.file.header,
        rows: Object.freeze(rows),
        clockId: `biograph-export:${JSON.stringify([o.source.targetUserId, o.source.connectionId, o.source.deviceId])}`,
        done: s.exhausted
      };
    }),
    close: session.close
  });
}
function bioGraphDevice(options) {
  const o = settings(options);
  const routes = {
    [o.metric]: {
      read: (c) => c.read(),
      select: (r) => ({
        metric: o.metric,
        unit: o.unit,
        sampleRateHz: r.header.sampleRateHz,
        clock: "export-relative-seconds",
        clockId: r.clockId,
        rows: r.rows,
        done: r.done
      })
    }
  };
  return pullDevice({
    id: "procomp:biograph",
    transport: "file",
    connect: (input, signal) => connectBioGraph(input, o, signal),
    routes,
    isDone: (r) => r.done
  });
}
export {
  bioGraphDevice,
  connectBioGraph,
  openBioGraph
};
