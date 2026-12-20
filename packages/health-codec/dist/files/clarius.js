// src/integrations/clarius/codec.ts
import { HealthImportError as E } from "./binary.js";
function fields(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new E("input");
  const result = {};
  for (const k of Reflect.ownKeys(value)) {
    const p = Object.getOwnPropertyDescriptor(value, k);
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in p))
      throw new E("input");
    result[k] = p.value;
  }
  return result;
}
function uint(value, min, max) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max)
    throw new E("input");
  return value;
}
function rawOptions(value) {
  const o = fields(value, [
    "kind",
    "maxFileBytes",
    "maxFrameBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs",
    "signal"
  ]);
  if (o.kind !== void 0 && !["native", "envelope", "rf", "iq", "channel-rf"].includes(
    o.kind
  ) || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new E("input");
  return Object.freeze({
    kind: o.kind === void 0 ? "native" : o.kind,
    maxFileBytes: uint(
      o.maxFileBytes === void 0 ? 8 * 1024 ** 3 : o.maxFileBytes,
      20,
      1024 ** 4
    ),
    maxFrameBytes: uint(
      o.maxFrameBytes === void 0 ? 64 * 1024 ** 2 : o.maxFrameBytes,
      0,
      256 * 1024 ** 2
    ),
    maxFrames: uint(
      o.maxFrames === void 0 ? 1e6 : o.maxFrames,
      0,
      4294967295
    ),
    timeoutMs: uint(o.timeoutMs === void 0 ? 15e3 : o.timeoutMs, 1, 3e5),
    closeTimeoutMs: uint(
      o.closeTimeoutMs === void 0 ? 2e3 : o.closeTimeoutMs,
      1,
      3e4
    ),
    signal: o.signal
  });
}
function decodeClariusRawHeader(bytes) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer))
    throw new E("input");
  if (bytes.length < 20) throw new E("truncated");
  if (bytes.length > 20) throw new E("format");
  if (bytes[0] === 80 && bytes[1] === 75 && bytes[2] === 3 && bytes[3] === 4)
    throw new E("unsupported");
  const d = new DataView(bytes.buffer, bytes.byteOffset, 20), sampleSize = d.getUint32(16, true);
  if (![1, 2, 4].includes(sampleSize)) throw new E("unsupported");
  return Object.freeze({
    id: d.getUint32(0, true),
    numFrames: d.getUint32(4, true),
    numScanLines: d.getUint32(8, true),
    numSamplesPerLine: d.getUint32(12, true),
    sampleSizeInBytes: sampleSize
  });
}
function layout(header, o) {
  const expected = o.kind === "envelope" ? 1 : o.kind === "iq" ? 4 : o.kind === "rf" || o.kind === "channel-rf" ? 2 : header.sampleSizeInBytes;
  if (header.sampleSizeInBytes !== expected) throw new E("format");
  if (header.numFrames > o.maxFrames) throw new E("capacity");
  const payload = BigInt(header.numScanLines) * BigInt(header.numSamplesPerLine) * BigInt(header.sampleSizeInBytes);
  const total = 20n + BigInt(header.numFrames) * (8n + payload);
  if (payload > BigInt(o.maxFrameBytes) || total > BigInt(o.maxFileBytes))
    throw new E("capacity");
  return Object.freeze({
    payloadBytes: Number(payload),
    frameBytes: Number(payload) + 8,
    totalBytes: Number(total)
  });
}
var littleEndian = /* @__PURE__ */ (() => new Uint8Array(new Uint16Array([1]).buffer)[0] === 1)();
function rawFrame(header, headerBytes, bytes, index, offset, kind) {
  const raw = Uint8Array.from(bytes), d = new DataView(raw.buffer), width = header.sampleSizeInBytes;
  let samples;
  if (width === 1) samples = raw.subarray(8);
  else if (littleEndian)
    samples = new Int16Array(raw.buffer, 8, (raw.length - 8) / 2);
  else {
    const s = new Int16Array((raw.length - 8) / 2);
    for (let i = 0; i < s.length; i++) s[i] = d.getInt16(8 + i * 2, true);
    samples = s;
  }
  return Object.freeze({
    kind,
    header,
    index,
    fileOffset: offset,
    timestampNs: d.getBigUint64(0, true),
    encoding: width === 1 ? "uint8" : width === 4 ? kind === "iq" ? "iq-int16-le" : "int16-pairs-le" : "int16-le",
    shape: Object.freeze([
      header.numScanLines,
      header.numSamplesPerLine,
      width === 4 ? 2 : 1
    ]),
    components: Object.freeze(
      width === 4 ? kind === "iq" ? ["I", "Q"] : ["component0", "component1"] : ["value"]
    ),
    samples,
    raw,
    rawHeader: Uint8Array.from(headerBytes)
  });
}

// src/integrations/clarius/reader.ts
import {
  binaryFile,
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

// src/integrations/clarius/reader.ts
async function range(s, size, offset, length, signal) {
  if (signal.aborted) throw new E2("aborted");
  if (offset + length > size) throw new E2("truncated", offset);
  const bytes = await s.read(offset, length, signal);
  if (signal.aborted) throw new E2("aborted");
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length !== length)
    throw new E2("truncated", offset);
  return bytes;
}
async function connectClariusRaw(input, configuration, signal) {
  const c = fields(configuration, [
    "open",
    "kind",
    "maxFileBytes",
    "maxFrameBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs"
  ]);
  if (typeof c.open !== "function") throw new E2("input");
  const { open, ...parser } = c, o = rawOptions({ ...parser, signal });
  let next = 0, framesRead = 0, payloadBytesRead = 0;
  const owner = createOwnedFileSession(
    input,
    {
      open,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected, life) => {
        const size = selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 20) throw new E2("truncated");
        if (size > o.maxFileBytes) throw new E2("capacity");
        const source = selected instanceof Uint8Array || typeof Blob !== "undefined" && selected instanceof Blob ? binaryFile(selected) : selected;
        if (!source || typeof source.read !== "function") throw new E2("input");
        const headerBytes = Uint8Array.from(
          await range(source, size, 0, 20, life)
        ), header2 = decodeClariusRawHeader(headerBytes), l = layout(header2, o);
        if (l.totalBytes !== size)
          throw new E2(l.totalBytes > size ? "truncated" : "format");
        return { source, size, headerBytes, header: header2, layout: l };
      }
    },
    signal
  );
  let lastCloseResult, closing;
  const close = () => closing ??= owner.close().then((r) => lastCloseResult = r);
  try {
    await owner.ready;
  } catch (e) {
    const closeResult = await close();
    if (e instanceof Error && Object.isExtensible(e) && !Object.hasOwn(e, "closeResult"))
      Object.defineProperty(e, "closeResult", { value: closeResult });
    throw e;
  }
  const header = owner.state().header;
  const frame = async (s, index, life) => {
    uint(index, 0, s.header.numFrames - 1);
    const offset = 20 + index * s.layout.frameBytes;
    const bytes = await range(
      s.source,
      s.size,
      offset,
      s.layout.frameBytes,
      life
    ), result = rawFrame(s.header, s.headerBytes, bytes, index, offset, o.kind);
    framesRead++;
    payloadBytesRead += s.layout.payloadBytes;
    return result;
  };
  return Object.freeze({
    kind: o.kind,
    header,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source,
      headerBytes: () => Uint8Array.from(owner.state().headerBytes),
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    close,
    async read() {
      try {
        return await owner.run(async (s, life) => {
          if (next === s.header.numFrames)
            return { header: s.header, frame: null, done: true };
          const f = await frame(s, next, life);
          next++;
          return {
            header: s.header,
            frame: f,
            done: next === s.header.numFrames
          };
        });
      } catch (e) {
        if (owner.closed) await close();
        throw e;
      }
    },
    async readFrame(index) {
      uint(index, 0, header.numFrames - 1);
      try {
        return await owner.run((s, life) => frame(s, index, life));
      } catch (e) {
        if (owner.closed) await close();
        throw e;
      }
    },
    async seek(index) {
      uint(index, 0, header.numFrames);
      await owner.run(async () => {
        next = index;
      });
    },
    stats: () => ({
      nextFrame: next,
      framesRead,
      payloadBytesRead,
      cachedFrames: 0,
      closed: owner.closed
    })
  });
}
function openClariusRaw(input, options = {}) {
  const o = rawOptions(options), { signal, ...parser } = o;
  let selected = input;
  return connectClariusRaw(
    void 0,
    {
      ...parser,
      open: () => {
        const input2 = selected;
        selected = void 0;
        return { input: input2 };
      }
    },
    signal ?? new AbortController().signal
  );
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

// src/integrations/clarius/device.ts
import { HealthImportError as HealthImportError2 } from "./binary.js";
function clariusRawDevice(input) {
  const c = fields(input, [
    "open",
    "kind",
    "maxFileBytes",
    "maxFrameBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs"
  ]);
  if (typeof c.open !== "function") throw new HealthImportError2("input");
  const { open, ...values } = c, parser = rawOptions(values), { signal: _, ...limits } = parser;
  const options = { ...limits, open };
  return pullDevice({
    id: "clarius-raw",
    transport: "file",
    connect: (input2, signal) => connectClariusRaw(input2, options, signal),
    isDone: (r) => r.done,
    routes: {
      imaging: {
        read: (c2) => c2.read(),
        select: (r) => r.frame
      },
      profile: {
        read: async (c2) => ({
          header: c2.header,
          frame: null,
          done: true
        }),
        select: (r) => r.header
      }
    }
  });
}

// src/integrations/clarius/sidecar.ts
import { HealthImportError as E4 } from "./binary.js";

// src/integrations/clarius/yaml.ts
import { HealthImportError as E3, utf8Length } from "./binary.js";
function parseOptions(input = {}) {
  const o = fields(input, [
    "maxDocumentBytes",
    "maxValues",
    "maxDepth",
    "maxLineBytes",
    "magnetometerUnit"
  ]);
  if (o.magnetometerUnit !== void 0 && !["unresolved", "gauss", "earth-field-normalized"].includes(
    o.magnetometerUnit
  ))
    throw new E3("input");
  return Object.freeze({
    maxDocumentBytes: uint(
      o.maxDocumentBytes === void 0 ? 1048576 : o.maxDocumentBytes,
      1,
      16777216
    ),
    maxValues: uint(
      o.maxValues === void 0 ? 2e5 : o.maxValues,
      1,
      1e6
    ),
    maxDepth: uint(o.maxDepth === void 0 ? 32 : o.maxDepth, 1, 64),
    maxLineBytes: uint(
      o.maxLineBytes === void 0 ? 65536 : o.maxLineBytes,
      1,
      1048576
    ),
    magnetometerUnit: o.magnetometerUnit ?? "unresolved"
  });
}
function textBytes(text) {
  try {
    return utf8Length(text);
  } catch {
    throw new E3("format");
  }
}
function scalar(s) {
  if (!s) return null;
  if (s[0] === '"') {
    try {
      const v = JSON.parse(s);
      if (typeof v !== "string") throw 0;
      textBytes(v);
      return v;
    } catch {
      throw new E3("format");
    }
  }
  if (s[0] === "'") {
    if (s.at(-1) !== "'") throw new E3("format");
    const inner = s.slice(1, -1);
    if (/(^|[^'])'([^']|$)/.test(inner)) throw new E3("format");
    return inner.replace(/''/g, "'");
  }
  if (/^[!&*]|^<<\s*:|^[|>]/.test(s)) throw new E3("unsupported");
  if (/^(?:null|~)$/i.test(s)) return null;
  if (/^(?:true|false)$/i.test(s)) return s.toLowerCase() === "true";
  if (/^[+-]?\.inf$/i.test(s)) return s[0] === "-" ? -Infinity : Infinity;
  if (/^\.nan$/i.test(s)) return NaN;
  if (/^[+-]?\d+$/.test(s)) {
    if (s.length > 4096) throw new E3("capacity");
    const n = Number(s);
    return Number.isSafeInteger(n) ? n : BigInt(s);
  }
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) {
    const n = Number(s);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n))
      throw new E3("format");
    return n;
  }
  return s;
}
function unquoteKey(s) {
  s = s.trim();
  const v = s[0] === '"' || s[0] === "'" ? scalar(s) : s;
  if (typeof v !== "string" || !v || v === "<<") throw new E3("format");
  if (/^[!&*{[]/.test(v)) throw new E3("unsupported");
  return v;
}
function split(text, separator) {
  let start = 0, depth = 0, quote = "", escaped = false, tokenStart = true;
  const parts = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (quote === '"' && c === "\\" && !escaped) {
        escaped = true;
        continue;
      }
      if (c === quote && !escaped) {
        if (quote === "'" && text[i + 1] === "'") {
          i++;
          continue;
        }
        quote = "";
      }
      escaped = false;
      continue;
    }
    if ((c === '"' || c === "'") && tokenStart) {
      quote = c;
      tokenStart = false;
      continue;
    }
    if (c === "{" || c === "[") depth++;
    if (c === "}" || c === "]") {
      if (--depth < 0) throw new E3("format");
    }
    if (c === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
    if (":,{[".includes(c)) tokenStart = true;
    else if (!/\s/.test(c)) tokenStart = false;
  }
  if (quote || depth) throw new E3("format");
  parts.push(text.slice(start));
  return parts;
}
function comment(text) {
  let q = "", escape = false, tokenStart = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (q === '"' && c === "\\" && !escape) {
        escape = true;
        continue;
      }
      if (c === q && !escape) {
        if (q === "'" && text[i + 1] === "'") {
          i++;
          continue;
        }
        q = "";
      }
      escape = false;
    } else if ((c === '"' || c === "'") && tokenStart) {
      q = c;
      tokenStart = false;
    } else if (c === "#" && (i === 0 || /\s/.test(text[i - 1])))
      return text.slice(0, i).trimEnd();
    else if (":,{[".includes(c)) tokenStart = true;
    else if (!/\s/.test(c)) tokenStart = false;
  }
  return text.trimEnd();
}
function parseNativeYaml(text, options) {
  if (typeof text !== "string") throw new E3("input");
  if (text.length > options.maxDocumentBytes || textBytes(text) > options.maxDocumentBytes)
    throw new E3("capacity");
  let values = 0;
  const charge = () => {
    if (++values > options.maxValues) throw new E3("capacity");
  };
  const rows = [];
  let sawEnd = false;
  for (const original of text.split(/\r\n|\n|\r/)) {
    if (textBytes(original) > options.maxLineBytes) throw new E3("capacity");
    let s = original;
    if (rows.length === 0 && s.charCodeAt(0) === 65279) s = s.slice(1);
    if (/^ *\t/.test(s) || s.includes("\0")) throw new E3("format");
    const body = comment(s).trim();
    if (!body) continue;
    if (body === "---" || body === "...") {
      sawEnd = rows.length > 0;
      continue;
    }
    if (sawEnd) throw new E3("format");
    rows.push({ indent: s.length - s.trimStart().length, body });
  }
  function flow(s, depth, key) {
    if (depth > options.maxDepth) throw new E3("capacity");
    charge();
    s = s.trim();
    if (key === "tgc" && s[0] !== '"' && s[0] !== "'") return s;
    if (s[0] === "{") {
      if (s.at(-1) !== "}") throw new E3("format");
      const result = /* @__PURE__ */ Object.create(null), inside = s.slice(1, -1).trim();
      if (inside)
        for (const part of split(inside, ",")) {
          const pieces = split(part, ":");
          if (pieces.length < 2) throw new E3("format");
          const k = unquoteKey(pieces.shift());
          charge();
          if (Object.hasOwn(result, k)) throw new E3("format");
          result[k] = flow(pieces.join(":"), depth + 1, k);
        }
      return Object.freeze(result);
    }
    if (s[0] === "[") {
      if (s.at(-1) !== "]") throw new E3("format");
      const inside = s.slice(1, -1).trim();
      return Object.freeze(
        inside ? split(inside, ",").map((x) => flow(x, depth + 1)) : []
      );
    }
    return scalar(s);
  }
  function block(at, indent, depth) {
    if (rows[at].body.startsWith("{") || rows[at].body.startsWith("["))
      return { value: flow(rows[at].body, depth), next: at + 1 };
    if (depth > options.maxDepth) throw new E3("capacity");
    charge();
    const sequence = rows[at].body === "-" || rows[at].body.startsWith("- ");
    const result = sequence ? [] : /* @__PURE__ */ Object.create(null);
    while (at < rows.length && rows[at].indent === indent) {
      const row = rows[at];
      if (sequence) {
        if (row.body !== "-" && !row.body.startsWith("- "))
          throw new E3("format");
        const rest = row.body.slice(1).trim();
        if (rest) result.push(flow(rest, depth + 1));
        else if (rows[at + 1]?.indent > indent) {
          const child = block(at + 1, rows[at + 1].indent, depth + 1);
          result.push(child.value);
          at = child.next;
          continue;
        } else result.push(null);
      } else {
        const pieces = split(row.body, ":");
        if (pieces.length < 2) throw new E3("format");
        const key = unquoteKey(pieces.shift());
        charge();
        if (Object.hasOwn(result, key)) throw new E3("format");
        const rest = pieces.join(":").trim();
        if (rest)
          result[key] = flow(rest, depth + 1, key);
        else if (rows[at + 1]?.indent > indent) {
          const child = block(at + 1, rows[at + 1].indent, depth + 1);
          result[key] = child.value;
          at = child.next;
          continue;
        } else result[key] = null;
      }
      at++;
      if (at < rows.length && rows[at].indent > indent) throw new E3("format");
    }
    return { value: Object.freeze(result), next: at };
  }
  if (!rows.length) return Object.freeze(/* @__PURE__ */ Object.create(null));
  if (rows[0].indent !== 0) throw new E3("format");
  const parsed = block(0, 0, 0);
  if (parsed.next !== rows.length || !parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value))
    throw new E3("format");
  return parsed.value;
}
function object(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

// src/integrations/clarius/sidecar.ts
function timestamp(value) {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isSafeInteger(value))
    return BigInt(value);
  throw new E4("format");
}
var number = (v) => typeof v === "number";
var count = (v) => typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= 4294967295;
function known(record, checks) {
  if (!object(record)) throw new E4("format");
  for (const [key, check] of Object.entries(checks))
    if (Object.hasOwn(record, key) && !check(record[key]))
      throw new E4("format");
}
function clariusQuantity(value) {
  if (typeof value === "number")
    return Object.freeze({ value, unit: "", raw: String(value) });
  if (typeof value !== "string") return;
  const m = /^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(.*?)\s*$/i.exec(
    value
  );
  if (!m) return;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) throw new E4("format");
  return Object.freeze({ value: n, unit: m[2], raw: value });
}
function parseTgcCurve(text, maxValues = 2e5) {
  const points = [];
  let at = 0;
  const pair = /\s*\{\s*([^,{}]+),\s*([^{}]+)\}/y;
  while (at < text.length) {
    if (!text.slice(at).trim()) break;
    if ((points.length + 1) * 5 > maxValues) throw new E4("capacity");
    pair.lastIndex = at;
    const m = pair.exec(text);
    if (!m) throw new E4("format");
    const depth = clariusQuantity(m[1].trim()), gain = clariusQuantity(m[2].trim());
    if (!depth || !gain) throw new E4("format");
    points.push(Object.freeze({ depth, gain }));
    at = pair.lastIndex;
  }
  return Object.freeze(points);
}
function parseClariusMetadata(text, input = {}) {
  const o = parseOptions(input), native = parseNativeYaml(text, o), numericOrText = (v) => number(v) || typeof v === "string";
  known(native, {
    "software version": (v) => typeof v === "string" || number(v),
    "iso time/date": (v) => typeof v === "string",
    probe: object,
    frames: count,
    "frame rate": numericOrText,
    "transmit frequency": numericOrText,
    "imaging depth": numericOrText,
    "focal depth": numericOrText,
    tgc: (v) => typeof v === "string",
    size: object,
    type: (v) => typeof v === "string",
    compression: (v) => typeof v === "string",
    "sampling rate": numericOrText,
    "delay samples": count,
    lines: (v) => Array.isArray(v) && v.every(object)
  });
  if (native.probe)
    known(native.probe, {
      elements: count,
      pitch: numericOrText,
      radius: numericOrText
    });
  if (native.size)
    known(native.size, {
      "samples per line": count,
      "number of lines": count,
      "sample size": numericOrText
    });
  if (Array.isArray(native.lines))
    for (const line of native.lines)
      known(line, {
        "rx element": number,
        "tx element": number,
        angle: numericOrText
      });
  if (native.compound !== void 0 && !object(native.compound))
    throw new E4("format");
  if (native.roi !== void 0)
    known(native.roi, {
      "start line": number,
      "end line": number,
      "start sample": number,
      "end sample": number
    });
  const quantities = {};
  for (const key of [
    "frame rate",
    "transmit frequency",
    "imaging depth",
    "focal depth",
    "sampling rate"
  ]) {
    const q = clariusQuantity(native[key]);
    if (q) quantities[key] = q;
  }
  return Object.freeze({
    kind: "metadata",
    native,
    raw: text,
    quantities: Object.freeze(quantities),
    nominalTgc: typeof native.tgc === "string" ? parseTgcCurve(native.tgc, o.maxValues) : void 0
  });
}
function parseClariusImu(text, input = {}) {
  const o = parseOptions(input), native = parseNativeYaml(text, o), ts = timestamp(native.timestamp);
  const checks = {
    orientation: object,
    stationary: (v) => typeof v === "boolean"
  };
  for (const key of [
    "gyroscope x",
    "gyroscope y",
    "gyroscope z",
    "accelerometer x",
    "accelerometer y",
    "accelerometer z",
    "magnetometer x",
    "magnetometer y",
    "magnetometer z",
    "roll",
    "pitch",
    "yaw",
    "temperature"
  ])
    checks[key] = number;
  known(native, checks);
  if (native.orientation)
    known(native.orientation, {
      q0: number,
      q1: number,
      q2: number,
      q3: number
    });
  const axes = (prefix, unit) => Object.freeze({
    timestampNs: ts,
    x: native[prefix + " x"],
    y: native[prefix + " y"],
    z: native[prefix + " z"],
    unit
  });
  return Object.freeze({
    kind: "imu",
    native,
    raw: text,
    timestampNs: ts,
    accelerometer: axes("accelerometer", "g-normalized"),
    gyroscope: axes("gyroscope", "rad/s"),
    magnetometer: axes("magnetometer", o.magnetometerUnit),
    magnetometerUnitSource: o.magnetometerUnit === "unresolved" ? "unresolved-source-conflict" : "caller"
  });
}
function parseClariusTgcRecord(text, input = {}) {
  const o = parseOptions(input);
  if (typeof text !== "string") throw new E4("input");
  if (text.length > o.maxDocumentBytes || textBytes(text) > o.maxDocumentBytes)
    throw new E4("capacity");
  for (const line of text.split(/\r\n|\r|\n/))
    if (textBytes(line) > o.maxLineBytes) throw new E4("capacity");
  const body = text.split(/\r\n|\r|\n/).map((s) => s.replace(/^\uFEFF/, "")).filter((s) => s.trim() && !s.trimStart().startsWith("#"));
  if (body.length !== 1) throw new E4("format");
  const m = /^\s*timestamp\s*:\s*([+-]?\d+)([^\r\n]*)$/.exec(body[0]);
  if (!m) throw new E4("format");
  if (m[1].length > 4096) throw new E4("capacity");
  const ts = BigInt(m[1]);
  if (ts < 0n) throw new E4("format");
  const tail = m[2].replace(/\s+#.*$/, "");
  return Object.freeze({
    kind: "tgc",
    timestampNs: ts,
    curve: parseTgcCurve(tail, o.maxValues - 1),
    raw: text
  });
}
function checkClariusMetadata(header, metadata) {
  const n = metadata.native, checked = [];
  for (const [key, expected] of [["frames", header.numFrames]])
    if (n[key] !== void 0) {
      if (n[key] !== expected) throw new E4("format");
      checked.push(key);
    }
  const size = n.size;
  if (size) {
    for (const [key, expected] of [
      ["samples per line", header.numSamplesPerLine],
      ["number of lines", header.numScanLines]
    ])
      if (size[key] !== void 0) {
        if (size[key] !== expected) throw new E4("format");
        checked.push("size." + key);
      }
    if (size["sample size"] !== void 0) {
      const q = clariusQuantity(size["sample size"]);
      if (!q || !["", "byte", "bytes"].includes(q.unit))
        throw new E4("unsupported");
      if (q.value !== header.sampleSizeInBytes) throw new E4("format");
      checked.push("size.sample size");
    }
  }
  if (n.lines !== void 0) {
    if (n.lines.length !== header.numScanLines) throw new E4("format");
    checked.push("lines.length");
  }
  return Object.freeze({ header, metadata, checked: Object.freeze(checked) });
}

// src/integrations/clarius/sidecar-reader.ts
import {
  binaryFile as binaryFile2,
  HealthImportError as E5
} from "./binary.js";
var parserKeys = [
  "maxDocumentBytes",
  "maxValues",
  "maxDepth",
  "maxLineBytes",
  "magnetometerUnit"
];
var sidecarKeys = [
  ...parserKeys,
  "maxFileBytes",
  "chunkBytes",
  "maxRecords",
  "timeoutMs",
  "closeTimeoutMs",
  "signal",
  "onRecord"
];
function sidecarOptions(kind, input) {
  if (!["metadata", "imu", "tgc"].includes(kind)) throw new E5("input");
  const o = fields(input, sidecarKeys), p = parseOptions(
    Object.fromEntries(
      Object.entries(o).filter(([k]) => parserKeys.includes(k))
    )
  );
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal) || o.onRecord !== void 0 && typeof o.onRecord !== "function")
    throw new E5("input");
  return Object.freeze({
    ...p,
    maxFileBytes: uint(
      o.maxFileBytes === void 0 ? 64 * 1024 ** 2 : o.maxFileBytes,
      0,
      1024 ** 3
    ),
    chunkBytes: uint(
      o.chunkBytes === void 0 ? 65536 : o.chunkBytes,
      1,
      1048576
    ),
    maxRecords: uint(
      o.maxRecords === void 0 ? 1e6 : o.maxRecords,
      0,
      1e7
    ),
    timeoutMs: uint(o.timeoutMs === void 0 ? 15e3 : o.timeoutMs, 1, 3e5),
    closeTimeoutMs: uint(
      o.closeTimeoutMs === void 0 ? 2e3 : o.closeTimeoutMs,
      1,
      3e4
    ),
    signal: o.signal,
    onRecord: o.onRecord
  });
}
async function connectClariusSidecar(kind, input, configuration, signal) {
  const c = fields(configuration, [
    ...sidecarKeys.filter((k) => k !== "signal"),
    "open"
  ]), { open, ...values } = c;
  if (typeof open !== "function") throw new E5("input");
  const o = sidecarOptions(kind, { ...values, signal });
  const parser = Object.fromEntries(
    parserKeys.map((k) => [k, o[k]])
  );
  let recordsRead = 0, bytesRead = 0;
  const owner = createOwnedFileSession(
    input,
    {
      open,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected) => {
        const size = typeof selected === "string" ? textBytes(selected) : selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 0 || size > o.maxFileBytes)
          throw new E5("capacity");
        const source = typeof selected === "string" ? binaryFile2(new Blob([selected])) : selected instanceof Uint8Array || typeof Blob !== "undefined" && selected instanceof Blob ? binaryFile2(selected) : selected;
        if (!source || typeof source.read !== "function") throw new E5("input");
        return {
          source,
          size,
          position: 0,
          chunk: new Uint8Array(),
          at: 0,
          headerDone: false,
          eof: false
        };
      }
    },
    signal
  );
  let closeResult, closing;
  const close = () => closing ??= owner.close().then((r) => closeResult = r);
  try {
    await owner.ready;
  } catch (e) {
    const r = await close();
    if (e instanceof Error && Object.isExtensible(e) && !Object.hasOwn(e, "closeResult"))
      Object.defineProperty(e, "closeResult", { value: r });
    throw e;
  }
  async function fill(s, life) {
    if (s.at < s.chunk.length) return true;
    if (s.position === s.size) return false;
    if (life.aborted) throw new E5("aborted");
    const n = Math.min(o.chunkBytes, s.size - s.position), bytes = await s.source.read(s.position, n, life);
    if (life.aborted) throw new E5("aborted");
    if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length !== n)
      throw new E5("truncated", s.position);
    s.chunk = Uint8Array.from(bytes);
    s.at = 0;
    s.position += n;
    bytesRead += n;
    return true;
  }
  async function line(s, life) {
    const parts = [];
    let size = 0;
    const add = (p) => {
      size += p.length;
      if (size > o.maxLineBytes + 2) throw new E5("capacity");
      if (p.length) parts.push(p);
    };
    while (await fill(s, life)) {
      const cr = s.chunk.indexOf(13, s.at), lf = s.chunk.indexOf(10, s.at), end = cr < 0 ? lf : lf < 0 ? cr : Math.min(cr, lf);
      if (end < 0) {
        add(s.chunk.subarray(s.at));
        s.at = s.chunk.length;
        continue;
      }
      const isCr = s.chunk[end] === 13;
      add(s.chunk.subarray(s.at, end + 1));
      s.at = end + 1;
      if (isCr && await fill(s, life) && s.chunk[s.at] === 10) {
        add(s.chunk.subarray(s.at, s.at + 1));
        s.at++;
      }
      break;
    }
    if (!size) return;
    const bytes = new Uint8Array(size);
    let at = 0;
    for (const p of parts) {
      bytes.set(p, at);
      at += p.length;
    }
    let raw;
    try {
      raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        bytes
      );
    } catch {
      throw new E5("format");
    }
    if (textBytes(raw.replace(/(?:\r\n|\r|\n)$/, "")) > o.maxLineBytes)
      throw new E5("capacity");
    return raw;
  }
  const body = (raw) => raw.replace(/(?:\r\n|\r|\n)$/, "").replace(/^\uFEFF/, "").trim();
  const content = (raw) => {
    const v = body(raw);
    return !!v && !v.startsWith("#") && v !== "---" && v !== "...";
  };
  async function next(s, life) {
    if (s.eof) return { record: null, done: true };
    let parts = [], count2 = 0, hasContent = false;
    const add = (raw) => {
      count2 += textBytes(raw);
      if (count2 > o.maxDocumentBytes) throw new E5("capacity");
      parts.push(raw);
    };
    if (kind === "tgc") {
      for (; ; ) {
        const raw = await line(s, life);
        if (raw === void 0) {
          s.eof = true;
          if (!s.headerDone) {
            s.header = Object.freeze({
              native: parseNativeYaml(parts.join(""), o),
              raw: parts.join("")
            });
            parts = [];
            s.headerDone = true;
          }
          const declared = s.header?.native.frames;
          if (declared !== void 0 && declared !== recordsRead)
            throw new E5("format");
          return { record: null, done: true, tail: parts.join("") };
        }
        const text2 = body(raw);
        if (/^timestamp\s*:/.test(text2)) {
          if (!s.headerDone) {
            const text3 = parts.join(""), native = parseNativeYaml(text3, o);
            if (native.frames !== void 0 && (typeof native.frames !== "number" || !Number.isSafeInteger(native.frames) || native.frames < 0))
              throw new E5("format");
            s.header = Object.freeze({
              native,
              raw: text3
            });
            s.headerDone = true;
            parts = [];
            count2 = 0;
          }
          add(raw);
          const record2 = parseClariusTgcRecord(parts.join(""), parser);
          if (s.header?.native.frames !== void 0 && recordsRead >= s.header.native.frames)
            throw new E5("format");
          return { record: record2, done: false };
        }
        if (s.headerDone && content(raw)) throw new E5("format");
        add(raw);
      }
    }
    for (; ; ) {
      const raw = await line(s, life);
      if (raw === void 0) {
        s.eof = true;
        break;
      }
      add(raw);
      const text2 = body(raw);
      if (kind === "imu" && (text2 === "---" || text2 === "...") && hasContent)
        break;
      if (content(raw)) hasContent = true;
    }
    const text = parts.join("");
    if (kind === "imu" && !hasContent)
      return { record: null, done: s.eof, tail: text };
    const record = kind === "metadata" ? parseClariusMetadata(text, parser) : parseClariusImu(text, parser);
    return { record, done: s.eof };
  }
  return Object.freeze({
    kind,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source,
      header: () => owner.closed ? void 0 : owner.state().header,
      get lastCloseResult() {
        return closeResult;
      }
    }),
    close,
    stats: () => ({
      recordsRead,
      bytesRead,
      cachedRecords: 0,
      closed: owner.closed
    }),
    async read() {
      try {
        return await owner.run(async (s, life) => {
          const r = await next(s, life);
          if (r.record) {
            if (recordsRead >= o.maxRecords) throw new E5("capacity");
            recordsRead++;
            await o.onRecord?.(r.record);
          }
          return r;
        });
      } catch (e) {
        if (owner.closed) await close();
        throw e;
      }
    }
  });
}
function openClariusSidecar(kind, input, options = {}) {
  const o = sidecarOptions(kind, options), { signal, ...parser } = o;
  let selected = input;
  return connectClariusSidecar(
    kind,
    void 0,
    {
      ...parser,
      open: () => {
        const input2 = selected;
        selected = void 0;
        return { input: input2 };
      }
    },
    signal ?? new AbortController().signal
  );
}

// src/integrations/clarius/sidecar-device.ts
import { HealthImportError as E6 } from "./binary.js";
function clariusSidecarDevice(kind, input) {
  const c = fields(input, [
    ...sidecarKeys.filter((k) => k !== "signal"),
    "open"
  ]), { open, ...values } = c;
  if (typeof open !== "function") throw new E6("input");
  const { signal: _, ...parser } = sidecarOptions(kind, values), configuration = { ...parser, open };
  const metrics = kind === "metadata" ? ["profile"] : kind === "imu" ? ["events", "accelerometer", "gyroscope", "magnetometer"] : ["events"];
  const routes = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      {
        read: (c2) => c2.read(),
        select: (r) => !r.record ? null : kind === "imu" && metric !== "events" ? r.record[metric] : r.record
      }
    ])
  );
  return pullDevice({
    id: "clarius-" + kind,
    transport: "file",
    connect: (input2, signal) => connectClariusSidecar(kind, input2, configuration, signal),
    isDone: (r) => r.done,
    routes
  });
}
export {
  checkClariusMetadata,
  clariusQuantity,
  clariusRawDevice,
  clariusSidecarDevice,
  decodeClariusRawHeader,
  openClariusRaw,
  openClariusSidecar,
  parseClariusImu,
  parseClariusMetadata,
  parseClariusTgcRecord
};
