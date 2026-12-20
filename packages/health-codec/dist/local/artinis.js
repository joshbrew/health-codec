// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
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

// src/integrations/nirs/lsl.ts
var quantities = /* @__PURE__ */ new Set([
  "intensity",
  "opticalDensity",
  "oxyHemoglobin",
  "deoxyHemoglobin",
  "totalHemoglobin",
  "saturation",
  "auxiliary",
  "unknown"
]);
function text(v, max = 1024, empty = false) {
  if (typeof v !== "string" || !empty && !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new TypeError("Invalid NIRS metadata");
  return v;
}
function integer(v, min, max) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new RangeError("Invalid NIRS bounds");
  return v;
}
function finite(v) {
  if (typeof v !== "number" || !Number.isFinite(v))
    throw new TypeError("Invalid NIRS numeric metadata");
  return v;
}
function freeze(v) {
  if (v && typeof v === "object") {
    for (const child of Object.values(v))
      if (child && typeof child === "object") freeze(child);
    Object.freeze(v);
  }
  return v;
}
function validateNirsConfig(input) {
  text(input.uid);
  if (input.vendor !== void 0) text(input.vendor, 256);
  if (!Array.isArray(input.channels) || !input.channels.length || input.channels.length > 4096)
    throw new RangeError("Invalid NIRS channel count");
  const keys = /* @__PURE__ */ new Set();
  for (const ch of input.channels) {
    text(ch.key, 256);
    text(ch.unit, 128, true);
    if (keys.has(ch.key) || !quantities.has(ch.quantity))
      throw new TypeError("Invalid NIRS channel declaration");
    keys.add(ch.key);
    for (const id of [ch.sourceId, ch.detectorId])
      if (id !== void 0) text(id, 256);
    if (ch.wavelengthNm !== void 0 && finite(ch.wavelengthNm) <= 0)
      throw new RangeError("Invalid NIRS wavelength");
    if (ch.qualityKeys !== void 0) {
      if (!Array.isArray(ch.qualityKeys) || ch.qualityKeys.length > 64 || new Set(ch.qualityKeys).size !== ch.qualityKeys.length)
        throw new TypeError("Invalid NIRS quality declaration");
      for (const key of ch.qualityKeys) text(key, 256);
    }
  }
  if (input.probe) {
    text(input.probe.lengthUnit, 128);
    if (input.probe.coordinateSystem !== void 0)
      text(input.probe.coordinateSystem, 256);
    const collect = (rows) => {
      if (!Array.isArray(rows) || rows.length > 4096)
        throw new RangeError("Invalid NIRS geometry count");
      const ids = /* @__PURE__ */ new Set();
      for (const row of rows) {
        text(row.id, 256);
        if (ids.has(row.id) || !Array.isArray(row.position) || ![2, 3].includes(row.position.length))
          throw new TypeError("Invalid NIRS optode geometry");
        ids.add(row.id);
        row.position.forEach(finite);
        if (row.label !== void 0) text(row.label, 256);
      }
      return ids;
    };
    const sources = collect(input.probe.sources), detectors = collect(input.probe.detectors);
    if (input.probe.landmarks) collect(input.probe.landmarks);
    for (const ch of input.channels)
      if (ch.sourceId !== void 0 && !sources.has(ch.sourceId) || ch.detectorId !== void 0 && !detectors.has(ch.detectorId))
        throw new TypeError("NIRS optode is absent from declared probe");
  }
  let snapshot;
  try {
    const serialized = JSON.stringify(input);
    if (serialized.length > 524288) throw new RangeError();
    snapshot = structuredClone(input);
  } catch {
    throw new TypeError("Invalid or over-budget NIRS configuration");
  }
  return freeze(snapshot);
}
var constructors = {
  float32: Float32Array,
  double64: Float64Array,
  int8: Int8Array,
  int16: Int16Array,
  int32: Int32Array,
  int64: BigInt64Array
};
function validateLslMetadata(d) {
  text(d.id);
  text(d.clockId);
  text(d.name, 4096);
  text(d.metadata.sourceId, 4096, true);
  text(d.metadata.type, 4096, true);
  integer(d.metadata.libraryVersion, 0, 1e6);
  if (d.metadata.xml !== void 0 && (typeof d.metadata.xml !== "string" || d.metadata.xml.length > 1048576 || d.metadata.xml.includes("\0")))
    throw new TypeError("Invalid NIRS native XML metadata");
}
function nirsDevice(input, options) {
  options = { ...options };
  if (options.validateDescriptor !== void 0 && typeof options.validateDescriptor !== "function")
    throw new TypeError("Invalid NIRS descriptor validator");
  const config = validateNirsConfig(input), maxSamples = integer(options.maxSamples ?? 4096, 1, 65536), maxPoints = integer(options.maxPoints ?? 262144, 1, 16777216), maxBytes = integer(options.maxRetainedBytes ?? 8388608, 1024, 67108864), states = /* @__PURE__ */ new WeakMap();
  const select = (batch, connection) => {
    const state = states.get(connection);
    if (!state) throw new TypeError("NIRS source has not been validated");
    const d = state.descriptor;
    for (const key of [
      "targetUserId",
      "connectionId",
      "deviceId",
      "transport"
    ])
      if (batch.source[key] !== state.source[key])
        throw new TypeError("NIRS participant/source changed");
    if (batch.streamId !== d.id || batch.clockId !== d.clockId || batch.sampleRateHz !== d.sampleRateHz || !Array.isArray(batch.channels) || batch.channels.length !== d.channels.length || !(batch.timestamps instanceof Float64Array))
      throw new TypeError("NIRS native descriptor changed");
    const n = integer(batch.timestamps.length, 1, maxSamples);
    integer(n * batch.channels.length, 1, maxPoints);
    integer(batch.sequence, 0, Number.MAX_SAFE_INTEGER);
    if (state.lastSequence !== void 0 && batch.sequence <= state.lastSequence)
      throw new TypeError("NIRS source sequence regressed");
    let bytes = 0;
    const buffers = /* @__PURE__ */ new Set([batch.timestamps.buffer]);
    for (const timestamp of batch.timestamps) finite(timestamp);
    const numeric = (v) => v instanceof Float32Array || v instanceof Float64Array || v instanceof Int8Array || v instanceof Int16Array || v instanceof Int32Array || v instanceof BigInt64Array;
    for (let i = 0; i < batch.channels.length; i++) {
      const c = batch.channels[i], expected = d.channels[i];
      if (c.key !== expected.key || c.unit !== expected.unit || c.label !== void 0 && c.label !== expected.label || c.values.length !== n)
        throw new TypeError("NIRS native channel changed");
      if (d.metadata.format === "string") {
        if (!Array.isArray(c.values))
          throw new TypeError("NIRS native format changed");
        for (const s of c.values) {
          if (typeof s !== "string" || s.length > 65536)
            throw new TypeError("Invalid NIRS native marker");
          bytes += s.length * 2;
          if (bytes > maxBytes)
            throw new RangeError("NIRS retained bytes exceeded");
        }
      } else {
        const Type = constructors[d.metadata.format];
        if (!(c.values instanceof Type))
          throw new TypeError("NIRS native format changed");
        buffers.add(c.values.buffer);
      }
    }
    for (const buffer of buffers) {
      bytes += buffer.byteLength;
      if (bytes > maxBytes)
        throw new RangeError("NIRS retained bytes exceeded");
    }
    const channels = config.channels.map((ch, i) => {
      const native = batch.channels[state.indexes[i]];
      if (ch.quantity !== "auxiliary" && ch.quantity !== "unknown" && !numeric(native.values))
        throw new TypeError("NIRS optical values are not numeric");
      return { ...native, nirs: ch };
    });
    state.lastSequence = batch.sequence;
    return {
      ...batch,
      channels,
      nirs: { config, descriptor: d }
    };
  };
  const routes = {
    nirs: { read: (connection) => connection.read(), select }
  };
  return pullDevice({
    id: "nirs-lsl",
    transport: "lsl",
    connect: options.connect,
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    validate: async (connection) => {
      const ready = await connection.ready;
      if (!Array.isArray(ready.descriptors) || ready.descriptors.length !== 1)
        throw new TypeError("Select exactly one NIRS LSL source");
      const d = ready.descriptors[0];
      if (d.kind !== "lsl" || d.metadata.uid !== config.uid || typeof d.metadata.format !== "string" || ![
        "float32",
        "double64",
        "int8",
        "int16",
        "int32",
        "int64",
        "string"
      ].includes(d.metadata.format) || !Array.isArray(d.channels) || !d.channels.length || d.channels.length > 4096 || finite(d.sampleRateHz) < 0)
        throw new TypeError("NIRS LSL descriptor does not match");
      validateLslMetadata(d);
      const source = createSource(connection.source ?? ready.source);
      const keys = /* @__PURE__ */ new Map();
      for (let i = 0; i < d.channels.length; i++) {
        const ch = d.channels[i];
        text(ch.key, 256);
        text(ch.unit, 128, true);
        if (keys.has(ch.key))
          throw new TypeError("Duplicate NIRS native channels");
        keys.set(ch.key, i);
      }
      const indexes = config.channels.map((ch) => {
        const index = keys.get(ch.key);
        if (index === void 0 || d.channels[index].unit !== ch.unit)
          throw new TypeError("NIRS channel/unit declaration does not match");
        for (const quality of ch.qualityKeys ?? [])
          if (!keys.has(quality))
            throw new TypeError("NIRS quality channel is missing");
        return index;
      });
      let descriptor;
      try {
        if (JSON.stringify(d).length > 1048576) throw new RangeError();
        descriptor = structuredClone(d);
      } catch {
        throw new TypeError("Invalid NIRS descriptor metadata");
      }
      const snapshot = freeze(descriptor);
      await options.validateDescriptor?.(snapshot);
      states.set(connection, {
        descriptor: snapshot,
        source,
        indexes: Object.freeze(indexes)
      });
    },
    routes
  });
}

// src/integrations/nirs/observed.ts
function text2(v, max, empty = false) {
  if (typeof v !== "string" || !empty && !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new TypeError("Invalid NIRS publisher text");
}
function publisher(input, uid, spec) {
  if (!input || !spec.software.includes(input.software))
    throw new TypeError("Invalid NIRS software");
  text2(input.version, 128);
  const d = input.descriptor;
  if (!d || d.kind !== "lsl" || d.metadata?.uid !== uid || !Array.isArray(d.channels) || !d.channels.length || d.channels.length > 4096)
    throw new TypeError("Invalid NIRS descriptor");
  text2(d.id, 1024);
  text2(d.name, 4096);
  text2(d.clockId, 1024);
  text2(d.metadata.sourceId, 4096, true);
  text2(d.metadata.type, 4096, true);
  if (!Number.isFinite(d.sampleRateHz) || d.sampleRateHz < 0 || !Number.isSafeInteger(d.metadata.libraryVersion) || d.metadata.libraryVersion < 0 || d.metadata.libraryVersion > 1e6 || ![
    "float32",
    "double64",
    "int8",
    "int16",
    "int32",
    "int64",
    "string"
  ].includes(d.metadata.format))
    throw new TypeError("Invalid NIRS descriptor format/rate");
  const xml = d.metadata.xml;
  if (xml !== void 0 && (typeof xml !== "string" || xml.length > 131072 || xml.includes("\0")))
    throw new TypeError("Invalid NIRS XML");
  let budget = d.id.length + d.name.length + d.clockId.length + d.metadata.sourceId.length + d.metadata.type.length + uid.length + (xml?.length ?? 0);
  const seen = /* @__PURE__ */ new Set(), channels = [];
  for (const c of d.channels) {
    text2(c.key, 256);
    text2(c.unit, 128, true);
    if (c.label !== void 0) text2(c.label, 4096, true);
    if (seen.has(c.key)) throw new TypeError("Duplicate NIRS channel");
    seen.add(c.key);
    budget += c.key.length + c.unit.length + (c.label?.length ?? 0);
    if (budget > 131072)
      throw new RangeError("NIRS descriptor text budget exceeded");
    channels.push(
      Object.freeze({
        key: c.key,
        unit: c.unit,
        ...c.label === void 0 ? {} : { label: c.label }
      })
    );
  }
  if (budget > 131072)
    throw new RangeError("NIRS descriptor text budget exceeded");
  return Object.freeze({
    software: input.software,
    version: input.version,
    descriptor: Object.freeze({
      id: d.id,
      kind: "lsl",
      name: d.name,
      sampleRateHz: d.sampleRateHz,
      clockId: d.clockId,
      channels: Object.freeze(channels),
      metadata: Object.freeze({
        uid,
        sourceId: d.metadata.sourceId,
        type: d.metadata.type,
        format: d.metadata.format,
        libraryVersion: d.metadata.libraryVersion,
        ...xml === void 0 ? {} : { xml }
      })
    })
  });
}
function observedNirsConfig(input, spec) {
  const observed = input.publisher === void 0 ? void 0 : publisher(input.publisher, input.uid, spec);
  const { publisher: _ignored, ...base } = input;
  const config = validateNirsConfig({ ...base, vendor: spec.vendor });
  if (observed) {
    const keys = new Map(observed.descriptor.channels.map((c) => [c.key, c]));
    for (const ch of config.channels)
      if (keys.get(ch.key)?.unit !== ch.unit)
        throw new TypeError("NIRS channel/unit not in observed publisher");
  }
  return validateNirsConfig({
    ...config,
    ...observed === void 0 ? {} : { publisher: observed }
  });
}
function checkPublisher(expected, actual) {
  if (expected.id !== actual.id || expected.name !== actual.name || expected.clockId !== actual.clockId || expected.sampleRateHz !== actual.sampleRateHz || expected.channels.length !== actual.channels.length || ["uid", "sourceId", "type", "format", "libraryVersion", "xml"].some(
    (k) => expected.metadata[k] !== actual.metadata[k]
  ) || expected.channels.some((c, i) => {
    const a = actual.channels[i];
    return !a || c.key !== a.key || c.unit !== a.unit || c.label !== a.label;
  }))
    throw new TypeError("NIRS publisher differs from observed snapshot");
}
function observedNirsDevice(config, options, spec) {
  const snapshot = observedNirsConfig(config, spec), custom = options.validateDescriptor;
  if (custom !== void 0 && typeof custom !== "function")
    throw new TypeError("Invalid NIRS descriptor validator");
  return nirsDevice(snapshot, {
    ...options,
    validateDescriptor: async (d) => {
      if (snapshot.publisher) checkPublisher(snapshot.publisher.descriptor, d);
      await custom?.(d);
    }
  });
}

// src/integrations/artinis/device.ts
var specification = {
  vendor: "Artinis",
  software: ["OxySoft", "Brite Connect"]
};
function artinisConfig(input) {
  return observedNirsConfig(input, specification);
}
function artinisDevice(config, options) {
  return observedNirsDevice(config, options, specification);
}

// src/bridges/browser.ts
function createBrowserGatewaySession(options) {
  if (typeof options.streamId !== "string" || !options.streamId.length || options.streamId.length > 1024) throw new Error("Configured gateway streamId required");
  const worker = new Worker(options.workerUrl ?? new URL("../workers/gateway-browser.js", import.meta.url), { type: "module", name: "health-codec-native-gateway" });
  let nextId = 0, closed = false, pending;
  const close = (error = new Error("Browser gateway session closed")) => {
    if (closed) return;
    closed = true;
    if (pending) {
      clearTimeout(pending.timer);
      pending.reject(error);
      pending = void 0;
    }
    worker.terminate();
  };
  worker.onmessage = (event) => {
    const message = event.data, p = pending;
    if (!p || p.id !== message.id) return;
    pending = void 0;
    clearTimeout(p.timer);
    if (message.error) {
      const { message: text3, code } = message.error;
      p.reject(Object.assign(new Error(text3), typeof code === "string" ? { code } : {}));
      close();
    } else p.resolve(message.result);
  };
  worker.onerror = () => close(new Error("Browser gateway worker failed"));
  worker.onmessageerror = () => close(new Error("Browser gateway worker message failed"));
  const request = (op, payload = {}) => {
    if (closed) return Promise.reject(new Error("Browser gateway session closed"));
    if (pending) return Promise.reject(new Error("Browser gateway request already pending"));
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => close(new Error("Browser gateway worker deadline exceeded")), options.timeoutMs ?? 1e4);
      pending = { id, resolve, reject, timer };
      try {
        worker.postMessage({ id, op, ...payload });
      } catch (error) {
        pending = void 0;
        clearTimeout(timer);
        reject(error);
      }
    });
  };
  const ready = request("init", { options: { url: options.url, token: options.token, timeoutMs: options.timeoutMs }, streamId: options.streamId, processing: options.processing });
  void ready.catch(() => {
  });
  return {
    ready,
    get closed() {
      return closed;
    },
    async read(preset) {
      await ready;
      return request("read", preset === void 0 ? {} : { preset });
    },
    /** Pull once and return both views of the same batch. Shares the cursor and filter state with read(). */
    async readWithRaw(preset) {
      await ready;
      return request("readWithRaw", preset === void 0 ? {} : { preset });
    },
    async clockCorrection() {
      await ready;
      return request("clockCorrection");
    },
    async clock() {
      await ready;
      return request("clock");
    },
    async hasConsumers() {
      await ready;
      return request("hasConsumers");
    },
    async push(batch) {
      await ready;
      return request("push", { batch });
    },
    async insertMarker(value, preset) {
      await ready;
      return request("insertMarker", { value, ...preset === void 0 ? {} : { preset } });
    },
    close() {
      close();
    }
  };
}

// src/integrations/nirs/pinned-gateway.ts
function dataObject(value, keys) {
  if (!value || typeof value !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
    throw new TypeError("Invalid NIRS gateway options");
  const own = Reflect.ownKeys(value), out = /* @__PURE__ */ Object.create(null);
  if (own.length > keys.length)
    throw new TypeError("Invalid NIRS gateway options");
  for (const key of own) {
    const d = Object.getOwnPropertyDescriptor(value, key);
    if (typeof key !== "string" || !keys.includes(key) || !("value" in d))
      throw new TypeError("Invalid NIRS gateway options");
    out[key] = d.value;
  }
  return out;
}
function pinnedNirsGatewayOptions(input) {
  const raw = dataObject(input, [
    "gateway",
    "emptyPollMs",
    "maxEmptyPollMs",
    "maxSamples",
    "maxPoints",
    "maxRetainedBytes",
    "validateDescriptor"
  ]);
  const { gateway: _rawGateway, ...limits } = raw;
  const gateway = dataObject(_rawGateway, [
    "url",
    "token",
    "streamId",
    "timeoutMs",
    "workerUrl"
  ]);
  if (!gateway || typeof gateway.token !== "string" || !gateway.token.length || gateway.token.length > 8192 || gateway.token.includes("\0") || typeof gateway.streamId !== "string" || !gateway.streamId.length || gateway.streamId.length > 1024 || /[\x00-\x1f\x7f]/.test(gateway.streamId))
    throw new TypeError("Invalid NIRS gateway");
  if (typeof gateway.url !== "string" || !gateway.url.length || gateway.url.length > 8192 || /[\x00-\x1f\x7f]/.test(gateway.url))
    throw new TypeError("Invalid NIRS gateway URL");
  const url = new URL(gateway.url);
  if (!["ws:", "wss:"].includes(url.protocol) || url.username || url.password || url.hash)
    throw new TypeError("Invalid NIRS gateway URL");
  if (gateway.timeoutMs !== void 0 && (!Number.isSafeInteger(gateway.timeoutMs) || gateway.timeoutMs < 1 || gateway.timeoutMs > 12e4))
    throw new TypeError("Invalid NIRS gateway deadline");
  let workerUrl;
  if (gateway.workerUrl !== void 0) {
    if (!(gateway.workerUrl instanceof URL))
      throw new TypeError("Invalid NIRS gateway worker URL");
    const href = URL.prototype.toString.call(gateway.workerUrl);
    if (href.length > 8192)
      throw new TypeError("Invalid NIRS gateway worker URL");
    workerUrl = new URL(href);
  }
  const fixed = {
    url: url.href,
    token: gateway.token,
    streamId: gateway.streamId,
    timeoutMs: gateway.timeoutMs,
    ...workerUrl === void 0 ? {} : { workerUrl }
  };
  return {
    ...limits,
    connect: (setup) => {
      if (!setup || typeof setup !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(setup)) || Reflect.ownKeys(setup).length)
        throw new TypeError("NIRS gateway setup is host-pinned");
      return createBrowserGatewaySession(fixed);
    }
  };
}

// src/integrations/artinis/gateway.ts
function artinisGatewayDevice(config, input) {
  return artinisDevice(config, pinnedNirsGatewayOptions(input));
}
export {
  artinisConfig,
  artinisDevice,
  artinisGatewayDevice
};
