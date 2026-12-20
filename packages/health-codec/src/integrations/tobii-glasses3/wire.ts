import { parseBoundedJson } from "../../files/json.js";
import { utf8Length } from "../../files/binary.js";
import { glasses3Protocol, glasses3Objects } from "./protocol.js";
import {
  Glasses3Error,
  type Glasses3Json,
  type Glasses3JsonObject,
} from "./types.js";
export function g3Integer(value: number, min: number, max: number): number {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new Glasses3Error("input");
  return value;
}
export function g3Object(v: unknown): v is Glasses3JsonObject {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
export function g3Text(v: unknown): asserts v is string {
  if (
    typeof v !== "string" ||
    !v.length ||
    v.length > 1024 ||
    /[\x00-\x1f\x7f]/.test(v)
  )
    throw new Glasses3Error("input");
}
export function g3Parse(text: string, max: number): Glasses3JsonObject {
  if (typeof text !== "string") throw new Glasses3Error("format");
  let bytes: number;
  try {
    bytes = utf8Length(text);
  } catch {
    throw new Glasses3Error("format");
  }
  if (text.length > max || bytes > max) throw new Glasses3Error("capacity");
  const v = parseBoundedJson(
    text,
    32768,
    32,
    (code) => new Glasses3Error(code),
  );
  if (!g3Object(v)) throw new Glasses3Error("format");
  return v;
}
interface Entry {
  readonly path: string;
  readonly kind: "property" | "action" | "signal";
  readonly type?: string;
  readonly writable?: boolean;
  readonly nullable?: boolean;
  readonly args?: readonly string[];
  readonly result?: string | null;
}
const entries = glasses3Protocol as readonly Entry[],
  staticEntries = new Map(
    entries.filter((e) => !e.path.includes("<")).map((e) => [e.path, e]),
  );
function pattern(p: string): RegExp {
  return new RegExp(
    "^" +
      p
        .split(/(<UUID>|<SerialNumber>)/)
        .map((p) =>
          p === "<UUID>"
            ? "[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}"
            : p === "<SerialNumber>"
              ? "[A-Za-z0-9_-]{1,128}"
              : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        )
        .join("") +
      "$",
  );
}
const dynamic = entries
    .filter((e) => e.path.includes("<"))
    .map((e) => ({ entry: e, pattern: pattern(e.path) })),
  objects = glasses3Objects.map((p) => pattern(p));
export function g3Entry(path: string, kind: Entry["kind"]): Entry {
  g3Text(path);
  const e =
    staticEntries.get(path) ?? dynamic.find((e) => e.pattern.test(path))?.entry;
  if (!e || e.kind !== kind) throw new Glasses3Error("input");
  return e;
}
export function g3ObjectPath(path: string): void {
  g3Text(path);
  if (!objects.some((p) => p.test(path))) throw new Glasses3Error("input");
}
export function g3Value(
  type: string | null | undefined,
  value: unknown,
  nullable = false,
): void {
  if (value === null && (nullable || type === null)) return;
  const valid =
    type === "string" || type === "bytes" || type === "enum"
      ? typeof value === "string"
      : type === "boolean"
        ? typeof value === "boolean"
        : type === "int"
          ? Number.isSafeInteger(value)
          : type === "real"
            ? typeof value === "number" && Number.isFinite(value)
            : type === "array"
              ? Array.isArray(value)
              : type === "object"
                ? g3Object(value)
                : false;
  if (!valid) throw new Glasses3Error("format");
}
export function g3Args(entry: Entry, args: unknown): void {
  if (!Array.isArray(args) || args.length !== entry.args!.length)
    throw new Glasses3Error("format");
  args.forEach((v, i) =>
    g3Value(entry.args![i], v, entry.path.endsWith("!meta-insert") && i === 1),
  );
}
export function g3Action(entry: Entry, value: unknown): void {
  g3Value(entry.result, value, entry.path.endsWith("!meta-lookup"));
  if (
    entry.path.endsWith("!meta-keys") &&
    (!Array.isArray(value) || value.some((v) => typeof v !== "string"))
  )
    throw new Glasses3Error("format");
  if (
    entry.path === "/system!available-gaze-frequencies" &&
    (!Array.isArray(value) ||
      value.some((v) => !Number.isSafeInteger(v) || v <= 0))
  )
    throw new Glasses3Error("format");
}
function vector(value: unknown, length: number): void {
  if (value === undefined || value === null) return;
  if (
    !Array.isArray(value) ||
    value.length !== length ||
    value.some(
      (v) => v !== null && (typeof v !== "number" || !Number.isFinite(v)),
    )
  )
    throw new Glasses3Error("format");
}
export function g3Sensor(kind: string, data: unknown): void {
  if (!g3Object(data)) throw new Glasses3Error("format");
  if (kind === "gaze") {
    vector(data.gaze2d, 2);
    vector(data.gaze3d, 3);
    for (const name of ["eyeleft", "eyeright"]) {
      const eye = data[name];
      if (eye === undefined || eye === null) continue;
      if (!g3Object(eye)) throw new Glasses3Error("format");
      vector(eye.gazeorigin, 3);
      vector(eye.gazedirection, 3);
      if (eye.pupildiameter !== undefined)
        g3Value("real", eye.pupildiameter, true);
    }
  }
  if (kind === "imu")
    for (const k of ["accelerometer", "gyroscope", "magnetometer"])
      vector(data[k], 3);
  if (kind === "event") {
    g3Value("string", data.tag);
    if (!Object.hasOwn(data, "object")) throw new Glasses3Error("format");
  }
  if (kind === "sync-port") {
    g3Value("string", data.direction);
    g3Value("int", data.value);
  }
}
export function g3Signal(entry: Entry, value: unknown): void {
  g3Args(entry, value);
  if (
    entry.path.startsWith("/rudimentary:") &&
    entry.path !== "/rudimentary:scene"
  )
    g3Sensor(entry.path.split(":")[1], (value as readonly unknown[])[1]);
}
export function g3Property(entry: Entry, value: unknown): void {
  g3Value(entry.type, value, entry.nullable);
  if (
    entry.path.startsWith("/rudimentary.") &&
    entry.path.endsWith("-sample")
  ) {
    if (!g3Object(value)) throw new Glasses3Error("format");
    const kind = entry.path.slice("/rudimentary.".length, -"-sample".length);
    if (value.type !== (kind === "sync-port" ? "syncport" : kind))
      throw new Glasses3Error("format");
    g3Value("real", value.timestamp);
    g3Sensor(kind, value.data);
  }
}
