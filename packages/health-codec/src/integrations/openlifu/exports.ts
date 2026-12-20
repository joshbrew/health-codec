import { parseBoundedJson } from "../../files/json.js";
import { utf8Length } from "../../files/binary.js";
import { OpenLifuError as E } from "./types.js";
import { fields, integer } from "./queries.js";
import type {
  OpenLifuExportMap,
  OpenLifuExportKind,
  OpenLifuExport,
  OpenLifuExportOptions,
  OpenLifuBinaryReference,
  OpenLifuJsonObject,
  OpenLifuLogLine,
} from "./export-types.js";
type Check = (v: unknown) => boolean;
const obj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const str: Check = (v) => typeof v === "string",
  num: Check = (v) => typeof v === "number",
  bool: Check = (v) => typeof v === "boolean",
  int: Check = (v) =>
    typeof v === "bigint" || (typeof v === "number" && Number.isSafeInteger(v));
const list =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const tuple =
  (checks: readonly Check[]): Check =>
  (v) =>
    Array.isArray(v) &&
    v.length === checks.length &&
    checks.every((f, i) => f(v[i]));
const nullable =
  (check: Check): Check =>
  (v) =>
    v === null || check(v);
const record =
  (check: Check): Check =>
  (v) =>
    obj(v) && Object.values(v).every(check);
const schema =
  (checks: Readonly<Record<string, Check>>): Check =>
  (v) =>
    obj(v) &&
    Object.entries(checks).every(
      ([k, check]) => !Object.hasOwn(v, k) || check(v[k]),
    );
const vec3 = tuple([num, num, num]),
  pair = tuple([num, num]),
  matrix = tuple([
    tuple([num, num, num, num]),
    tuple([num, num, num, num]),
    tuple([num, num, num, num]),
    tuple([num, num, num, num]),
  ]);
const transform = schema({ matrix, units: str }),
  point = schema({
    id: str,
    name: str,
    radius: num,
    position: vec3,
    dims: tuple([str, str, str]),
    units: str,
  });
const pulse = schema({ frequency: num, amplitude: num, duration: num }),
  sequence = schema({
    pulse_interval: num,
    pulse_count: int,
    pulse_train_interval: num,
    pulse_train_count: int,
  });
const quantity: Check = (v) => num(v) || typeof v === "bigint",
  constraint = schema({
    operator: str,
    warning_value: nullable(
      (v) => quantity(v) || tuple([quantity, quantity])(v),
    ),
    error_value: nullable((v) => quantity(v) || tuple([quantity, quantity])(v)),
  });
const targetConstraint = schema({
  dim: str,
  name: str,
  units: str,
  min: num,
  max: num,
});
const method = schema({ class: str, units: str, target_pressure: num });
const sim = schema({
  spacing: num,
  units: str,
  x_extent: pair,
  y_extent: pair,
  z_extent: pair,
  dt: num,
  t_end: num,
  c0: num,
  cfl: num,
  options: record(str),
});
const analysis = schema({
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
  param_constraints: record(constraint),
});
const fit = schema({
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
  top_n_candidates: int,
});
const sensitivity: Check = (v) => num(v) || list(pair)(v);
const element = schema({
  index: int,
  position: vec3,
  orientation: vec3,
  size: list(num),
  sensitivity,
  pin: int,
  units: str,
});
const transducer = schema({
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
  module_invert: list(bool),
});
const numericArray: Check = (v) =>
  Array.isArray(v) && v.every((x) => quantity(x) || numericArray(x));
const indexKeys = [
  "protocol_ids",
  "user_ids",
  "subject_ids",
  "transducer_ids",
  "session_ids",
  "run_ids",
  "volume_ids",
  "solution_ids",
  "photoscan_ids",
  "reference_numbers",
] as const;
const schemas: Record<OpenLifuExportKind, Check> = {
  run: schema({
    id: nullable(str),
    name: nullable(str),
    success_flag: nullable(bool),
    note: nullable(str),
    session_id: nullable(str),
    solution_id: nullable(str),
  }),
  session: (v) =>
    schema({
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
          photoscan_to_volume_tracking_approved: bool,
        }),
      ),
    })(v) && !Object.hasOwn(v as object, "volume"),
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
    virtual_fit_options: fit,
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
    approved: bool,
  }),
  subject: schema({ id: nullable(str), name: nullable(str), attrs: obj }),
  user: schema({
    id: str,
    password_hash: str,
    roles: list(str),
    name: str,
    description: str,
  }),
  volume: schema({ id: str, name: str, data_filename: str }),
  photoscan: schema({
    id: str,
    name: str,
    model_filename: nullable(str),
    texture_filename: nullable(str),
    mtl_filename: nullable(str),
    photoscan_approved: bool,
  }),
  transducer,
  index: (v) =>
    obj(v) &&
    indexKeys.filter((k) => Object.hasOwn(v, k)).length === 1 &&
    schema(Object.fromEntries(indexKeys.map((k) => [k, list(str)])))(v),
};
/** Conservatively label literal relative POSIX names only. No decoding,normalization or filesystem resolution.
 * Original unsafe/absolute/URI/native names remain on the reference without this optional hint. */
function relativePath(path: string): string | undefined {
  if (
    !path ||
    path.length > 4096 ||
    /[\\:%?#\x00-\x20\x7f]/.test(path) ||
    path.startsWith("/") ||
    path.split("/").some((p) => !p || p === "." || p === "..")
  )
    return undefined;
  return path;
}
function references(
  kind: OpenLifuExportKind,
  native: OpenLifuJsonObject,
  fileName?: string,
): readonly OpenLifuBinaryReference[] {
  const refs: OpenLifuBinaryReference[] = [];
  const external = (
    field: string,
    value: unknown,
    format: OpenLifuBinaryReference["format"],
  ) => {
    if (typeof value === "string")
      refs.push(
        Object.freeze({
          field,
          storage: "external",
          nativePath: value,
          relativePath: relativePath(value),
          format,
        }),
      );
  };
  if (kind === "volume")
    external("data_filename", native.data_filename, "volume-unparsed");
  if (kind === "photoscan")
    for (const [field, format] of [
      ["model_filename", "mesh-unparsed"],
      ["texture_filename", "texture-unparsed"],
      ["mtl_filename", "material-unparsed"],
    ] as const)
      external(field, native[field], format);
  const t =
    kind === "transducer"
      ? native
      : kind === "solution" && obj(native.transducer)
        ? native.transducer
        : undefined;
  if (t)
    for (const field of [
      "registration_surface_filename",
      "transducer_body_filename",
    ])
      external(
        (kind === "solution" ? "transducer." : "") + field,
        t[field],
        "mesh-unparsed",
      );
  if (kind === "solution") {
    if (typeof native.simulation_result === "string")
      refs.push(
        Object.freeze({
          field: "simulation_result",
          storage: "embedded-base64",
          format: "netcdf-unparsed",
        }),
      );
    else if (fileName !== undefined) {
      // Upstream _construct_nc_filepath_from_json_filepath splits at the FIRST dot.
      const separator = Math.max(
        fileName.lastIndexOf("/"),
        fileName.lastIndexOf("\\"),
      );
      const name = fileName.slice(separator + 1).split(".")[0] + ".nc";
      const parent = fileName.slice(0, separator + 1),
        path = parent + name;
      refs.push(
        Object.freeze({
          field: "simulation_result",
          storage: "conventional-companion",
          nativePath: path,
          relativePath: relativePath(path),
          format: "netcdf-unparsed",
        }),
      );
    }
  }
  return Object.freeze(refs);
}
function textLimit(text: unknown, max: number): asserts text is string {
  if (typeof text !== "string") throw new E("input");
  if (text.length > max) throw new E("capacity");
  let n;
  try {
    n = utf8Length(text);
  } catch {
    throw new E("format");
  }
  if (n > max) throw new E("capacity");
}
/** Internal fixed parser configuration snapshot;no I/O or document allocation. */
export function exportOptions(
  kind: OpenLifuExportKind,
  options: OpenLifuExportOptions,
) {
  if (typeof kind !== "string" || !Object.hasOwn(schemas, kind))
    throw new E("input");
  const o = fields(options, ["maxBytes", "maxValues", "maxDepth", "fileName"]),
    maxBytes = integer(
      o.maxBytes === undefined ? 4194304 : o.maxBytes,
      1,
      67108864,
    ),
    maxValues = integer(
      o.maxValues === undefined ? 200000 : o.maxValues,
      1,
      1000000,
    ),
    maxDepth = integer(o.maxDepth === undefined ? 32 : o.maxDepth, 1, 128);
  if (
    o.fileName !== undefined &&
    (typeof o.fileName !== "string" ||
      !o.fileName.trim() ||
      o.fileName.endsWith("/") ||
      o.fileName.endsWith("\\") ||
      o.fileName.length > 4096 ||
      /[\x00-\x1f\x7f]/.test(o.fileName))
  )
    throw new E("input");
  return Object.freeze({
    maxBytes,
    maxValues,
    maxDepth,
    fileName: o.fileName as string | undefined,
  });
}
/** Parse selected canonical Python to_json/to_dict exports without calling from_dict,
 * applying defaults,converting dates/units,instantiating plugins or following references.
 * Native NaN/Infinity and unsafe integer tokens are preserved explicitly;raw text is exact.
 * The caller declares kind;this is known-field shape validation,not file authenticity or a runnable/approved plan. */
export function parseOpenLifuExport<K extends OpenLifuExportKind>(
  kind: K,
  text: string,
  options: OpenLifuExportOptions = {},
): OpenLifuExport<K> {
  const o = exportOptions(kind, options),
    { maxBytes, maxValues, maxDepth } = o;
  textLimit(text, maxBytes);
  const native = parseBoundedJson(
    text,
    maxValues,
    maxDepth,
    (code) => new E(code),
    { unsafeIntegers: "bigint", nonFinite: "number" },
  );
  if (!schemas[kind](native)) throw new E("format");
  return Object.freeze({
    profile: "openlifu-planning-b3440921",
    kind,
    native: native as OpenLifuExportMap[K],
    raw: text,
    references: references(
      kind,
      native as OpenLifuJsonObject,
      o.fileName as string | undefined,
    ),
  });
}
/** Operational text is deliberately opaque:logger formatters vary. Preserve line endings,
 * blank lines and source order;no timestamp,severity,patient identity or treatment success is inferred.
 * Lazy,one line at a time,default4MiB/10000lines,max64MiB/1000000lines;no history allocation. */
export function* iterateOpenLifuLog(
  text: string,
  options: { readonly maxBytes?: number; readonly maxLines?: number } = {},
): Generator<OpenLifuLogLine> {
  const o = fields(options, ["maxBytes", "maxLines"]),
    maxBytes = integer(
      o.maxBytes === undefined ? 4194304 : o.maxBytes,
      1,
      67108864,
    ),
    maxLines = integer(
      o.maxLines === undefined ? 10000 : o.maxLines,
      1,
      1000000,
    );
  textLimit(text, maxBytes);
  let start = 0,
    line = 0;
  for (let i = 0; i < text.length; i++)
    if (text[i] === "\r" || text[i] === "\n") {
      const end = i,
        eol =
          text[i] === "\r" && text[i + 1] === "\n"
            ? "\r\n"
            : (text[i] as "\r" | "\n");
      if (eol === "\r\n") i++;
      if (++line > maxLines) throw new E("capacity");
      yield Object.freeze({ line, text: text.slice(start, end), eol });
      start = i + 1;
    }
  if (start < text.length) {
    if (++line > maxLines) throw new E("capacity");
    yield Object.freeze({ line, text: text.slice(start), eol: "" });
  }
}
