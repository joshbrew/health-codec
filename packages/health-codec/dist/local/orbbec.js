// src/integrations/orbbec/types.ts
var OrbbecError = class extends Error {
  constructor(code) {
    super("Orbbec " + code);
    this.code = code;
    this.name = "OrbbecError";
  }
  code;
};

// src/integrations/orbbec/codec.ts
function orbbecObject(v, keys) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new OrbbecError("format");
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new OrbbecError("format");
    out[k] = d.value;
  }
  if (keys && (Object.keys(out).length !== keys.length || keys.some((k) => !Object.hasOwn(out, k))))
    throw new OrbbecError("format");
  return out;
}
function orbbecArray(v, max) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    throw new OrbbecError("format");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d?.enumerable || !("value" in d)) throw new OrbbecError("format");
    return d.value;
  });
}
function orbbecInteger(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new OrbbecError("format");
  return v;
}
function orbbecText(v, max = 4096) {
  if (typeof v !== "string" || v.length > max) throw new OrbbecError("format");
  return v;
}
function number(v) {
  if (typeof v !== "number") throw new OrbbecError("format");
  return v;
}
function vector(v, n) {
  const a = orbbecArray(v, n).map(number);
  if (a.length !== n) throw new OrbbecError("format");
  return a;
}
function orbbecEnum(v) {
  const o = orbbecObject(v, ["id", "name"]);
  return {
    id: orbbecInteger(o.id, -2147483648, 2147483647),
    name: orbbecText(o.name, 256)
  };
}
function wide(v, signed = false) {
  if (typeof v === "bigint" && v >= (signed ? -(1n << 63n) : 0n) && v < (signed ? 1n << 63n : 1n << 64n))
    return v;
  return orbbecInteger(v, signed ? Number.MIN_SAFE_INTEGER : 0);
}
function orbbecSource(v) {
  const o = orbbecObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  if (Object.values(o).some((x) => !orbbecText(x, 2048).trim()) || o.transport !== "native")
    throw new OrbbecError("input");
  return Object.freeze({ ...o });
}
var orbbecVideoStreams = Object.freeze([
  "depth",
  "color",
  "colorLeft",
  "colorRight",
  "infrared",
  "infraredLeft",
  "infraredRight"
]);
function orbbecSelection(v) {
  const o = orbbecObject(v);
  const video = orbbecVideoStreams.includes(o.stream);
  orbbecObject(
    v,
    video ? ["sensorIndex", "stream", "format", "width", "height", "fps"] : ["sensorIndex", "stream", "format", "sampleRate", "fullScaleRange"]
  );
  orbbecInteger(o.sensorIndex, 0, 15);
  if (video) {
    orbbecInteger(o.width, 1, 8192);
    orbbecInteger(o.height, 1, 8192);
    orbbecInteger(o.fps, 1, 4e3);
    if (!["Y16", "Z16", "Y8", "RGB", "BGR", "RGBA", "BGRA"].includes(
      o.format
    ) || o.stream === "depth" && !["Y16", "Z16"].includes(o.format))
      throw new OrbbecError("unsupported");
  } else {
    if (!["accel", "gyro"].includes(o.stream) || o.format !== (o.stream === "accel" ? "ACCEL" : "GYRO"))
      throw new OrbbecError("unsupported");
    orbbecInteger(o.sampleRate, 1, 65535);
    orbbecInteger(o.fullScaleRange, 1, 65535);
  }
  return Object.freeze({ ...o });
}
function orbbecSelections(v) {
  const a = orbbecArray(v, 8).map(orbbecSelection);
  if (!a.length || new Set(a.map((s) => s.sensorIndex)).size !== a.length)
    throw new OrbbecError("input");
  return Object.freeze(a);
}
function orbbecDeviceInfo(v) {
  const o = orbbecObject(v, [
    "name",
    "serial",
    "uid",
    "connectionType",
    "pid",
    "vid"
  ]);
  return {
    name: o.name === null ? null : orbbecText(o.name),
    serial: orbbecText(o.serial, 256),
    uid: orbbecText(o.uid, 256),
    connectionType: o.connectionType === null ? null : orbbecText(o.connectionType, 256),
    pid: orbbecInteger(o.pid, 0, 65535),
    vid: orbbecInteger(o.vid, 0, 65535)
  };
}
function validateOrbbecDescriptor(v, serial, streams) {
  const o = orbbecObject(v, [
    "sdk",
    "wrapperVersion",
    "sdkVersion",
    "acquisition",
    "hostByteOrder",
    "device",
    "firmwareVersion",
    "hardwareVersion",
    "state",
    "profiles",
    "extrinsics"
  ]);
  if (!(o.sdk === "v2" && o.wrapperVersion === "2.1.3" && o.sdkVersion === "2.10.6") && !(o.sdk === "v1" && o.wrapperVersion === null && o.sdkVersion === "1.10.16"))
    throw new OrbbecError("backend-version");
  if (!["live", "recording", "playback", "injected"].includes(
    o.acquisition
  ) || !["little", "big"].includes(o.hostByteOrder))
    throw new OrbbecError("format");
  const device = orbbecDeviceInfo(o.device);
  if (device.serial !== serial) throw new OrbbecError("ownership");
  const profiles = orbbecArray(o.profiles, 8).map((v2, i) => {
    const p = orbbecObject(v2, [
      "selection",
      "nativeStream",
      "nativeFormat",
      "nativeSensor",
      "video",
      "motion"
    ]), s = orbbecSelection(p.selection);
    if (JSON.stringify(s, Object.keys(s).sort()) !== JSON.stringify(streams[i], Object.keys(streams[i] ?? {}).sort()))
      throw new OrbbecError("ownership");
    let video = null, motion = null;
    if (p.video !== null) {
      if (!("width" in s)) throw new OrbbecError("format");
      const x = orbbecObject(p.video, ["intrinsic", "distortion"]);
      let intrinsic = null, distortion = null;
      if (x.intrinsic !== null) {
        const q = orbbecObject(x.intrinsic, [
          "width",
          "height",
          "fx",
          "fy",
          "cx",
          "cy"
        ]);
        if (q.width !== s.width || q.height !== s.height)
          throw new OrbbecError("format");
        for (const k of ["fx", "fy", "cx", "cy"]) number(q[k]);
        intrinsic = { ...q };
      }
      if (x.distortion !== null) {
        const q = orbbecObject(x.distortion, [
          "k1",
          "k2",
          "k3",
          "k4",
          "k5",
          "k6",
          "p1",
          "p2",
          "model"
        ]);
        for (const k of ["k1", "k2", "k3", "k4", "k5", "k6", "p1", "p2"])
          number(q[k]);
        distortion = {
          ...q,
          model: q.model === null ? null : orbbecEnum(q.model)
        };
      }
      video = { intrinsic, distortion };
    }
    if (p.motion !== null) {
      if ("width" in s) throw new OrbbecError("format");
      const x = orbbecObject(p.motion, [
        "noiseDensity",
        "randomWalk",
        "referenceTemperature",
        "bias",
        "gravity",
        "scaleMisalignment",
        "temperatureSlope"
      ]);
      motion = {
        noiseDensity: number(x.noiseDensity),
        randomWalk: number(x.randomWalk),
        referenceTemperature: number(x.referenceTemperature),
        bias: vector(x.bias, 3),
        gravity: x.gravity === null ? null : vector(x.gravity, 3),
        scaleMisalignment: vector(x.scaleMisalignment, 9),
        temperatureSlope: vector(x.temperatureSlope, 9)
      };
      if (s.stream === "gyro" !== (x.gravity === null))
        throw new OrbbecError("format");
    }
    return {
      selection: s,
      nativeStream: orbbecEnum(p.nativeStream),
      nativeFormat: orbbecEnum(p.nativeFormat),
      nativeSensor: orbbecEnum(p.nativeSensor),
      video,
      motion
    };
  });
  if (profiles.length !== streams.length) throw new OrbbecError("format");
  const extrinsics = orbbecArray(o.extrinsics, 64).map((v2) => {
    const x = orbbecObject(v2, ["from", "to", "value"]);
    orbbecInteger(x.from, 0, streams.length - 1);
    orbbecInteger(x.to, 0, streams.length - 1);
    let value = null;
    if (x.value !== null) {
      const e = orbbecObject(x.value, ["rotation", "translationMm"]), rotation = orbbecArray(e.rotation, 3).map((r) => vector(r, 3));
      if (rotation.length !== 3) throw new OrbbecError("format");
      value = { rotation, translationMm: vector(e.translationMm, 3) };
    }
    return { from: x.from, to: x.to, value };
  });
  if (extrinsics.length !== streams.length ** 2 || new Set(extrinsics.map((e) => e.from + ":" + e.to)).size !== extrinsics.length)
    throw new OrbbecError("format");
  return {
    ...o,
    device,
    profiles,
    extrinsics,
    state: wide(o.state),
    firmwareVersion: orbbecText(o.firmwareVersion),
    hardwareVersion: orbbecText(o.hardwareVersion)
  };
}
function bytes(v) {
  if (!(v instanceof Uint8Array) || Object.getPrototypeOf(v) !== Uint8Array.prototype || ["buffer", "byteLength", "length", "byteOffset"].some(
    (k) => Object.getOwnPropertyDescriptor(v, k)
  ) || !(v.buffer instanceof ArrayBuffer) || Object.getOwnPropertyDescriptor(v.buffer, "byteLength"))
    throw new OrbbecError("format");
  return v;
}
function validateOrbbecBatch(v, owner, streams, maxBytes = 67108864) {
  orbbecInteger(maxBytes, 1, 67108864);
  const o = orbbecObject(v, ["source", "records"]), source = orbbecSource(o.source), expected = orbbecSource(owner);
  if (Object.keys(source).some(
    (k) => source[k] !== expected[k]
  ))
    throw new OrbbecError("ownership");
  const records = orbbecArray(o.records, 32);
  if (!records.length) throw new OrbbecError("format");
  let last = -1, total = 0;
  const out = records.map((v2) => {
    const r = orbbecObject(v2);
    orbbecInteger(r.sequence);
    if (r.sequence <= last) throw new OrbbecError("format");
    last = r.sequence;
    if (r.kind === "playback") {
      orbbecObject(v2, ["kind", "sequence", "status"]);
      total += 1024;
      return { ...r, status: orbbecEnum(r.status) };
    }
    if (r.kind === "state") {
      orbbecObject(v2, ["kind", "sequence", "state", "message"]);
      const message = orbbecText(r.message, 8192);
      total += 1024 + message.length * 2;
      return { ...r, state: wide(r.state), message };
    }
    const s = streams[orbbecInteger(r.profileIndex, 0, streams.length - 1)], common = [
      "kind",
      "sequence",
      "profileIndex",
      "nativeFrameType",
      "frameIndex",
      "deviceTimestampUs",
      "systemTimestampUs",
      "globalTimestampUs",
      "metadata",
      "bytes",
      "stream",
      "format"
    ];
    orbbecObject(
      v2,
      r.kind === "video" ? [
        ...common,
        "width",
        "height",
        "pixelType",
        "dataSource",
        "availableBits",
        "strideBytes",
        "rawMetadata",
        "depthScaleMm"
      ] : [...common, "xyz", "temperatureCelsius", "unit"]
    );
    if (r.stream !== s.stream || r.format !== s.format)
      throw new OrbbecError("ownership");
    const raw = bytes(r.bytes);
    if (raw.length < 1) throw new OrbbecError("format");
    total += raw.buffer.byteLength + 1024;
    const metadata = orbbecArray(r.metadata, 64).map((v3) => {
      const x = orbbecObject(v3, ["id", "name", "supported", "value"]);
      orbbecInteger(x.id, 0, 65535);
      if (typeof x.supported !== "boolean" || (x.supported ? x.value === null : x.value !== null))
        throw new OrbbecError("format");
      return {
        id: x.id,
        name: orbbecText(x.name, 256),
        supported: x.supported,
        value: x.value === null ? null : wide(x.value, true)
      };
    });
    total += metadata.length * 1024;
    if (new Set(metadata.map((m) => m.id)).size !== metadata.length)
      throw new OrbbecError("format");
    const base = {
      ...r,
      bytes: raw,
      nativeFrameType: orbbecEnum(r.nativeFrameType),
      frameIndex: wide(r.frameIndex),
      deviceTimestampUs: wide(r.deviceTimestampUs),
      systemTimestampUs: wide(r.systemTimestampUs),
      globalTimestampUs: wide(r.globalTimestampUs),
      metadata
    };
    if (r.kind === "video" && "width" in s) {
      if (r.width !== s.width || r.height !== s.height || r.strideBytes !== null)
        throw new OrbbecError("format");
      if (raw.length < s.width * s.height * { Y16: 2, Z16: 2, Y8: 1, RGB: 3, BGR: 3, RGBA: 4, BGRA: 4 }[s.format])
        throw new OrbbecError("format");
      if (r.dataSource !== null && !["infrared", "infraredLeft", "infraredRight"].includes(s.stream))
        throw new OrbbecError("format");
      orbbecInteger(r.availableBits, 0, 32);
      const m = r.rawMetadata === null ? null : bytes(r.rawMetadata);
      if (m) {
        if (m.length > 65536) throw new OrbbecError("capacity");
        total += m.buffer.byteLength;
      }
      if (s.stream === "depth" ? typeof r.depthScaleMm !== "number" || !Number.isFinite(r.depthScaleMm) || r.depthScaleMm <= 0 : r.depthScaleMm !== null)
        throw new OrbbecError("format");
      return {
        ...base,
        pixelType: r.pixelType === null ? null : orbbecEnum(r.pixelType),
        dataSource: r.dataSource === null ? null : orbbecEnum(r.dataSource),
        rawMetadata: m
      };
    }
    if (r.kind !== "motion" || "width" in s || r.unit !== "sdk-native")
      throw new OrbbecError("format");
    return {
      ...base,
      xyz: vector(r.xyz, 3),
      temperatureCelsius: number(r.temperatureCelsius)
    };
  });
  if (total > maxBytes) throw new OrbbecError("capacity");
  return { source, records: out };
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

// src/integrations/orbbec/device.ts
function orbbecSourceDevice(options) {
  const source = orbbecSource(options.source), serial = options.serial, streams = orbbecSelections(options.streams), connect = options.connect, last = /* @__PURE__ */ new WeakMap();
  if (typeof serial !== "string" || !serial.length || serial.length > 256 || typeof connect !== "function")
    throw new OrbbecError("input");
  const read = async (c) => {
    const value = await c.read();
    if (value === null) return null;
    const batch = validateOrbbecBatch(value, source, streams, 67108864);
    if (batch.records[0].sequence <= last.get(c))
      throw new OrbbecError("format");
    last.set(c, batch.records.at(-1).sequence);
    return batch;
  };
  const routes = {
    profile: {
      read: async (c) => ({
        profile: validateOrbbecDescriptor(c.metadata(), serial, streams)
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  };
  for (const [metric, stream] of [
    ["imaging", "depth"],
    ["video", "video"],
    ["accelerometer", "accel"],
    ["gyroscope", "gyro"],
    ["events", "state"]
  ]) {
    if (metric !== "events" && !streams.some(
      (s) => stream === "video" ? [
        "color",
        "colorLeft",
        "colorRight",
        "infrared",
        "infraredLeft",
        "infraredRight"
      ].includes(s.stream) : s.stream === stream
    ))
      continue;
    routes[metric] = {
      read,
      select: (r) => {
        if (!("records" in r)) return;
        const records = r.records.filter(
          (r2) => stream === "state" ? r2.kind === "state" || r2.kind === "playback" : r2.kind !== "state" && r2.kind !== "playback" && (stream === "video" ? [
            "color",
            "colorLeft",
            "colorRight",
            "infrared",
            "infraredLeft",
            "infraredRight"
          ].includes(r2.stream) : r2.stream === stream)
        );
        return records.length ? { source: r.source, records } : void 0;
      }
    };
  }
  return pullDevice({
    id: "orbbec:" + serial,
    transport: "native",
    routes,
    connect: (input, signal) => {
      if (input !== void 0 && (!input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).length))
        throw new OrbbecError("input");
      return connect(signal);
    },
    validate: (c) => {
      const actual = orbbecSource(c.source);
      if (Object.keys(source).some(
        (k) => source[k] !== actual[k]
      ))
        throw new OrbbecError("ownership");
      validateOrbbecDescriptor(c.metadata(), serial, streams);
      last.set(c, -1);
    }
  });
}
export {
  OrbbecError,
  orbbecArray,
  orbbecDeviceInfo,
  orbbecEnum,
  orbbecInteger,
  orbbecObject,
  orbbecSelection,
  orbbecSelections,
  orbbecSource,
  orbbecSourceDevice,
  orbbecText,
  orbbecVideoStreams,
  validateOrbbecBatch,
  validateOrbbecDescriptor
};
