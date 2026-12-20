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

// src/files/gzip.ts
import {
  binaryFile,
  fileBytes,
  HealthImportError as HealthImportError2,
  importInteger as importInteger2,
  checkImportAbort as checkImportAbort2
} from "./binary.js";
var crcTable;
function updateCrc(crc, bytes) {
  const table = crcTable ??= Uint32Array.from({ length: 256 }, (_, i) => {
    let c = i;
    for (let b = 0; b < 8; b++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    return c >>> 0;
  });
  for (const b of bytes) crc = table[(crc ^ b) & 255] ^ crc >>> 8;
  return crc >>> 0;
}
async function decodeGzip(input, options = {}, signal) {
  checkImportAbort2(signal);
  const maxCompressed = importInteger2(
    options.maxCompressedBytes ?? 16 * 1024 ** 2,
    18,
    128 * 1024 ** 2
  ), maxDecoded = importInteger2(
    options.maxDecodedBytes ?? 64 * 1024 ** 2,
    1,
    256 * 1024 ** 2
  ), ratio = importInteger2(options.maxExpansionRatio ?? 1024, 1, 8192);
  if (typeof DecompressionStream === "undefined")
    throw new HealthImportError2("unsupported");
  const source = input instanceof Uint8Array || typeof Blob !== "undefined" && input instanceof Blob ? binaryFile(input) : input;
  if (!source || !Number.isSafeInteger(source.size) || source.size < 18 || typeof source.read !== "function")
    throw new HealthImportError2("format");
  if (source.size > maxCompressed) throw new HealthImportError2("capacity");
  const supplied = await fileBytes(source, 0, source.size, signal);
  const raw = supplied.constructor === Uint8Array ? supplied : new Uint8Array(supplied);
  checkImportAbort2(signal);
  if (raw[0] !== 31 || raw[1] !== 139 || raw[2] !== 8 || (raw[3] & 224) !== 0)
    throw new HealthImportError2("format");
  const trailer = new DataView(raw.buffer, raw.byteOffset + raw.length - 8, 8), expectedCrc = trailer.getUint32(0, true), size = trailer.getUint32(4, true);
  if (size > maxDecoded || size > raw.length * ratio)
    throw new HealthImportError2("capacity");
  let bytes;
  try {
    bytes = new Uint8Array(size);
  } catch {
    throw new HealthImportError2("capacity");
  }
  let decoder;
  try {
    decoder = new DecompressionStream("gzip");
  } catch {
    throw new HealthImportError2("unsupported");
  }
  let suppliedInput = false;
  const stream = new ReadableStream({
    pull(controller) {
      if (suppliedInput) controller.close();
      else {
        suppliedInput = true;
        controller.enqueue(raw);
      }
    }
  }).pipeThrough(decoder);
  const reader = stream.getReader();
  let offset = 0, crc = 4294967295;
  const abort = () => {
    void reader.cancel().catch(() => {
    });
  };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    for (; ; ) {
      checkImportAbort2(signal);
      const part = await reader.read();
      checkImportAbort2(signal);
      if (part.done) break;
      if (offset + part.value.length > size)
        throw new HealthImportError2("format");
      bytes.set(part.value, offset);
      offset += part.value.length;
      crc = updateCrc(crc, part.value);
    }
    crc = (crc ^ 4294967295) >>> 0;
    if (offset !== size || crc !== expectedCrc)
      throw new HealthImportError2("format");
    const metadata = Object.freeze({
      kind: "gzip",
      compressedBytes: raw.length,
      decodedBytes: bytes.length,
      header: raw.slice(0, 10),
      trailer: raw.slice(-8),
      memberLayout: "not-inferred",
      integrity: Object.freeze({
        algorithm: "gzip-trailer-crc32-and-isize",
        crc32: crc,
        size,
        status: "matched"
      })
    });
    return { metadata, raw, bytes };
  } catch (error) {
    throw error instanceof HealthImportError2 ? error : new HealthImportError2("format");
  } finally {
    signal?.removeEventListener("abort", abort);
    await reader.cancel().catch(() => {
    });
    reader.releaseLock();
  }
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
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

// src/files/edf-device.ts
import {
  openEdf
} from "./edf.js";
import {
  HealthImportError as HealthImportError3,
  importInteger as importInteger3
} from "./binary.js";
var clockId = (source) => `edf-recording-seconds:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId])}`;
function edfEvents(reading) {
  const raw = [], events = [];
  for (const block of reading.record?.signals ?? [])
    for (const annotation of block.annotations ?? []) {
      raw.push({
        recordIndex: reading.record.index,
        signalIndex: block.signalIndex,
        annotation
      });
      for (const value of annotation.texts)
        if (value !== "")
          events.push({
            clock: {
              kind: "device",
              value: annotation.onsetSeconds,
              unit: "s",
              clockId: clockId(reading.source)
            },
            code: { system: "EDF-TAL-text", value },
            channel: block.signalIndex
          });
    }
  return { data: { events }, raw, done: reading.done };
}
function edfWaveform(reading, metric, selection) {
  const wanted = new Set(selection.map((s) => s.signalIndex));
  return {
    metric,
    source: reading.source,
    recordIndex: reading.record?.index ?? null,
    onsetSeconds: reading.record?.onsetSeconds ?? null,
    onsetSource: reading.record?.onsetSource ?? null,
    clockId: clockId(reading.source),
    done: reading.done,
    channels: (reading.record?.signals ?? []).filter((b) => wanted.has(b.signalIndex)).map((b) => ({
      signal: reading.header.signals[b.signalIndex],
      digital: b.digital,
      ...b.physical ? { physical: b.physical } : {},
      raw: b.raw
    }))
  };
}
function connectEdf(input, inputOptions, signal) {
  if (inputOptions.gzip !== void 0 && (!inputOptions.gzip || typeof inputOptions.gzip !== "object" || Array.isArray(inputOptions.gzip)))
    throw new HealthImportError3("input");
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source),
    parser: { ...inputOptions.parser },
    gzip: inputOptions.gzip === void 0 ? void 0 : { ...inputOptions.gzip }
  };
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (owned, lifeSignal) => {
        const prepared = options.gzip === void 0 ? void 0 : await decodeGzip(
          owned,
          {
            ...options.gzip,
            maxDecodedBytes: Math.min(
              options.gzip.maxDecodedBytes ?? 64 * 1024 ** 2,
              options.parser.maxFileBytes ?? 256 * 1024 ** 2
            )
          },
          lifeSignal
        );
        const container = prepared ? Object.freeze({ metadata: prepared.metadata, raw: prepared.raw }) : Object.freeze({
          metadata: Object.freeze({ kind: "plain" }),
          raw: null
        });
        const parsed = await openEdf(prepared?.bytes ?? owned, {
          ...options.parser,
          signal: lifeSignal
        });
        if (options.format && parsed.header.format !== options.format)
          throw new HealthImportError3("unsupported");
        if (parsed.header.signals.some(
          (s) => !Number.isFinite(s.sampleRateHz) || s.sampleRateHz <= 0
        ))
          throw new HealthImportError3("format");
        const from = importInteger3(
          options.fromRecord ?? 0,
          0,
          parsed.header.records
        ), to = importInteger3(
          options.toRecord ?? parsed.header.records,
          from,
          parsed.header.records
        ), iterator = parsed.records({
          fromRecord: from,
          toRecord: to,
          physical: options.physical,
          signal: lifeSignal
        })[Symbol.asyncIterator]();
        return {
          parsed,
          iterator,
          from,
          to,
          next: from,
          exhausted: false,
          container
        };
      },
      finalize: async (state) => state.iterator.return?.(void 0)
    },
    signal
  );
  return Object.freeze({
    ready: session.ready.then(() => {
    }),
    get closed() {
      return session.closed;
    },
    metadata: () => structuredClone(session.state().parsed.header),
    container: () => session.state().container,
    read: () => session.run(async (state) => {
      if (!state || state.exhausted) throw new LocalDeviceError("closed");
      const value = await state.iterator.next(), record = value.done ? null : value.value;
      if (record) state.next++;
      const done = value.done || state.next === state.to;
      if (done) state.exhausted = true;
      return {
        source: options.source,
        header: structuredClone(state.parsed.header),
        container: state.container.metadata,
        record,
        done,
        range: { fromRecord: state.from, toRecord: state.to }
      };
    }),
    close: session.close
  });
}
function edfDevice(mapping, options) {
  const metrics = [
    "eeg",
    "ecg",
    "eog",
    "emg",
    "ppg",
    "eda",
    "temperature",
    "pressure",
    "bloodPressure",
    "respiration",
    "heartRate",
    "hrv",
    "oxygenSaturation",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power",
    "nirs"
  ];
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping) || typeof options.open !== "function" || options.events !== void 0 && typeof options.events !== "boolean" || options.physical !== void 0 && typeof options.physical !== "boolean" || options.format !== void 0 && !["edf", "bdf"].includes(options.format))
    throw new HealthImportError3("input");
  const entries = Object.entries(mapping).map(([metric, selection]) => {
    if (!metrics.includes(metric) || !Array.isArray(selection) || !selection.length || selection.length > 4096)
      throw new HealthImportError3("input");
    const seen = /* @__PURE__ */ new Set();
    return [
      metric,
      selection.map((s) => {
        importInteger3(s?.signalIndex, 0, 4095);
        if (seen.has(s.signalIndex) || typeof s.label !== "string" || !s.label.length || s.label.length > 16)
          throw new HealthImportError3("input");
        seen.add(s.signalIndex);
        return Object.freeze({ signalIndex: s.signalIndex, label: s.label });
      })
    ];
  });
  if (!entries.length && !options.events) throw new HealthImportError3("input");
  const pinned = {
    ...options,
    source: createSource(options.source),
    parser: { ...options.parser },
    gzip: options.gzip === void 0 ? void 0 : { ...options.gzip }
  };
  if (pinned.source.transport !== "file") throw new HealthImportError3("input");
  const routes = Object.fromEntries(
    entries.map(([metric, selection]) => [
      metric,
      {
        read: (c) => c.read(),
        select: (r) => edfWaveform(r, metric, selection)
      }
    ])
  );
  if (options.events)
    routes.events = { read: (c) => c.read(), select: edfEvents };
  return pullDevice({
    id: options.id ?? "edf-recording",
    transport: "file",
    connect: (input, signal) => connectEdf(input, pinned, signal),
    isDone: (r) => r.done,
    routes,
    validate(c) {
      const header = c.metadata();
      for (const [, selection] of entries)
        for (const pin of selection) {
          const s = header.signals[pin.signalIndex];
          if (!s || s.annotation || s.label !== pin.label)
            throw new HealthImportError3("format");
        }
    }
  });
}
export {
  connectEdf,
  decodeGzip,
  edfDevice,
  edfEvents,
  edfWaveform
};
