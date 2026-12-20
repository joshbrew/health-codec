import type {
  SnirfBackend,
  SnirfOptions,
  SnirfDatasetInfo,
  SnirfValue,
  SnirfRows,
  SnirfTimeRequest,
  SnirfNumeric,
  SnirfManifest,
  SnirfSubject,
  SnirfProbe,
  SnirfMeasurement,
  SnirfRecording,
  SnirfTime,
  SnirfMatrix,
} from "./types.js";

export class SnirfError extends Error {
  constructor(
    readonly code:
      | "input"
      | "schema"
      | "bounds"
      | "version"
      | "ambiguous-time"
      | "closed"
      | "busy"
      | "aborted"
      | "backend"
      | "ownership",
  ) {
    super(`SNIRF ${code}`);
    this.name = "SnirfError";
  }
}
function fail(code: SnirfError["code"]): never {
  throw new SnirfError(code);
}
function limit(v: number | undefined, def: number, max: number) {
  v ??= def;
  if (!Number.isSafeInteger(v) || v < 1 || v > max) fail("input");
  return v;
}
function points(shape: readonly number[] | null) {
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
function valueSize(value: SnirfValue): number {
  if (ArrayBuffer.isView(value)) return value.buffer.byteLength;
  if (typeof value === "string") return value.length * 2;
  if (Array.isArray(value)) return value.reduce((n, v) => n + valueSize(v), 0);
  return 8;
}
function numeric(v: SnirfValue): SnirfNumeric {
  if (!(v instanceof Float32Array || v instanceof Float64Array)) fail("schema");
  return v as SnirfNumeric;
}
function str(v: SnirfValue | undefined, required = true): string | undefined {
  if (v === undefined && !required) return;
  return typeof v === "string" ? v : fail("schema");
}
function scalar(
  v: SnirfValue | undefined,
  required = true,
): number | undefined {
  if (v === undefined && !required) return;
  if (typeof v === "bigint") {
    const n = Number(v);
    if (!Number.isSafeInteger(n)) fail("schema");
    return n;
  }
  if (typeof v !== "number" || !Number.isFinite(v)) fail("schema");
  return v;
}
function integer(v: SnirfValue | undefined, min = 0) {
  const n = scalar(v)!;
  if (!Number.isSafeInteger(n) || n < min) fail("schema");
  return n;
}
function children(groups: Set<string>, parent: string, base: string): string[] {
  const prefix = parent === "/" ? "" : parent;
  const all = [...groups]
    .filter(
      (p) =>
        p.startsWith(prefix + "/") && !p.slice(prefix.length + 1).includes("/"),
    )
    .map((p) => p.slice(prefix.length + 1));
  const bare = all.includes(base),
    indexed = all
      .filter((k) => new RegExp("^" + base + "[1-9][0-9]*$").test(k))
      .sort(
        (a, b) => Number(a.slice(base.length)) - Number(b.slice(base.length)),
      );
  if (bare && indexed.length) fail("schema");
  if (indexed.some((k, i) => k !== base + (i + 1))) fail("schema");
  return (bare ? [base] : indexed).map((k) => prefix + "/" + k);
}

/** Open an owned, random-access HDF5 source. Metadata is bounded/cached; waveform and event reads are sliced on demand.
 * This is a data reader, not a complete HDF5/SNIRF conformance validator. Failure closes the owned backend. */
export async function openSnirf(
  backend: SnirfBackend,
  options: SnirfOptions = {},
): Promise<SnirfRecording> {
  let maxEntries: number,
    maxPoints: number,
    maxBytes: number,
    maxMetadata: number;
  try {
    maxEntries = limit(options.maxEntries, 16384, 65536);
    maxPoints = limit(options.maxPoints, 1048576, 8388608);
    maxBytes = limit(options.maxBytes, 16777216, 67108864);
    maxMetadata = limit(options.maxMetadataBytes, 8388608, 33554432);
  } catch (error) {
    await backend.close();
    throw error;
  }
  let closed = false,
    busy = false,
    metadataBytes = 0,
    entryCount = 1;
  const datasets: Record<string, SnirfDatasetInfo> = Object.create(null),
    groups = new Set<string>(),
    fieldPaths = new Map<string, string[]>(),
    cache = new Map<string, SnirfValue>(),
    probes = new Map<string, SnirfProbe>(),
    measurements = new Map<string, readonly SnirfMeasurement[]>();
  let closing: Promise<void> | undefined;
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
    void close().catch(() => {});
  };
  options.signal?.addEventListener("abort", abort, { once: true });
  function describe(path: string) {
    const d = datasets[path];
    return d ?? fail("input");
  }
  function range(d: SnirfDatasetInfo, request: SnirfRows = {}) {
    const shape = d.shape;
    let start = request.start ?? 0,
      count = request.count ?? shape?.[0] ?? 1;
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(count) ||
      start < 0 ||
      count < 0
    )
      fail("input");
    if (!shape?.length) {
      if (request.start !== undefined || request.count !== undefined)
        fail("input");
    } else {
      if (request.count === undefined) count = shape[0] - start;
      if (start > shape[0] || count > shape[0] - start) fail("bounds");
    }
    const selected = shape?.length ? [count, ...shape.slice(1)] : shape,
      n = points(selected);
    if (n > maxPoints || n * d.elementBytes > maxBytes) fail("bounds");
    return { start, count, selected, n };
  }
  async function read(path: string, request?: SnirfRows) {
    check();
    const d = describe(path),
      r = range(d, request);
    const v = await backend.read(
      path,
      d.shape?.length ? { start: r.start, count: r.count } : undefined,
    );
    check();
    if (valueSize(v) > maxBytes) fail("bounds");
    return v;
  }
  async function small(path: string) {
    if (cache.has(path)) return cache.get(path)!;
    const d = describe(path);
    if (
      points(d.shape) > 65536 ||
      points(d.shape) * d.elementBytes > maxMetadata - metadataBytes
    )
      fail("bounds");
    const v = await read(path);
    metadataBytes += valueSize(v);
    if (metadataBytes > maxMetadata) fail("bounds");
    cache.set(path, v);
    return v;
  }
  async function fields(path: string) {
    const result: Record<string, SnirfValue> = Object.create(null);
    for (const key of fieldPaths.get(path) ?? [])
      result[key.slice(path.length + 1)] = await small(key);
    return Object.freeze(result);
  }
  async function maybe(path: string) {
    return datasets[path] ? small(path) : undefined;
  }
  async function scan(path: string, depth = 0) {
    check();
    if (depth > 16) fail("bounds");
    groups.add(path);
    const entries = await backend.list(path);
    if (!Array.isArray(entries) || entries.length > maxEntries) fail("bounds");
    const seen = new Set<string>();
    for (const entry of entries) {
      if (
        !entry ||
        typeof entry.name !== "string" ||
        !entry.name ||
        entry.name.length > 256 ||
        entry.name === "." ||
        entry.name === ".." ||
        /[\x00/\\]/.test(entry.name) ||
        seen.has(entry.name)
      )
        fail("schema");
      seen.add(entry.name);
      const p = (path === "/" ? "" : path) + "/" + entry.name;
      if (p.length > 1024 || ++entryCount > maxEntries) fail("bounds");
      if (entry.kind === "group") await scan(p, depth + 1);
      else if (entry.kind === "dataset") {
        const d = await backend.describe(p);
        if (
          d.path !== p ||
          typeof d.dtype !== "string" ||
          d.dtype.length > 256 ||
          !Number.isInteger(d.elementBytes) ||
          d.elementBytes < 1 ||
          d.elementBytes > 1024 ||
          !(d.shape === null || Array.isArray(d.shape)) ||
          (d.shape && d.shape.length > 8)
        )
          fail("schema");
        points(d.shape);
        datasets[p] = Object.freeze({
          ...d,
          shape: d.shape === null ? null : Object.freeze([...d.shape]),
        });
        const keys = fieldPaths.get(path) ?? [];
        keys.push(p);
        fieldPaths.set(path, keys);
      } else fail("schema");
    }
  }
  async function probe(subject: SnirfSubject) {
    if (probes.has(subject.path)) return probes.get(subject.path)!;
    const path = subject.path + "/probe",
      raw = await fields(path),
      wavelengths = numeric(raw.wavelengths);
    const result = { ...raw, wavelengths, raw } as unknown as SnirfProbe;
    if (
      describe(path + "/wavelengths").shape?.length !== 1 ||
      wavelengths.length !== points(describe(path + "/wavelengths").shape)
    )
      fail("schema");
    for (const value of wavelengths)
      if (!Number.isFinite(value) || value <= 0) fail("schema");
    for (const key of [
      "sourcePos2D",
      "sourcePos3D",
      "detectorPos2D",
      "detectorPos3D",
      "landmarkPos2D",
      "landmarkPos3D",
    ]) {
      if (raw[key] !== undefined) {
        const d = describe(path + "/" + key),
          v = numeric(raw[key]);
        if (
          d.shape?.length !== 2 ||
          d.shape[1] !== Number(key.endsWith("2D") ? 2 : 3) ||
          v.length !== points(d.shape) ||
          [...v].some((x) => !Number.isFinite(x))
        )
          fail("schema");
      }
    }
    for (const key of [
      "wavelengthsEmission",
      "frequencies",
      "timeDelays",
      "timeDelayWidths",
      "correlationTimeDelays",
      "correlationTimeDelayWidths",
    ]) {
      if (raw[key] !== undefined) {
        const d = describe(path + "/" + key),
          v = numeric(raw[key]);
        if (
          d.shape?.length !== 1 ||
          v.length !== points(d.shape) ||
          [...v].some((x) => !Number.isFinite(x))
        )
          fail("schema");
      }
    }
    for (const key of ["coordinateSystem", "coordinateSystemDescription"])
      str(raw[key], false);
    for (const key of ["source", "detector"]) {
      const two = datasets[path + "/" + key + "Pos2D"],
        three = datasets[path + "/" + key + "Pos3D"];
      if (
        (!two && !three) ||
        (two && three && two.shape?.[0] !== three.shape?.[0])
      )
        fail("schema");
    }
    probes.set(subject.path, Object.freeze(result));
    return result;
  }
  async function mapping(
    path: string,
    subject: SnirfSubject,
    columns: number,
    p: SnirfProbe,
  ) {
    if (measurements.has(path)) return measurements.get(path)!;
    if (groups.has(path + "/measurementLists")) fail("version");
    const rows = children(groups, path, "measurementList");
    if (rows.length !== columns) fail("schema");
    const out: SnirfMeasurement[] = [];
    for (let i = 0; i < rows.length; i++) {
      const raw = await fields(rows[i]),
        sourceIndex = integer(raw.sourceIndex, 1),
        detectorIndex = integer(raw.detectorIndex, 1),
        wavelengthIndex = integer(raw.wavelengthIndex),
        dataType = integer(raw.dataType, 1);
      for (const [label, index] of [
        ["source", sourceIndex],
        ["detector", detectorIndex],
      ] as const) {
        for (const suffix of ["Pos2D", "Pos3D"]) {
          const d = datasets[subject.path + "/probe/" + label + suffix];
          if (d && index > (d.shape?.[0] ?? 0)) fail("schema");
        }
      }
      if (
        wavelengthIndex > p.wavelengths.length ||
        (dataType !== 99999 && wavelengthIndex < 1)
      )
        fail("schema");
      let dataTypeIndex: number | readonly number[];
      const idx = raw.dataTypeIndex;
      if (typeof idx === "number" || typeof idx === "bigint")
        dataTypeIndex = integer(idx);
      else if (ArrayBuffer.isView(idx) && !(idx instanceof DataView)) {
        const vals = Array.from(
          idx as unknown as ArrayLike<number | bigint>,
          (v) => integer(v),
        );
        if (vals.length !== 2) fail("schema");
        dataTypeIndex = Object.freeze(vals);
      } else fail("schema");
      const label = str(raw.dataTypeLabel, false);
      if (dataType === 99999 && !label) fail("schema");
      const m: SnirfMeasurement = {
        index: i + 1,
        sourceIndex,
        detectorIndex,
        wavelengthIndex,
        dataType,
        dataTypeIndex,
        dataTypeLabel: label,
        dataUnit: str(raw.dataUnit, false),
        raw,
      };
      for (const key of [
        "wavelengthActual",
        "wavelengthEmissionActual",
        "sourcePower",
        "detectorGain",
      ] as const) {
        const value = scalar(raw[key], false);
        if (value !== undefined) Object.assign(m, { [key]: value });
      }
      if (wavelengthIndex > 0)
        Object.assign(m, { wavelengthNm: p.wavelengths[wavelengthIndex - 1] });
      out.push(Object.freeze(m));
    }
    const result = Object.freeze(out);
    measurements.set(path, result);
    return result;
  }
  let manifest: SnirfManifest;
  function subjectFor(path: string) {
    return manifest.subjects.find((s) => s.path === path) ?? fail("input");
  }
  async function matrix(
    path: string,
    request: SnirfRows,
  ): Promise<{ samples: SnirfMatrix; start: number; total: number }> {
    const d = describe(path);
    if (d.shape?.length !== 2 || !d.shape[1] || d.shape[1] > 4096)
      fail("schema");
    const r = range(d, request),
      v = numeric(await read(path, request));
    if (v.length !== r.n) fail("schema");
    return {
      samples: { values: v, shape: [r.count, d.shape[1]], layout: "row-major" },
      start: r.start,
      total: d.shape[0],
    };
  }
  async function time(
    path: string,
    subject: SnirfSubject,
    total: number,
    start: number,
    count: number,
    request: SnirfTimeRequest,
  ): Promise<SnirfTime> {
    const d = describe(path);
    if (d.shape?.length !== 1 || ![2, total].includes(d.shape[0]))
      fail("schema");
    const choice = request.timeEncoding ?? "auto";
    if (!["auto", "explicit", "start-step"].includes(choice)) fail("input");
    if (total === 2 && d.shape[0] === 2 && choice === "auto")
      fail("ambiguous-time");
    const encoded =
      choice === "start-step" || (choice === "auto" && d.shape[0] !== total);
    if (encoded) {
      if (d.shape[0] !== 2) fail("schema");
      const raw = numeric(await small(path));
      if (
        raw.length !== 2 ||
        !Number.isFinite(raw[0]) ||
        !Number.isFinite(raw[1]) ||
        raw[1] <= 0
      )
        fail("schema");
      const values = new Float64Array(count);
      for (let i = 0; i < count; i++) {
        values[i] = raw[0] + (start + i) * raw[1];
        if (!Number.isFinite(values[i])) fail("schema");
      }
      return {
        values,
        raw,
        encoding: "start-step",
        unit: str(subject.metaDataTags.TimeUnit, false) ?? "s",
        origin: "file-relative",
      };
    }
    if (d.shape[0] !== total) fail("schema");
    const raw = numeric(await read(path, { start, count }));
    if (raw.length !== count) fail("schema");
    for (let i = 0; i < raw.length; i++)
      if (!Number.isFinite(raw[i]) || (i > 0 && raw[i] < raw[i - 1]))
        fail("schema");
    return {
      values: raw,
      raw,
      encoding: "explicit",
      unit: str(subject.metaDataTags.TimeUnit, false) ?? "s",
      origin: "file-relative",
    };
  }
  async function exclusive<T>(fn: () => Promise<T>) {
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
    const version = str(await small("/formatVersion"))!;
    if (!["1.0", "1.1"].includes(version) && !options.allowUnknownVersion)
      fail("version");
    const subjects: SnirfSubject[] = [];
    for (const path of children(groups, "/", "nirs")) {
      const tags = await fields(path + "/metaDataTags");
      for (const key of [
        "SubjectID",
        "MeasurementDate",
        "MeasurementTime",
        "LengthUnit",
        "TimeUnit",
        "FrequencyUnit",
      ])
        str(tags[key], false);
      subjects.push(
        Object.freeze({
          path,
          metaDataTags: tags,
          data: Object.freeze(children(groups, path, "data")),
          aux: Object.freeze(children(groups, path, "aux")),
          stim: Object.freeze(children(groups, path, "stim")),
        }),
      );
    }
    if (!subjects.length) fail("schema");
    manifest = Object.freeze({
      formatVersion: version,
      subjects: Object.freeze(subjects),
      datasets: Object.freeze(datasets),
    });
    return Object.freeze({
      manifest,
      get closed() {
        return closed;
      },
      close,
      readDataset: (path: string, request?: SnirfRows) =>
        exclusive(() => read(path, request)),
      readData: (s: string, series: string, request: SnirfTimeRequest = {}) =>
        exclusive(async () => {
          const subject = subjectFor(s);
          if (!subject.data.includes(series)) fail("input");
          const p = await probe(subject),
            d = describe(series + "/dataTimeSeries");
          if (d.shape?.length !== 2) fail("schema");
          const m = await mapping(series, subject, d.shape[1], p),
            r = await matrix(series + "/dataTimeSeries", request),
            t = await time(
              series + "/time",
              subject,
              r.total,
              r.start,
              r.samples.shape[0],
              request,
            );
          const offset = await maybe(series + "/dataOffset");
          if (
            offset !== undefined &&
            (numeric(offset).length !== r.samples.shape[1] ||
              describe(series + "/dataOffset").shape?.length !== 1)
          )
            fail("schema");
          return {
            format: "snirf" as const,
            formatVersion: version,
            subject,
            path: series,
            start: r.start,
            totalSamples: r.total,
            samples: r.samples,
            time: t,
            probe: p,
            measurements: m,
            dataOffset: offset as SnirfNumeric | undefined,
            name: str(await maybe(series + "/name"), false),
          };
        }),
      readAux: (s: string, series: string, request: SnirfTimeRequest = {}) =>
        exclusive(async () => {
          const subject = subjectFor(s);
          if (!subject.aux.includes(series)) fail("input");
          const r = await matrix(series + "/dataTimeSeries", request),
            t = await time(
              series + "/time",
              subject,
              r.total,
              r.start,
              r.samples.shape[0],
              request,
            );
          return {
            format: "snirf" as const,
            subject,
            path: series,
            start: r.start,
            totalSamples: r.total,
            samples: r.samples,
            time: t,
            name: str(await small(series + "/name"))!,
            dataUnit: str(await maybe(series + "/dataUnit"), false),
            timeOffset: await maybe(series + "/timeOffset"),
          };
        }),
      readStim: (s: string, series: string, request: SnirfRows = {}) =>
        exclusive(async () => {
          const subject = subjectFor(s);
          if (!subject.stim.includes(series)) fail("input");
          const r = await matrix(series + "/data", request);
          if (r.samples.shape[1] < 3) fail("schema");
          const labels = await maybe(series + "/dataLabels");
          if (
            labels !== undefined &&
            describe(series + "/dataLabels").shape?.[0] !== r.samples.shape[1]
          )
            fail("schema");
          return {
            format: "snirf" as const,
            subject,
            path: series,
            start: r.start,
            totalRows: r.total,
            data: r.samples,
            name: str(await small(series + "/name"))!,
            dataLabels: labels,
            timeUnit: "s" as const,
          };
        }),
    });
  } catch (error) {
    await close().catch(() => {});
    if (error instanceof SnirfError) throw error;
    fail("backend");
  }
}
