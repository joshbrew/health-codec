// src/integrations/telemed/channel-codec.ts
import { HealthImportError as E } from "./binary.js";
function fields(v, allowed) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new E("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in d))
      throw new E("input");
    out[k] = d.value;
  }
  return out;
}
function integer(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new E("input");
  return n;
}
var optionKeys = [
  "maxFileBytes",
  "maxFrameBytes",
  "maxHeaderBytes",
  "maxFrames",
  "timeoutMs",
  "closeTimeoutMs",
  "signal"
];
function channelOptions(input = {}) {
  const o = fields(input, optionKeys), limit = (key, d, max) => integer(o[key] === void 0 ? d : o[key], 0, max);
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new E("input");
  return Object.freeze({
    maxFileBytes: limit("maxFileBytes", 8 * 1024 ** 3, 1024 ** 4),
    maxFrameBytes: limit("maxFrameBytes", 128 * 1024 ** 2, 256 * 1024 ** 2),
    maxHeaderBytes: limit("maxHeaderBytes", 16 * 1024 ** 2, 64 * 1024 ** 2),
    maxFrames: limit("maxFrames", 1e6, 1e7),
    timeoutMs: integer(
      o.timeoutMs === void 0 ? 15e3 : o.timeoutMs,
      1,
      3e5
    ),
    closeTimeoutMs: integer(
      o.closeTimeoutMs === void 0 ? 2e3 : o.closeTimeoutMs,
      1,
      3e4
    ),
    signal: o.signal
  });
}
var names = [
  "flag",
  "sampling_period",
  "BeamsPerFrame",
  "SamplesPerChannel",
  "ChannelsPerBeam",
  "SampleBitCount",
  "FrameSize",
  "SubFramesNumber",
  "SubBeamsNumber",
  "SubFrameIndex",
  "number_of_frames_to_record",
  "aperture_size"
];
function prefix(bytes, options) {
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.byteLength !== 54)
    throw new E("truncated");
  if (String.fromCharCode(...bytes.subarray(0, 6)) !== "CH0001")
    throw new E("unsupported");
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), n = /* @__PURE__ */ Object.create(null);
  for (let i = 0; i < names.length; i++)
    n[names[i]] = d.getInt32(6 + i * 4, true);
  if (n.flag !== 0 && n.flag !== 1 || n.SampleBitCount !== 16)
    throw new E("unsupported");
  for (const k of names) if (n[k] < 0) throw new E("format");
  const beams = BigInt(n.BeamsPerFrame), channels = BigInt(n.ChannelsPerBeam), samples = BigInt(n.SamplesPerChannel), subframes = BigInt(n.SubFramesNumber), subbeams = BigInt(n.SubBeamsNumber);
  const payload = beams * channels * samples * 2n;
  if (payload !== BigInt(n.FrameSize)) throw new E("format");
  const bytesNeeded = 54n + BigInt(n.aperture_size) * 4n + beams * 20n + channels * 16n + channels * beams * subframes * subbeams * 8n + (n.flag === 1 ? 4n + beams * subframes * 12n : 0n);
  if (bytesNeeded > BigInt(options.maxHeaderBytes) || payload > BigInt(options.maxFrameBytes) || n.number_of_frames_to_record > options.maxFrames)
    throw new E("capacity");
  const total = bytesNeeded + payload * BigInt(n.number_of_frames_to_record);
  if (total > BigInt(options.maxFileBytes)) throw new E("capacity");
  return {
    native: n,
    headerBytes: Number(bytesNeeded),
    frameBytes: Number(payload),
    totalBytes: Number(total)
  };
}
function decodeTelemedChannelHeader(input, options = {}) {
  const o = channelOptions(options);
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length < 54)
    throw new E("truncated");
  const l = prefix(input.subarray(0, 54), o);
  if (input.length !== l.headerBytes)
    throw new E(input.length < l.headerBytes ? "truncated" : "format");
  const raw = new Uint8Array(input), d = new DataView(raw.buffer);
  let at = 54;
  const words = (count) => {
    const out = new Int32Array(count);
    for (let i = 0; i < count; i++, at += 4) out[i] = d.getInt32(at, true);
    return out;
  };
  const n = l.native;
  const native = {
    ...n,
    mask_of_active_channels: words(n.aperture_size),
    apertureRecords: words(n.BeamsPerFrame * 5),
    channelRecords: words(n.ChannelsPerBeam * 4),
    pulseIndices: words(
      n.ChannelsPerBeam * n.BeamsPerFrame * n.SubFramesNumber * n.SubBeamsNumber * 2
    )
  };
  if (n.flag === 1) {
    const start = d.getInt32(at, true);
    at += 4;
    Object.assign(native, {
      Start_Depth: start,
      beamRecords: words(n.BeamsPerFrame * n.SubFramesNumber * 3)
    });
  }
  if (at !== l.headerBytes) throw new E("format");
  return Object.freeze({
    format: "CH0001",
    native: Object.freeze(native),
    frames: n.number_of_frames_to_record,
    headerBytes: l.headerBytes,
    frameBytes: l.frameBytes,
    shape: Object.freeze([
      n.BeamsPerFrame,
      n.ChannelsPerBeam,
      n.SamplesPerChannel
    ]),
    raw
  });
}

// src/integrations/telemed/channel-reader.ts
import {
  binaryFile,
  HealthImportError as E3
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

// src/integrations/telemed/file-input.ts
import {
  HealthImportError as E2
} from "./binary.js";
async function telemedRange(source, size, offset, count, signal) {
  if (signal.aborted) throw new E2("aborted");
  if (offset + count > size) throw new E2("truncated", offset);
  if (!count) return new Uint8Array();
  const bytes = await source.read(offset, count, signal);
  if (signal.aborted) throw new E2("aborted");
  if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || bytes.length !== count)
    throw new E2("truncated", offset);
  return bytes;
}
var telemedLittleEndian = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;

// src/integrations/telemed/channel-reader.ts
async function connectTelemedChannel(input, configuration, signal) {
  const c = fields(configuration, [
    "open",
    ...[
      "maxFileBytes",
      "maxFrameBytes",
      "maxHeaderBytes",
      "maxFrames",
      "timeoutMs",
      "closeTimeoutMs"
    ]
  ]);
  if (typeof c.open !== "function") throw new E3("input");
  const { open, ...limits } = c, o = channelOptions(limits);
  let next = 0, framesRead = 0, payloadBytesRead = 0;
  const owner = createOwnedFileSession(
    input,
    {
      open,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected, life) => {
        const size = selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 54) throw new E3("truncated");
        if (size > o.maxFileBytes) throw new E3("capacity");
        const source = selected instanceof Uint8Array || typeof Blob !== "undefined" && selected instanceof Blob ? binaryFile(selected) : selected;
        if (!source || typeof source.read !== "function") throw new E3("input");
        const first = Uint8Array.from(await telemedRange(source, size, 0, 54, life)), layout = prefix(first, o);
        if (layout.totalBytes !== size)
          throw new E3(layout.totalBytes > size ? "truncated" : "format");
        const raw = new Uint8Array(layout.headerBytes);
        raw.set(first);
        raw.set(
          await telemedRange(source, size, 54, layout.headerBytes - 54, life),
          54
        );
        return { source, size, header: decodeTelemedChannelHeader(raw, o) };
      }
    },
    signal
  );
  let closing, lastCloseResult;
  const close = () => closing ??= owner.close().then((r) => lastCloseResult = r);
  try {
    await owner.ready;
  } catch (error) {
    const receipt = await close();
    if (error instanceof Error && Object.isExtensible(error) && !Object.hasOwn(error, "closeResult"))
      Object.defineProperty(error, "closeResult", { value: receipt });
    throw error;
  }
  const header = owner.state().header;
  const frame = async (s, index, life) => {
    integer(index, 0, header.frames - 1);
    const offset = header.headerBytes + index * header.frameBytes, raw = Uint8Array.from(
      await telemedRange(s.source, s.size, offset, header.frameBytes, life)
    );
    let samples;
    if (telemedLittleEndian) samples = new Int16Array(raw.buffer);
    else {
      samples = new Int16Array(raw.length / 2);
      const d = new DataView(raw.buffer);
      for (let i = 0; i < samples.length; i++)
        samples[i] = d.getInt16(i * 2, true);
    }
    framesRead++;
    payloadBytesRead += raw.byteLength;
    return Object.freeze({
      index,
      offset,
      header,
      kind: "channel-rf",
      unit: "native-digital-counts",
      order: "beam-channel-sample",
      shape: header.shape,
      samples,
      raw
    });
  };
  const run = async (work) => {
    try {
      return await owner.run(work);
    } catch (error) {
      if (owner.closed) await close();
      throw error;
    }
  };
  return Object.freeze({
    header,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source,
      headerBytes: () => new Uint8Array(header.raw),
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    close,
    read: () => run(async (s, life) => {
      if (next === header.frames) return { header, frame: null, done: true };
      const f = await frame(s, next, life);
      next++;
      return { header, frame: f, done: next === header.frames };
    }),
    readFrame: async (index) => {
      integer(index, 0, header.frames - 1);
      return run((s, life) => frame(s, index, life));
    },
    seek: async (index) => {
      integer(index, 0, header.frames);
      await run(async () => {
        next = index;
      });
    },
    stats: () => Object.freeze({
      nextFrame: next,
      framesRead,
      payloadBytesRead,
      cachedFrames: 0,
      closed: owner.closed
    })
  });
}
function openTelemedChannel(input, options = {}) {
  const { signal, ...limits } = channelOptions(options);
  let selected = input;
  return connectTelemedChannel(
    void 0,
    {
      ...limits,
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

// src/integrations/telemed/channel-device.ts
import { HealthImportError as E4 } from "./binary.js";
function telemedChannelDevice(input) {
  const c = fields(input, [
    "open",
    "maxFileBytes",
    "maxFrameBytes",
    "maxHeaderBytes",
    "maxFrames",
    "timeoutMs",
    "closeTimeoutMs"
  ]);
  if (typeof c.open !== "function") throw new E4("input");
  const { open, ...values } = c, { signal: _, ...limits } = channelOptions(values), options = { ...limits, open };
  return pullDevice({
    id: "telemed-channel-file",
    transport: "file",
    connect: (setup, signal) => connectTelemedChannel(setup, options, signal),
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

// src/integrations/telemed/rf-codec.ts
import { HealthImportError as E5 } from "./binary.js";
var rfOptionKeys = [
  "format",
  "rowTimestampUnit",
  "maxFileBytes",
  "maxFrameBytes",
  "maxHeaderBytes",
  "maxFrames",
  "timeoutMs",
  "closeTimeoutMs",
  "signal"
];
function rfOptions(input = {}) {
  const o = fields(input, rfOptionKeys), { format = "auto", rowTimestampUnit = "unresolved", ...rest } = o;
  if (!["auto", "RF0001", "RF0002", "RF0003", "RF0004", "untagged-rf"].includes(
    format
  ) || !["unresolved", "samples", "microseconds", "native-ticks"].includes(
    rowTimestampUnit
  ))
    throw new E5("input");
  return Object.freeze({
    ...channelOptions(rest),
    format,
    rowTimestampUnit
  });
}
function rfFormat(bytes, selection) {
  if (selection === "untagged-rf") return selection;
  const tag = String.fromCharCode(...bytes);
  if (!["RF0001", "RF0002", "RF0003", "RF0004"].includes(tag) || selection !== "auto" && selection !== tag)
    throw new E5("unsupported");
  return tag;
}
function rfLayout(bytes, format, o) {
  const tagged = format !== "untagged-rf", fixed = tagged ? 44 : 28;
  if (bytes.length !== fixed || !(bytes.buffer instanceof ArrayBuffer))
    throw new E5("truncated");
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), word = (i) => d.getInt32(i * 4, true);
  const shift = tagged ? 4 : 0, native = Object.freeze({
    ...tagged ? {
      number_of_frames: word(0),
      header_size: word(1),
      frame_size: word(2),
      source_ID: word(3)
    } : {},
    tx_frequency: word(shift),
    frame_rate_x100: word(shift + 1),
    Length_of_RF_row: word(shift + 2),
    Number_of_RF_rows: word(shift + 3),
    Sampling_period_ns: word(shift + 4),
    sample_size: word(shift + 5),
    start_depth: word(shift + 6)
  });
  if (native.Length_of_RF_row < 0 || native.Number_of_RF_rows < 0)
    throw new E5("format");
  if (native.sample_size !== 16 && native.sample_size !== 32)
    throw new E5("unsupported");
  const timed = format === "RF0003" || format === "RF0004", planes = format !== "RF0001" && tagged && native.source_ID === 4 ? 2 : 1;
  const header = BigInt(fixed) + BigInt(native.Number_of_RF_rows) * (timed ? 16n : 12n), payload = BigInt(native.Length_of_RF_row) * BigInt(native.Number_of_RF_rows) * BigInt(planes) * 2n;
  if (header > BigInt(o.maxHeaderBytes) || payload > BigInt(o.maxFrameBytes))
    throw new E5("capacity");
  if (tagged && (header !== BigInt(native.header_size) || payload !== BigInt(native.frame_size)))
    throw new E5("format");
  return {
    format,
    native,
    fixed,
    timed,
    planes,
    headerBytes: Number(header),
    payloadBytes: Number(payload),
    recordBytes: Number(header + payload)
  };
}
function i32(raw, offset, count) {
  if (telemedLittleEndian) return new Int32Array(raw.buffer, raw.byteOffset + offset, count);
  const out = new Int32Array(count), d = new DataView(raw.buffer, raw.byteOffset);
  for (let i = 0; i < count; i++) out[i] = d.getInt32(offset + i * 4, true);
  return out;
}
function u32(raw, offset, count) {
  if (telemedLittleEndian) return new Uint32Array(raw.buffer, raw.byteOffset + offset, count);
  const out = new Uint32Array(count), d = new DataView(raw.buffer, raw.byteOffset);
  for (let i = 0; i < count; i++) out[i] = d.getUint32(offset + i * 4, true);
  return out;
}
function rfHeader(raw, l, unit) {
  const rows = l.native.Number_of_RF_rows;
  return Object.freeze({
    format: l.format,
    native: l.native,
    headerBytes: l.headerBytes,
    payloadBytes: l.payloadBytes,
    planes: l.planes,
    beamGeometryWords: i32(raw, l.fixed, rows * 3),
    rowTimestamps: l.timed ? u32(raw, l.fixed + rows * 12, rows) : void 0,
    rowTimestampUnit: l.timed ? unit : void 0,
    rowTimestampUnitSource: l.timed ? unit === "unresolved" ? "unresolved" : "caller" : void 0,
    raw: raw.subarray(0, l.headerBytes)
  });
}
function decodeTelemedRfHeader(input, format, options = {}) {
  if (!["RF0001", "RF0002", "RF0003", "RF0004", "untagged-rf"].includes(format))
    throw new E5("input");
  const o = rfOptions({
    ...fields(
      options,
      rfOptionKeys.filter((k) => k !== "format")
    ),
    format
  });
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer) || input.length < (format === "untagged-rf" ? 28 : 44))
    throw new E5("truncated");
  const l = rfLayout(
    input.subarray(0, format === "untagged-rf" ? 28 : 44),
    format,
    o
  );
  if (input.length !== l.headerBytes)
    throw new E5(input.length < l.headerBytes ? "truncated" : "format");
  return rfHeader(new Uint8Array(input), l, o.rowTimestampUnit);
}
function rfFrame(raw, l, index, offset, unit) {
  const header = rfHeader(raw, l, unit), payload = raw.subarray(l.headerBytes);
  let samples;
  if (telemedLittleEndian)
    samples = new Int16Array(
      raw.buffer,
      raw.byteOffset + l.headerBytes,
      l.payloadBytes / 2
    );
  else {
    samples = new Int16Array(l.payloadBytes / 2);
    const d = new DataView(payload.buffer, payload.byteOffset);
    for (let i = 0; i < samples.length; i++)
      samples[i] = d.getInt16(i * 2, true);
  }
  const shape = Object.freeze([
    l.planes,
    l.native.Number_of_RF_rows,
    l.native.Length_of_RF_row
  ]), base = {
    index,
    offset,
    header,
    unit: "native-digital-counts",
    order: "plane-row-sample",
    samples,
    raw,
    payload
  };
  return l.planes === 2 ? Object.freeze({
    ...base,
    kind: "iq",
    shape,
    i: samples.subarray(0, samples.length / 2),
    q: samples.subarray(samples.length / 2)
  }) : Object.freeze({
    ...base,
    kind: "rf",
    shape
  });
}

// src/integrations/telemed/rf-reader.ts
import {
  binaryFile as binaryFile2,
  HealthImportError as E6
} from "./binary.js";
async function connectTelemedRf(input, configuration, signal) {
  const c = fields(configuration, [
    "open",
    ...rfOptionKeys.filter((k) => k !== "signal")
  ]);
  if (typeof c.open !== "function") throw new E6("input");
  const { open, ...limits } = c, o = rfOptions(limits);
  let next = 0, nextOffset = 0, headersRead = 0, framesRead = 0, payloadBytesRead = 0;
  const layoutAt = async (s, offset, life) => {
    const fixed = s.format === "untagged-rf" ? 28 : 44;
    const prefix2 = Uint8Array.from(
      await telemedRange(s.source, s.size, offset, fixed, life)
    ), layout = rfLayout(prefix2, s.format, o);
    headersRead++;
    if (offset + layout.recordBytes > s.size) throw new E6("truncated", offset);
    return { prefix: prefix2, layout };
  };
  const owner = createOwnedFileSession(
    input,
    {
      open,
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      initialize: async (selected, life) => {
        const size = selected instanceof Uint8Array ? selected.byteLength : selected?.size;
        if (!Number.isSafeInteger(size) || size < 0) throw new E6("input");
        if (size > o.maxFileBytes) throw new E6("capacity");
        const source = selected instanceof Uint8Array || typeof Blob !== "undefined" && selected instanceof Blob ? binaryFile2(selected) : selected;
        if (!source || typeof source.read !== "function") throw new E6("input");
        const start = o.format === "untagged-rf" ? 0 : 6;
        const magic = Uint8Array.from(
          await telemedRange(source, size, 0, start, life)
        ), format = rfFormat(magic, o.format), state = { source, size, format };
        let firstFrame = null;
        if (size > start) {
          if (o.maxFrames === 0) throw new E6("capacity");
          const { prefix: prefix2, layout } = await layoutAt(state, start, life), raw = new Uint8Array(layout.headerBytes);
          raw.set(prefix2);
          raw.set(
            await telemedRange(
              source,
              size,
              start + layout.fixed,
              layout.headerBytes - layout.fixed,
              life
            ),
            layout.fixed
          );
          firstFrame = rfHeader(raw, layout, o.rowTimestampUnit);
        }
        nextOffset = start;
        return {
          ...state,
          start,
          header: Object.freeze({
            format,
            fileBytes: size,
            prefixBytes: start,
            rawPrefix: magic,
            firstFrame
          })
        };
      }
    },
    signal
  );
  let closing, lastCloseResult;
  const close = () => closing ??= owner.close().then((r) => lastCloseResult = r);
  try {
    await owner.ready;
  } catch (error) {
    const receipt = await close();
    if (error instanceof Error && Object.isExtensible(error) && !Object.hasOwn(error, "closeResult"))
      Object.defineProperty(error, "closeResult", { value: receipt });
    throw error;
  }
  const header = owner.state().header;
  const run = async (work) => {
    try {
      return await owner.run(work);
    } catch (error) {
      if (owner.closed) await close();
      throw error;
    }
  };
  const frame = async (s, index, offset, life, prepared) => {
    const { prefix: prefix2, layout } = prepared ?? await layoutAt(s, offset, life), raw = new Uint8Array(layout.recordBytes);
    raw.set(prefix2);
    raw.set(
      await telemedRange(
        s.source,
        s.size,
        offset + layout.fixed,
        layout.recordBytes - layout.fixed,
        life
      ),
      layout.fixed
    );
    const value = rfFrame(raw, layout, index, offset, o.rowTimestampUnit);
    framesRead++;
    payloadBytesRead += layout.payloadBytes;
    return value;
  };
  const locate = async (s, index, life) => {
    let at = s.start, seen = 0;
    while (seen < index && at < s.size) {
      if (seen >= o.maxFrames) throw new E6("capacity");
      const { layout } = await layoutAt(s, at, life);
      at += layout.recordBytes;
      seen++;
    }
    return { offset: at, index: seen };
  };
  return Object.freeze({
    header,
    get closed() {
      return owner.closed;
    },
    api: Object.freeze({
      source: () => owner.state().source,
      prefixBytes: () => new Uint8Array(header.rawPrefix),
      get lastCloseResult() {
        return lastCloseResult;
      }
    }),
    close,
    read: () => run(async (s, life) => {
      if (nextOffset === s.size) return { header, frame: null, done: true };
      if (next >= o.maxFrames) throw new E6("capacity");
      const f = await frame(s, next, nextOffset, life);
      nextOffset += f.raw.length;
      next++;
      return { header, frame: f, done: nextOffset === s.size };
    }),
    async readFrame(index) {
      integer(index, 0, o.maxFrames - 1);
      const value = await run(async (s, life) => {
        const found = await locate(s, index, life);
        return found.index === index && found.offset < s.size ? frame(s, index, found.offset, life) : null;
      });
      if (value === null) throw new E6("input");
      return value;
    },
    async seek(index) {
      integer(index, 0, o.maxFrames);
      const ok = await run(async (s, life) => {
        const found = await locate(s, index, life);
        if (found.index !== index) return false;
        next = index;
        nextOffset = found.offset;
        return true;
      });
      if (!ok) throw new E6("input");
    },
    stats: () => Object.freeze({
      nextFrame: next,
      nextOffset,
      framesRead,
      headersRead,
      payloadBytesRead,
      cachedFrames: 0,
      cachedIndexEntries: 0,
      closed: owner.closed
    })
  });
}
function openTelemedRf(input, options = {}) {
  const { signal, ...limits } = rfOptions(options);
  let selected = input;
  return connectTelemedRf(
    void 0,
    {
      ...limits,
      open: () => {
        const input2 = selected;
        selected = void 0;
        return { input: input2 };
      }
    },
    signal ?? new AbortController().signal
  );
}

// src/integrations/telemed/rf-device.ts
import { HealthImportError as E7 } from "./binary.js";
function telemedRfDevice(input) {
  const c = fields(input, [
    "open",
    ...rfOptionKeys.filter((k) => k !== "signal")
  ]);
  if (typeof c.open !== "function") throw new E7("input");
  const { open, ...values } = c, { signal: _, ...limits } = rfOptions(values), options = { ...limits, open };
  return pullDevice({
    id: "telemed-rf-file",
    transport: "file",
    connect: (setup, signal) => connectTelemedRf(setup, options, signal),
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
export {
  decodeTelemedChannelHeader,
  decodeTelemedRfHeader,
  openTelemedChannel,
  openTelemedRf,
  telemedChannelDevice,
  telemedRfDevice
};
