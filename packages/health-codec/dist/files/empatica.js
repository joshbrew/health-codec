// src/integrations/empatica/models.ts
var EmpaticaError = class extends Error {
  constructor(code, line = 0) {
    super(`Empatica: ${code} (${line})`);
    this.code = code;
    this.line = line;
    this.name = "EmpaticaError";
  }
  code;
  line;
};
var empaticaBiomarkers = {
  "accelerometers-std": { accelerometers_std_g: "g" },
  "actigraphy-counts": { count_x_axis: "count", count_y_axis: "count", count_z_axis: "count", vector_magnitude: "count" },
  "activity-classification": { activity_class: "code" },
  "activity-counts": { activity_counts: "count" },
  "activity-intensity": { activity_intensity: "code" },
  "body-position": { body_position_left: "code", body_position_right: "code" },
  "double-support": { double_support_in_gait: "%", initial_double_support_in_gait: "%", terminal_double_support_in_gait: "%" },
  eda: { eda_scl_usiemens: "uS" },
  "gait-speed": { gait_speed_mps: "m/s" },
  mets: { met: "MET" },
  prv: { prv_rmssd_ms: "ms" },
  "pulse-rate": { pulse_rate_bpm: "bpm" },
  "respiratory-rate": { respiratory_rate_brpm: "breaths/min" },
  "sleep-detection": { sleep_detection_stage: "code" },
  spo2: { spo2_percentage: "%" },
  "stance-time": { stance_time_s: "s", stance_time_right_s: "s", stance_time_left_s: "s" },
  "stance-time-asymmetry": { stance_time_asymmetry_s: "s" },
  "step-counts": { step_counts: "count" },
  "step-length": { step_length_m: "m", step_length_right_m: "m", step_length_left_m: "m" },
  "step-length-asymmetry": { step_length_asymmetry_m: "m" },
  /** The manual spells the right/left time columns *_m; its unit is seconds. These keys intentionally match the source. */
  "step-time": { step_time_s: "s", step_time_right_m: "s", step_time_left_m: "s" },
  "step-time-asymmetry": { step_time_asymmetry_s: "s" },
  "step-time-std": { step_time_std_s: "s" },
  "step-time-variance": { step_time_variance_s: "s2" },
  "stride-length": { stride_length_m: "m" },
  "stride-time": { stride_time_s: "s" },
  "swing-time": { swing_time_s: "s", swing_time_right_s: "s", swing_time_left_s: "s" },
  "swing-time-asymmetry": { swing_time_asymmetry_s: "s" },
  temperature: { temperature_celsius: "degC" },
  "wearing-detection": { wearing_detection_percentage: "%" }
};
for (const spec of Object.values(empaticaBiomarkers)) Object.freeze(spec);
Object.freeze(empaticaBiomarkers);

// src/integrations/empatica/files.ts
import { readCsv, readCsvStream, CsvImportError } from "./csv.js";
import { fileBytes } from "./binary.js";
var limit = (n, min, max) => {
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new EmpaticaError("input");
  return n;
};
var numeric = (s, line) => {
  if (s === void 0 || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s.trim())) throw new EmpaticaError("format", line);
  const n = Number(s);
  if (!Number.isFinite(n)) throw new EmpaticaError("format", line);
  return n;
};
async function* rows(input, options) {
  try {
    if (typeof input === "string" || input instanceof Uint8Array) {
      yield* readCsv(input, options);
      return;
    }
    if (typeof Blob !== "undefined" && input instanceof Blob) {
      yield* readCsvStream(input.stream(), options);
      return;
    }
    if (input && typeof input.read === "function") {
      const source = input, size = source.size;
      if (!Number.isSafeInteger(size) || size < 0) throw new EmpaticaError("input");
      if (size > (options.maxBytes ?? 16 * 1024 ** 2)) throw new EmpaticaError("capacity");
      const chunks = async function* () {
        for (let offset = 0; offset < size; offset += 65536) {
          if (options.signal?.aborted) throw new EmpaticaError("aborted");
          yield await fileBytes(source, offset, Math.min(65536, size - offset), options.signal);
        }
      };
      yield* readCsvStream(chunks(), options);
      return;
    }
    yield* readCsvStream(input, options);
  } catch (e) {
    if (e instanceof CsvImportError) throw new EmpaticaError(["input", "format", "capacity", "aborted"].includes(e.code) ? e.code : "source", e.line);
    if (e instanceof EmpaticaError) throw e;
    throw new EmpaticaError("source");
  }
}
async function* readEmpaticaE4(input, kind, options = {}) {
  if (!["ACC", "BVP", "EDA", "TEMP", "HR", "IBI"].includes(kind)) throw new EmpaticaError("input");
  const o = { ...options }, batchSize = limit(o.batchSize ?? 256, 1, 4096), axes = kind === "ACC" ? 3 : 1;
  let header, start, first = 0, pending = [], headerRows = [], previousOffset = -Infinity;
  let samples = [], detections = [];
  const flush = () => {
    const count = pending.length, rawRows = Object.freeze(pending);
    pending = [];
    let batch;
    if (kind === "IBI") {
      batch = { type: "intervals", kind, header, firstDetectionIndex: first, detections: Object.freeze(detections), rawRows };
      detections = [];
    } else {
      batch = { type: "samples", kind, header, firstSampleIndex: first, values: kind === "ACC" ? new Int32Array(samples) : new Float64Array(samples), channels: kind === "ACC" ? ["x", "y", "z"] : ["value"], unit: kind === "ACC" ? "ADC-count" : kind === "BVP" ? "vendor-BVP" : kind === "EDA" ? "uS" : kind === "TEMP" ? "degC" : "bpm", rawRows };
      samples = [];
    }
    first += count;
    return batch;
  };
  for await (const event of rows(input, { ...o, kind: "empatica-e4", header: false, columnPolicy: "preserve-ragged", maxColumns: o.maxColumns ?? 3 })) {
    if (event.type !== "row") continue;
    const cells = event.cells, line = event.lineStart;
    if (start === void 0) {
      if (kind === "IBI") {
        if (cells.length !== 2 || cells[1].trim() !== "IBI") throw new EmpaticaError("format", line);
      } else if (cells.length !== axes) throw new EmpaticaError("format", line);
      start = numeric(cells[0], line);
      if (start < 0) throw new EmpaticaError("format", line);
      if (kind !== "IBI" && cells.some((s) => numeric(s, line) !== start)) throw new EmpaticaError("format", line);
      headerRows.push(cells);
      if (kind === "IBI") header = { kind, timestampStartSeconds: start, sampleRateHz: void 0, rawRows: Object.freeze(headerRows) };
      continue;
    }
    if (!header) {
      if (cells.length !== axes) throw new EmpaticaError("format", line);
      const rate = numeric(cells[0], line);
      if (rate <= 0 || rate > 1e6 || cells.some((s) => numeric(s, line) !== rate)) throw new EmpaticaError("format", line);
      headerRows.push(cells);
      header = { kind, timestampStartSeconds: start, sampleRateHz: rate, rawRows: Object.freeze(headerRows) };
      continue;
    }
    if (kind === "IBI") {
      if (cells.length !== 2) throw new EmpaticaError("format", line);
      const offsetSeconds = numeric(cells[0], line), intervalSeconds = numeric(cells[1], line);
      if (offsetSeconds < 0 || offsetSeconds < previousOffset || intervalSeconds <= 0) throw new EmpaticaError("format", line);
      previousOffset = offsetSeconds;
      detections.push({ offsetSeconds, intervalSeconds });
    } else {
      if (cells.length !== axes) throw new EmpaticaError("format", line);
      for (const cell of cells) {
        const n = numeric(cell, line);
        if (kind === "ACC" && (!Number.isInteger(n) || n < -2147483648 || n > 2147483647)) throw new EmpaticaError("format", line);
        samples.push(n);
      }
    }
    pending.push(cells);
    if (pending.length >= batchSize) yield flush();
  }
  if (!header) throw new EmpaticaError("format");
  if (pending.length) yield flush();
}
function empaticaE4AccelerationG(batch) {
  if (batch.kind !== "ACC" || batch.type !== "samples" || !(batch.values instanceof Int32Array)) throw new EmpaticaError("input");
  return Float64Array.from(batch.values, (n) => n / 64);
}
async function* readEmpaticaBiomarker(input, kind, options = {}) {
  if (!Object.hasOwn(empaticaBiomarkers, kind)) throw new EmpaticaError("input");
  const o = { ...options };
  let columns, indices = /* @__PURE__ */ new Map();
  for await (const event of rows(input, { ...o, kind: "empatica-biomarker", header: true, columnPolicy: "strict" })) {
    if (event.type === "header") {
      columns = event.columns;
      indices = new Map(columns.map((c, i) => [c, i]));
      if (indices.size !== columns.length || ["timestamp_unix", "timestamp_iso", "participant_full_id", "missing_value_reason"].some((k) => !indices.has(k)) || !Object.keys(empaticaBiomarkers[kind]).some((k) => indices.has(k))) throw new EmpaticaError("format");
      continue;
    }
    if (!columns) throw new EmpaticaError("format", event.lineStart);
    const get = (key) => event.cells[indices.get(key)], timestampUnixMs = numeric(get("timestamp_unix"), event.lineStart);
    if (!Number.isSafeInteger(timestampUnixMs) || timestampUnixMs < 0 || !get("timestamp_iso") || !get("participant_full_id")) throw new EmpaticaError("format", event.lineStart);
    const values = /* @__PURE__ */ Object.create(null), spec = empaticaBiomarkers[kind];
    for (const field of Object.keys(spec)) if (indices.has(field)) values[field] = get(field).trim() === "" ? null : spec[field] === "code" && kind !== "sleep-detection" ? get(field) : numeric(get(field), event.lineStart);
    yield { kind, timestampUnixMs, timestampIso: get("timestamp_iso"), participantFullId: get("participant_full_id"), missingValueReason: get("missing_value_reason") || void 0, values, columns, rawCells: event.cells, line: event.lineStart };
  }
}
function readEmpaticaTable(input, options = {}) {
  return rows(input, { ...options, kind: "empatica-table", header: options.header ?? true });
}

// src/integrations/empatica/raw.ts
import { readAvro } from "./avro.js";
var object = (v) => !!v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Uint8Array);
var fail = () => {
  throw new EmpaticaError("format");
};
function numbers(v, integer = false) {
  if (!Array.isArray(v) || v.some((x) => typeof x !== "number" || integer && (!Number.isInteger(x) || x < -2147483648 || x > 2147483647))) fail();
}
function validateEmbracePlusRecord(value) {
  if (!object(value) || !object(value.rawData)) fail();
  const raw = value.rawData;
  for (const key of ["accelerometer", "gyroscope", "temperature", "eda", "bvp", "steps"]) {
    const sensor = raw[key];
    if (sensor === void 0 || sensor === null) continue;
    if (!object(sensor)) fail();
    const s = sensor;
    if (typeof s.timestampStart !== "bigint" || s.timestampStart < 0n || typeof s.samplingFrequency !== "number" || !Number.isFinite(s.samplingFrequency) || s.samplingFrequency < 0) fail();
    let size;
    if (key === "accelerometer" || key === "gyroscope") {
      numbers(s.x, true);
      numbers(s.y, true);
      numbers(s.z, true);
      if (s.x.length !== s.y.length || s.y.length !== s.z.length || !object(s.imuParams)) fail();
      size = s.x.length;
      const p = s.imuParams;
      if (["physicalMin", "physicalMax", "digitalMin", "digitalMax"].some((k) => !Number.isInteger(p[k]) || p[k] < -2147483648 || p[k] > 2147483647)) fail();
    } else {
      numbers(s.values, key === "steps");
      size = s.values.length;
    }
    if (size && s.samplingFrequency === 0) fail();
  }
  for (const [key, field] of [["tags", "tagsTimeMicros"], ["systolicPeaks", "peaksTimeNanos"]]) {
    const sensor = raw[key];
    if (sensor === void 0 || sensor === null) continue;
    if (!object(sensor) || !Array.isArray(sensor[field]) || sensor[field].some((x) => typeof x !== "bigint" || x < 0n)) fail();
  }
}
async function* readEmbracePlus(input, options = {}) {
  let header;
  for await (const event of readAvro(input, options)) {
    if (event.type === "header") {
      header = event;
      continue;
    }
    if (!header) fail();
    for (const record of event.records) validateEmbracePlusRecord(record);
    yield { ...event, records: event.records, header };
  }
}
function embracePlusSensors(block, sensor) {
  return block.records.flatMap((record) => record.rawData[sensor] == null ? [] : [record.rawData[sensor]]);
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

// src/integrations/empatica/device.ts
function fileDevice(id, routes) {
  const names = Object.keys(routes);
  if (!names.length || names.some((k) => !Object.hasOwn(healthGetters, k))) throw new EmpaticaError("input");
  let active;
  const streams = {}, getters = {};
  for (const metric of names) {
    const route = routes[metric];
    const stream = async function* (_request, context) {
      const state = active;
      if (!state || state.session !== context.session || state.session.closed) throw new EmpaticaError("closed");
      if (state.busy) throw new EmpaticaError("busy");
      if (context.signal.aborted) throw new EmpaticaError("aborted");
      state.busy = true;
      const life = new AbortController(), abort = () => life.abort();
      context.signal.addEventListener("abort", abort, { once: true });
      state.life.signal.addEventListener("abort", abort, { once: true });
      try {
        for await (const batch of route(life.signal)) {
          if (life.signal.aborted) throw new EmpaticaError("aborted");
          yield healthReading(batch);
        }
        if (life.signal.aborted) throw new EmpaticaError("aborted");
      } finally {
        life.abort();
        state.busy = false;
        context.signal.removeEventListener("abort", abort);
        state.life.signal.removeEventListener("abort", abort);
      }
    };
    streams[metric] = stream;
    getters[healthGetters[metric]] = async (request, context) => {
      const iterator = stream(request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new EmpaticaError("empty");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  return Object.freeze({
    id,
    transport: "file",
    ...getters,
    streams: Object.freeze(streams),
    api: Object.freeze({ route: "file" }),
    async setup(_input, context) {
      if (active && !active.session.closed) throw new EmpaticaError("busy");
      if (context.signal.aborted) throw new EmpaticaError("aborted");
      const life = new AbortController(), session = Object.freeze({ route: "file", get closed() {
        return life.signal.aborted;
      } });
      active = { session, life, busy: false };
      return healthReady(session);
    },
    async disconnect(context) {
      if (active?.session === context.session) active.life.abort();
    }
  });
}
var e4Metrics = { ACC: "accelerometer", BVP: "ppg", EDA: "eda", TEMP: "temperature", HR: "heartRate", IBI: "hrv" };
function empaticaE4Device(files, options = {}) {
  const pinned = { ...options }, routes = {};
  for (const [key, open] of Object.entries(files)) {
    if (!Object.hasOwn(e4Metrics, key) || typeof open !== "function") throw new EmpaticaError("input");
    const kind = key;
    routes[e4Metrics[kind]] = async function* (signal) {
      yield* readEmpaticaE4(await open(signal), kind, { ...pinned, signal });
    };
  }
  return fileDevice("empatica:e4-export", routes);
}
function empaticaBiomarkerDevice(mapping, options = {}) {
  const pinned = { ...options }, routes = {};
  for (const [metric, spec] of Object.entries(mapping)) {
    if (!spec || typeof spec.open !== "function") throw new EmpaticaError("input");
    const { open, kind } = spec;
    routes[metric] = async function* (signal) {
      yield* readEmpaticaBiomarker(await open(signal), kind, { ...pinned, signal });
    };
  }
  return fileDevice("empatica:biomarkers", routes);
}
function empaticaRawDevice(metrics, open, options = {}) {
  const allowed = ["ppg", "accelerometer", "gyroscope", "eda", "temperature", "steps", "hrv", "events"], pinned = { ...options }, routes = {};
  if (!Array.isArray(metrics) || new Set(metrics).size !== metrics.length || typeof open !== "function" || metrics.some((m) => !allowed.includes(m))) throw new EmpaticaError("input");
  for (const metric of metrics) routes[metric] = async function* (signal) {
    yield* readEmbracePlus(await open(signal), { ...pinned, signal });
  };
  return fileDevice("empatica:embraceplus-raw", routes);
}

// src/integrations/empatica/reports.ts
var daily = ["participant_full_id", "device_sn", "date", "timezone_offset_s", "weekday"];
var empaticaReportColumns = {
  "actigraphy-report": [...daily, "daily_steps", "locomotion_time_min", "movement_time_min", "pa_sedentary_min", "pa_light_min", "pa_moderate_min", "pa_vigorous_min", "non-sedentary_time_min", "mvpa_min", "left_arm_angle_90-180_degrees_time_min", "right_arm_angle_90-180_degrees_time_min", "m6min_met"],
  "autonomic-arousal-report": ["participant_full_id", "device_sn", "autonomic_arousal_peak_time_unix", "autonomic_arousal_peak_time_iso"],
  "extended-actigraphy-report": [...daily, "distance_km", "calories_kcal"],
  "gait-features-report": [...daily, "walked_distance_km", "walked_daily_steps", "gait_speed_95th_centile_mps", "step_time_mean_s", "step_time_right_mean_s", "step_time_left_mean_s", "step_time_asymmetry_mean_s", "step_length_mean_m", "step_length_right_mean_m", "step_length_left_mean_m", "step_length_asymmetry_mean_m", "stance_time_mean_s", "stance_time_right_mean_s", "stance_time_left_mean_s", "stance_time_asymmetry_mean_s", "swing_time_mean_s", "swing_time_right_mean_s", "swing_time_left_mean_s", "swing_time_asymmetry_mean_s", "double_support_in_gait_mean", "initial_double_support_in_gait_mean", "terminal_double_support_in_gait_mean", "daily_walking_bouts"],
  "health-metrics-report": [
    ...daily,
    "temperature_mean_celsius",
    "temperature_std_celsius",
    "temperature_p01_celsius",
    "temperature_p25_celsius",
    "temperature_p50_celsius",
    "temperature_p75_celsius",
    "temperature_p99_celsius",
    "temperature_coverage_min",
    "pulse_rate_mean_bpm",
    "pulse_rate_std_bpm",
    "pulse_rate_p01_bpm",
    "pulse_rate_p25_bpm",
    "pulse_rate_p50_bpm",
    "pulse_rate_p75_bpm",
    "pulse_rate_p99_bpm",
    "pulse_rate_coverage_min",
    "prv_rmssd_mean_ms",
    "prv_rmssd_std_ms",
    "prv_rmssd_p01_ms",
    "prv_rmssd_p25_ms",
    "prv_rmssd_p50_ms",
    "prv_rmssd_p75_ms",
    "prv_rmssd_p99_ms",
    "prv_rmssd_coverage_min",
    "eda_scl_mean_usiemens",
    "eda_scl_std_usiemens",
    "eda_scl_p01_usiemens",
    "eda_scl_p25_usiemens",
    "eda_scl_p50_usiemens",
    "eda_scl_p75_usiemens",
    "eda_scl_p99_usiemens",
    "eda_scl_coverage_min",
    "respiratory_rate_mean_brpm",
    "respiratory_rate_std_brpm",
    "respiratory_rate_p01_brpm",
    "respiratory_rate_p25_brpm",
    "respiratory_rate_p50_brpm",
    "respiratory_rate_p75_brpm",
    "respiratory_rate_p99_brpm",
    "respiratory_rate_coverage_min",
    "spo2_mean_percentage",
    "spo2_std_percentage",
    "spo2_p01_percentage",
    "spo2_p25_percentage",
    "spo2_p50_percentage",
    "spo2_p75_percentage",
    "spo2_p99_percentage",
    "spo2_coverage_min"
  ],
  "6mwt-report": ["participant_full_id", "device_sn", "timezone_offset_s", "6mwt_start_time_unix", "6mwt_start_time_iso", "6mwt_stop_time_unix", "6mwt_stop_time_iso", "6mwt_steps", "6mwt_gait_speed_mps", "6mwt_distance_m", "6mwt_PR_bpm"],
  "seizure-report": ["participant_full_id", "device_sn", "seizure_time_unix", "seizure_time_iso", "type"],
  "sleep-report": ["participant_full_id", "device_sn", "date", "weekday", "time_in_bed_start_time_unix", "time_in_bed_start_time_iso", "time_in_bed_stop_time_unix", "time_in_bed_stop_time_iso", "sleep_onset_latency_min", "total_sleep_time_min", "wake_after_sleep_onset_min", "time_in_bed_duration_min", "interruptions_count", "wake_bouts", "sleep_efficiency_percentage", "sleep_fragmentation_percentage"],
  "wearing-detection-report": ["participant_full_id", "date_utc", "weekday", "device_worn_correctly_min", "device_not_worn_correctly_min", "device_not_recording_min", "status", "monitoring_start_date_utc", "monitoring_end_date_utc"],
  demographics: ["participant_full_id", "year_of_birth", "height_in_cm", "weight_in_kg", "sex_M/F"],
  metadata: ["timestamp_unix", "timestamp_iso", "time_offset", "timezone_location", "mobile_platform", "mobile_platform_version", "mobile_app_version", "algo_version", "embrace_fw_version", "cdp_version"]
};
for (const fields of Object.values(empaticaReportColumns)) Object.freeze(fields);
Object.freeze(empaticaReportColumns);
async function* readEmpaticaReport(input, kind, options = {}) {
  if (!Object.hasOwn(empaticaReportColumns, kind)) throw new EmpaticaError("input");
  let columns, indices = /* @__PURE__ */ new Map();
  for await (const event of readEmpaticaTable(input, options)) {
    if (event.type === "header") {
      columns = event.columns;
      for (const [i, c] of columns.entries()) {
        const existing = indices.get(c);
        if (existing) existing.push(i);
        else indices.set(c, [i]);
      }
      if (!empaticaReportColumns[kind].some((k) => indices.has(k))) throw new EmpaticaError("format");
      continue;
    }
    if (!columns) throw new EmpaticaError("format", event.lineStart);
    const fields = /* @__PURE__ */ Object.create(null);
    for (const name of empaticaReportColumns[kind]) {
      const positions = indices.get(name);
      if (positions) fields[name] = positions.map((i) => event.cells[i]);
    }
    yield { kind, fields, columns, rawCells: event.cells, line: event.lineStart };
  }
}
export {
  EmpaticaError,
  embracePlusSensors,
  empaticaBiomarkerDevice,
  empaticaBiomarkers,
  empaticaE4AccelerationG,
  empaticaE4Device,
  empaticaRawDevice,
  empaticaReportColumns,
  readEmbracePlus,
  readEmpaticaBiomarker,
  readEmpaticaE4,
  readEmpaticaReport,
  readEmpaticaTable,
  validateEmbracePlusRecord
};
