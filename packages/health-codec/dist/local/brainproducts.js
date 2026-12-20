// src/integrations/brainproducts/types.ts
var RdaError = class extends Error {
  constructor(code) {
    super(`BrainVision RDA: ${code}`);
    this.code = code;
    this.name = "RdaError";
  }
  code;
};

// src/integrations/brainproducts/codec.ts
var guid = [
  142,
  69,
  88,
  67,
  150,
  201,
  134,
  76,
  175,
  74,
  152,
  187,
  246,
  201,
  20,
  80
];
function rdaInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new RdaError("input");
  return n;
}
function createRdaDecoder(input = {}) {
  const o = { ...input }, maxBytes = rdaInteger(
    o.maxMessageBytes ?? 8 * 1024 ** 2,
    24,
    16 * 1024 ** 2
  ), maxChannels = rdaInteger(o.maxChannels ?? 256, 1, 1024), maxPoints = rdaInteger(o.maxPoints ?? 65536, 1, 1048576), maxValues = rdaInteger(o.maxSampleValues ?? 1048576, 1, 4194304), maxMarkers = rdaInteger(o.maxMarkers ?? 4096, 0, 65536), maxString = rdaInteger(o.maxStringBytes ?? 4096, 0, 65536), maxFragments = rdaInteger(o.maxFragments ?? 4096, 1, 65536), maxRecords = rdaInteger(o.maxRecordsPerFeed ?? 256, 1, 4096), encoding = o.textEncoding ?? "ascii", format = o.format ?? "float32";
  if (!["float32", "int16"].includes(format)) throw new RdaError("input");
  if (!["ascii", "utf-8", "windows-1252"].includes(encoding))
    throw new RdaError("input");
  const textDecoder = encoding === "ascii" ? void 0 : new TextDecoder(encoding, { fatal: true });
  const header = new Uint8Array(24);
  let frame, filled = 0, target = 24, fragments = 0, completed = 0, epoch = 0, closed = false, feeding = false, meta, previous;
  function clear() {
    frame = void 0;
    filled = 0;
    target = 24;
    fragments = 0;
    meta = void 0;
    previous = void 0;
  }
  function close() {
    closed = true;
    clear();
  }
  const fault = (code) => {
    close();
    throw new RdaError(code);
  };
  function string(bytes, start, end) {
    let stop = start;
    while (stop < end && bytes[stop] !== 0) {
      if (stop - start >= maxString) fault("capacity");
      stop++;
    }
    if (stop === end) fault("format");
    const value = bytes.subarray(start, stop);
    let text;
    if (encoding === "ascii") {
      if (value.every((v) => v < 128)) {
        text = "";
        for (const v of value) text += String.fromCharCode(v);
      }
    } else {
      try {
        text = textDecoder.decode(value);
      } catch {
      }
    }
    return { text, next: stop + 1 };
  }
  function decode(raw) {
    const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), type = v.getUint32(20, true);
    if (type === 1) {
      if (raw.length < 36) fault("format");
      const channels = v.getUint32(24, true), interval = v.getFloat64(28, true);
      if (channels < 1 || channels > maxChannels) fault("capacity");
      if (!Number.isFinite(interval) || interval <= 0 || !Number.isFinite(1e6 / interval) || 1e6 / interval === 0)
        fault("format");
      if (36 + channels * 9 > raw.length) fault("format");
      let at = 36 + 8 * channels;
      const labels = [];
      for (let i = 0; i < channels; i++) {
        const resolution = v.getFloat64(36 + i * 8, true);
        if (!Number.isFinite(resolution)) fault("format");
        const label = string(raw, at, raw.length);
        at = label.next;
        labels.push(
          Object.freeze({ name: label.text, resolutionMicrovolts: resolution })
        );
      }
      if (at !== raw.length) fault("format");
      if (epoch >= Number.MAX_SAFE_INTEGER) fault("capacity");
      meta = Object.freeze({
        channelCount: channels,
        samplingIntervalUs: interval,
        nominalSampleRateHz: 1e6 / interval,
        textEncoding: encoding,
        channels: Object.freeze(labels)
      });
      previous = void 0;
      return {
        kind: "start",
        nativeType: 1,
        epoch: ++epoch,
        metadata: meta,
        raw
      };
    }
    if (type === 4 || type === 2) {
      if (type !== (format === "int16" ? 2 : 4)) fault("unsupported");
      if (!meta || raw.length < 36) fault("format");
      const metadata = meta;
      const block = v.getUint32(24, true), points = v.getUint32(28, true), count = v.getUint32(32, true), values = points * metadata.channelCount;
      if (points < 1 || points > maxPoints || values > maxValues || count > maxMarkers)
        fault("capacity");
      const bytesPerValue = type === 2 ? 2 : 4;
      const end = 36 + values * bytesPerValue;
      if (end + count * 18 > raw.length) fault("format");
      let at = end;
      const markers = [];
      for (let i = 0; i < count; i++) {
        if (at + 18 > raw.length) fault("format");
        const size = v.getUint32(at, true), position = v.getUint32(at + 4, true), duration = v.getUint32(at + 8, true), channel = v.getInt32(at + 12, true);
        if (size < 18 || size > raw.length - at || position >= points || channel < -1 || channel >= metadata.channelCount)
          fault("format");
        const typeText = string(raw, at + 16, at + size), description = string(raw, typeText.next, at + size);
        markers.push({
          size,
          position,
          points: duration,
          channel,
          type: typeText.text,
          description: description.text,
          raw: raw.subarray(at, at + size)
        });
        at += size;
      }
      if (at !== raw.length) fault("format");
      const samples = type === 2 ? new Int16Array(values) : new Float32Array(values);
      if (type === 2) {
        for (let i = 0; i < values; i++)
          samples[i] = v.getInt16(36 + 2 * i, true);
      } else {
        for (let i = 0; i < values; i++)
          samples[i] = v.getFloat32(36 + 4 * i, true);
      }
      const delta = previous === void 0 ? void 0 : block - previous >>> 0;
      const continuity = delta === void 0 ? { kind: "first" } : delta === 1 ? { kind: "contiguous" } : delta === 0 ? { kind: "duplicate" } : delta < 2147483648 ? { kind: "gap", missingBlocks: delta - 1 } : { kind: "backward-or-reset" };
      previous = block;
      return {
        kind: "data",
        nativeType: type,
        format,
        epoch,
        metadata,
        blockNumber: block,
        points,
        samples,
        layout: "sample-major",
        scale: "native-resolution-steps",
        markers,
        continuity,
        raw
      };
    }
    if (type === 3) {
      if (raw.length !== 24) fault("format");
      meta = void 0;
      previous = void 0;
      return { kind: "stop", nativeType: 3, epoch, raw };
    }
    if (type === 5) {
      previous = void 0;
    }
    return { kind: "opaque", nativeType: type, raw };
  }
  return Object.freeze({
    format,
    feed(bytes, emit) {
      if (closed) throw new RdaError("closed");
      if (feeding) throw new RdaError("busy");
      if (!(bytes instanceof Uint8Array) || !(bytes.buffer instanceof ArrayBuffer) || !bytes.length || typeof emit !== "function")
        throw new RdaError("input");
      feeding = true;
      let offset = 0, records = 0, touched = false;
      try {
        while (offset < bytes.length) {
          if (!touched) {
            if (++fragments > maxFragments) fault("capacity");
            touched = true;
          }
          const n = Math.min(target - filled, bytes.length - offset);
          (frame ?? header).set(bytes.subarray(offset, offset + n), filled);
          filled += n;
          offset += n;
          if (filled !== target) continue;
          if (!frame) {
            if (guid.some((b, i) => header[i] !== b)) fault("format");
            const size = new DataView(header.buffer).getUint32(16, true);
            if (size < 24) fault("format");
            if (size > maxBytes) fault("capacity");
            frame = new Uint8Array(size);
            frame.set(header);
            target = size;
            if (filled < target) continue;
          }
          const raw = frame;
          frame = void 0;
          filled = 0;
          target = 24;
          fragments = 0;
          touched = false;
          const packet = decode(raw);
          completed++;
          records++;
          if (emit(packet) === false || closed) return offset;
          if (records >= maxRecords && offset < bytes.length) fault("capacity");
        }
        return offset;
      } catch (e) {
        close();
        throw e instanceof RdaError ? e : new RdaError("format");
      } finally {
        feeding = false;
      }
    },
    finish() {
      if (closed) throw new RdaError("closed");
      const partial = filled;
      close();
      if (partial) throw new RdaError("format");
    },
    close,
    stats: () => ({
      completedRecords: completed,
      pendingBytes: filled,
      allocatedBytes: frame?.length ?? 0,
      fragments,
      epoch,
      active: meta !== void 0,
      closed
    }),
    metadata: () => meta
  });
}

// src/integrations/brainproducts/signals.ts
function rdaMicrovolts(data) {
  if (!data || data.kind !== "data" || !(data.format === "int16" && data.nativeType === 2 && data.samples instanceof Int16Array || data.format === "float32" && data.nativeType === 4 && data.samples instanceof Float32Array) || !(data.samples.buffer instanceof ArrayBuffer) || !Number.isSafeInteger(data.points) || data.points < 1 || !data.metadata || !Number.isSafeInteger(data.metadata.channelCount) || data.metadata.channelCount < 1 || data.metadata.channelCount > 1024 || data.samples.length > 4194304 || data.samples.length !== data.points * data.metadata.channelCount || !Array.isArray(data.metadata.channels) || data.metadata.channels.length !== data.metadata.channelCount || data.metadata.channels.some(
    (c) => !c || !Number.isFinite(c.resolutionMicrovolts)
  ))
    throw new RdaError("input");
  return data.metadata.channels.map((channel, c) => {
    const values = new Float64Array(data.points);
    for (let p = 0; p < data.points; p++)
      values[p] = data.samples[p * data.metadata.channelCount + c] * channel.resolutionMicrovolts;
    return values;
  });
}
function rdaMarkerEvents(reading) {
  const p = reading.packet;
  if (p.kind !== "data") return [];
  const clockId = "rda-block:" + JSON.stringify([
    reading.source.targetUserId,
    reading.source.connectionId,
    reading.source.deviceId,
    p.epoch,
    reading.receivedPacketIndex,
    p.blockNumber
  ]);
  return p.markers.map((m) => {
    let end = 16;
    while (end < m.raw.length && m.raw[end] !== 0) end++;
    const code = m.type === void 0 ? {
      system: "brainvision-rda-marker-type-bytes",
      value: Array.from(
        m.raw.subarray(16, end),
        (v) => v.toString(16).padStart(2, "0")
      ).join("")
    } : { system: "brainvision-rda-marker-type", value: m.type };
    return {
      clock: {
        kind: "sample",
        index: m.position,
        sampleRateHz: p.metadata.nominalSampleRateHz,
        clockId
      },
      code,
      ...m.channel >= 0 ? { channel: m.channel } : {}
    };
  });
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/brainproducts/session.ts
import { BytePortError } from "./ports.js";
var leases = /* @__PURE__ */ new WeakSet();
var normalize = (e) => e instanceof RdaError ? e : e instanceof BytePortError ? new RdaError(e.code) : new RdaError("transport");
async function connectRda(input) {
  const o = { ...input }, decoder = createRdaDecoder(o), timeout = rdaInteger(o.timeoutMs ?? 15e3, 1, 3e5), closeTimeout = rdaInteger(o.closeTimeoutMs ?? 2e3, 1, 3e4), maxChunk = rdaInteger(o.maxChunkBytes ?? 65536, 1, 1048576);
  let source;
  try {
    source = createSource(o.source);
  } catch {
    throw new RdaError("input");
  }
  if (typeof o.openPort !== "function") throw new RdaError("input");
  if (o.signal?.aborted) throw new RdaError("aborted");
  let port, closed = false, busy = false, reason, closing, pending = new Uint8Array(0), offset = 0, receipt = 0, index = 0;
  const life = new AbortController(), cancels = /* @__PURE__ */ new Set(), inFlight = /* @__PURE__ */ new Set();
  const check = () => {
    if (closed || o.signal?.aborted)
      throw reason ?? new RdaError(o.signal?.aborted ? "aborted" : "closed");
  };
  const track = (p) => {
    inFlight.add(p);
    void p.finally(() => inFlight.delete(p)).catch(() => {
    });
    return p;
  };
  function bound(fn) {
    return new Promise((resolve, reject) => {
      try {
        check();
      } catch (e) {
        reject(e);
        return;
      }
      let done = false;
      const finish = (e, value) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        cancels.delete(cancel);
        e ? reject(e) : resolve(value);
      };
      const cancel = (e) => finish(e), timer = setTimeout(() => {
        reason = new RdaError("deadline");
        finish(reason);
        void close();
      }, timeout);
      cancels.add(cancel);
      Promise.resolve().then(() => {
        check();
        return fn();
      }).then(
        (v) => finish(void 0, v),
        (e) => finish(normalize(e))
      );
    });
  }
  function close() {
    if (closing) return closing;
    closed = true;
    o.signal?.removeEventListener("abort", abort);
    const partialBytes = pending.length - offset + decoder.stats().pendingBytes;
    pending = new Uint8Array(0);
    offset = 0;
    decoder.close();
    for (const cancel of [...cancels]) cancel(reason ?? new RdaError("closed"));
    life.abort();
    closing = new Promise((resolve) => {
      let done = false;
      const finish = (forced) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({
          forced,
          portClosed: port?.closed ?? false,
          partialBytes,
          nativeAcquisitionStopped: false
        });
      };
      const timer = setTimeout(() => finish(true), closeTimeout), candidate = port;
      if (!candidate) {
        finish(true);
        return;
      }
      Promise.resolve().then(async () => {
        const result = await candidate.close();
        await Promise.allSettled([...inFlight]);
        const clean = !result.forced && candidate.closed;
        if (clean && !done) leases.delete(candidate);
        return clean;
      }).then(
        (clean) => finish(!clean),
        () => finish(true)
      );
    });
    return closing;
  }
  const abort = () => {
    reason = new RdaError("aborted");
    void close();
  };
  o.signal?.addEventListener("abort", abort, { once: true });
  try {
    await bound(
      () => track(
        (async () => {
          const candidate = await o.openPort(life.signal);
          if (!candidate || candidate.closed || leases.has(candidate) || typeof candidate.read !== "function" || typeof candidate.close !== "function" || !candidate.ready || typeof candidate.ready.then !== "function")
            throw new RdaError("ownership");
          leases.add(candidate);
          void Promise.resolve(candidate.ready).catch(() => {
          });
          if (closed) {
            void Promise.resolve().then(async () => {
              const result = await candidate.close();
              await Promise.allSettled([candidate.ready]);
              if (!result.forced && candidate.closed)
                leases.delete(candidate);
            }).catch(() => {
            });
            throw reason ?? new RdaError("closed");
          }
          port = candidate;
          await candidate.ready;
          check();
        })()
      )
    );
  } catch (e) {
    reason = normalize(e);
    await close();
    throw reason;
  }
  return Object.freeze({
    format: decoder.format,
    source,
    get closed() {
      return closed;
    },
    close,
    metadata: decoder.metadata,
    stats: decoder.stats,
    async read() {
      check();
      if (busy) throw new RdaError("busy");
      busy = true;
      const until = performance.now() + timeout;
      let reads = 0;
      try {
        return await bound(async () => {
          for (; ; ) {
            check();
            if (performance.now() >= until) throw new RdaError("deadline");
            if (offset === pending.length) {
              if (++reads % 128 === 0) {
                await new Promise((r) => setTimeout(r, 0));
                check();
              }
              const part = await track(
                Promise.resolve().then(() => {
                  check();
                  return port.read();
                })
              );
              check();
              if (!part || !(part.bytes instanceof Uint8Array) || !(part.bytes.buffer instanceof ArrayBuffer) || !part.bytes.length || part.bytes.length > maxChunk || !Number.isFinite(part.receivedTimeMs))
                throw new RdaError("capacity");
              pending = Uint8Array.from(part.bytes);
              offset = 0;
              receipt = part.receivedTimeMs;
            }
            let packet;
            const used = decoder.feed(pending.subarray(offset), (p) => {
              packet = p;
              return false;
            });
            offset += used;
            if (offset === pending.length) {
              pending = new Uint8Array(0);
              offset = 0;
            }
            if (packet !== void 0)
              return {
                source,
                packet,
                receivedTimeMs: receipt,
                receivedPacketIndex: index++,
                clock: "block-relative-no-utc"
              };
          }
        });
      } catch (e) {
        reason = normalize(e);
        await close();
        throw reason;
      } finally {
        busy = false;
      }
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

// src/integrations/brainproducts/device.ts
function brainProductsDevice(options) {
  const pinned = { ...options, source: createSource(options.source) };
  const read = (connection) => connection.read();
  return pullDevice({
    id: `brainproducts:rda-${options.format ?? "float32"}`,
    transport: "rda-tcp",
    connect: (_input, signal) => (
      // Omit's mapped type loses the conditional format requirement for generic F; the public input keeps it.
      connectRda({ ...pinned, signal })
    ),
    routes: {
      eeg: {
        read,
        select: (reading) => reading.packet.kind === "data" ? reading.packet : void 0
      },
      events: {
        read,
        select: (reading) => reading.packet.kind === "data" && reading.packet.markers.length ? rdaMarkerEvents(reading) : void 0
      }
    }
  });
}
export {
  RdaError,
  brainProductsDevice,
  connectRda,
  createRdaDecoder,
  rdaMarkerEvents,
  rdaMicrovolts
};
