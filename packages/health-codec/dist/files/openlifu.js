// src/integrations/openlifu/types.ts
var OpenLifuError = class extends Error {
  constructor(code, raw, options) {
    super("Open-LIFU " + code, options);
    this.code = code;
    this.raw = raw;
  }
  code;
  raw;
  name = "OpenLifuError";
};

// src/files/json.ts
import { utf8Length } from "./binary.js";
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/integrations/openlifu/exports.ts
import { utf8Length as utf8Length2 } from "./binary.js";

// src/integrations/openlifu/queries.ts
function fields(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new OpenLifuError("input");
  const result = {};
  for (const k of Reflect.ownKeys(value)) {
    const d = Object.getOwnPropertyDescriptor(value, k);
    if (typeof k !== "string" || !allowed.includes(k) || !("value" in d))
      throw new OpenLifuError("input");
    result[k] = d.value;
  }
  return result;
}
function integer(n, min, max) {
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new OpenLifuError("input");
  return n;
}

// src/integrations/openlifu/exports.ts
var obj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var str = (v) => typeof v === "string";
var num = (v) => typeof v === "number";
var bool = (v) => typeof v === "boolean";
var int = (v) => typeof v === "bigint" || typeof v === "number" && Number.isSafeInteger(v);
var list = (check) => (v) => Array.isArray(v) && v.every(check);
var tuple = (checks) => (v) => Array.isArray(v) && v.length === checks.length && checks.every((f, i) => f(v[i]));
var nullable = (check) => (v) => v === null || check(v);
var record = (check) => (v) => obj(v) && Object.values(v).every(check);
var schema = (checks) => (v) => obj(v) && Object.entries(checks).every(
  ([k, check]) => !Object.hasOwn(v, k) || check(v[k])
);
var vec3 = tuple([num, num, num]);
var pair = tuple([num, num]);
var matrix = tuple([
  tuple([num, num, num, num]),
  tuple([num, num, num, num]),
  tuple([num, num, num, num]),
  tuple([num, num, num, num])
]);
var transform = schema({ matrix, units: str });
var point = schema({
  id: str,
  name: str,
  radius: num,
  position: vec3,
  dims: tuple([str, str, str]),
  units: str
});
var pulse = schema({ frequency: num, amplitude: num, duration: num });
var sequence = schema({
  pulse_interval: num,
  pulse_count: int,
  pulse_train_interval: num,
  pulse_train_count: int
});
var quantity = (v) => num(v) || typeof v === "bigint";
var constraint = schema({
  operator: str,
  warning_value: nullable(
    (v) => quantity(v) || tuple([quantity, quantity])(v)
  ),
  error_value: nullable((v) => quantity(v) || tuple([quantity, quantity])(v))
});
var targetConstraint = schema({
  dim: str,
  name: str,
  units: str,
  min: num,
  max: num
});
var method = schema({ class: str, units: str, target_pressure: num });
var sim = schema({
  spacing: num,
  units: str,
  x_extent: pair,
  y_extent: pair,
  z_extent: pair,
  dt: num,
  t_end: num,
  c0: num,
  cfl: num,
  options: record(str)
});
var analysis = schema({
  standoff_sound_speed: num,
  standoff_density: num,
  ref_sound_speed: num,
  ref_density: num,
  mainlobe_aspect_ratio: vec3,
  mainlobe_radius: num,
  beamwidth_radius: num,
  sidelobe_radius: num,
  sidelobe_zmin: num,
  distance_units: str,
  param_constraints: record(constraint)
});
var fit = schema({
  units: str,
  transducer_steering_center_distance: num,
  steering_limits: tuple([pair, pair, pair]),
  pitch_range: pair,
  pitch_step: num,
  yaw_range: pair,
  yaw_step: num,
  planefit_dyaw_extent: num,
  planefit_dyaw_step: num,
  planefit_dpitch_extent: num,
  planefit_dpitch_step: num,
  top_n_candidates: int
});
var sensitivity = (v) => num(v) || list(pair)(v);
var element = schema({
  index: int,
  position: vec3,
  orientation: vec3,
  size: list(num),
  sensitivity,
  pin: int,
  units: str
});
var transducer = schema({
  id: str,
  name: str,
  elements: list(element),
  frequency: num,
  units: str,
  attrs: obj,
  registration_surface_filename: nullable(str),
  transducer_body_filename: nullable(str),
  standoff_transform: matrix,
  sensitivity,
  crosstalk_frac: num,
  crosstalk_dist: num,
  module_invert: list(bool)
});
var numericArray = (v) => Array.isArray(v) && v.every((x) => quantity(x) || numericArray(x));
var indexKeys = [
  "protocol_ids",
  "user_ids",
  "subject_ids",
  "transducer_ids",
  "session_ids",
  "run_ids",
  "volume_ids",
  "solution_ids",
  "photoscan_ids",
  "reference_numbers"
];
var schemas = {
  run: schema({
    id: nullable(str),
    name: nullable(str),
    success_flag: nullable(bool),
    note: nullable(str),
    session_id: nullable(str),
    solution_id: nullable(str)
  }),
  session: (v) => schema({
    id: nullable(str),
    subject_id: nullable(str),
    name: nullable(str),
    date_created: str,
    date_modified: str,
    protocol_id: nullable(str),
    volume_id: nullable(str),
    transducer_id: nullable(str),
    array_transform: transform,
    targets: list(point),
    markers: list(point),
    attrs: obj,
    virtual_fit_results: record(list(tuple([bool, transform]))),
    transducer_tracking_results: list(
      schema({
        photoscan_id: str,
        transducer_to_volume_transform: transform,
        photoscan_to_volume_transform: transform,
        transducer_to_volume_tracking_approved: bool,
        photoscan_to_volume_tracking_approved: bool
      })
    )
  })(v) && !Object.hasOwn(v, "volume"),
  protocol: schema({
    id: str,
    name: str,
    description: str,
    allowed_roles: list(str),
    pulse,
    sequence,
    focal_pattern: method,
    sim_setup: sim,
    delay_method: method,
    apod_method: method,
    seg_method: method,
    param_constraints: record(constraint),
    target_constraints: list(targetConstraint),
    analysis_options: analysis,
    virtual_fit_options: fit
  }),
  solution: schema({
    id: str,
    name: str,
    protocol_id: nullable(str),
    transducer: nullable(transducer),
    date_created: str,
    description: str,
    delays: nullable(numericArray),
    apodizations: nullable(numericArray),
    pulse,
    voltage: num,
    sequence,
    foci: list(point),
    target: nullable(point),
    simulation_result: str,
    approved: bool
  }),
  subject: schema({ id: nullable(str), name: nullable(str), attrs: obj }),
  user: schema({
    id: str,
    password_hash: str,
    roles: list(str),
    name: str,
    description: str
  }),
  volume: schema({ id: str, name: str, data_filename: str }),
  photoscan: schema({
    id: str,
    name: str,
    model_filename: nullable(str),
    texture_filename: nullable(str),
    mtl_filename: nullable(str),
    photoscan_approved: bool
  }),
  transducer,
  index: (v) => obj(v) && indexKeys.filter((k) => Object.hasOwn(v, k)).length === 1 && schema(Object.fromEntries(indexKeys.map((k) => [k, list(str)])))(v)
};
function relativePath(path) {
  if (!path || path.length > 4096 || /[\\:%?#\x00-\x20\x7f]/.test(path) || path.startsWith("/") || path.split("/").some((p) => !p || p === "." || p === ".."))
    return void 0;
  return path;
}
function references(kind, native, fileName) {
  const refs = [];
  const external = (field, value, format) => {
    if (typeof value === "string")
      refs.push(
        Object.freeze({
          field,
          storage: "external",
          nativePath: value,
          relativePath: relativePath(value),
          format
        })
      );
  };
  if (kind === "volume")
    external("data_filename", native.data_filename, "volume-unparsed");
  if (kind === "photoscan")
    for (const [field, format] of [
      ["model_filename", "mesh-unparsed"],
      ["texture_filename", "texture-unparsed"],
      ["mtl_filename", "material-unparsed"]
    ])
      external(field, native[field], format);
  const t = kind === "transducer" ? native : kind === "solution" && obj(native.transducer) ? native.transducer : void 0;
  if (t)
    for (const field of [
      "registration_surface_filename",
      "transducer_body_filename"
    ])
      external(
        (kind === "solution" ? "transducer." : "") + field,
        t[field],
        "mesh-unparsed"
      );
  if (kind === "solution") {
    if (typeof native.simulation_result === "string")
      refs.push(
        Object.freeze({
          field: "simulation_result",
          storage: "embedded-base64",
          format: "netcdf-unparsed"
        })
      );
    else if (fileName !== void 0) {
      const separator = Math.max(
        fileName.lastIndexOf("/"),
        fileName.lastIndexOf("\\")
      );
      const name = fileName.slice(separator + 1).split(".")[0] + ".nc";
      const parent = fileName.slice(0, separator + 1), path = parent + name;
      refs.push(
        Object.freeze({
          field: "simulation_result",
          storage: "conventional-companion",
          nativePath: path,
          relativePath: relativePath(path),
          format: "netcdf-unparsed"
        })
      );
    }
  }
  return Object.freeze(refs);
}
function textLimit(text, max) {
  if (typeof text !== "string") throw new OpenLifuError("input");
  if (text.length > max) throw new OpenLifuError("capacity");
  let n;
  try {
    n = utf8Length2(text);
  } catch {
    throw new OpenLifuError("format");
  }
  if (n > max) throw new OpenLifuError("capacity");
}
function exportOptions(kind, options) {
  if (typeof kind !== "string" || !Object.hasOwn(schemas, kind))
    throw new OpenLifuError("input");
  const o = fields(options, ["maxBytes", "maxValues", "maxDepth", "fileName"]), maxBytes = integer(
    o.maxBytes === void 0 ? 4194304 : o.maxBytes,
    1,
    67108864
  ), maxValues = integer(
    o.maxValues === void 0 ? 2e5 : o.maxValues,
    1,
    1e6
  ), maxDepth = integer(o.maxDepth === void 0 ? 32 : o.maxDepth, 1, 128);
  if (o.fileName !== void 0 && (typeof o.fileName !== "string" || !o.fileName.trim() || o.fileName.endsWith("/") || o.fileName.endsWith("\\") || o.fileName.length > 4096 || /[\x00-\x1f\x7f]/.test(o.fileName)))
    throw new OpenLifuError("input");
  return Object.freeze({
    maxBytes,
    maxValues,
    maxDepth,
    fileName: o.fileName
  });
}
function parseOpenLifuExport(kind, text, options = {}) {
  const o = exportOptions(kind, options), { maxBytes, maxValues, maxDepth } = o;
  textLimit(text, maxBytes);
  const native = parseBoundedJson(
    text,
    maxValues,
    maxDepth,
    (code) => new OpenLifuError(code),
    { unsafeIntegers: "bigint", nonFinite: "number" }
  );
  if (!schemas[kind](native)) throw new OpenLifuError("format");
  return Object.freeze({
    profile: "openlifu-planning-b3440921",
    kind,
    native,
    raw: text,
    references: references(
      kind,
      native,
      o.fileName
    )
  });
}
function* iterateOpenLifuLog(text, options = {}) {
  const o = fields(options, ["maxBytes", "maxLines"]), maxBytes = integer(
    o.maxBytes === void 0 ? 4194304 : o.maxBytes,
    1,
    67108864
  ), maxLines = integer(
    o.maxLines === void 0 ? 1e4 : o.maxLines,
    1,
    1e6
  );
  textLimit(text, maxBytes);
  let start = 0, line = 0;
  for (let i = 0; i < text.length; i++)
    if (text[i] === "\r" || text[i] === "\n") {
      const end = i, eol = text[i] === "\r" && text[i + 1] === "\n" ? "\r\n" : text[i];
      if (eol === "\r\n") i++;
      if (++line > maxLines) throw new OpenLifuError("capacity");
      yield Object.freeze({ line, text: text.slice(start, end), eol });
      start = i + 1;
    }
  if (start < text.length) {
    if (++line > maxLines) throw new OpenLifuError("capacity");
    yield Object.freeze({ line, text: text.slice(start), eol: "" });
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

// src/integrations/openlifu/export-device.ts
function openLifuExportDevice(kind, options = {}) {
  const o = exportOptions(kind, options);
  const route = {
    read: (c) => c.read(),
    select: (d) => d.native
  };
  return pullDevice({
    id: "openlifu-export:" + kind,
    transport: "file",
    routes: kind === "run" ? { profile: route, events: route } : { profile: route },
    isDone: () => true,
    connect(input, signal) {
      const setup = fields(input, ["text"]);
      if (typeof setup.text !== "string") throw new OpenLifuError("input");
      if (signal.aborted) throw new OpenLifuError("aborted");
      let document = parseOpenLifuExport(
        kind,
        setup.text,
        o
      );
      const current = () => {
        if (!document) throw new OpenLifuError("closed");
        return document;
      };
      return Object.freeze({
        get closed() {
          return !document;
        },
        get document() {
          return current();
        },
        read: async () => current(),
        close: () => {
          document = void 0;
          return Object.freeze({ released: true });
        }
      });
    }
  });
}
export {
  OpenLifuError,
  iterateOpenLifuLog,
  openLifuExportDevice,
  parseOpenLifuExport
};
