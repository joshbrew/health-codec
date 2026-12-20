import { LocalDeviceError as E } from "../../api/callback.js";
import type {
  ClariusCastEvent,
  ClariusCastLimits,
  ClariusCastPosition,
  ClariusCastTgc,
} from "./cast-types.js";
const bad = (): never => {
  throw new E("invalid-output");
};
const cap = (): never => {
  throw new E("capacity");
};
const int = (n: unknown, min = -2147483648, max = 2147483647): number =>
  typeof n === "number" && Number.isInteger(n) && n >= min && n <= max
    ? n
    : bad();
function number(n: unknown): number {
  return typeof n === "number" ? n : bad();
}
function stamp(n: unknown): bigint {
  return typeof n === "bigint" && n >= -(1n << 63n) && n < 1n << 63n
    ? n
    : bad();
}
function object(v: unknown, keys: readonly string[]) {
  if (!v || typeof v !== "object" || Array.isArray(v)) return bad();
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return bad();
  const out: Record<string, unknown> = Object.create(null);
  if (Reflect.ownKeys(v).length !== keys.length) return bad();
  for (const k of keys) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    if (!d || !("value" in d)) return bad();
    out[k] = d.value;
  }
  return out;
}
function list(v: unknown, max: number): unknown[] {
  if (!Array.isArray(v) || v.length > max) return bad();
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !("value" in d)) return bad();
    out.push(d.value);
  }
  return out;
}
export function castLimits(o: ClariusCastLimits = {}) {
  const bounded = (n: unknown, d: number, max: number) => {
    if (n === undefined) return d;
    return int(n, 1, max);
  };
  return Object.freeze({
    maxFrameBytes: bounded(o.maxFrameBytes, 16 * 1024 ** 2, 64 * 1024 ** 2),
    maxPositions: bounded(o.maxPositions, 256, 8192),
    maxTextBytes: bounded(o.maxTextBytes, 16384, 1048576),
  });
}
function pos(v: unknown): ClariusCastPosition {
  const n = object(v, [
    "tm",
    "gx",
    "gy",
    "gz",
    "ax",
    "ay",
    "az",
    "mx",
    "my",
    "mz",
    "qw",
    "qx",
    "qy",
    "qz",
  ]);
  for (const k of Object.keys(n))
    n[k] = k === "tm" ? stamp(n[k]) : number(n[k]);
  return Object.freeze(n) as unknown as ClariusCastPosition;
}
function tgc(v: unknown): readonly ClariusCastTgc[] {
  const a = list(v, 10);
  if (a.length !== 10) return bad();
  return Object.freeze(
    a.map((v) => {
      const n = object(v, ["depth", "gain"]);
      return Object.freeze({ depth: number(n.depth), gain: number(n.gain) });
    }),
  );
}
const processed = [
  "width",
  "height",
  "bitsPerPixel",
  "imageSize",
  "micronsPerPixel",
  "originX",
  "originY",
  "tm",
  "angle",
  "fps",
  "overlay",
  "format",
  "tgc",
];
const raw = [
  "lines",
  "samples",
  "bitsPerSample",
  "axialSize",
  "lateralSize",
  "samplingRate",
  "vsound",
  "tm",
  "jpeg",
  "rf",
  "angle",
  "fps",
  "tgc",
];
const spectral = [
  "lines",
  "samples",
  "bitsPerSample",
  "period",
  "micronsPerSample",
  "velocityPerSample",
  "pw",
];
const integerKeys = new Set([
  "width",
  "height",
  "bitsPerPixel",
  "imageSize",
  "overlay",
  "format",
  "lines",
  "samples",
  "bitsPerSample",
  "jpeg",
  "rf",
  "pw",
]);
/** Snapshot exactly one pinned Cast13.1 callback event. Copies borrowed image bytes once; native structs/arrays
 * become independent frozen records. No sample decoding, compression, scaling, filtering or pixel reordering.
 * Rejects unknown struct fields/versions instead of guessing an ABI. Non-finite native doubles are preserved. */
export function captureClariusCastEvent(
  event: ClariusCastEvent,
  limits: ClariusCastLimits = {},
): ClariusCastEvent {
  const lim = castLimits(limits);
  // Read discriminant as data, never invoke an accessor from an untrusted bridge.
  const d =
    event && typeof event === "object"
      ? Object.getOwnPropertyDescriptor(event, "kind")
      : undefined;
  if (!d || !("value" in d)) return bad();
  const kind = d.value;
  if (kind === "processed" || kind === "raw" || kind === "spectral") {
    const e = object(
      event,
      kind === "spectral"
        ? ["kind", "info", "data"]
        : ["kind", "info", "data", "positions"],
    );
    const n = object(
      e.info,
      kind === "processed" ? processed : kind === "raw" ? raw : spectral,
    );
    for (const k of Object.keys(n))
      n[k] =
        k === "tgc"
          ? tgc(n[k])
          : k === "tm"
            ? stamp(n[k])
            : integerKeys.has(k)
              ? int(n[k])
              : number(n[k]);
    let bytes: bigint;
    if (kind === "processed") {
      int(n.width, 0);
      int(n.height, 0);
      int(n.imageSize, 0);
      int(n.format, 0, 3);
      if (n.format === 0 || n.format === 1) {
        const bpp = n.format === 0 ? 32 : 8;
        if (n.bitsPerPixel !== bpp) return bad();
        bytes =
          BigInt(n.width as number) *
          BigInt(n.height as number) *
          BigInt(bpp / 8);
        if (bytes !== BigInt(n.imageSize as number)) return bad();
      } else bytes = BigInt(n.imageSize as number);
    } else {
      int(n.lines, 0);
      int(n.samples, 0);
      const bits = int(n.bitsPerSample, 1, 64);
      if (bits % 8 !== 0) return bad(); // No source row-padding/packed-bit convention is assumed.
      if (kind === "raw") int(n.jpeg, 0);
      bytes =
        kind === "raw" && (n.jpeg as number) > 0
          ? BigInt(n.jpeg as number)
          : BigInt(n.lines as number) *
            BigInt(n.samples as number) *
            BigInt(bits / 8);
    }
    if (bytes > BigInt(lim.maxFrameBytes)) return cap();
    if (
      !(e.data instanceof Uint8Array) ||
      (typeof SharedArrayBuffer !== "undefined" &&
        e.data.buffer instanceof SharedArrayBuffer)
    )
      return bad();
    if (e.data.byteLength !== Number(bytes)) return bad();
    const positions =
      kind === "spectral"
        ? undefined
        : Object.freeze(list(e.positions, lim.maxPositions).map(pos));
    const out = {
      kind,
      info: Object.freeze(n),
      data: new Uint8Array(e.data),
      ...(positions ? { positions } : {}),
    };
    return Object.freeze(out) as unknown as ClariusCastEvent;
  }
  if (kind === "imu") {
    const e = object(event, ["kind", "position"]);
    return Object.freeze({ kind, position: pos(e.position) });
  }
  if (kind === "ready") {
    const e = object(event, ["kind", "stream", "timestamp", "size"]);
    return Object.freeze({
      kind,
      stream: int(e.stream),
      timestamp: stamp(e.timestamp),
      size: int(e.size, 0),
    });
  }
  if (kind === "freeze") {
    const e = object(event, ["kind", "state"]);
    return Object.freeze({ kind, state: int(e.state) });
  }
  if (kind === "button") {
    const e = object(event, ["kind", "button", "clicks"]);
    return Object.freeze({
      kind,
      button: int(e.button),
      clicks: int(e.clicks),
    });
  }
  if (kind === "progress") {
    const e = object(event, ["kind", "progress"]);
    return Object.freeze({ kind, progress: int(e.progress) });
  }
  if (kind === "error") {
    const e = object(event, ["kind", "message"]);
    if (typeof e.message !== "string") return bad();
    if (
      e.message.length > lim.maxTextBytes ||
      new TextEncoder().encode(e.message).byteLength > lim.maxTextBytes
    )
      return cap();
    return Object.freeze({ kind, message: e.message });
  }
  return bad();
}
/** Conservative bounded metadata estimate plus full retained image backing store. */
export function clariusCastEventBytes(e: ClariusCastEvent): number {
  if (e.kind === "processed" || e.kind === "raw")
    return e.data.buffer.byteLength + 1024 + e.positions.length * 128;
  if (e.kind === "spectral") return e.data.buffer.byteLength + 1024;
  if (e.kind === "error") return 128 + e.message.length * 2;
  return 256;
}
