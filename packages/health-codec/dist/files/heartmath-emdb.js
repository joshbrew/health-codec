// src/integrations/heartmath/emdb/schema.ts
var emWaveMetadataKinds = Object.freeze({
  TestRecID: "integer",
  ClientRecID: "integer",
  DateCreated: "integer",
  LastModified: "integer",
  Title: "text",
  Comment: "text",
  CoreModuleVersion: "text",
  SensorVersion: "text",
  ChallengeLevel: "integer",
  PulseStartTime: "integer",
  PulseEndTime: "integer",
  IBIStartTime: "integer",
  IBIEndTime: "integer",
  ZoneEPStartTime: "integer",
  ZoneEPEndTime: "integer",
  PulseIntervalTime: "real",
  IBIIntervalTime: "real",
  EntrainmentIntervalTime: "real",
  PctMedium: "real",
  PctHigh: "real",
  Endian: "integer",
  e2Starttime: "integer",
  e2DevID: "text",
  e2FWVer: "text"
});
var emWaveInt32Fields = Object.freeze([
  "LiveIBI",
  "SampledIBI",
  "ArtifactFlag",
  "AccumZoneScore",
  "ZoneScore",
  "EntrainmentParameter"
]);
var emWaveOpaqueFields = Object.freeze([
  "Free2",
  "Free3",
  "Tags",
  "PowerSpectrum"
]);
var emWaveBlobFields = Object.freeze([
  "Pulse",
  ...emWaveInt32Fields,
  ...emWaveOpaqueFields
]);
var emWavePrimaryColumns = Object.freeze([
  ...Object.keys(emWaveMetadataKinds),
  ...emWaveBlobFields
]);

// src/integrations/heartmath/emdb/reader.ts
import {
  binaryFile,
  checkImportAbort,
  fileBytes,
  HealthImportError as E,
  importInteger,
  utf8Length
} from "./binary.js";
var low = -(1n << 63n);
var high = (1n << 63n) - 1n;
function emWaveInteger(value) {
  return typeof value === "bigint" ? value >= low && value <= high : typeof value === "number" && Number.isSafeInteger(value) && BigInt(value) >= low && BigInt(value) <= high;
}
function plain(value) {
  if (!value || typeof value !== "object" || ![null, Object.prototype].includes(Object.getPrototypeOf(value)))
    throw new E("input");
  const result = Object.getOwnPropertyDescriptors(value);
  if (Reflect.ownKeys(value).some(
    (k) => typeof k !== "string" || !("value" in result[k]) || !result[k].enumerable
  ))
    throw new E("input");
  return value;
}
function emWaveSettings(input) {
  if (!input || !input.expected || !emWaveInteger(input.expected.testRecId) || !emWaveInteger(input.expected.clientRecId) || input.expected.endian !== void 0 && input.expected.endian !== 0 && input.expected.endian !== 1)
    throw new E("input");
  return Object.freeze({
    ...input,
    expected: Object.freeze({ ...input.expected }),
    blockElements: importInteger(input.blockElements ?? 256, 1, 65536),
    maxSessionBytes: importInteger(
      input.maxSessionBytes ?? 64 * 1024 ** 2,
      1,
      8 * 1024 ** 3
    ),
    maxMemoryBytes: importInteger(
      input.maxMemoryBytes ?? 64 * 1024 ** 2,
      1,
      256 * 1024 ** 2
    ),
    maxBlockBytes: importInteger(
      input.maxBlockBytes ?? 1024 ** 2,
      1,
      16 * 1024 ** 2
    ),
    maxMetadataBytes: importInteger(input.maxMetadataBytes ?? 32768, 1, 262144)
  });
}
function emWaveResources(input) {
  const r = plain(input), row = plain(r.row), resources = [];
  for (const f of emWaveBlobFields) {
    const v = row[f];
    if (v && typeof v === "object" && !(v instanceof Uint8Array) && !(typeof Blob !== "undefined" && v instanceof Blob))
      resources.push(v);
  }
  if (resources.length && r.readBatch !== void 0) resources.push(input);
  return resources;
}
function openEmWaveSession(input, options) {
  const o = emWaveSettings(options);
  checkImportAbort(o.signal);
  const receipt = plain(input), row = plain(receipt.row);
  if (Object.keys(receipt).some(
    (k) => !["databaseVersion", "row", "readBatch"].includes(k)
  ))
    throw new E("input");
  if (!emWaveInteger(receipt.databaseVersion) || BigInt(receipt.databaseVersion) !== 9n)
    throw new E("unsupported");
  if (receipt.readBatch !== void 0 && typeof receipt.readBatch !== "function")
    throw new E("input");
  if (Object.keys(row).length !== emWavePrimaryColumns.length || emWavePrimaryColumns.some((k) => !Object.hasOwn(row, k)))
    throw new E("format");
  let textBytes = 0, totalBytes = 0, backingBytes = 0, snapshotBytes = 0, blockBytes = 0;
  const backings = /* @__PURE__ */ new Set(), native = {}, fields = {}, pending = [];
  const text = (value) => {
    if (value.length > o.maxMetadataBytes - textBytes) throw new E("capacity");
    textBytes += utf8Length(value);
    if (textBytes > o.maxMetadataBytes) throw new E("capacity");
  };
  for (const [field, kind] of Object.entries(emWaveMetadataKinds)) {
    const v = row[field];
    if (v === null) {
      if (field === "TestRecID" || field === "ClientRecID" || field === "Endian")
        throw new E("format");
    } else if (kind === "integer" ? !emWaveInteger(v) : kind === "real" ? typeof v !== "number" || !Number.isFinite(v) : typeof v !== "string")
      throw new E("format");
    if (typeof v === "string") text(v);
    native[field] = v;
  }
  if (row.Endian !== 0 && row.Endian !== 1 && row.Endian !== 0n && row.Endian !== 1n)
    throw new E("unsupported");
  const little = Number(row.Endian) === 1;
  if (BigInt(row.TestRecID) !== BigInt(o.expected.testRecId) || BigInt(row.ClientRecID) !== BigInt(o.expected.clientRecId) || o.expected.endian !== void 0 && o.expected.endian !== Number(native.Endian))
    throw new E("format");
  for (const field of emWaveBlobFields) {
    const value = row[field], opaque = emWaveOpaqueFields.includes(field), width = field === "Pulse" ? 2 : opaque ? null : 4;
    if (value === null) {
      fields[field] = null;
      continue;
    }
    if (opaque && ["string", "number", "bigint"].includes(typeof value)) {
      if (typeof value === "string") text(value);
      else if (typeof value === "bigint" ? !emWaveInteger(value) : typeof value !== "number" || !Number.isFinite(value))
        throw new E("format");
      fields[field] = Object.freeze({ storage: "scalar", value });
      continue;
    }
    if (!value || typeof value !== "object") throw new E("format");
    const memory = value instanceof Uint8Array, size = memory ? value.byteLength : value.size;
    if (!Number.isSafeInteger(size) || size < 0) throw new E("format");
    if (width !== null && size % width !== 0) throw new E("format");
    totalBytes += size;
    if (totalBytes > o.maxSessionBytes) throw new E("capacity");
    const n = Math.min(size, o.blockElements * (width ?? 4));
    blockBytes += width === null ? n : 2 * n;
    if (blockBytes > o.maxBlockBytes) throw new E("capacity");
    if (memory) {
      if (typeof SharedArrayBuffer !== "undefined" && value.buffer instanceof SharedArrayBuffer)
        throw new E("input");
      if (!backings.has(value.buffer)) {
        backings.add(value.buffer);
        backingBytes += value.buffer.byteLength;
      }
      snapshotBytes += size;
      if (backingBytes + snapshotBytes > o.maxMemoryBytes)
        throw new E("capacity");
    } else if (!(typeof Blob !== "undefined" && value instanceof Blob) && typeof value.read !== "function")
      throw new E("input");
    fields[field] = Object.freeze({
      storage: "blob",
      bytes: size,
      count: width === null ? null : size / width
    });
    pending.push({ field, value, width, size });
  }
  const states = pending.map((p) => {
    const memory = p.value instanceof Uint8Array, blob = typeof Blob !== "undefined" && p.value instanceof Blob;
    const source = memory || blob ? binaryFile(p.value) : {
      size: p.size,
      read: p.value.read.bind(p.value)
    };
    return {
      field: p.field,
      width: p.width,
      size: p.size,
      source,
      external: !memory && !blob,
      offset: 0
    };
  });
  const metadata = Object.freeze({
    databaseVersion: 9,
    nativeVersion: receipt.databaseVersion,
    native: Object.freeze(native),
    byteOrder: little ? "little" : "big",
    fields: Object.freeze(fields)
  });
  const batch = input.readBatch;
  let busy = false, done = false, failed = false;
  const exclusive = async (work) => {
    checkImportAbort(o.signal);
    if (busy) throw new E("input");
    if (failed) throw new E("format");
    busy = true;
    try {
      const value = await work();
      checkImportAbort(o.signal);
      return value;
    } catch (error) {
      failed = true;
      throw error instanceof E ? error : new E("format");
    } finally {
      busy = false;
    }
  };
  function own(bytes, length, allocations) {
    if (!(bytes instanceof Uint8Array) || bytes.length !== length || typeof SharedArrayBuffer !== "undefined" && bytes.buffer instanceof SharedArrayBuffer)
      throw new E("truncated");
    allocations.add(bytes.buffer);
    let allocated = 0;
    for (const b of allocations) {
      allocated += b.byteLength;
      if (allocated > o.maxBlockBytes) throw new E("capacity");
    }
    return new Uint8Array(bytes);
  }
  return Object.freeze({
    metadata,
    readBytes: (field, offset, length) => exclusive(async () => {
      const s = states.find((s2) => s2.field === field);
      if (!s) throw new E("unsupported");
      importInteger(offset, 0, s.size);
      importInteger(length, 0, Math.min(o.maxBlockBytes, s.size - offset));
      return own(
        await fileBytes(s.source, offset, length, o.signal),
        length,
        /* @__PURE__ */ new Set()
      );
    }),
    read: () => exclusive(async () => {
      if (done) throw new E("input");
      const plan = states.filter((s) => s.offset < s.size).map((s) => ({
        s,
        request: Object.freeze({
          field: s.field,
          offset: s.offset,
          length: Math.min(
            s.size - s.offset,
            o.blockElements * (s.width ?? 4)
          )
        })
      }));
      const values = /* @__PURE__ */ new Map(), allocations = /* @__PURE__ */ new Set(), external = plan.filter((p) => p.s.external);
      if (batch && external.length) {
        const result = await batch(
          Object.freeze(external.map((p) => p.request)),
          o.signal
        );
        checkImportAbort(o.signal);
        if (!Array.isArray(result) || result.length !== external.length)
          throw new E("format");
        for (let i = 0; i < result.length; i++)
          values.set(
            external[i].s.field,
            own(result[i], external[i].request.length, allocations)
          );
      }
      for (const { s, request } of plan)
        if (!values.has(s.field))
          values.set(
            s.field,
            own(
              await fileBytes(
                s.source,
                request.offset,
                request.length,
                o.signal
              ),
              request.length,
              allocations
            )
          );
      const tracks = {};
      for (const field of emWaveBlobFields) {
        const meta = metadata.fields[field];
        if (meta === null) {
          tracks[field] = null;
          continue;
        }
        if (meta.storage === "scalar") {
          tracks[field] = Object.freeze({
            field,
            storage: "scalar",
            value: meta.value
          });
          continue;
        }
        const s = states.find((s2) => s2.field === field), bytes = values.get(field) ?? new Uint8Array(0);
        if (s.width === null)
          tracks[field] = Object.freeze({
            field,
            storage: "blob",
            byteOffset: s.offset,
            totalBytes: s.size,
            bytes
          });
        else {
          const count = bytes.length / s.width, decoded = s.width === 2 ? new Uint16Array(count) : new Int32Array(count), view = new DataView(
            bytes.buffer,
            bytes.byteOffset,
            bytes.byteLength
          );
          for (let i = 0; i < count; i++)
            decoded[i] = s.width === 2 ? view.getUint16(i * 2, little) : view.getInt32(i * 4, little);
          tracks[field] = Object.freeze({
            field,
            firstIndex: s.offset / s.width,
            totalCount: s.size / s.width,
            bytes,
            values: decoded
          });
        }
      }
      for (const { s, request } of plan) s.offset += request.length;
      done = states.every((s) => s.offset === s.size);
      return Object.freeze({
        tracks: Object.freeze(tracks),
        done
      });
    })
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

// src/integrations/heartmath/emdb/device.ts
import { HealthImportError as E2 } from "./binary.js";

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

// src/integrations/heartmath/emdb/device.ts
var claimed = /* @__PURE__ */ new WeakSet();
function settings(input) {
  if (!input || typeof input.open !== "function" || input.ibiUnit !== null && input.ibiUnit !== "ms" || input.sampledIbiRateHz !== null && (!Number.isFinite(input.sampledIbiRateHz) || input.sampledIbiRateHz <= 0 || input.sampledIbiRateHz > 1e7) || input.ppg !== void 0 && typeof input.ppg !== "boolean")
    throw new E2("input");
  return Object.freeze({
    ...input,
    source: createSource(input.source),
    parser: emWaveSettings(input.parser)
  });
}
function connectEmWaveSession(input, options, signal) {
  const o = settings(options);
  const session = createOwnedFileSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (v, life) => {
        const owned = await o.open(v, life);
        if (!owned?.input) return owned;
        let resources;
        try {
          resources = emWaveResources(owned.input);
        } catch {
          return owned;
        }
        if (!resources.length && owned.close) resources = [owned];
        if (resources.some((r) => claimed.has(r)))
          throw new LocalDeviceError("busy");
        for (const r of resources) claimed.add(r);
        return owned;
      },
      initialize: async (input2, life) => {
        const file = openEmWaveSession(input2, { ...o.parser, signal: life });
        if (o.ppg && !file.metadata.fields.Pulse) throw new E2("unsupported");
        return { file };
      }
    },
    signal
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().file.metadata,
    readBytes: (field, offset, length) => session.run((s) => s.file.readBytes(field, offset, length)),
    read: () => session.run(async (s) => {
      const block = await s.file.read(), native = s.file.metadata.native;
      return {
        ...block,
        source: o.source,
        metadata: s.file.metadata,
        clockId: `emwave9:${JSON.stringify([o.source.targetUserId, o.source.connectionId, o.source.deviceId, String(native.ClientRecID), String(native.TestRecID)])}`
      };
    }),
    close: session.close
  });
}
function emWaveHrv(reading, ibiUnit, sampledIbiRateHz) {
  return {
    liveIbi: {
      native: reading.tracks.LiveIBI,
      provenance: "per-beat",
      unit: ibiUnit,
      clockId: reading.clockId + "/LiveIBI",
      timing: "native-index-no-utc-no-cumulative-beat-times"
    },
    sampledIbi: {
      native: reading.tracks.SampledIBI,
      provenance: "uniformly-sampled",
      unit: ibiUnit,
      clockId: reading.clockId + "/SampledIBI",
      timing: "native-index-no-utc-no-cumulative-beat-times",
      sampleRateHz: sampledIbiRateHz
    },
    done: reading.done
  };
}
function emWavePulse(reading) {
  if (!reading.tracks.Pulse) throw new E2("unsupported");
  return {
    native: reading.tracks.Pulse,
    unit: null,
    sampleRateHz: null,
    clockId: reading.clockId + "/Pulse",
    timing: "native-index-no-utc",
    done: reading.done
  };
}
function emWaveSessionDevice(options) {
  const o = settings(options), read = (c) => c.read();
  const routes = {
    hrv: {
      read,
      select: (r) => emWaveHrv(r, o.ibiUnit, o.sampledIbiRateHz)
    },
    ...o.ppg ? { ppg: { read, select: emWavePulse } } : {}
  };
  return pullDevice({
    id: "heartmath:emwave9",
    transport: "file",
    connect: (input, signal) => connectEmWaveSession(input, o, signal),
    routes,
    isDone: (r) => r.done
  });
}
export {
  connectEmWaveSession,
  emWaveBlobFields,
  emWaveHrv,
  emWaveInt32Fields,
  emWaveMetadataKinds,
  emWaveOpaqueFields,
  emWavePrimaryColumns,
  emWavePulse,
  emWaveSessionDevice,
  openEmWaveSession
};
