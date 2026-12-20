// src/integrations/shimmer/snapshot.ts
var ShimmerError = class extends Error {
  constructor(code) {
    super(`Shimmer ${code}`);
    this.code = code;
    this.name = "ShimmerError";
  }
  code;
};
var invalid = () => {
  throw new ShimmerError("invalid-output");
};
var text = (v) => typeof v === "string" && v.length > 0 && v.length <= 256;
var integer = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
function snapshot(value, limit, allowRootClass = false) {
  const seen = /* @__PURE__ */ new Set();
  let bytes = 0, nodes = 0;
  const charge = (n) => {
    bytes += n;
    if (bytes > limit) throw new ShimmerError("capacity");
  };
  const copy = (v, depth) => {
    if (++nodes > 16384 || depth > 12) throw new ShimmerError("capacity");
    if (v === null || v === void 0 || typeof v === "boolean" || typeof v === "number") {
      charge(8);
      return v;
    }
    if (typeof v === "string") {
      charge(16 + v.length * 2);
      return v;
    }
    if (typeof v !== "object" || seen.has(v)) return invalid();
    if (v instanceof Uint8Array) {
      if (!(v.buffer instanceof ArrayBuffer)) return invalid();
      charge(32 + v.byteLength);
      return new Uint8Array(v);
    }
    if (Array.isArray(v) && (v.length > 8192 || Object.keys(v).length !== v.length))
      throw new ShimmerError("capacity");
    if (!Array.isArray(v) && !(allowRootClass && depth === 0) && ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
      return invalid();
    if (Object.getOwnPropertySymbols(v).length) return invalid();
    seen.add(v);
    charge(32);
    const keys = Object.keys(v);
    if (keys.length > 8192) throw new ShimmerError("capacity");
    const out = Array.isArray(v) ? [] : /* @__PURE__ */ Object.create(null);
    for (const key2 of keys) {
      if (key2 === "__proto__" || key2 === "constructor" || key2 === "prototype")
        return invalid();
      charge(16 + key2.length * 2);
      const property = Object.getOwnPropertyDescriptor(v, key2);
      if (!property || !("value" in property)) return invalid();
      out[key2] = copy(
        property.value,
        depth + 1
      );
    }
    seen.delete(v);
    return Object.freeze(out);
  };
  return {
    value: copy(value, 0),
    get bytes() {
      return bytes;
    }
  };
}

// src/integrations/shimmer/client.ts
var usedClients = /* @__PURE__ */ new WeakSet();
var inquiryKeys = /* @__PURE__ */ new Set([
  "opcode",
  "adcRaw",
  "samplingRateHz",
  "numChannels",
  "bufferSize",
  "channelIds",
  "schema",
  "bytes"
]);
var frameKeys = /* @__PURE__ */ new Set([
  "deviceId",
  "fields",
  "raw",
  "crcOk",
  "timestampValid"
]);
var entriesExcept = (v, keys) => Object.freeze(
  Object.fromEntries(Object.entries(v).filter(([k]) => !keys.has(k)))
);
var safeError = (e) => e instanceof ShimmerError ? e : new ShimmerError("source-error");
function validateInquiry(i, model) {
  if (!integer(i.opcode, 0, 255) || !integer(i.adcRaw, 1, 65535) || !Number.isFinite(i.samplingRateHz) || i.samplingRateHz <= 0 || i.samplingRateHz > 32768 || !integer(i.numChannels, 0, 128) || !integer(i.bufferSize, 0, 255) || !(i.bytes instanceof Uint8Array) || i.bytes.length > 4096 || !Array.isArray(i.channelIds) || i.channelIds.length !== i.numChannels || i.channelIds.some((id) => !integer(id, 0, 255)) || new Set(i.channelIds).size !== i.numChannels)
    return invalid();
  const s = i.schema;
  if (!s || s.trusted !== true || s.generation !== model || s.generationAssumed === true || s.unknownChannelIds?.length || !Array.isArray(s.fields) || s.fields.length !== i.numChannels || s.fields.some((f) => f.assumed === true || f.offsetTrusted === false))
    throw new ShimmerError("untrusted-schema");
  if (!["u16", "u24"].includes(s.timestampFmt) || !integer(s.frameBytes, 3, 4096) || !integer(s.enabledSensors, 0, 4294967295) || !integer(s.dataPreambleByte, 0, 255))
    return invalid();
  let width = 1 + (s.timestampFmt === "u16" ? 2 : 3);
  s.fields.forEach((f, index) => {
    if (f.id !== i.channelIds[index] || !text(f.name) || !text(f.fmt) || !["le", "be"].includes(f.endian) || !integer(f.sizeBytes, 1, 8))
      return invalid();
    width += f.sizeBytes;
  });
  if (width !== s.frameBytes) return invalid();
}
async function connectShimmer(options) {
  options = { ...options };
  if (!["shimmer3", "shimmer3r"].includes(options.model) || !["serial", "bluetooth"].includes(options.transport) || options.ownership !== "exclusive" || !text(options.expectedDeviceId) || typeof options.createClient !== "function" || typeof options.onBatch !== "function" || options.open !== void 0 && typeof options.open !== "function")
    throw new TypeError("Invalid Shimmer setup");
  const batchSize = options.batchFrames ?? 16, byteLimit = options.maxBatchBytes ?? 1048576;
  if (!integer(batchSize, 1, 256) || !integer(byteLimit, 1024, 16777216))
    throw new RangeError("Invalid Shimmer batch bounds");
  if (options.signal?.aborted) throw new ShimmerError("aborted");
  const sdk = options.createClient();
  if (!sdk || typeof sdk !== "object" || usedClients.has(sdk))
    throw new ShimmerError("sdk-reused");
  if (sdk.onStreamFrame !== null || sdk.onDisconnect !== null)
    throw new ShimmerError("sdk-reused");
  usedClients.add(sdk);
  let closed = false, closing, operation, starting, stopping, active = false, stopNeeded = false, sequence = 0, notified = false, descriptor, descriptorBytes = 0, batchBytes = 0, frames = [], pendingBytes = 0, pending = 0, layout, lastStop = Object.freeze({
    status: "not-started",
    discardedPartialFrames: 0
  });
  const life = new AbortController();
  const check = () => {
    if (closed || options.signal?.aborted)
      throw new ShimmerError(options.signal?.aborted ? "aborted" : "closed");
  };
  const step = async (fn) => {
    check();
    const p = Promise.resolve().then(fn);
    operation = p;
    try {
      const value = await p;
      check();
      return value;
    } finally {
      if (operation === p) operation = void 0;
    }
  };
  const fail = (error) => {
    const e = safeError(error);
    if (!notified) {
      notified = true;
      try {
        options.onError?.(e);
      } catch {
      }
    }
    void close().catch(() => {
    });
  };
  async function refresh() {
    const hw = options.model === "shimmer3" ? sdk.deviceVersion : await step(
      () => sdk.readDeviceVersion ? sdk.readDeviceVersion() : Promise.reject(new ShimmerError("invalid-output"))
    );
    if (!hw || hw.hardwareVersion !== (options.model === "shimmer3" ? 3 : 10))
      throw new ShimmerError("identity-changed");
    const firmware = options.model === "shimmer3" ? sdk.firmwareVersion ?? null : await step(
      () => sdk.readFwVersion ? sdk.readFwVersion() : Promise.reject(new ShimmerError("invalid-output"))
    );
    const native = await step(() => sdk.inquiry()), owned = snapshot(native, 262144);
    const inquiry = owned.value;
    validateInquiry(inquiry, options.model);
    const firmwareCopy = snapshot(firmware, 65536);
    descriptorBytes = owned.bytes + firmwareCopy.bytes + 1024;
    if (descriptorBytes > byteLimit) throw new ShimmerError("capacity");
    descriptor = Object.freeze({
      model: options.model,
      deviceId: options.expectedDeviceId,
      hardwareVersion: hw.hardwareVersion,
      transport: options.transport,
      inquiry,
      inquiryExtensions: entriesExcept(inquiry, inquiryKeys),
      firmware: firmwareCopy.value,
      decoder: "host-supplied-shimmer-sdk"
    });
    layout = void 0;
    batchBytes = descriptorBytes;
  }
  sdk.onDisconnect = () => fail(new ShimmerError("source-error"));
  sdk.onStreamFrame = (native) => {
    if (closed || !active) return;
    try {
      const owned = snapshot(native, byteLimit, true), frame = owned.value;
      if (frame.deviceId !== options.expectedDeviceId)
        throw new ShimmerError("identity-changed");
      if (!Array.isArray(frame.fields) || frame.fields.length > 256 || frame.raw !== null && (!(frame.raw instanceof Uint8Array) || frame.raw.length > 4096) || ![null, true, false].includes(frame.crcOk) || typeof frame.timestampValid !== "boolean")
        return invalid();
      const keys = layout ? void 0 : /* @__PURE__ */ new Set();
      frame.fields.forEach((f, index) => {
        if (!f || !text(f.name) || typeof f.value !== "number" || !(f.unit === null || typeof f.unit === "string" && f.unit.length <= 256) || ![null, "raw", "cal"].includes(f.kind))
          return invalid();
        const before = layout?.[index];
        if (layout) {
          if (!before || before.name !== f.name || before.kind !== f.kind || before.unit !== f.unit)
            throw new ShimmerError("identity-changed");
        } else {
          const key2 = JSON.stringify([f.name, f.kind]);
          if (keys.has(key2)) return invalid();
          keys.add(key2);
        }
      });
      if (layout && layout.length !== frame.fields.length)
        throw new ShimmerError("identity-changed");
      layout ??= frame.fields.map((f) => ({
        name: f.name,
        kind: f.kind,
        unit: f.unit
      }));
      if (!Number.isSafeInteger(sequence + 1))
        throw new ShimmerError("capacity");
      const extensions = entriesExcept(frame, frameKeys);
      const result = Object.freeze({
        deviceId: frame.deviceId,
        fields: frame.fields,
        raw: frame.raw,
        crcOk: frame.crcOk,
        timestampValid: frame.timestampValid,
        sequence: sequence++,
        extensions
      });
      batchBytes += owned.bytes + 128 + Object.keys(extensions).length * 32;
      if (batchBytes > byteLimit || batchBytes + pendingBytes > byteLimit || pending >= 64)
        throw new ShimmerError("capacity");
      frames.push(result);
      if (frames.length === batchSize) {
        const batch = Object.freeze({
          descriptor,
          frames: Object.freeze(frames),
          hardwareLossKnown: false,
          retainedBytes: batchBytes
        });
        frames = [];
        batchBytes = descriptorBytes;
        pending++;
        pendingBytes += batch.retainedBytes;
        Promise.resolve(options.onBatch(batch)).catch(fail).finally(() => {
          pending--;
          pendingBytes -= batch.retainedBytes;
        });
      }
    } catch (error) {
      fail(error);
    }
  };
  function close() {
    if (closing) return closing;
    closed = true;
    active = false;
    life.abort();
    options.signal?.removeEventListener("abort", aborted);
    sdk.onStreamFrame = null;
    sdk.onDisconnect = null;
    const partial = frames.length;
    frames = [];
    closing = (async () => {
      await operation?.catch(() => {
      });
      await starting?.catch(() => {
      });
      await stopping?.catch(() => {
      });
      try {
        if (stopNeeded) {
          stopNeeded = false;
          try {
            await sdk.stopStreaming();
            lastStop = Object.freeze({
              status: "sdk-resolved",
              discardedPartialFrames: partial
            });
          } catch {
            lastStop = Object.freeze({
              status: "failed",
              discardedPartialFrames: partial
            });
          }
        }
      } finally {
        await sdk.disconnect();
      }
    })();
    return closing;
  }
  const aborted = () => fail(new ShimmerError("aborted"));
  options.signal?.addEventListener("abort", aborted, { once: true });
  const connection = Object.freeze({
    sdk,
    get descriptor() {
      return descriptor;
    },
    get closed() {
      return closed;
    },
    get lastStop() {
      return lastStop;
    },
    start() {
      if (starting) return starting;
      check();
      if (active || stopping) return Promise.reject(new ShimmerError("busy"));
      starting = (async () => {
        try {
          await refresh();
          check();
          active = true;
          stopNeeded = true;
          await step(() => sdk.startStreaming());
        } catch (error) {
          fail(error);
          throw safeError(error);
        }
      })().finally(() => {
        starting = void 0;
      });
      return starting;
    },
    stop() {
      if (stopping) return stopping;
      check();
      stopping = (async () => {
        await starting;
        check();
        active = false;
        const partial = frames.length;
        frames = [];
        batchBytes = descriptorBytes;
        if (!stopNeeded) return lastStop;
        stopNeeded = false;
        try {
          await step(() => sdk.stopStreaming());
          lastStop = Object.freeze({
            status: "sdk-resolved",
            discardedPartialFrames: partial
          });
          return lastStop;
        } catch (error) {
          lastStop = Object.freeze({
            status: "failed",
            discardedPartialFrames: partial
          });
          fail(error);
          throw safeError(error);
        }
      })().finally(() => {
        stopping = void 0;
      });
      return stopping;
    },
    close
  });
  try {
    await step(
      () => options.open ? options.open(sdk, life.signal) : sdk.connect()
    );
    await refresh();
    check();
    return connection;
  } catch (error) {
    await close().catch(() => {
    });
    throw safeError(error);
  }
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

// src/integrations/shimmer/device.ts
var metrics = /* @__PURE__ */ new Set([
  "eeg",
  "eog",
  "emg",
  "ecg",
  "ppg",
  "eda",
  "temperature",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "pressure",
  "events"
]);
var key = (name, kind) => JSON.stringify([name, kind]);
function createShimmerProjection(mapping) {
  const entries = Object.entries(mapping).map(([metric, fields]) => {
    if (!metrics.has(metric) || !Array.isArray(fields) || !fields.length || fields.length > 256 || fields.some(
      (f) => !f || !text(f.name) || ![null, "raw", "cal"].includes(f.kind)
    ))
      throw new TypeError("Invalid Shimmer field mapping");
    const ids = fields.map((f) => key(f.name, f.kind));
    if (new Set(ids).size !== ids.length)
      throw new TypeError("Duplicate Shimmer field mapping");
    return [metric, ids];
  });
  if (!entries.length)
    throw new TypeError("At least one Shimmer metric is required");
  let layout, indices;
  return (batch) => {
    const first = batch.frames[0]?.fields;
    if (!first) throw new ShimmerError("invalid-output");
    if (!layout || first.length !== layout.length || first.some(
      (f, i) => f.name !== layout[i].name || f.kind !== layout[i].kind || f.unit !== layout[i].unit
    )) {
      const index = new Map(first.map((f, i) => [key(f.name, f.kind), i]));
      const compiled = entries.map(
        ([metric, ids]) => [
          metric,
          ids.map((id) => {
            const n = index.get(id);
            if (n === void 0) throw new ShimmerError("invalid-output");
            return n;
          })
        ]
      );
      layout = first.map((f) => ({ name: f.name, kind: f.kind, unit: f.unit }));
      indices = compiled;
    }
    for (const frame of batch.frames) {
      if (frame.fields.length !== layout.length || frame.fields.some(
        (f, i) => f.name !== layout[i].name || f.kind !== layout[i].kind || f.unit !== layout[i].unit
      ))
        throw new ShimmerError("identity-changed");
    }
    return Object.freeze(
      Object.fromEntries(
        indices.map(([metric, selected]) => [
          metric,
          Object.freeze({
            descriptor: batch.descriptor,
            frames: Object.freeze(
              batch.frames.map(
                (frame) => Object.freeze(selected.map((i) => frame.fields[i]))
              )
            )
          })
        ])
      )
    );
  };
}
function shimmerDevice(options, mapping) {
  options = { ...options };
  const project = createShimmerProjection(mapping);
  const projections = /* @__PURE__ */ new WeakMap();
  const routes = Object.fromEntries(
    Object.keys(mapping).map((metric) => [
      metric,
      {
        select(batch) {
          let selected = projections.get(batch);
          if (!selected) {
            selected = project(batch);
            projections.set(batch, selected);
          }
          return selected[metric];
        },
        start: (c) => c.start(),
        stop: (c) => c.stop()
      }
    ])
  );
  return callbackDevice({
    id: options.model,
    transport: options.transport,
    bufferWhileIdle: false,
    maxBufferedReadings: options.maxBufferedReadings,
    maxBufferedBytes: options.maxBufferedBytes,
    retainedBytes: (batch) => batch.retainedBytes,
    connect: (_input, callbacks, signal) => connectShimmer({
      ...options,
      signal,
      onBatch: callbacks.push,
      onError: callbacks.fail
    }),
    routes
  });
}
export {
  ShimmerError,
  connectShimmer,
  createShimmerProjection,
  shimmerDevice
};
