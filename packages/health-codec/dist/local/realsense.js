// src/integrations/realsense/types.ts
var RealSenseError = class extends Error {
  constructor(code, nativeStatus, nativeNotification) {
    super("RealSense " + code);
    this.code = code;
    this.nativeStatus = nativeStatus;
    this.nativeNotification = nativeNotification;
    this.name = "RealSenseError";
  }
  code;
  nativeStatus;
  nativeNotification;
};

// src/integrations/realsense/codec.ts
var realSensePixelBytes = Object.freeze({
  z16: 2,
  y8: 1,
  y16: 2,
  rgb8: 3,
  bgr8: 3,
  rgba8: 4,
  bgra8: 4
});
function realSenseObject(v, keys) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new RealSenseError("format");
  const o = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new RealSenseError("format");
    o[k] = d.value;
  }
  if (keys && (Object.keys(o).length !== keys.length || keys.some((k) => !Object.hasOwn(o, k))))
    throw new RealSenseError("format");
  return o;
}
function realSenseArray(v, max) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new RealSenseError("format");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d))
      throw new RealSenseError("format");
    return d.value;
  });
}
function realSenseInteger(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new RealSenseError("format");
  return v;
}
function realSenseText(v, max = 4096) {
  if (typeof v !== "string" || v.length > max)
    throw new RealSenseError("format");
  return v;
}
function realSenseSource(v) {
  const o = realSenseObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  if (Object.values(o).some((v2) => !realSenseText(v2, 2048).trim()) || o.transport !== "native")
    throw new RealSenseError("input");
  return Object.freeze({ ...o });
}
function realSenseSelection(v) {
  const o = realSenseObject(v);
  const video = ["depth", "color", "infrared"].includes(o.stream);
  realSenseObject(
    v,
    video ? ["sensorIndex", "index", "fps", "stream", "format", "width", "height"] : ["sensorIndex", "index", "fps", "stream", "format"]
  );
  realSenseInteger(o.sensorIndex, 0, 15);
  realSenseInteger(o.index, 0, 31);
  realSenseInteger(o.fps, 1, 4e3);
  if (video) {
    realSenseInteger(o.width, 1, 8192);
    realSenseInteger(o.height, 1, 8192);
    if (!Object.hasOwn(realSensePixelBytes, o.format) || o.stream === "depth" && o.format !== "z16")
      throw new RealSenseError("unsupported");
  } else if (!["accel", "gyro"].includes(o.stream) || o.format !== "motion_xyz32f")
    throw new RealSenseError("unsupported");
  return Object.freeze({ ...o });
}
function realSenseSelections(v) {
  const a = realSenseArray(v, 8).map(realSenseSelection);
  if (!a.length || new Set(a.map((s) => JSON.stringify(s, Object.keys(s).sort()))).size !== a.length || new Set(a.map((s) => [s.sensorIndex, s.stream, s.index].join(":"))).size !== a.length)
    throw new RealSenseError("input");
  return Object.freeze(a);
}
function enumeration(v) {
  const o = realSenseObject(v, ["id", "name"]);
  return {
    id: realSenseInteger(o.id, 0, 65535),
    name: realSenseText(o.name, 256)
  };
}
function numeric(v) {
  if (typeof v !== "number") throw new RealSenseError("format");
  return v;
}
function vector(v, n) {
  const a = realSenseArray(v, n).map(numeric);
  if (a.length !== n) throw new RealSenseError("format");
  return a;
}
function wide(v) {
  if (typeof v === "bigint" && v >= -(1n << 63n) && v < 1n << 64n) return v;
  return realSenseInteger(v, Number.MIN_SAFE_INTEGER);
}
function validateRealSenseBatch(value, owner, profiles, maxBytes = 8388608) {
  realSenseInteger(maxBytes, 1, 67108864);
  const o = realSenseObject(value, ["source", "records"]), source = realSenseSource(o.source), pinned = realSenseSource(owner);
  if (Object.keys(source).some(
    (k) => source[k] !== pinned[k]
  ))
    throw new RealSenseError("ownership");
  const records = realSenseArray(o.records, 32);
  if (!records.length) throw new RealSenseError("format");
  let last = -1, total = 0;
  const result = records.map((v) => {
    const r = realSenseObject(v);
    const seq = realSenseInteger(r.sequence);
    if (seq <= last) throw new RealSenseError("format");
    last = seq;
    if (r.kind === "notification") {
      realSenseObject(v, [
        "kind",
        "sequence",
        "sensorIndex",
        "timestamp",
        "category",
        "severity",
        "description",
        "serializedData"
      ]);
      realSenseInteger(r.sensorIndex, 0, 15);
      if (!profiles.some((p2) => p2.sensorIndex === r.sensorIndex))
        throw new RealSenseError("ownership");
      total += realSenseText(r.description, 8192).length * 2 + realSenseText(r.serializedData, 65536).length * 2 + 1024;
      return {
        ...r,
        timestamp: numeric(r.timestamp),
        category: enumeration(r.category),
        severity: enumeration(r.severity)
      };
    }
    const p = profiles[realSenseInteger(r.profileIndex, 0, profiles.length - 1)];
    const common = [
      "kind",
      "sequence",
      "profileIndex",
      "frameNumber",
      "timestamp",
      "timestampDomain",
      "metadata",
      "bytes",
      "stream",
      "format"
    ];
    realSenseObject(
      v,
      r.kind === "video" ? [...common, "width", "height", "stride", "bitsPerPixel", "depthUnits"] : [...common, "xyz", "unit"]
    );
    if (r.stream !== p.stream || r.format !== p.format)
      throw new RealSenseError("ownership");
    if (!(r.bytes instanceof Uint8Array) || Object.getPrototypeOf(r.bytes) !== Uint8Array.prototype || ["buffer", "byteLength", "byteOffset", "length"].some(
      (k) => Object.getOwnPropertyDescriptor(r.bytes, k)
    ) || !(r.bytes.buffer instanceof ArrayBuffer) || Object.getOwnPropertyDescriptor(r.bytes.buffer, "byteLength"))
      throw new RealSenseError("format");
    total += r.bytes.buffer.byteLength + 1024;
    const metadata = realSenseArray(r.metadata, 64).map((m) => {
      const x = realSenseObject(m, ["id", "name", "supported", "value"]);
      realSenseInteger(x.id, 0, 255);
      realSenseText(x.name, 256);
      if (typeof x.supported !== "boolean" || (x.supported ? x.value === null : x.value !== null))
        throw new RealSenseError("format");
      return {
        id: realSenseInteger(x.id, 0, 255),
        name: realSenseText(x.name, 256),
        supported: x.supported,
        value: x.value === null ? null : wide(x.value)
      };
    });
    total += metadata.length * 1024;
    if (new Set(metadata.map((m) => m.id)).size !== metadata.length)
      throw new RealSenseError("format");
    const base = {
      ...r,
      frameNumber: wide(r.frameNumber),
      timestamp: numeric(r.timestamp),
      timestampDomain: enumeration(r.timestampDomain),
      metadata
    };
    if (base.frameNumber < 0) throw new RealSenseError("format");
    if (r.kind === "video" && "width" in p) {
      const bpp = realSensePixelBytes[p.format];
      if (r.width !== p.width || r.height !== p.height || r.bitsPerPixel !== bpp * 8 || realSenseInteger(r.stride, p.width * bpp, 1048576) * p.height !== r.bytes.byteLength)
        throw new RealSenseError("format");
      if (p.stream === "depth" ? typeof r.depthUnits !== "number" || !Number.isFinite(r.depthUnits) || r.depthUnits <= 0 : r.depthUnits !== null)
        throw new RealSenseError("format");
      return base;
    }
    if (r.kind !== "motion" || !["accel", "gyro"].includes(p.stream) || r.unit !== (p.stream === "accel" ? "m/s^2" : "rad/s") || r.bytes.byteLength !== 12)
      throw new RealSenseError("format");
    return { ...base, xyz: vector(r.xyz, 3) };
  });
  if (total > maxBytes) throw new RealSenseError("capacity");
  return { source, records: result };
}
function validateRealSenseDescriptor(value, serial, selected) {
  const o = realSenseObject(value, [
    "acquisition",
    "serial",
    "sdkVersion",
    "hostByteOrder",
    "deviceInfo",
    "profiles",
    "extrinsics"
  ]);
  if (o.serial !== serial) throw new RealSenseError("ownership");
  if (!["live", "recording", "playback", "injected"].includes(
    o.acquisition
  ))
    throw new RealSenseError("format");
  if (o.sdkVersion !== "2.59.1.11053")
    throw new RealSenseError("backend-version");
  const info = realSenseObject(o.deviceInfo);
  if (Object.keys(info).length > 64) throw new RealSenseError("capacity");
  for (const [k, v] of Object.entries(info)) {
    realSenseText(k, 256);
    realSenseText(v);
  }
  const profiles = realSenseArray(o.profiles, 8).map((v, i) => {
    const p = realSenseObject(v, [
      "selection",
      "uniqueId",
      "nativeStream",
      "nativeFormat",
      "videoIntrinsics",
      "motionIntrinsics"
    ]);
    const s = realSenseSelection(p.selection);
    if (JSON.stringify(s, Object.keys(s).sort()) !== JSON.stringify(selected[i], Object.keys(selected[i] ?? {}).sort()))
      throw new RealSenseError("ownership");
    let video = null, motion = null;
    if (p.videoIntrinsics !== null) {
      const x = realSenseObject(p.videoIntrinsics, [
        "width",
        "height",
        "ppx",
        "ppy",
        "fx",
        "fy",
        "model",
        "coeffs"
      ]);
      if (!("width" in s) || x.width !== s.width || x.height !== s.height)
        throw new RealSenseError("format");
      for (const k of ["ppx", "ppy", "fx", "fy"]) numeric(x[k]);
      video = {
        ...x,
        model: enumeration(x.model),
        coeffs: vector(x.coeffs, 5)
      };
    }
    if (p.motionIntrinsics !== null) {
      const x = realSenseObject(p.motionIntrinsics, [
        "data",
        "noiseVariances",
        "biasVariances"
      ]);
      if (!["accel", "gyro"].includes(s.stream))
        throw new RealSenseError("format");
      const rows = realSenseArray(x.data, 3).map((row) => vector(row, 4));
      if (rows.length !== 3) throw new RealSenseError("format");
      motion = {
        data: rows,
        noiseVariances: vector(x.noiseVariances, 3),
        biasVariances: vector(x.biasVariances, 3)
      };
    }
    return {
      selection: s,
      uniqueId: realSenseInteger(p.uniqueId),
      nativeStream: enumeration(p.nativeStream),
      nativeFormat: enumeration(p.nativeFormat),
      videoIntrinsics: video,
      motionIntrinsics: motion
    };
  });
  if (profiles.length !== selected.length || new Set(profiles.map((p) => p.uniqueId)).size !== profiles.length)
    throw new RealSenseError("format");
  const extrinsics = realSenseArray(o.extrinsics, 64).map((v) => {
    const x = realSenseObject(v, ["from", "to", "value"]);
    realSenseInteger(x.from, 0, profiles.length - 1);
    realSenseInteger(x.to, 0, profiles.length - 1);
    let data = null;
    if (x.value !== null) {
      const e = realSenseObject(x.value, ["rotation", "translation"]);
      data = {
        rotation: vector(e.rotation, 9),
        translation: vector(e.translation, 3)
      };
    }
    return { from: x.from, to: x.to, value: data };
  });
  if (extrinsics.length !== profiles.length ** 2 || new Set(extrinsics.map((x) => x.from + ":" + x.to)).size !== extrinsics.length)
    throw new RealSenseError("format");
  if (!["little", "big"].includes(o.hostByteOrder))
    throw new RealSenseError("format");
  return {
    acquisition: o.acquisition,
    serial,
    sdkVersion: "2.59.1.11053",
    hostByteOrder: o.hostByteOrder,
    deviceInfo: { ...info },
    profiles,
    extrinsics
  };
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

// src/integrations/realsense/device.ts
function realSenseSourceDevice(options) {
  const source = realSenseSource(options.source), serial = options.serial, streams = realSenseSelections(options.streams), connect = options.connect, last = /* @__PURE__ */ new WeakMap();
  if (typeof serial !== "string" || !serial.length || serial.length > 256 || typeof connect !== "function")
    throw new RealSenseError("input");
  const read = async (c) => {
    const value = await c.read();
    if (value === null) return null;
    const batch = validateRealSenseBatch(value, source, streams, 67108864);
    if (batch.records[0].sequence <= last.get(c))
      throw new RealSenseError("format");
    last.set(c, batch.records.at(-1).sequence);
    return batch;
  };
  const routes = {
    profile: {
      read: async (c) => ({
        profile: validateRealSenseDescriptor(c.metadata(), serial, streams)
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  };
  for (const [metric, stream] of [
    ["imaging", "depth"],
    ["video", "video"],
    ["accelerometer", "accel"],
    ["gyroscope", "gyro"],
    ["events", "notification"]
  ]) {
    if (metric !== "events" && !streams.some(
      (s) => stream === "video" ? ["color", "infrared"].includes(s.stream) : s.stream === stream
    ))
      continue;
    routes[metric] = {
      read,
      select: (r) => {
        if (!("records" in r)) return;
        const records = r.records.filter(
          (r2) => stream === "notification" ? r2.kind === "notification" : r2.kind !== "notification" && (stream === "video" ? ["color", "infrared"].includes(r2.stream) : r2.stream === stream)
        );
        return records.length ? { source: r.source, records } : void 0;
      }
    };
  }
  return pullDevice({
    id: "realsense:" + serial,
    transport: "native",
    routes,
    connect: (input, signal) => {
      if (input !== void 0 && (!input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).length))
        throw new RealSenseError("input");
      return connect(signal);
    },
    validate: (c) => {
      const actual = realSenseSource(c.source);
      if (Object.keys(source).some(
        (k) => source[k] !== actual[k]
      ))
        throw new RealSenseError("ownership");
      validateRealSenseDescriptor(c.metadata(), serial, streams);
      last.set(c, -1);
    }
  });
}
export {
  RealSenseError,
  realSenseArray,
  realSenseInteger,
  realSenseObject,
  realSensePixelBytes,
  realSenseSelection,
  realSenseSelections,
  realSenseSource,
  realSenseSourceDevice,
  realSenseText,
  validateRealSenseBatch,
  validateRealSenseDescriptor
};
