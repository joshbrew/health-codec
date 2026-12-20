// src/integrations/tobii-pro/types.ts
var tobiiProControlGroups = Object.freeze([
  "configuration",
  "calibration",
  "licenses"
]);
var tobiiProSubscriptions = Object.freeze({
  gaze: Object.freeze(["eyetracker_gaze_data"]),
  eyeOpenness: Object.freeze(["eyetracker_eye_openness_data"]),
  externalSignal: Object.freeze(["eyetracker_external_signal"]),
  timeSynchronization: Object.freeze([
    "eyetracker_time_synchronization_data"
  ]),
  userPosition: Object.freeze(["eyetracker_user_position_guide"]),
  eyeImages: Object.freeze(["eyetracker_eye_images"]),
  streamErrors: Object.freeze(["eyetracker_stream_errors"]),
  notifications: Object.freeze([
    "eyetracker_notification_calibration_mode_entered",
    "eyetracker_notification_calibration_mode_left",
    "eyetracker_notification_calibration_changed",
    "eyetracker_notification_connection_lost",
    "eyetracker_notification_connection_restored",
    "eyetracker_notification_display_area_changed",
    "eyetracker_notification_gaze_output_frequency_changed",
    "eyetracker_notification_eye_tracking_mode_changed",
    "eyetracker_notification_device_faults",
    "eyetracker_notification_device_warnings",
    "eyetracker_notification_stream_buffer_overflow"
  ])
});
var tobiiProStreams = Object.freeze([
  "gaze",
  "eyeOpenness",
  "externalSignal",
  "timeSynchronization",
  "userPosition",
  "eyeImages",
  "notifications",
  "streamErrors"
]);
var TobiiProError = class extends Error {
  constructor(code, nativeStatus, nativeRecord) {
    super(`Tobii Pro: ${code}`);
    this.code = code;
    this.nativeStatus = nativeStatus;
    this.nativeRecord = nativeRecord;
    this.name = "TobiiProError";
  }
  code;
  nativeStatus;
  nativeRecord;
};

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/tobii-pro/codec.ts
function tobiiProInteger(v, min = 1, max = 65536) {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new TobiiProError("input");
  return v;
}
function tobiiProSelection(streams) {
  if (!Array.isArray(streams) || !streams.length || streams.length > 8 || new Set(streams).size !== streams.length || streams.some((s) => !tobiiProStreams.includes(s)))
    throw new TobiiProError("input");
  return Object.freeze([...streams]);
}
function snapshotTobiiProValue(value, maxBytes = 8388608) {
  tobiiProInteger(maxBytes, 1, 67108864);
  let bytes = 0, nodes = 0;
  const active = /* @__PURE__ */ new Set();
  const charge = (n) => {
    bytes += n;
    if (bytes > maxBytes) throw new TobiiProError("capacity");
  };
  function visit(v, depth) {
    if (++nodes > 32768 || depth > 16) throw new TobiiProError("capacity");
    charge(16);
    if (v === null || typeof v === "boolean" || typeof v === "number" || typeof v === "bigint")
      return v;
    if (typeof v === "string") {
      charge(v.length * 2);
      return v;
    }
    if (!v || typeof v !== "object" || active.has(v))
      throw new TobiiProError("format");
    if (v instanceof Uint8Array) {
      if (!(v.buffer instanceof ArrayBuffer)) throw new TobiiProError("format");
      charge(v.byteLength);
      return Uint8Array.from(v);
    }
    if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null && !Array.isArray(v))
      throw new TobiiProError("format");
    active.add(v);
    let out;
    if (Array.isArray(v)) {
      if (v.length > 8192) throw new TobiiProError("capacity");
      if (Reflect.ownKeys(v).length !== v.length + 1)
        throw new TobiiProError("format");
      const values = [];
      for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d?.enumerable || !("value" in d))
          throw new TobiiProError("format");
        values.push(visit(d.value, depth + 1));
      }
      out = values;
    } else {
      const obj = /* @__PURE__ */ Object.create(null);
      for (const key of Reflect.ownKeys(v)) {
        const d = Object.getOwnPropertyDescriptor(v, key);
        if (typeof key !== "string" || !d.enumerable || !("value" in d))
          throw new TobiiProError("format");
        charge(key.length * 2);
        obj[key] = visit(d.value, depth + 1);
      }
      out = obj;
    }
    active.delete(v);
    return out;
  }
  return visit(value, 0);
}
var object = (v) => !!v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Uint8Array);
var text = (v) => typeof v === "string" && v.length <= 4096 && !/[\x00-\x1f]/.test(v);
var stamp = (v) => typeof v === "number" && Number.isSafeInteger(v) || typeof v === "bigint" && v >= -(1n << 63n) && v < 1n << 63n;
var valid = (v) => typeof v === "boolean" || v === 0 || v === 1;
var point = (v, n) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === "number");
function validateTobiiProMetadata(input, serial, address, streams) {
  const m = snapshotTobiiProValue(input, 262144);
  if (!object(m) || m.packageVersion !== "2.1.0" || m.queuePolicy !== "fail-closed" || ![
    "address",
    "serial_number",
    "device_name",
    "model",
    "firmware_version",
    "runtime_version",
    "sdkVersion"
  ].every((k) => text(m[k])) || !m.sdkVersion || !Array.isArray(m.device_capabilities) || m.device_capabilities.length > 64 || !m.device_capabilities.every(text) || !Array.isArray(m.pythonVersion) || m.pythonVersion.length !== 3 || !m.pythonVersion.every((x) => Number.isSafeInteger(x) && x >= 0) || !Array.isArray(m.streams) || JSON.stringify(m.streams) !== JSON.stringify(streams) || !Array.isArray(m.controlPolicy) || m.controlPolicy.length > 3 || new Set(m.controlPolicy).size !== m.controlPolicy.length || m.controlPolicy.some((v) => !tobiiProControlGroups.includes(v)) || ![m.maxBufferedRecords, m.maxBufferedBytes, m.batchRecords].every(
    (x) => Number.isSafeInteger(x) && x > 0
  ) || m.maxBufferedRecords > 8192 || m.maxBufferedBytes < 4096 || m.maxBufferedBytes > 16777216 || m.batchRecords > 64)
    throw new TobiiProError("format");
  if (m.serial_number !== serial || m.address !== address)
    throw new TobiiProError("ownership");
  return m;
}
function snapshotTobiiProBatch(input, stream, source, maxRecords = 64, maxBytes = 8388608) {
  tobiiProInteger(maxRecords, 1, 64);
  if (!tobiiProStreams.includes(stream)) throw new TobiiProError("input");
  const b = snapshotTobiiProValue(input, maxBytes);
  if (!object(b) || b.stream !== stream || !Array.isArray(b.records) || !b.records.length || b.records.length > maxRecords || !object(b.source) || Object.keys(createSource(source)).some(
    (k) => b.source[k] !== source[k]
  ))
    throw new TobiiProError("format");
  let seq = -1;
  for (const r of b.records) {
    if (!object(r) || r.stream !== stream || !text(r.subscription) || !tobiiProSubscriptions[stream].includes(
      r.subscription
    ) || !Number.isSafeInteger(r.sequence) || r.sequence <= seq || !object(r.data))
      throw new TobiiProError("format");
    seq = r.sequence;
    const d = r.data;
    if (stream === "gaze") {
      for (const eye of ["left", "right"])
        if (!point(d[eye + "_gaze_point_on_display_area"], 2) || !point(d[eye + "_gaze_point_in_user_coordinate_system"], 3) || !point(d[eye + "_gaze_origin_in_user_coordinate_system"], 3) || ![
          "gaze_point_validity",
          "gaze_origin_validity",
          "pupil_validity"
        ].every((k) => valid(d[eye + "_" + k])) || typeof d[eye + "_pupil_diameter"] !== "number")
          throw new TobiiProError("format");
    } else if (stream === "eyeOpenness") {
      if (!["left", "right"].every(
        (e) => typeof d[e + "_eye_openness_value"] === "number" && valid(d[e + "_eye_validity"])
      ))
        throw new TobiiProError("format");
    } else if (stream === "externalSignal") {
      if (!Number.isSafeInteger(d.value) || !text(d.change_type))
        throw new TobiiProError("format");
    } else if (stream === "timeSynchronization") {
      if (!stamp(d.system_request_time_stamp) || !stamp(d.system_response_time_stamp))
        throw new TobiiProError("format");
    } else if (stream === "eyeImages") {
      if (!(d.image_data instanceof Uint8Array) || !["camera_id", "top", "left", "region_id"].every(
        (k) => Number.isSafeInteger(d[k])
      ) || !text(d.image_type))
        throw new TobiiProError("format");
    } else if (stream === "userPosition") {
      if (!["left", "right"].every(
        (e) => point(d[e + "_user_position"], 3) && valid(d[e + "_user_position_validity"])
      ))
        throw new TobiiProError("format");
    } else if (stream === "streamErrors" && !["source", "error", "message"].every((k) => typeof d[k] === "string"))
      throw new TobiiProError("format");
    if (stream !== "userPosition" && (!stamp(d.device_time_stamp) && stream !== "notifications" && stream !== "streamErrors" || stream !== "timeSynchronization" && !stamp(d.system_time_stamp)))
      throw new TobiiProError("format");
  }
  return {
    source: createSource(source),
    stream,
    records: b.records,
    clock: {
      unit: "us",
      device: "sdk-device-clock",
      system: "sdk-system-clock",
      epoch: null
    }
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

// src/integrations/tobii-pro/device.ts
function tobiiProSourceDevice(options) {
  const streams = tobiiProSelection(options.streams), source = createSource(options.source), serial = options.serial, address = options.address, connect = options.connect, sequence = /* @__PURE__ */ new WeakMap();
  if (source.transport !== "native" || typeof serial !== "string" || !serial.length || typeof address !== "string" || !address.length || typeof connect !== "function")
    throw new TobiiProError("input");
  const extras = streams.filter((s) => s !== "gaze" && s !== "eyeImages");
  let next = 0;
  const read = async (c, stream) => {
    const r = await c.read(stream);
    if (r === null) return null;
    const b = snapshotTobiiProBatch(r, stream, source), last = sequence.get(c);
    if (b.records[0].sequence <= (last.get(stream) ?? -1))
      throw new TobiiProError("format");
    last.set(stream, b.records.at(-1).sequence);
    return b;
  };
  const routes = {
    profile: {
      read: async (c) => ({
        profile: validateTobiiProMetadata(
          c.metadata(),
          serial,
          address,
          streams
        )
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  };
  if (streams.includes("gaze")) {
    routes.gaze = {
      read: (c) => read(c, "gaze"),
      select: (r) => "stream" in r && r.stream === "gaze" ? r : void 0
    };
    routes.pupil = {
      read: (c) => read(c, "gaze"),
      select: (r) => {
        if (!("stream" in r) || r.stream !== "gaze") return;
        const b = r;
        return {
          source: b.source,
          unit: "mm",
          clock: b.clock,
          records: b.records.map(({ sequence: sequence2, data: d }) => ({
            sequence: sequence2,
            deviceTime: d.device_time_stamp,
            systemTime: d.system_time_stamp,
            left: d.left_pupil_diameter,
            right: d.right_pupil_diameter,
            leftValidity: d.left_pupil_validity,
            rightValidity: d.right_pupil_validity
          }))
        };
      }
    };
  }
  if (streams.includes("eyeImages"))
    routes.video = {
      read: (c) => read(c, "eyeImages"),
      select: (r) => "stream" in r && r.stream === "eyeImages" ? r : void 0
    };
  if (extras.length)
    routes.events = {
      read: async (c) => {
        for (let i = 0; i < extras.length; i++) {
          const r = await read(c, extras[next++ % extras.length]);
          if (r) return r;
        }
        return null;
      },
      select: (r) => "stream" in r ? r : void 0
    };
  return pullDevice({
    id: "tobii-pro:" + serial,
    transport: "native",
    routes,
    connect: async (input, signal) => {
      if (input !== void 0 && (!input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).length))
        throw new TobiiProError("input");
      return connect(signal);
    },
    validate: (c) => {
      if (Object.keys(source).some(
        (k) => c.source[k] !== source[k]
      ))
        throw new TobiiProError("ownership");
      validateTobiiProMetadata(c.metadata(), serial, address, streams);
      sequence.set(c, /* @__PURE__ */ new Map());
    }
  });
}

// src/integrations/tobii-pro/controls.ts
function tobiiProControlPolicy(input = []) {
  if (!Array.isArray(input) || input.length > 3 || new Set(input).size !== input.length || input.some((v) => !tobiiProControlGroups.includes(v)))
    throw new TobiiProError("input");
  return Object.freeze([...input]);
}
var statuses = /* @__PURE__ */ new Set([
  "calibration_status_failure",
  "calibration_status_success",
  "calibration_status_success_left_eye",
  "calibration_status_success_right_eye"
]);
var validities = /* @__PURE__ */ new Set([
  "validity_invalid_and_not_used",
  "validity_valid_but_not_used",
  "validity_valid_and_used"
]);
var record = (v) => !!v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Uint8Array);
var text2 = (v, empty = false) => typeof v === "string" && (empty || v.length > 0) && v.length <= 4096 && !/[\x00-\x1f\x7f]/.test(v);
var point2 = (v, n, finite = false) => Array.isArray(v) && v.length === n && v.every((x) => typeof x === "number" && (!finite || Number.isFinite(x)));
function fields(input, keys) {
  if (!record(input) || Reflect.ownKeys(input).length !== keys.length || keys.some((k) => !Object.hasOwn(input, k)))
    throw new TobiiProError("input");
  for (const k of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, k);
    if (typeof k !== "string" || !keys.includes(k) || !d.enumerable || !("value" in d))
      throw new TobiiProError("input");
  }
  return input;
}
function tobiiProControlArgument(method, value, mode) {
  if ([
    "getSystemTimeStamp",
    "getAllGazeOutputFrequencies",
    "getGazeOutputFrequency",
    "getAllEyeTrackingModes",
    "getEyeTrackingMode",
    "getDisplayArea",
    "retrieveCalibrationData",
    "clearAppliedLicenses",
    "calibrationCompute",
    "calibrationLeave"
  ].includes(method)) {
    if (value !== void 0) throw new TobiiProError("input");
    return null;
  }
  if (method === "setGazeOutputFrequency") {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
      throw new TobiiProError("input");
    return value;
  }
  if (method === "setEyeTrackingMode" || method === "setDeviceName") {
    if (!text2(value, method === "setDeviceName"))
      throw new TobiiProError("input");
    return value;
  }
  if (method === "setDisplayArea") {
    const o = fields(value, ["bottom_left", "top_left", "top_right"]);
    if (!Object.values(o).every((v) => point2(v, 3, true)))
      throw new TobiiProError("input");
    return snapshotTobiiProValue(o, 4096);
  }
  const blob = (v) => {
    if (!(v instanceof Uint8Array) || !(v.buffer instanceof ArrayBuffer) || !v.byteLength || v.byteLength > 1048576)
      throw new TobiiProError("input");
    return Uint8Array.from(v);
  };
  if (method === "applyCalibrationData") return blob(value);
  if (method === "applyLicenses") {
    if (!Array.isArray(value) || !value.length || value.length > 16)
      throw new TobiiProError("input");
    let bytes = 0;
    for (const v of value) {
      if (!(v instanceof Uint8Array) || !v.byteLength || v.byteLength > 1048576 - bytes)
        throw new TobiiProError("input");
      bytes += v.byteLength;
    }
    return value.map(blob);
  }
  if (method === "calibrationEnter") {
    if (value !== "screen" && value !== "monocular")
      throw new TobiiProError("input");
    return value;
  }
  if (method === "calibrationCollect" || method === "calibrationDiscard") {
    const o = fields(
      value,
      mode === "monocular" ? ["x", "y", "eye"] : ["x", "y"]
    );
    if (!["x", "y"].every(
      (k) => typeof o[k] === "number" && Number.isFinite(o[k]) && o[k] >= 0 && o[k] <= 1
    ) || mode === "monocular" && ![
      "selected_eye_left",
      "selected_eye_right",
      "selected_eye_both"
    ].includes(o.eye))
      throw new TobiiProError("input");
    return snapshotTobiiProValue(o, 4096);
  }
  throw new TobiiProError("input");
}
function validateTobiiProControlResult(method, input) {
  const value = snapshotTobiiProValue(input, 4194304);
  if ([
    "setGazeOutputFrequency",
    "setEyeTrackingMode",
    "setDisplayArea",
    "setDeviceName",
    "applyCalibrationData",
    "clearAppliedLicenses",
    "calibrationEnter",
    "calibrationDiscard",
    "calibrationLeave"
  ].includes(method)) {
    if (value !== null) throw new TobiiProError("format");
    return void 0;
  }
  if (method === "getSystemTimeStamp") {
    if (!(typeof value === "number" && Number.isSafeInteger(value) || typeof value === "bigint" && value >= -(1n << 63n) && value < 1n << 63n))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getGazeOutputFrequency") {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getAllGazeOutputFrequencies") {
    if (!Array.isArray(value) || value.length > 256 || value.some((v) => typeof v !== "number" || !Number.isFinite(v) || v <= 0))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getEyeTrackingMode") {
    if (!text2(value)) throw new TobiiProError("format");
    return value;
  }
  if (method === "getAllEyeTrackingModes") {
    if (!Array.isArray(value) || value.length > 256 || value.some((v) => !text2(v)))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "getDisplayArea") {
    if (!record(value) || !["bottom_left", "bottom_right", "top_left", "top_right"].every(
      (k) => point2(value[k], 3)
    ) || typeof value.width !== "number" || typeof value.height !== "number")
      throw new TobiiProError("format");
    return value;
  }
  if (method === "retrieveCalibrationData") {
    if (value !== null && (!(value instanceof Uint8Array) || value.byteLength > 1048576))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "applyLicenses") {
    if (!Array.isArray(value) || value.length > 16)
      throw new TobiiProError("format");
    let bytes = 0;
    for (const v of value) {
      if (!record(v) || !record(v.license_key) || !(v.license_key.key_string instanceof Uint8Array) || !text2(v.validation_result) || v.license_key.key_string.length > 1048576 - bytes)
        throw new TobiiProError("format");
      bytes += v.license_key.key_string.length;
    }
    return value;
  }
  if (method === "calibrationCollect") {
    if (typeof value !== "string" || !statuses.has(value))
      throw new TobiiProError("format");
    return value;
  }
  if (method === "calibrationCompute") {
    if (!record(value) || !statuses.has(value.status) || !Array.isArray(value.calibration_points) || value.calibration_points.length > 64)
      throw new TobiiProError("format");
    let samples = 0;
    for (const p of value.calibration_points) {
      if (!record(p) || !point2(p.position_on_display_area, 2) || !Array.isArray(p.calibration_samples) || p.calibration_samples.length > 512 - samples)
        throw new TobiiProError("format");
      samples += p.calibration_samples.length;
      for (const s of p.calibration_samples)
        if (!record(s) || !["left_eye", "right_eye"].every(
          (eye) => record(s[eye]) && point2(s[eye].position_on_display_area, 2) && validities.has(s[eye].validity)
        ))
          throw new TobiiProError("format");
    }
    return value;
  }
  throw new TobiiProError("input");
}
function validateTobiiProDiscovery(input, maxDevices = 64) {
  const v = snapshotTobiiProValue(input, 1048576);
  if (!record(v) || v.packageVersion !== "2.1.0" || !text2(v.sdkVersion) || !Array.isArray(v.pythonVersion) || v.pythonVersion.length !== 3 || !v.pythonVersion.every((x) => Number.isSafeInteger(x) && x >= 0) || !Array.isArray(v.devices) || v.devices.length > maxDevices)
    throw new TobiiProError("format");
  for (const d of v.devices)
    if (!record(d) || ![
      "address",
      "serial_number",
      "device_name",
      "model",
      "firmware_version",
      "runtime_version"
    ].every((k) => text2(d[k], true)) || !d.address || !d.serial_number || !Array.isArray(d.device_capabilities) || d.device_capabilities.length > 64 || !d.device_capabilities.every((x) => text2(x)))
      throw new TobiiProError("format");
  return v;
}
export {
  TobiiProError,
  snapshotTobiiProBatch,
  snapshotTobiiProValue,
  tobiiProControlArgument,
  tobiiProControlGroups,
  tobiiProControlPolicy,
  tobiiProInteger,
  tobiiProSelection,
  tobiiProSourceDevice,
  tobiiProStreams,
  tobiiProSubscriptions,
  validateTobiiProControlResult,
  validateTobiiProDiscovery,
  validateTobiiProMetadata
};
