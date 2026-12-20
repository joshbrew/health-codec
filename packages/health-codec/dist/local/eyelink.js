// src/integrations/eyelink/types.ts
var EyeLinkError = class extends Error {
  constructor(code, nativeStatus) {
    super("EyeLink " + code);
    this.code = code;
    this.nativeStatus = nativeStatus;
    this.name = "EyeLinkError";
  }
  code;
  nativeStatus;
};

// src/integrations/eyelink/schema.ts
var eyeLinkEyeSchema = {
  /** Display pixels in configured screen_pixel_coords; missing -32768 is retained. */
  getGaze: "xy",
  /** Native HREF angular coordinates, not converted degrees. */
  getHREF: "xy",
  /** Camera pupil-centre x/y, not screen gaze. */
  getRawPupil: "xy",
  /** Arbitrary area OR diameter units, determined by tracker configuration; not mm. */
  getPupilSize: "number"
};
var eyeLinkSampleSchema = {
  /** Tracker milliseconds since activation; native event/sample times can arrive out of order. */
  getTime: "time",
  getType: "integer",
  getPPD: "xy",
  /** Original tracking error/status bits; presence alone does not imply validity. */
  getStatus: "integer",
  getInput: "integer",
  /** Original sample field/presence bits; no validity score is synthesized. */
  getFlags: "integer",
  getButtons: "integer",
  /** Null means no left SampleData object, not an inferred zero or valid gaze. */
  getLeftEye: "eye",
  /** Null means no right SampleData object; preserve both eyes independently. */
  getRightEye: "eye",
  getHData: "numbers",
  isTarget: "boolean",
  getTargetDistance: "number",
  getTargetX: "number",
  getTargetY: "number",
  getTargetFlags: "number",
  getHeadMarkerFlags: "integer",
  getHeadRotationX: "number",
  getHeadRotationY: "number",
  getHeadRotationZ: "number",
  getHeadPositionX: "number",
  getHeadPositionY: "number",
  getHeadPositionZ: "number",
  getHeadInSpaceX: "number",
  getHeadInSpaceY: "number",
  getEyeInHeadLeftX: "number",
  getEyeInHeadLeftY: "number",
  getEyeInHeadRightX: "number",
  getEyeInHeadRightY: "number",
  getEyeInHeadCyclopeanX: "number",
  getEyeInHeadCyclopeanY: "number",
  getHeadInSpaceResX: "number",
  getHeadInSpaceResY: "number",
  getEyeInHeadResX: "number",
  getEyeInHeadResY: "number",
  getPupilEllipseLeftX: "number",
  getPupilEllipseLeftY: "number",
  getPupilEllipseRightX: "number",
  getPupilEllipseRightY: "number",
  getEmajorLeft: "number",
  getEmajorRight: "number",
  getEminorLeft: "number",
  getEminorRight: "number",
  getEangleLeft: "number",
  getEangleRight: "number"
};
var eyeLinkEventSchema = {
  getTime: "time",
  getType: "integer",
  getEye: "integer",
  getRead: "integer",
  getStartTime: "time",
  getStatus: "integer",
  getEndTime: "time",
  getStartGaze: "xy",
  getStartHREF: "xy",
  getStartVelocity: "number",
  getStartPPD: "xy",
  getEndGaze: "xy",
  getEndHREF: "xy",
  getEndVelocity: "number",
  getEndPPD: "xy",
  getAverageGaze: "xy",
  getAverageHREF: "xy",
  getAverageVelocity: "number",
  getPeakVelocity: "number",
  getStartPupilSize: "number",
  getAveragePupilSize: "number",
  getEndPupilSize: "number",
  getHeadRotationStart: "xyz",
  getHeadRotationAvg: "xyz",
  getHeadRotationEnd: "xyz",
  getHeadPositionStart: "xyz",
  getHeadPositionAvg: "xyz",
  getHeadPositionEnd: "xyz",
  getHeadInSpaceStart: "xy",
  getHeadInSpaceAvg: "xy",
  getHeadInSpaceEnd: "xy",
  getEyeInHeadStart: "xy",
  getEyeInHeadAvg: "xy",
  getEyeInHeadEnd: "xy"
};
var eyeLinkRawSchema = {
  getRawSampleTime: "time",
  getLeftrRawPupil: "xy",
  getLeftRawCr: "xy",
  getLeftPupilArea: "number",
  getLeftCrArea: "number",
  getLeftPupilDimension: "xy",
  getLeftCrDimension: "xy",
  getLeftWindowPosition: "xy",
  getLeftPupilCr: "xy",
  getLeftCrArea2: "number",
  getLeftRawCr2: "xy",
  getRightrRawPupil: "xy",
  getRightRawCr: "xy",
  getRightPupilArea: "number",
  getRightCrArea: "number",
  getRightPupilDimension: "xy",
  getRightCrDimension: "xy",
  getRightWindowPosition: "xy",
  getRightPupilCr: "xy",
  getRightCrArea2: "number",
  getRightRawCr2: "xy"
};
var eyeLinkSchemas = {
  sample: eyeLinkSampleSchema,
  eyeEvent: eyeLinkEventSchema,
  raw: eyeLinkRawSchema,
  message: { getTime: "time", getType: "integer", getText: "text" },
  button: {
    getTime: "time",
    getType: "integer",
    getData: "integer",
    getButtons: "integers",
    getStates: "integers"
  },
  input: { getTime: "time", getType: "integer", getData: "integer" },
  lost: { getTime: "time", getType: "integer" }
};
Object.freeze(eyeLinkEyeSchema);
for (const schema of Object.values(eyeLinkSchemas)) Object.freeze(schema);
Object.freeze(eyeLinkSchemas);

// src/integrations/eyelink/codec.ts
var eyeLinkMissingData = -32768;
var eyeLinkClock = Object.freeze({
  unit: "ms",
  epoch: null,
  domain: "eyelink-tracker"
});
var fail = () => {
  throw new EyeLinkError("format");
};
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    return fail();
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !d.enumerable || !("value" in d))
      return fail();
    out[k] = d.value;
  }
  return out;
}
function exact(v, keys) {
  const o = object(v);
  if (Object.keys(o).length !== keys.length || keys.some((k) => !Object.hasOwn(o, k)))
    return fail();
  return o;
}
function array(v, max) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    return fail();
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) return fail();
    out.push(d.value);
  }
  return out;
}
var integer = (v) => typeof v === "number" && Number.isSafeInteger(v);
var text = (v, max = 2048) => typeof v === "string" && v.length > 0 && v.length <= max && !/[\x00-\x1f\x7f]/.test(v);
function eyeLinkSource(v) {
  const o = exact(v, ["targetUserId", "connectionId", "deviceId", "transport"]);
  if (Object.values(o).some((v2) => !text(v2)) || o.transport !== "native")
    throw new EyeLinkError("input");
  return Object.freeze({
    targetUserId: o.targetUserId,
    connectionId: o.connectionId,
    deviceId: o.deviceId,
    transport: "native"
  });
}
function fields(v, schema) {
  const o = exact(v, Object.keys(schema)), out = {};
  for (const [k, type] of Object.entries(schema)) {
    const value = o[k];
    if (type === "eye")
      out[k] = value === null ? null : fields(value, eyeLinkEyeSchema);
    else if (["xy", "xyz", "numbers", "integers"].includes(type)) {
      const a = array(
        value,
        type === "numbers" ? 64 : type === "integers" ? 8 : type === "xy" ? 2 : 3
      );
      if (type === "xy" && a.length !== 2 || type === "xyz" && a.length !== 3 || a.some(
        (n) => type === "integers" ? !integer(n) : typeof n !== "number"
      ))
        return fail();
      out[k] = a;
    } else {
      if (type === "number" ? typeof value !== "number" : type === "integer" ? !integer(value) : type === "time" ? !(integer(value) || typeof value === "bigint") : type === "boolean" ? typeof value !== "boolean" : type === "text" ? typeof value !== "string" || value.length > 4096 : true)
        return fail();
      out[k] = value;
    }
  }
  return out;
}
var codes = {
  sample: [200],
  eyeEvent: [3, 4, 5, 6, 7, 8, 9],
  raw: [],
  message: [24],
  button: [25],
  input: [28],
  lost: [63]
};
function snapshotEyeLinkBatch(value, owner) {
  const o = exact(value, ["source", "clock", "records"]), source = eyeLinkSource(o.source), pinned = eyeLinkSource(owner);
  if (Object.keys(source).some(
    (k) => source[k] !== pinned[k]
  ))
    throw new EyeLinkError("ownership");
  const clock = exact(o.clock, ["unit", "epoch", "domain"]);
  if (clock.unit !== "ms" || clock.epoch !== null || clock.domain !== "eyelink-tracker")
    return fail();
  const records = array(o.records, 64);
  if (!records.length) return fail();
  let last = -1;
  const result = records.map((value2) => {
    const r = exact(value2, ["kind", "sequence", "data"]);
    if (typeof r.kind !== "string" || !Object.hasOwn(eyeLinkSchemas, r.kind) || !integer(r.sequence) || r.sequence <= last)
      return fail();
    last = r.sequence;
    const kind = r.kind, data = fields(r.data, eyeLinkSchemas[kind]);
    if (kind !== "raw" && !codes[kind].includes(data.getType))
      return fail();
    return { kind, sequence: last, data };
  });
  return {
    source,
    clock: eyeLinkClock,
    records: result
  };
}
function snapshotEyeLinkProfile(value, address) {
  const o = exact(value, [
    "address",
    "sdkVersion",
    "trackerVersion",
    "pupilUnit"
  ]);
  if (![o.address, o.sdkVersion, o.trackerVersion].every((v) => text(v)) || !["area-arbitrary", "diameter-arbitrary", "unknown"].includes(
    o.pupilUnit
  ))
    return fail();
  if (o.address !== address) throw new EyeLinkError("ownership");
  return { ...o };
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
  const fail3 = (s, error) => {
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
    const abort = () => fail3(s, new LocalDeviceError("aborted"));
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
      fail3(s, error);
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
      const abort = () => fail3(s, new LocalDeviceError("aborted"));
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

// src/integrations/eyelink/device.ts
var samples = (r) => {
  if (!("records" in r)) return;
  const records = r.records.filter((v) => v.kind === "sample");
  return records.length ? { ...r, records } : void 0;
};
function eyeLinkSourceDevice(options) {
  const source = eyeLinkSource(options.source), address = options.address, connect = options.connect;
  if (typeof address !== "string" || !address.length || address.length > 2048 || /[\x00-\x20\x7f]/.test(address) || typeof connect !== "function")
    throw new EyeLinkError("input");
  const sequences = /* @__PURE__ */ new WeakMap();
  const read = async (c) => {
    const value = await c.read();
    if (value === null) return null;
    const batch = snapshotEyeLinkBatch(value, source);
    if (batch.records[0].sequence <= sequences.get(c))
      throw new EyeLinkError("format");
    sequences.set(c, batch.records.at(-1).sequence);
    return batch;
  };
  const routes = {
    gaze: { read, select: samples },
    pupil: {
      read,
      select: (r) => {
        const b = samples(r);
        if (!b) return;
        return {
          source: b.source,
          clock: b.clock,
          unit: "native-arbitrary",
          records: b.records.map((v) => ({
            sequence: v.sequence,
            time: v.data.getTime,
            left: v.data.getLeftEye?.getPupilSize ?? null,
            right: v.data.getRightEye?.getPupilSize ?? null,
            flags: v.data.getFlags,
            status: v.data.getStatus
          }))
        };
      }
    },
    events: {
      read,
      select: (r) => {
        if (!("records" in r)) return;
        const records = r.records.filter((v) => v.kind !== "sample");
        return records.length ? { ...r, records } : void 0;
      }
    },
    profile: {
      read: async (c) => ({
        profile: snapshotEyeLinkProfile(c.metadata(), address)
      }),
      select: (r) => "profile" in r ? r.profile : void 0
    }
  };
  return pullDevice({
    id: "eyelink:" + address,
    transport: "native",
    routes,
    connect: (input, signal) => {
      if (input !== void 0 && (!input || typeof input !== "object" || Array.isArray(input) || Reflect.ownKeys(input).length))
        throw new EyeLinkError("input");
      return connect(signal);
    },
    validate: (c) => {
      const actual = eyeLinkSource(c.source);
      if (Object.keys(source).some(
        (k) => source[k] !== actual[k]
      ))
        throw new EyeLinkError("ownership");
      snapshotEyeLinkProfile(c.metadata(), address);
      sequences.set(c, -1);
    }
  });
}

// src/integrations/eyelink/controls.ts
var eyeLinkSampleFields = Object.freeze([
  "LEFT",
  "RIGHT",
  "GAZE",
  "HREF",
  "PUPIL",
  "AREA",
  "GAZERES",
  "STATUS",
  "INPUT",
  "BUTTON",
  "HTARGET"
]);
var eyeLinkEventFields = Object.freeze([
  "LEFT",
  "RIGHT",
  "FIXATION",
  "FIXUPDATE",
  "SACCADE",
  "BLINK",
  "MESSAGE",
  "BUTTON",
  "INPUT"
]);
var eyeLinkEventDataFields = Object.freeze([
  "GAZE",
  "GAZERES",
  "HREF",
  "AREA",
  "VELOCITY",
  "STATUS"
]);
var fail2 = () => {
  throw new EyeLinkError("input");
};
function eyeLinkControlObject(v, allowed, required = allowed) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    return fail2();
  const out = {};
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || !allowed.includes(k) || !d.enumerable || !("value" in d) || d.value === void 0)
      return fail2();
    out[k] = d.value;
  }
  if (required.some((k) => !Object.hasOwn(out, k))) return fail2();
  return out;
}
function array2(v, max) {
  if (!Array.isArray(v) || v.length > max || Reflect.ownKeys(v).length !== v.length + 1)
    return fail2();
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d)) return fail2();
    return d.value;
  });
}
function selection(v, allowed) {
  const list = array2(v, allowed.length);
  if (!list.length || new Set(list).size !== list.length || list.some((v2) => typeof v2 !== "string" || !allowed.includes(v2)))
    return fail2();
  return list;
}
function eyeLinkGrants(value) {
  const list = array2(value, 4);
  if (new Set(list).size !== list.length || list.some(
    (v) => !["configuration", "messages", "calibration", "files"].includes(
      v
    )
  ))
    return fail2();
  return Object.freeze(list);
}
function eyeLinkConfiguration(value) {
  const o = eyeLinkControlObject(
    value,
    [
      "screenPixelCoords",
      "linkSampleData",
      "linkEventFilter",
      "linkEventData",
      "pupilDiameter",
      "calibrationType"
    ],
    []
  );
  if (!Object.keys(o).length) return fail2();
  const commands = [];
  if (o.screenPixelCoords !== void 0) {
    const a = array2(o.screenPixelCoords, 4);
    if (a.length !== 4 || a.some(
      (v) => !Number.isSafeInteger(v) || Math.abs(v) > 32767
    ) || a[0] >= a[2] || a[1] >= a[3])
      return fail2();
    commands.push("screen_pixel_coords = " + a.join(" "));
  }
  for (const [k, command, allowed] of [
    ["linkSampleData", "link_sample_data", eyeLinkSampleFields],
    ["linkEventFilter", "link_event_filter", eyeLinkEventFields],
    ["linkEventData", "link_event_data", eyeLinkEventDataFields]
  ])
    if (o[k] !== void 0)
      commands.push(command + " = " + selection(o[k], allowed).join(","));
  if (o.pupilDiameter !== void 0) {
    if (typeof o.pupilDiameter !== "boolean") return fail2();
    commands.push("pupil_size_diameter = " + (o.pupilDiameter ? "YES" : "NO"));
  }
  if (o.calibrationType !== void 0) {
    if (!["H3", "HV3", "HV5", "HV9", "HV13"].includes(o.calibrationType))
      return fail2();
    commands.push("calibration_type = " + o.calibrationType);
  }
  return Object.freeze(commands);
}
function snapshotEyeLinkControl(method, value) {
  try {
    const int = (v) => {
      if (!Number.isSafeInteger(v)) return fail2();
      return v;
    };
    const text2 = (v, max = 4096) => {
      if (typeof v !== "string" || v.length > max) return fail2();
      return v;
    };
    const cal = (v) => {
      const o = eyeLinkControlObject(v, ["result", "message"]);
      return { result: int(o.result), message: text2(o.message) };
    };
    let out;
    if (method === "stopRecording") {
      if (value !== null) return fail2();
      out = null;
    } else if (method === "message") {
      const o = eyeLinkControlObject(value, ["result"]);
      out = { result: int(o.result) };
    } else if (["startRecording", "openDataFile", "closeDataFile"].includes(method)) {
      const o = eyeLinkControlObject(value, ["result"]);
      if (o.result !== 0) return fail2();
      out = { result: 0 };
    } else if (method === "calibrate") out = cal(value);
    else if (method === "driftCorrect") {
      const o = eyeLinkControlObject(value, ["result", "calibration"]);
      out = { result: int(o.result), calibration: cal(o.calibration) };
    } else if (method === "status") {
      const o = eyeLinkControlObject(value, [
        "recordingActive",
        "modeFlags",
        "trackerTime",
        "trackerVersionCode",
        "modeData",
        "calibration"
      ]);
      if (typeof o.recordingActive !== "boolean" || !(Number.isSafeInteger(o.trackerTime) || typeof o.trackerTime === "bigint"))
        return fail2();
      const mode = o.modeData === null ? null : array2(o.modeData, 5).map(int);
      if (mode !== null && mode.length !== 5) return fail2();
      out = {
        recordingActive: o.recordingActive,
        modeFlags: int(o.modeFlags),
        trackerTime: o.trackerTime,
        trackerVersionCode: int(o.trackerVersionCode),
        modeData: mode,
        calibration: cal(o.calibration)
      };
    } else if (method === "configure") {
      const o = eyeLinkControlObject(value, ["commands", "pupilUnit"]);
      if (!["unknown", "area-arbitrary", "diameter-arbitrary"].includes(
        o.pupilUnit
      ))
        return fail2();
      out = {
        pupilUnit: o.pupilUnit,
        commands: array2(o.commands, 6).map((v) => {
          const c = eyeLinkControlObject(v, ["command", "result"]);
          return { command: text2(c.command, 1024), result: int(c.result) };
        })
      };
    } else {
      const o = eyeLinkControlObject(value, [
        "remoteName",
        "localPath",
        "bytes",
        "nativeBytes",
        "sha256"
      ]);
      if (typeof o.sha256 !== "string" || !/^[a-f0-9]{64}$/.test(o.sha256) || int(o.bytes) < 0 || o.bytes !== o.nativeBytes)
        return fail2();
      out = {
        remoteName: text2(o.remoteName, 12),
        localPath: text2(o.localPath, 4096),
        bytes: o.bytes,
        nativeBytes: int(o.nativeBytes),
        sha256: o.sha256
      };
    }
    return out;
  } catch {
    throw new EyeLinkError("format");
  }
}
export {
  EyeLinkError,
  eyeLinkClock,
  eyeLinkConfiguration,
  eyeLinkControlObject,
  eyeLinkEventDataFields,
  eyeLinkEventFields,
  eyeLinkEventSchema,
  eyeLinkEyeSchema,
  eyeLinkGrants,
  eyeLinkMissingData,
  eyeLinkRawSchema,
  eyeLinkSampleFields,
  eyeLinkSampleSchema,
  eyeLinkSchemas,
  eyeLinkSource,
  eyeLinkSourceDevice,
  snapshotEyeLinkBatch,
  snapshotEyeLinkControl,
  snapshotEyeLinkProfile
};
