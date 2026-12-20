// src/integrations/snirf/reader.ts
var SnirfError = class extends Error {
  constructor(code) {
    super(`SNIRF ${code}`);
    this.code = code;
    this.name = "SnirfError";
  }
  code;
};
function fail(code) {
  throw new SnirfError(code);
}
function limit(v, def, max) {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) fail("input");
  return v;
}
function points(shape) {
  if (shape === null) return 0;
  let n = 1;
  for (const d of shape) {
    if (!Number.isSafeInteger(d) || d < 0 || d > Number.MAX_SAFE_INTEGER)
      fail("schema");
    n *= d;
    if (!Number.isSafeInteger(n)) fail("bounds");
  }
  return n;
}
function valueSize(value) {
  if (ArrayBuffer.isView(value)) return value.buffer.byteLength;
  if (typeof value === "string") return value.length * 2;
  if (Array.isArray(value)) return value.reduce((n, v) => n + valueSize(v), 0);
  return 8;
}
function numeric(v) {
  if (!(v instanceof Float32Array || v instanceof Float64Array)) fail("schema");
  return v;
}
function str(v, required = true) {
  if (v === void 0 && !required) return;
  return typeof v === "string" ? v : fail("schema");
}
function scalar(v, required = true) {
  if (v === void 0 && !required) return;
  if (typeof v === "bigint") {
    const n = Number(v);
    if (!Number.isSafeInteger(n)) fail("schema");
    return n;
  }
  if (typeof v !== "number" || !Number.isFinite(v)) fail("schema");
  return v;
}
function integer(v, min = 0) {
  const n = scalar(v);
  if (!Number.isSafeInteger(n) || n < min) fail("schema");
  return n;
}
function children(groups, parent, base) {
  const prefix = parent === "/" ? "" : parent;
  const all = [...groups].filter(
    (p) => p.startsWith(prefix + "/") && !p.slice(prefix.length + 1).includes("/")
  ).map((p) => p.slice(prefix.length + 1));
  const bare = all.includes(base), indexed = all.filter((k) => new RegExp("^" + base + "[1-9][0-9]*$").test(k)).sort(
    (a, b) => Number(a.slice(base.length)) - Number(b.slice(base.length))
  );
  if (bare && indexed.length) fail("schema");
  if (indexed.some((k, i) => k !== base + (i + 1))) fail("schema");
  return (bare ? [base] : indexed).map((k) => prefix + "/" + k);
}
async function openSnirf(backend, options = {}) {
  let maxEntries, maxPoints, maxBytes, maxMetadata;
  try {
    maxEntries = limit(options.maxEntries, 16384, 65536);
    maxPoints = limit(options.maxPoints, 1048576, 8388608);
    maxBytes = limit(options.maxBytes, 16777216, 67108864);
    maxMetadata = limit(options.maxMetadataBytes, 8388608, 33554432);
  } catch (error) {
    await backend.close();
    throw error;
  }
  let closed = false, busy = false, metadataBytes = 0, entryCount = 1;
  const datasets = /* @__PURE__ */ Object.create(null), groups = /* @__PURE__ */ new Set(), fieldPaths = /* @__PURE__ */ new Map(), cache = /* @__PURE__ */ new Map(), probes = /* @__PURE__ */ new Map(), measurements = /* @__PURE__ */ new Map();
  let closing;
  const check = () => {
    if (options.signal?.aborted) fail("aborted");
    if (closed) fail("closed");
  };
  const close = () => {
    if (!closing) {
      closed = true;
      options.signal?.removeEventListener("abort", abort);
      cache.clear();
      probes.clear();
      measurements.clear();
      closing = Promise.resolve().then(() => backend.close());
    }
    return closing;
  };
  const abort = () => {
    void close().catch(() => {
    });
  };
  options.signal?.addEventListener("abort", abort, { once: true });
  function describe(path) {
    const d = datasets[path];
    return d ?? fail("input");
  }
  function range(d, request = {}) {
    const shape = d.shape;
    let start = request.start ?? 0, count = request.count ?? shape?.[0] ?? 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(count) || start < 0 || count < 0)
      fail("input");
    if (!shape?.length) {
      if (request.start !== void 0 || request.count !== void 0)
        fail("input");
    } else {
      if (request.count === void 0) count = shape[0] - start;
      if (start > shape[0] || count > shape[0] - start) fail("bounds");
    }
    const selected = shape?.length ? [count, ...shape.slice(1)] : shape, n = points(selected);
    if (n > maxPoints || n * d.elementBytes > maxBytes) fail("bounds");
    return { start, count, selected, n };
  }
  async function read(path, request) {
    check();
    const d = describe(path), r = range(d, request);
    const v = await backend.read(
      path,
      d.shape?.length ? { start: r.start, count: r.count } : void 0
    );
    check();
    if (valueSize(v) > maxBytes) fail("bounds");
    return v;
  }
  async function small(path) {
    if (cache.has(path)) return cache.get(path);
    const d = describe(path);
    if (points(d.shape) > 65536 || points(d.shape) * d.elementBytes > maxMetadata - metadataBytes)
      fail("bounds");
    const v = await read(path);
    metadataBytes += valueSize(v);
    if (metadataBytes > maxMetadata) fail("bounds");
    cache.set(path, v);
    return v;
  }
  async function fields(path) {
    const result = /* @__PURE__ */ Object.create(null);
    for (const key of fieldPaths.get(path) ?? [])
      result[key.slice(path.length + 1)] = await small(key);
    return Object.freeze(result);
  }
  async function maybe(path) {
    return datasets[path] ? small(path) : void 0;
  }
  async function scan(path, depth = 0) {
    check();
    if (depth > 16) fail("bounds");
    groups.add(path);
    const entries = await backend.list(path);
    if (!Array.isArray(entries) || entries.length > maxEntries) fail("bounds");
    const seen = /* @__PURE__ */ new Set();
    for (const entry of entries) {
      if (!entry || typeof entry.name !== "string" || !entry.name || entry.name.length > 256 || entry.name === "." || entry.name === ".." || /[\x00/\\]/.test(entry.name) || seen.has(entry.name))
        fail("schema");
      seen.add(entry.name);
      const p = (path === "/" ? "" : path) + "/" + entry.name;
      if (p.length > 1024 || ++entryCount > maxEntries) fail("bounds");
      if (entry.kind === "group") await scan(p, depth + 1);
      else if (entry.kind === "dataset") {
        const d = await backend.describe(p);
        if (d.path !== p || typeof d.dtype !== "string" || d.dtype.length > 256 || !Number.isInteger(d.elementBytes) || d.elementBytes < 1 || d.elementBytes > 1024 || !(d.shape === null || Array.isArray(d.shape)) || d.shape && d.shape.length > 8)
          fail("schema");
        points(d.shape);
        datasets[p] = Object.freeze({
          ...d,
          shape: d.shape === null ? null : Object.freeze([...d.shape])
        });
        const keys = fieldPaths.get(path) ?? [];
        keys.push(p);
        fieldPaths.set(path, keys);
      } else fail("schema");
    }
  }
  async function probe(subject) {
    if (probes.has(subject.path)) return probes.get(subject.path);
    const path = subject.path + "/probe", raw = await fields(path), wavelengths = numeric(raw.wavelengths);
    const result = { ...raw, wavelengths, raw };
    if (describe(path + "/wavelengths").shape?.length !== 1 || wavelengths.length !== points(describe(path + "/wavelengths").shape))
      fail("schema");
    for (const value of wavelengths)
      if (!Number.isFinite(value) || value <= 0) fail("schema");
    for (const key of [
      "sourcePos2D",
      "sourcePos3D",
      "detectorPos2D",
      "detectorPos3D",
      "landmarkPos2D",
      "landmarkPos3D"
    ]) {
      if (raw[key] !== void 0) {
        const d = describe(path + "/" + key), v = numeric(raw[key]);
        if (d.shape?.length !== 2 || d.shape[1] !== Number(key.endsWith("2D") ? 2 : 3) || v.length !== points(d.shape) || [...v].some((x) => !Number.isFinite(x)))
          fail("schema");
      }
    }
    for (const key of [
      "wavelengthsEmission",
      "frequencies",
      "timeDelays",
      "timeDelayWidths",
      "correlationTimeDelays",
      "correlationTimeDelayWidths"
    ]) {
      if (raw[key] !== void 0) {
        const d = describe(path + "/" + key), v = numeric(raw[key]);
        if (d.shape?.length !== 1 || v.length !== points(d.shape) || [...v].some((x) => !Number.isFinite(x)))
          fail("schema");
      }
    }
    for (const key of ["coordinateSystem", "coordinateSystemDescription"])
      str(raw[key], false);
    for (const key of ["source", "detector"]) {
      const two = datasets[path + "/" + key + "Pos2D"], three = datasets[path + "/" + key + "Pos3D"];
      if (!two && !three || two && three && two.shape?.[0] !== three.shape?.[0])
        fail("schema");
    }
    probes.set(subject.path, Object.freeze(result));
    return result;
  }
  async function mapping(path, subject, columns, p) {
    if (measurements.has(path)) return measurements.get(path);
    if (groups.has(path + "/measurementLists")) fail("version");
    const rows = children(groups, path, "measurementList");
    if (rows.length !== columns) fail("schema");
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const raw = await fields(rows[i]), sourceIndex = integer(raw.sourceIndex, 1), detectorIndex = integer(raw.detectorIndex, 1), wavelengthIndex = integer(raw.wavelengthIndex), dataType = integer(raw.dataType, 1);
      for (const [label2, index] of [
        ["source", sourceIndex],
        ["detector", detectorIndex]
      ]) {
        for (const suffix of ["Pos2D", "Pos3D"]) {
          const d = datasets[subject.path + "/probe/" + label2 + suffix];
          if (d && index > (d.shape?.[0] ?? 0)) fail("schema");
        }
      }
      if (wavelengthIndex > p.wavelengths.length || dataType !== 99999 && wavelengthIndex < 1)
        fail("schema");
      let dataTypeIndex;
      const idx = raw.dataTypeIndex;
      if (typeof idx === "number" || typeof idx === "bigint")
        dataTypeIndex = integer(idx);
      else if (ArrayBuffer.isView(idx) && !(idx instanceof DataView)) {
        const vals = Array.from(
          idx,
          (v) => integer(v)
        );
        if (vals.length !== 2) fail("schema");
        dataTypeIndex = Object.freeze(vals);
      } else fail("schema");
      const label = str(raw.dataTypeLabel, false);
      if (dataType === 99999 && !label) fail("schema");
      const m = {
        index: i + 1,
        sourceIndex,
        detectorIndex,
        wavelengthIndex,
        dataType,
        dataTypeIndex,
        dataTypeLabel: label,
        dataUnit: str(raw.dataUnit, false),
        raw
      };
      for (const key of [
        "wavelengthActual",
        "wavelengthEmissionActual",
        "sourcePower",
        "detectorGain"
      ]) {
        const value = scalar(raw[key], false);
        if (value !== void 0) Object.assign(m, { [key]: value });
      }
      if (wavelengthIndex > 0)
        Object.assign(m, { wavelengthNm: p.wavelengths[wavelengthIndex - 1] });
      out.push(Object.freeze(m));
    }
    const result = Object.freeze(out);
    measurements.set(path, result);
    return result;
  }
  let manifest;
  function subjectFor(path) {
    return manifest.subjects.find((s) => s.path === path) ?? fail("input");
  }
  async function matrix(path, request) {
    const d = describe(path);
    if (d.shape?.length !== 2 || !d.shape[1] || d.shape[1] > 4096)
      fail("schema");
    const r = range(d, request), v = numeric(await read(path, request));
    if (v.length !== r.n) fail("schema");
    return {
      samples: { values: v, shape: [r.count, d.shape[1]], layout: "row-major" },
      start: r.start,
      total: d.shape[0]
    };
  }
  async function time(path, subject, total, start, count, request) {
    const d = describe(path);
    if (d.shape?.length !== 1 || ![2, total].includes(d.shape[0]))
      fail("schema");
    const choice = request.timeEncoding ?? "auto";
    if (!["auto", "explicit", "start-step"].includes(choice)) fail("input");
    if (total === 2 && d.shape[0] === 2 && choice === "auto")
      fail("ambiguous-time");
    const encoded = choice === "start-step" || choice === "auto" && d.shape[0] !== total;
    if (encoded) {
      if (d.shape[0] !== 2) fail("schema");
      const raw2 = numeric(await small(path));
      if (raw2.length !== 2 || !Number.isFinite(raw2[0]) || !Number.isFinite(raw2[1]) || raw2[1] <= 0)
        fail("schema");
      const values = new Float64Array(count);
      for (let i = 0; i < count; i++) {
        values[i] = raw2[0] + (start + i) * raw2[1];
        if (!Number.isFinite(values[i])) fail("schema");
      }
      return {
        values,
        raw: raw2,
        encoding: "start-step",
        unit: str(subject.metaDataTags.TimeUnit, false) ?? "s",
        origin: "file-relative"
      };
    }
    if (d.shape[0] !== total) fail("schema");
    const raw = numeric(await read(path, { start, count }));
    if (raw.length !== count) fail("schema");
    for (let i = 0; i < raw.length; i++)
      if (!Number.isFinite(raw[i]) || i > 0 && raw[i] < raw[i - 1])
        fail("schema");
    return {
      values: raw,
      raw,
      encoding: "explicit",
      unit: str(subject.metaDataTags.TimeUnit, false) ?? "s",
      origin: "file-relative"
    };
  }
  async function exclusive(fn) {
    check();
    if (busy) fail("busy");
    busy = true;
    try {
      return await fn();
    } finally {
      busy = false;
    }
  }
  try {
    check();
    await scan("/");
    const version = str(await small("/formatVersion"));
    if (!["1.0", "1.1"].includes(version) && !options.allowUnknownVersion)
      fail("version");
    const subjects = [];
    for (const path of children(groups, "/", "nirs")) {
      const tags = await fields(path + "/metaDataTags");
      for (const key of [
        "SubjectID",
        "MeasurementDate",
        "MeasurementTime",
        "LengthUnit",
        "TimeUnit",
        "FrequencyUnit"
      ])
        str(tags[key], false);
      subjects.push(
        Object.freeze({
          path,
          metaDataTags: tags,
          data: Object.freeze(children(groups, path, "data")),
          aux: Object.freeze(children(groups, path, "aux")),
          stim: Object.freeze(children(groups, path, "stim"))
        })
      );
    }
    if (!subjects.length) fail("schema");
    manifest = Object.freeze({
      formatVersion: version,
      subjects: Object.freeze(subjects),
      datasets: Object.freeze(datasets)
    });
    return Object.freeze({
      manifest,
      get closed() {
        return closed;
      },
      close,
      readDataset: (path, request) => exclusive(() => read(path, request)),
      readData: (s, series, request = {}) => exclusive(async () => {
        const subject = subjectFor(s);
        if (!subject.data.includes(series)) fail("input");
        const p = await probe(subject), d = describe(series + "/dataTimeSeries");
        if (d.shape?.length !== 2) fail("schema");
        const m = await mapping(series, subject, d.shape[1], p), r = await matrix(series + "/dataTimeSeries", request), t = await time(
          series + "/time",
          subject,
          r.total,
          r.start,
          r.samples.shape[0],
          request
        );
        const offset = await maybe(series + "/dataOffset");
        if (offset !== void 0 && (numeric(offset).length !== r.samples.shape[1] || describe(series + "/dataOffset").shape?.length !== 1))
          fail("schema");
        return {
          format: "snirf",
          formatVersion: version,
          subject,
          path: series,
          start: r.start,
          totalSamples: r.total,
          samples: r.samples,
          time: t,
          probe: p,
          measurements: m,
          dataOffset: offset,
          name: str(await maybe(series + "/name"), false)
        };
      }),
      readAux: (s, series, request = {}) => exclusive(async () => {
        const subject = subjectFor(s);
        if (!subject.aux.includes(series)) fail("input");
        const r = await matrix(series + "/dataTimeSeries", request), t = await time(
          series + "/time",
          subject,
          r.total,
          r.start,
          r.samples.shape[0],
          request
        );
        return {
          format: "snirf",
          subject,
          path: series,
          start: r.start,
          totalSamples: r.total,
          samples: r.samples,
          time: t,
          name: str(await small(series + "/name")),
          dataUnit: str(await maybe(series + "/dataUnit"), false),
          timeOffset: await maybe(series + "/timeOffset")
        };
      }),
      readStim: (s, series, request = {}) => exclusive(async () => {
        const subject = subjectFor(s);
        if (!subject.stim.includes(series)) fail("input");
        const r = await matrix(series + "/data", request);
        if (r.samples.shape[1] < 3) fail("schema");
        const labels = await maybe(series + "/dataLabels");
        if (labels !== void 0 && describe(series + "/dataLabels").shape?.[0] !== r.samples.shape[1])
          fail("schema");
        return {
          format: "snirf",
          subject,
          path: series,
          start: r.start,
          totalRows: r.total,
          data: r.samples,
          name: str(await small(series + "/name")),
          dataLabels: labels,
          timeUnit: "s"
        };
      })
    });
  } catch (error) {
    await close().catch(() => {
    });
    if (error instanceof SnirfError) throw error;
    fail("backend");
  }
}

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/integrations/snirf/device.ts
function snirfDevice(options) {
  const rows = options.batchRows ?? 1024, open = options.open, subjectPath = options.subject, seriesPath = options.series, timeEncoding = options.timeEncoding;
  if (typeof open !== "function" || !Number.isSafeInteger(rows) || rows < 1 || rows > 65536 || timeEncoding !== void 0 && !["auto", "explicit", "start-step"].includes(timeEncoding))
    throw new SnirfError("input");
  let active;
  const api = Object.freeze({ connection: () => active?.connection });
  const stream = async function* (request, context) {
    const state = active;
    if (!state || state.connection !== context.session || state.connection.closed)
      throw new SnirfError("closed");
    if (state.busy) throw new SnirfError("busy");
    state.busy = true;
    let start = request?.start ?? 0, remaining = request?.count ?? Infinity;
    const encoding = request?.timeEncoding ?? timeEncoding;
    if (!Number.isSafeInteger(start) || start < 0 || remaining !== Infinity && (!Number.isSafeInteger(remaining) || remaining < 0)) {
      state.busy = false;
      throw new SnirfError("input");
    }
    const abort = () => {
      void state.connection.close().catch(() => {
      });
    };
    context.signal.addEventListener("abort", abort, { once: true });
    try {
      if (context.signal.aborted) throw new SnirfError("aborted");
      const d = state.connection.manifest.datasets[state.series + "/dataTimeSeries"];
      const total = d?.shape?.[0];
      if (total === void 0) throw new SnirfError("schema");
      if (start > total || remaining !== Infinity && remaining > total - start)
        throw new SnirfError("bounds");
      while (start < total && remaining > 0) {
        if (context.signal.aborted) throw new SnirfError("aborted");
        const count = Math.min(rows, remaining, total - start), block = await state.connection.readData(state.subject, state.series, {
          start,
          count,
          timeEncoding: encoding
        });
        if (context.signal.aborted) throw new SnirfError("aborted");
        yield healthReading(block);
        start += count;
        remaining -= count;
      }
    } finally {
      state.busy = false;
      context.signal.removeEventListener("abort", abort);
    }
  };
  return Object.freeze({
    id: "snirf-file",
    transport: "file",
    api,
    async setup(input, context) {
      if (active && !active.connection.closed) throw new SnirfError("busy");
      const connection = await open(input, context.signal);
      try {
        if (context.signal.aborted) throw new SnirfError("aborted");
        const subjects = connection.manifest.subjects, subject = subjectPath ? subjects.find((s) => s.path === subjectPath) : subjects.length === 1 ? subjects[0] : void 0;
        if (!subject) throw new SnirfError("input");
        const series = seriesPath ?? (subject.data.length === 1 ? subject.data[0] : void 0);
        if (!series || !subject.data.includes(series))
          throw new SnirfError("input");
        active = { connection, subject: subject.path, series, busy: false };
        return healthReady(connection);
      } catch (e) {
        await connection.close();
        throw e;
      }
    },
    async disconnect(context) {
      await context.session?.close();
    },
    async getNirs(request, context) {
      const iterator = stream(request, context);
      try {
        const item = await iterator.next();
        if (item.done) throw new SnirfError("input");
        return item.value;
      } finally {
        await iterator.return(void 0);
      }
    },
    streams: Object.freeze({ nirs: stream })
  });
}

// src/integrations/snirf/selection.ts
function object(v, keys) {
  if (!v || typeof v !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new SnirfError("input");
  const out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (typeof k !== "string" || keys && !keys.includes(k) || !d.enumerable || !("value" in d) || d.value === void 0)
      throw new SnirfError("input");
    out[k] = d.value;
  }
  return out;
}
function validateSnirfSelection(input) {
  const o = object(input, ["subject", "expected"]), e = object(o.expected, ["subjectId", "metaDataTags"]);
  if (typeof e.subjectId !== "string" || !e.subjectId.length || e.subjectId.length > 1024)
    throw new SnirfError("input");
  if (o.subject !== void 0 && (typeof o.subject !== "string" || !/^\/nirs(?:[1-9][0-9]*)?$/.test(o.subject) || o.subject.length > 128))
    throw new SnirfError("input");
  const tags = e.metaDataTags === void 0 ? void 0 : object(e.metaDataTags), out = /* @__PURE__ */ Object.create(null);
  let size = e.subjectId.length;
  if (tags) {
    if (Object.keys(tags).length > 32) throw new SnirfError("bounds");
    for (const [k, v] of Object.entries(tags)) {
      if (!k.length || k.length > 128 || /[\/\x00-\x1f\x7f]/.test(k) || k === "SubjectID" || typeof v !== "string" || v.length > 1024)
        throw new SnirfError("input");
      size += k.length + v.length;
      if (size > 8192) throw new SnirfError("bounds");
      out[k] = v;
    }
  }
  return Object.freeze({
    ...o.subject === void 0 ? {} : { subject: o.subject },
    expected: Object.freeze({
      subjectId: e.subjectId,
      ...tags ? { metaDataTags: Object.freeze(out) } : {}
    })
  });
}
async function scopeSnirfRecording(recording, input) {
  try {
    const o = validateSnirfSelection(input), subjects = recording.manifest.subjects, original = o.subject ? subjects.find((s) => s.path === o.subject) : subjects.length === 1 ? subjects[0] : void 0;
    if (!original) throw new SnirfError("input");
    const tags = original.metaDataTags;
    if (!Object.hasOwn(tags, "SubjectID") || tags.SubjectID !== o.expected.subjectId || Object.entries(o.expected.metaDataTags ?? {}).some(
      ([k, v]) => !Object.hasOwn(tags, k) || tags[k] !== v
    ))
      throw new SnirfError("ownership");
    const path = original.path;
    if (typeof path !== "string" || !/^\/nirs(?:[1-9][0-9]*)?$/.test(path) || ["data", "aux", "stim"].some(
      (kind) => !Array.isArray(original[kind]) || original[kind].some(
        (p) => typeof p !== "string" || !p.startsWith(path + "/") || !new RegExp("^" + kind + "(?:[1-9][0-9]*)?$").test(
          p.slice(path.length + 1)
        )
      )
    ))
      throw new SnirfError("ownership");
    const subject = Object.freeze({
      path: original.path,
      metaDataTags: Object.freeze({ ...tags }),
      data: Object.freeze([...original.data]),
      aux: Object.freeze([...original.aux]),
      stim: Object.freeze([...original.stim])
    }), datasets = /* @__PURE__ */ Object.create(null), allowed = /* @__PURE__ */ new Set();
    for (const [key, info] of Object.entries(recording.manifest.datasets))
      if (key === "/formatVersion" || key.startsWith(path + "/")) {
        allowed.add(key);
        datasets[key] = Object.freeze({
          ...info,
          shape: info.shape === null ? null : Object.freeze([...info.shape])
        });
      }
    const manifest = Object.freeze({
      formatVersion: recording.manifest.formatVersion,
      subjects: Object.freeze([subject]),
      datasets: Object.freeze(datasets)
    });
    const own = (id, series, kind) => {
      if (id !== path || !subject[kind].includes(series))
        throw new SnirfError("ownership");
    };
    return Object.freeze({
      manifest,
      get closed() {
        return recording.closed;
      },
      async readData(id, series, request) {
        own(id, series, "data");
        const r = await recording.readData(id, series, request);
        return { ...r, subject };
      },
      async readAux(id, series, request) {
        own(id, series, "aux");
        const r = await recording.readAux(id, series, request);
        return { ...r, subject };
      },
      async readStim(id, series, request) {
        own(id, series, "stim");
        const r = await recording.readStim(id, series, request);
        return { ...r, subject };
      },
      async readDataset(key, request) {
        if (!allowed.has(key)) throw new SnirfError("ownership");
        return recording.readDataset(key, request);
      },
      close: () => recording.close()
    });
  } catch (error) {
    try {
      await recording.close();
    } catch {
      throw new SnirfError("backend");
    }
    throw error;
  }
}

// src/integrations/snirf/hdf5.ts
function createSnirfHdf5Backend(h5, path) {
  const file = new h5.File(path, "r");
  return {
    async list(path2) {
      const group = path2 === "/" ? file : file.get(path2);
      if (!(group instanceof h5.Group)) throw new TypeError("HDF5 group");
      const g = group;
      return g.keys().map((name) => {
        const absolute = (path2 === "/" ? "" : path2) + "/" + name;
        if (g.get_link(absolute)) throw new TypeError("HDF5 symbolic link");
        const type = g.get_type(absolute);
        if (type !== h5.Module.H5G_GROUP && type !== h5.Module.H5G_DATASET)
          throw new TypeError("HDF5 unsupported entry");
        return {
          name,
          kind: type === h5.Module.H5G_GROUP ? "group" : "dataset"
        };
      });
    },
    async describe(path2) {
      const d = file.get(path2);
      if (!(d instanceof h5.Dataset)) throw new TypeError("HDF5 dataset");
      const data = d;
      if (typeof data.dtype !== "string")
        throw new TypeError("HDF5 unsupported dtype");
      return {
        path: path2,
        shape: data.shape,
        dtype: data.dtype,
        elementBytes: data.metadata.size
      };
    },
    async read(path2, rows) {
      const d = file.get(path2);
      if (!(d instanceof h5.Dataset)) throw new TypeError("HDF5 dataset");
      const data = d;
      return rows ? data.slice([
        [rows.start, rows.start + rows.count],
        ...data.shape.slice(1).map(() => [])
      ]) : data.value;
    },
    close: () => file.close()
  };
}
export {
  SnirfError,
  createSnirfHdf5Backend,
  openSnirf,
  scopeSnirfRecording,
  snirfDevice,
  validateSnirfSelection
};
