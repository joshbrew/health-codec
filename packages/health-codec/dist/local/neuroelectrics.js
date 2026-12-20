// src/integrations/neuroelectrics/types.ts
var NeuroelectricsError = class extends Error {
  constructor(code, line = 0) {
    super(`Neuroelectrics import failed: ${code} (line ${line})`);
    this.code = code;
    this.line = line;
    this.name = "NeuroelectricsError";
  }
  code;
  line;
};

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}
function utf8(bytes, offset = 0) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new HealthImportError("format", offset);
  }
}

// src/integrations/neuroelectrics/info.ts
function neInteger(n, min, max) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NeuroelectricsError("input");
  return n;
}
function neText(s) {
  if (typeof s !== "string" || !s.length || s.length > 256 || /[\x00-\x1f\x7f]/.test(s))
    throw new NeuroelectricsError("input");
  return s;
}
function readNeuroelectricsInfo(input, options = {}) {
  const max = neInteger(options.maxBytes ?? 262144, 1, 1048576);
  let text;
  try {
    if (typeof input === "string") {
      if (input.length > max || utf8Length(input) > max)
        throw new NeuroelectricsError("capacity");
      text = input;
    } else {
      if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
        throw new NeuroelectricsError("input");
      if (input.byteLength > max) throw new NeuroelectricsError("capacity");
      text = utf8(new Uint8Array(input));
    }
  } catch (e) {
    throw e instanceof NeuroelectricsError ? e : new NeuroelectricsError("format");
  }
  if (text.includes("\0")) throw new NeuroelectricsError("format");
  const fields = [], montage = [];
  const result = {}, seen = /* @__PURE__ */ new Set(), channels = /* @__PURE__ */ new Set();
  const strings = {
    "Device class": "deviceClass",
    "Device ID": "deviceId",
    "Device MAC": "deviceId",
    "Communication type": "communicationType",
    "Software's version": "softwareVersion",
    "NIC version": "softwareVersion",
    "Firmware's version": "firmwareVersion",
    "Firmware version": "firmwareVersion",
    "EEG units": "eegUnit",
    "Accelerometer units": "accelerometerUnit",
    "Info Version": "infoVersion",
    "Operative system": "operatingSystem",
    "SDCard Filename": "sdCardFilename",
    "Additional channel": "additionalChannel",
    "Additional channel status": "additionalChannel",
    "Number of packets lost": "packetLoss"
  };
  const numbers = {
    "Number of EEG channels": "eegChannels",
    "Number of records of EEG": "eegRecords",
    "EEG sampling rate": "eegSamplingRateHz",
    "Effective EEG sampling rate": "effectiveEegSamplingRateHz",
    "Number of channels of Accelerometer": "accelerometerChannels",
    "Accelerometer sampling rate": "accelerometerSamplingRateHz",
    "StartDate (firstEEGtimestamp)": "startTimestampMs",
    "StartDate (first EEG timestamp)": "startTimestampMs",
    "Total number of channels": "totalChannels",
    "EEG recording configured duration (s)": "configuredDurationSeconds"
  };
  const filterNames = {
    "Line filter status": "line",
    "FIR filter status": "fir",
    "EOG correction filter status": "eogCorrection",
    "Reference filter status": "reference"
  }, filters = {};
  for (const [index, line] of text.split(/\r\n|\n|\r/).entries()) {
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim(), value = line.slice(colon + 1).trim();
    fields.push(Object.freeze({ key, value, line: index + 1 }));
    const match = /^Channel\s+(\d+)$/.exec(key);
    if (match) {
      const channel = Number(match[1]);
      if (!Number.isSafeInteger(channel) || channel < 1 || channel > 256 || channels.has(channel) || !value || value.length > 256)
        throw new NeuroelectricsError("format", index + 1);
      channels.add(channel);
      montage.push(Object.freeze({ channel, label: value }));
      continue;
    }
    const isString = Object.hasOwn(strings, key), isNumber = Object.hasOwn(numbers, key);
    if (Object.hasOwn(filterNames, key)) {
      const name = filterNames[key];
      if (Object.hasOwn(filters, name) || !value || value.length > 256)
        throw new NeuroelectricsError("format", index + 1);
      filters[name] = value;
      continue;
    }
    const target = (isString ? strings[key] : void 0) ?? (isNumber ? numbers[key] : void 0) ?? (key === "Accelerometer data" ? "accelerometerEnabled" : void 0);
    if (!target) continue;
    if (seen.has(target)) throw new NeuroelectricsError("format", index + 1);
    seen.add(target);
    if (isString) {
      if (!value || value.length > 256)
        throw new NeuroelectricsError("format", index + 1);
      result[target] = value;
    } else if (target === "accelerometerEnabled") {
      if (value !== "ON" && value !== "OFF")
        throw new NeuroelectricsError("format", index + 1);
      result[target] = value === "ON";
    } else {
      const rate = target.endsWith("RateHz"), duration = target === "configuredDurationSeconds", match2 = rate ? /^([0-9]+(?:\.[0-9]+)?)\s+Samples\/second$/.exec(value) : duration ? /^(\d+(?:\.\d+)?)$/.exec(value) : /^(-?\d+)$/.exec(value);
      const number = match2 ? Number(match2[1]) : NaN;
      if (!Number.isFinite(number) || (rate ? number <= 0 || number > 1e6 : duration ? number < 0 : !Number.isSafeInteger(number) || target !== "startTimestampMs" && number < 0))
        throw new NeuroelectricsError("format", index + 1);
      result[target] = number;
    }
  }
  return Object.freeze({
    ...result,
    text,
    fields: Object.freeze(fields),
    montage: Object.freeze(montage),
    filters: Object.freeze(filters)
  });
}

// src/files/csv.ts
var CsvImportError = class extends Error {
  code;
  line;
  constructor(code, line = 0) {
    super(`CSV import failed: ${code} (line ${line})`);
    this.name = "CsvImportError";
    this.code = code;
    this.line = line;
  }
};
var integer = (v, min, max) => {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CsvImportError("input");
  return v;
};
function settings(o, stream = false) {
  if (!o || typeof o.kind !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(o.kind) || o.delimiter !== void 0 && ![",", ";", "	"].includes(o.delimiter) || o.header !== void 0 && typeof o.header !== "boolean" || o.columnPolicy !== void 0 && !["strict", "preserve-ragged"].includes(o.columnPolicy)) throw new CsvImportError("input");
  return { kind: o.kind, delimiter: o.delimiter ?? ",", header: o.header !== false, columnPolicy: o.columnPolicy ?? "strict", maxBytes: integer(o.maxBytes ?? 16 * 1024 * 1024, 1, stream ? 8 * 1024 ** 3 : 64 * 1024 * 1024), maxRows: integer(o.maxRows ?? 1e6, 1, stream ? 1e9 : 2e6), maxChunkBytes: integer(o.maxChunkBytes ?? 64 * 1024 ** 2, 1, 64 * 1024 ** 2), maxColumns: integer(o.maxColumns ?? 512, 1, 4096), maxCellChars: integer(o.maxCellChars ?? 65536, 1, 1048576), maxRowChars: integer(o.maxRowChars ?? 524288, 1, 4194304), signal: o.signal };
}
function lexer(o) {
  let line = 1, start = 1, row = 0, width, cell = "", cells = [], mode = "start", pendingCR = false, quotedCR = false, first = true, touched = false, rowChars = 0, ended = false;
  const append = (c) => {
    cell += c;
    if (cell.length > o.maxCellChars) throw new CsvImportError("capacity", line);
  };
  const field = () => {
    if (cells.length >= o.maxColumns) throw new CsvImportError("capacity", line);
    cells.push(cell);
    cell = "";
    mode = "start";
  };
  function record() {
    field();
    const values = Object.freeze(cells);
    cells = [];
    touched = false;
    rowChars = 0;
    if (width === void 0) {
      width = values.length;
      if (o.header) return { type: "header", kind: o.kind, columns: values };
    }
    if (o.columnPolicy === "strict" && values.length !== width) throw new CsvImportError("format", start);
    if (row >= o.maxRows) throw new CsvImportError("capacity", start);
    return { type: "row", kind: o.kind, rowIndex: row++, lineStart: start, lineEnd: line, cells: values };
  }
  function* write(text) {
    if (ended) throw new CsvImportError("input");
    for (let i = 0; i < text.length; i++) {
      if (o.signal?.aborted) throw new CsvImportError("aborted", line);
      const c = text[i];
      if (first) {
        first = false;
        if (c === "\uFEFF") continue;
      }
      if (c === "\0") throw new CsvImportError("format", line);
      if (pendingCR) {
        pendingCR = false;
        if (c === "\n") {
          start = line;
          continue;
        }
      }
      if (++rowChars > o.maxRowChars) throw new CsvImportError("capacity", line);
      touched = true;
      if (mode === "quoted") {
        if (c === '"') {
          mode = "after";
          quotedCR = false;
        } else {
          append(c);
          if (c === "\r") {
            line++;
            quotedCR = true;
          } else {
            if (c === "\n" && !quotedCR) line++;
            quotedCR = false;
          }
        }
        continue;
      }
      if (mode === "after" && c === '"') {
        append('"');
        mode = "quoted";
        continue;
      }
      if (c === o.delimiter) {
        field();
        continue;
      }
      if (c === "\r" || c === "\n") {
        yield record();
        line++;
        start = line;
        if (c === "\r") pendingCR = true;
        continue;
      }
      if (mode === "after" || c === '"' && mode !== "start") throw new CsvImportError("format", line);
      if (c === '"') mode = "quoted";
      else {
        append(c);
        mode = "plain";
      }
    }
  }
  function* finish() {
    if (ended) throw new CsvImportError("input");
    ended = true;
    if (o.signal?.aborted) throw new CsvImportError("aborted", line);
    if (mode === "quoted") throw new CsvImportError("format", line);
    if (touched || cells.length || cell.length) yield record();
    if (width === void 0) throw new CsvImportError("format", line);
  }
  return { write, finish };
}
async function* readCsvStream(input, options) {
  const o = settings(options, true);
  if (o.signal?.aborted) throw new CsvImportError("aborted");
  const l = lexer(o), decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let bytes = 0;
  try {
    for await (const chunk of input) {
      if (o.signal?.aborted) throw new CsvImportError("aborted");
      if (!(chunk instanceof Uint8Array) || typeof SharedArrayBuffer !== "undefined" && chunk.buffer instanceof SharedArrayBuffer) throw new CsvImportError("input");
      bytes += chunk.byteLength;
      if (bytes > o.maxBytes) throw new CsvImportError("capacity");
      if (chunk.byteLength > o.maxChunkBytes) throw new CsvImportError("capacity");
      const owned = new Uint8Array(chunk);
      for (let i = 0; i < owned.length; i += 32768) yield* l.write(decoder.decode(owned.subarray(i, i + 32768), { stream: true }));
    }
    yield* l.write(decoder.decode());
    yield* l.finish();
  } catch (e) {
    throw e instanceof CsvImportError ? e : new CsvImportError("format");
  }
}

// src/integrations/neuroelectrics/easy.ts
function validateNeuroelectricsLayout(input) {
  if (!input || !Array.isArray(input.eeg) || input.eeg.length < 1 || input.eeg.length > 256)
    throw new NeuroelectricsError("input");
  const eeg = Object.freeze(
    Array.from(input.eeg, (c) => Object.freeze({ label: neText(c?.label) }))
  );
  if (input.accelerometer !== void 0 && (!input.accelerometer || typeof input.accelerometer !== "object") || input.additional !== void 0 && (!input.additional || typeof input.additional !== "object"))
    throw new NeuroelectricsError("input");
  const accelerometer = input.accelerometer === void 0 ? void 0 : Object.freeze({ unit: neText(input.accelerometer.unit) });
  const additional = input.additional === void 0 ? void 0 : Object.freeze({
    label: neText(input.additional.label),
    ...input.additional.unit === void 0 ? {} : { unit: neText(input.additional.unit) }
  });
  const info = input.info === void 0 ? void 0 : readNeuroelectricsInfo(input.info.text);
  const rate = input.sampleRateHz ?? info?.eegSamplingRateHz;
  if (rate !== void 0 && (!Number.isFinite(rate) || rate <= 0 || rate > 1e6))
    throw new NeuroelectricsError("input");
  if (info && (info.eegChannels !== void 0 && info.eegChannels !== eeg.length || info.eegUnit !== void 0 && info.eegUnit !== "nV" || info.eegSamplingRateHz !== void 0 && rate !== info.eegSamplingRateHz || info.accelerometerEnabled !== void 0 && info.accelerometerEnabled !== !!accelerometer || accelerometer && (info.accelerometerChannels !== void 0 && info.accelerometerChannels !== 3 || info.accelerometerUnit !== void 0 && info.accelerometerUnit !== accelerometer.unit) || info.montage.some(
    (c) => c.channel > eeg.length || c.label !== eeg[c.channel - 1].label
  )))
    throw new NeuroelectricsError("format");
  return Object.freeze({
    eeg,
    ...accelerometer ? { accelerometer } : {},
    ...additional ? { additional } : {},
    ...rate === void 0 ? {} : { sampleRateHz: rate },
    ...info ? { info } : {}
  });
}
function columns(layout) {
  const out = layout.eeg.map((c) => ({
    column: 0,
    label: c.label,
    kind: "eeg",
    unit: "nV"
  }));
  if (layout.accelerometer)
    for (const axis of ["x", "y", "z"])
      out.push({
        column: 0,
        label: axis,
        kind: "accelerometer",
        unit: layout.accelerometer.unit
      });
  if (layout.additional)
    out.push({ column: 0, ...layout.additional, kind: "additional" });
  out.push(
    { column: 0, label: "marker", kind: "marker" },
    { column: 0, label: "timestamp", kind: "timestamp", unit: "ms" }
  );
  return out.map((c, column) => ({ ...c, column }));
}
async function* chunks(input, max, signal) {
  if (signal?.aborted) throw new NeuroelectricsError("aborted");
  if (typeof input === "string") {
    for (let at = 0; at < input.length; at += max) {
      if (signal?.aborted) throw new NeuroelectricsError("aborted");
      const part = input.slice(at, at + max);
      if (/[^\x00-\x7f]/.test(part)) throw new NeuroelectricsError("format");
      yield new TextEncoder().encode(part);
    }
  } else if (input instanceof Uint8Array) {
    if (!(input.buffer instanceof ArrayBuffer))
      throw new NeuroelectricsError("input");
    const owned = new Uint8Array(input);
    if (owned.some((n) => n > 127)) throw new NeuroelectricsError("format");
    for (let at = 0; at < owned.length; at += max)
      yield owned.subarray(at, at + max);
  } else {
    if (!input || typeof input[Symbol.asyncIterator] !== "function")
      throw new NeuroelectricsError("input");
    for await (const chunk of input) {
      if (!(chunk instanceof Uint8Array) || !(chunk.buffer instanceof ArrayBuffer))
        throw new CsvImportError("input");
      if (chunk.byteLength > max) throw new CsvImportError("capacity");
      if (chunk.some((n) => n > 127)) throw new NeuroelectricsError("format");
      yield chunk;
    }
  }
}
async function* readNeuroelectricsEasy(input, config, options = {}) {
  const layout = validateNeuroelectricsLayout(config), spec = columns(layout), size = neInteger(options.batchSamples ?? 1024, 1, 65536), maxBytes = neInteger(options.maxBytes ?? 16777216, 1, 8 * 1024 ** 3), maxRows = neInteger(options.maxRows ?? 1e6, 1, 1e9), maxChunk = neInteger(options.maxChunkBytes ?? 1048576, 1, 16777216), budget = neInteger(options.maxBatchBytes ?? 16777216, 128, 67108864);
  if (size * spec.length * 8 > budget)
    throw new NeuroelectricsError("capacity");
  if (typeof input === "string" && input.length > Math.min(maxBytes, 67108864) || input instanceof Uint8Array && input.byteLength > Math.min(maxBytes, 67108864))
    throw new NeuroelectricsError("capacity");
  let rows = [], values = spec.map(() => new Float64Array(size)), firstSample = 0, retained = size * spec.length * 8;
  const flush = () => {
    const n = rows.length, batch = Object.freeze({
      format: "neuroelectrics-easy",
      firstSample,
      sampleCount: n,
      layout,
      columns: Object.freeze(
        spec.map(
          (c, i) => Object.freeze({
            ...c,
            values: n === size ? values[i] : values[i].slice(0, n)
          })
        )
      ),
      rows: Object.freeze(rows)
    });
    firstSample += n;
    rows = [];
    values = spec.map(() => new Float64Array(size));
    retained = size * spec.length * 8;
    return batch;
  };
  try {
    for await (const row of readCsvStream(
      chunks(input, maxChunk, options.signal),
      {
        kind: "neuroelectrics-easy",
        delimiter: "	",
        header: false,
        maxBytes,
        maxRows,
        maxChunkBytes: maxChunk,
        maxColumns: spec.length,
        maxCellChars: 128,
        maxRowChars: spec.length * 129,
        signal: options.signal
      }
    )) {
      if (row.type !== "row") throw new NeuroelectricsError("format");
      if (row.cells.length !== spec.length)
        throw new NeuroelectricsError("format", row.lineStart);
      retained += row.cells.reduce((n, s) => n + s.length * 2 + 16, 32);
      if (retained > budget)
        throw new NeuroelectricsError("capacity", row.lineStart);
      for (const [i, cell] of row.cells.entries()) {
        const s = cell.trim();
        if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))
          throw new NeuroelectricsError("format", row.lineStart);
        const n = Number(s), kind = spec[i].kind;
        if ((kind === "timestamp" || kind === "marker") && !/^[+-]?\d+$/.test(s))
          throw new NeuroelectricsError("format", row.lineStart);
        if (!Number.isFinite(n) || kind === "timestamp" && !Number.isSafeInteger(n) || kind === "marker" && (!Number.isSafeInteger(n) || n < -2147483648 || n > 4294967295))
          throw new NeuroelectricsError("format", row.lineStart);
        values[i][rows.length] = n;
      }
      rows.push(Object.freeze({ line: row.lineStart, cells: row.cells }));
      if (rows.length === size) yield flush();
    }
    if (rows.length) yield flush();
  } catch (e) {
    if (e instanceof NeuroelectricsError) throw e;
    if (e instanceof CsvImportError)
      throw new NeuroelectricsError(
        e.code === "input" || e.code === "capacity" || e.code === "aborted" ? e.code : "format",
        e.line
      );
    throw new NeuroelectricsError(
      options.signal?.aborted ? "aborted" : "format"
    );
  }
}
function neuroelectricsEeg(batch) {
  return {
    unit: "nV",
    channels: batch.columns.slice(0, batch.layout.eeg.length),
    timestampsMs: batch.columns.at(-1).values,
    ...batch.layout.sampleRateHz === void 0 ? {} : { sampleRateHz: batch.layout.sampleRateHz }
  };
}
function neuroelectricsMotion(batch) {
  if (!batch.layout.accelerometer) return void 0;
  const n = batch.layout.eeg.length;
  return {
    unit: batch.layout.accelerometer.unit,
    x: batch.columns[n].values,
    y: batch.columns[n + 1].values,
    z: batch.columns[n + 2].values,
    timestampsMs: batch.columns.at(-1).values,
    ...batch.layout.info?.accelerometerSamplingRateHz === void 0 ? {} : { sampleRateHz: batch.layout.info.accelerometerSamplingRateHz }
  };
}
function neuroelectricsEvents(batch) {
  const markers = batch.columns.at(-2).values, times = batch.columns.at(-1).values;
  return Array.from(
    markers,
    (value, i) => value === 0 ? void 0 : {
      clock: { kind: "utc-ms", timeMs: times[i] },
      code: { system: "neuroelectrics-nic-marker", value }
    }
  ).filter((e) => e !== void 0);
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

// src/integrations/neuroelectrics/device.ts
function neuroelectricsDevice(layout, options) {
  const config = validateNeuroelectricsLayout(layout), open = options?.open, readOptions = { ...options?.read };
  if (typeof open !== "function") throw new NeuroelectricsError("input");
  let active;
  const selects = {
    eeg: neuroelectricsEeg,
    events: neuroelectricsEvents
  };
  if (config.accelerometer) selects.accelerometer = neuroelectricsMotion;
  const streams = {}, getters = {};
  for (const [metric, select] of Object.entries(selects)) {
    const stream = async function* (_request, context) {
      const state = active;
      if (!state || state.session !== context.session || state.session.closed)
        throw new NeuroelectricsError("closed");
      if (context.signal.aborted) throw new NeuroelectricsError("aborted");
      if (state.busy) throw new NeuroelectricsError("busy");
      state.busy = true;
      const life = new AbortController(), abort = () => life.abort();
      context.signal.addEventListener("abort", abort, { once: true });
      state.life.signal.addEventListener("abort", abort, { once: true });
      let closeInput;
      try {
        let source = await open(state.input, life.signal);
        if (source && typeof source === "object" && Symbol.asyncIterator in source) {
          const iterator = source[Symbol.asyncIterator]();
          let finished = false;
          const close = async () => {
            if (!finished) {
              finished = true;
              await iterator.return?.();
            }
          };
          closeInput = close;
          source = {
            [Symbol.asyncIterator]: () => ({
              async next() {
                const out = await iterator.next();
                if (out.done) finished = true;
                return out;
              },
              async return() {
                await close();
                return { done: true, value: void 0 };
              }
            })
          };
        }
        if (life.signal.aborted) throw new NeuroelectricsError("aborted");
        for await (const batch of readNeuroelectricsEasy(source, config, {
          ...readOptions,
          signal: life.signal
        })) {
          if (life.signal.aborted) throw new NeuroelectricsError("aborted");
          yield { data: select(batch), raw: batch };
        }
        if (life.signal.aborted) throw new NeuroelectricsError("aborted");
      } finally {
        life.abort();
        try {
          await closeInput?.();
        } finally {
          state.busy = false;
          context.signal.removeEventListener("abort", abort);
          state.life.signal.removeEventListener("abort", abort);
        }
      }
    };
    streams[metric] = stream;
    getters[healthGetters[metric]] = async (request, context) => {
      const iterator = stream(request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new NeuroelectricsError("empty");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  return Object.freeze({
    id: "neuroelectrics-easy",
    transport: "file",
    ...getters,
    streams: Object.freeze(streams),
    api: Object.freeze({
      layout: config,
      readEasy: readNeuroelectricsEasy,
      readInfo: readNeuroelectricsInfo,
      eeg: neuroelectricsEeg,
      motion: neuroelectricsMotion,
      events: neuroelectricsEvents
    }),
    async setup(input, context) {
      if (active && (!active.session.closed || active.busy))
        throw new NeuroelectricsError("busy");
      if (context.signal.aborted) throw new NeuroelectricsError("aborted");
      const life = new AbortController(), session = Object.freeze({
        get closed() {
          return life.signal.aborted;
        }
      });
      active = { input, life, session, busy: false };
      return healthReady(session);
    },
    async disconnect(context) {
      if (active?.session === context.session) active.life.abort();
    }
  });
}
export {
  NeuroelectricsError,
  neuroelectricsDevice,
  neuroelectricsEeg,
  neuroelectricsEvents,
  neuroelectricsMotion,
  readNeuroelectricsEasy,
  readNeuroelectricsInfo,
  validateNeuroelectricsLayout
};
