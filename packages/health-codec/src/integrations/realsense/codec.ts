import type { SourceIdentity } from "../../core/index.js";
import {
  RealSenseError,
  type RealSenseSelection,
  type RealSenseDescriptor,
  type RealSenseBatch,
} from "./types.js";
export const realSensePixelBytes = Object.freeze({
  z16: 2,
  y8: 1,
  y16: 2,
  rgb8: 3,
  bgr8: 3,
  rgba8: 4,
  bgra8: 4,
});
export function realSenseObject(
  v: unknown,
  keys?: readonly string[],
): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new RealSenseError("format");
  const o: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new RealSenseError("format");
    o[k] = d.value;
  }
  if (
    keys &&
    (Object.keys(o).length !== keys.length ||
      keys.some((k) => !Object.hasOwn(o, k)))
  )
    throw new RealSenseError("format");
  return o;
}
export function realSenseArray(v: unknown, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new RealSenseError("format");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d || !d.enumerable || !("value" in d))
      throw new RealSenseError("format");
    return d.value;
  });
}
export function realSenseInteger(
  v: unknown,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new RealSenseError("format");
  return v;
}
export function realSenseText(v: unknown, max = 4096): string {
  if (typeof v !== "string" || v.length > max)
    throw new RealSenseError("format");
  return v;
}
export function realSenseSource(v: unknown): Readonly<SourceIdentity> {
  const o = realSenseObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  if (
    Object.values(o).some((v) => !realSenseText(v, 2048).trim()) ||
    o.transport !== "native"
  )
    throw new RealSenseError("input");
  return Object.freeze({ ...o }) as unknown as Readonly<SourceIdentity>;
}
export function realSenseSelection(v: unknown): RealSenseSelection {
  const o = realSenseObject(v);
  const video = ["depth", "color", "infrared"].includes(o.stream as string);
  realSenseObject(
    v,
    video
      ? ["sensorIndex", "index", "fps", "stream", "format", "width", "height"]
      : ["sensorIndex", "index", "fps", "stream", "format"],
  );
  realSenseInteger(o.sensorIndex, 0, 15);
  realSenseInteger(o.index, 0, 31);
  realSenseInteger(o.fps, 1, 4000);
  if (video) {
    realSenseInteger(o.width, 1, 8192);
    realSenseInteger(o.height, 1, 8192);
    if (
      !Object.hasOwn(realSensePixelBytes, o.format as string) ||
      (o.stream === "depth" && o.format !== "z16")
    )
      throw new RealSenseError("unsupported");
  } else if (
    !["accel", "gyro"].includes(o.stream as string) ||
    o.format !== "motion_xyz32f"
  )
    throw new RealSenseError("unsupported");
  return Object.freeze({ ...o }) as RealSenseSelection;
}
export function realSenseSelections(v: unknown): readonly RealSenseSelection[] {
  const a = realSenseArray(v, 8).map(realSenseSelection);
  if (
    !a.length ||
    new Set(a.map((s) => JSON.stringify(s, Object.keys(s).sort()))).size !==
      a.length ||
    new Set(a.map((s) => [s.sensorIndex, s.stream, s.index].join(":"))).size !==
      a.length
  )
    throw new RealSenseError("input");
  return Object.freeze(a);
}
function enumeration(v: unknown) {
  const o = realSenseObject(v, ["id", "name"]);
  return {
    id: realSenseInteger(o.id, 0, 65535),
    name: realSenseText(o.name, 256),
  };
}
function numeric(v: unknown): number {
  if (typeof v !== "number") throw new RealSenseError("format");
  return v;
}
function vector(v: unknown, n: number): number[] {
  const a = realSenseArray(v, n).map(numeric);
  if (a.length !== n) throw new RealSenseError("format");
  return a;
}
function wide(v: unknown) {
  if (typeof v === "bigint" && v >= -(1n << 63n) && v < 1n << 64n) return v;
  return realSenseInteger(v, Number.MIN_SAFE_INTEGER);
}
/** Header validation with borrowed immutable byte ownership:no multi-megabyte common-layer copy.
 * Injected producers must supply fresh nonrecycled owned Uint8Arrays;Node wire buffers already meet this contract.
 * Bounds include backing buffers,not just small views. No SharedArrayBuffer/accessor/sparse payloads.
 */
export function validateRealSenseBatch(
  value: unknown,
  owner: SourceIdentity,
  profiles: readonly RealSenseSelection[],
  maxBytes = 8388608,
): RealSenseBatch {
  realSenseInteger(maxBytes, 1, 67108864);
  const o = realSenseObject(value, ["source", "records"]),
    source = realSenseSource(o.source),
    pinned = realSenseSource(owner);
  if (
    Object.keys(source).some(
      (k) =>
        source[k as keyof SourceIdentity] !== pinned[k as keyof SourceIdentity],
    )
  )
    throw new RealSenseError("ownership");
  const records = realSenseArray(o.records, 32);
  if (!records.length) throw new RealSenseError("format");
  let last = -1,
    total = 0;
  const result = records.map((v) => {
    const r = realSenseObject(v);
    const seq = realSenseInteger(r.sequence);
    if (seq <= last) throw new RealSenseError("format");
    last = seq;
    if (r.kind === "notification") {
      realSenseObject(v, [
        "kind",
        "sequence",
        "sensorIndex",
        "timestamp",
        "category",
        "severity",
        "description",
        "serializedData",
      ]);
      realSenseInteger(r.sensorIndex, 0, 15);
      if (!profiles.some((p) => p.sensorIndex === r.sensorIndex))
        throw new RealSenseError("ownership");
      total +=
        realSenseText(r.description, 8192).length * 2 +
        realSenseText(r.serializedData, 65536).length * 2 +
        1024;
      return {
        ...r,
        timestamp: numeric(r.timestamp),
        category: enumeration(r.category),
        severity: enumeration(r.severity),
      };
    }
    const p =
      profiles[realSenseInteger(r.profileIndex, 0, profiles.length - 1)];
    const common = [
      "kind",
      "sequence",
      "profileIndex",
      "frameNumber",
      "timestamp",
      "timestampDomain",
      "metadata",
      "bytes",
      "stream",
      "format",
    ];
    realSenseObject(
      v,
      r.kind === "video"
        ? [...common, "width", "height", "stride", "bitsPerPixel", "depthUnits"]
        : [...common, "xyz", "unit"],
    );
    if (r.stream !== p.stream || r.format !== p.format)
      throw new RealSenseError("ownership");
    if (
      !(r.bytes instanceof Uint8Array) ||
      Object.getPrototypeOf(r.bytes) !== Uint8Array.prototype ||
      ["buffer", "byteLength", "byteOffset", "length"].some((k) =>
        Object.getOwnPropertyDescriptor(r.bytes, k),
      ) ||
      !(r.bytes.buffer instanceof ArrayBuffer) ||
      Object.getOwnPropertyDescriptor(r.bytes.buffer, "byteLength")
    )
      throw new RealSenseError("format");
    total += r.bytes.buffer.byteLength + 1024;
    const metadata = realSenseArray(r.metadata, 64).map((m) => {
      const x = realSenseObject(m, ["id", "name", "supported", "value"]);
      realSenseInteger(x.id, 0, 255);
      realSenseText(x.name, 256);
      if (
        typeof x.supported !== "boolean" ||
        (x.supported ? x.value === null : x.value !== null)
      )
        throw new RealSenseError("format");
      return {
        id: realSenseInteger(x.id, 0, 255),
        name: realSenseText(x.name, 256),
        supported: x.supported,
        value: x.value === null ? null : wide(x.value),
      };
    });
    total += metadata.length * 1024;
    if (new Set(metadata.map((m) => m.id)).size !== metadata.length)
      throw new RealSenseError("format");
    const base = {
      ...r,
      frameNumber: wide(r.frameNumber),
      timestamp: numeric(r.timestamp),
      timestampDomain: enumeration(r.timestampDomain),
      metadata,
    };
    if (base.frameNumber < 0) throw new RealSenseError("format");
    if (r.kind === "video" && "width" in p) {
      const bpp = realSensePixelBytes[p.format];
      if (
        r.width !== p.width ||
        r.height !== p.height ||
        r.bitsPerPixel !== bpp * 8 ||
        realSenseInteger(r.stride, p.width * bpp, 1048576) * p.height !==
          r.bytes.byteLength
      )
        throw new RealSenseError("format");
      if (
        p.stream === "depth"
          ? typeof r.depthUnits !== "number" ||
            !Number.isFinite(r.depthUnits) ||
            r.depthUnits <= 0
          : r.depthUnits !== null
      )
        throw new RealSenseError("format");
      return base;
    }
    if (
      r.kind !== "motion" ||
      !["accel", "gyro"].includes(p.stream) ||
      r.unit !== (p.stream === "accel" ? "m/s^2" : "rad/s") ||
      r.bytes.byteLength !== 12
    )
      throw new RealSenseError("format");
    return { ...base, xyz: vector(r.xyz, 3) };
  });
  if (total > maxBytes) throw new RealSenseError("capacity");
  return { source, records: result } as unknown as RealSenseBatch;
}
/** Selected initial SDK profiles/calibration;all arrays are validated without filling unavailable calibration. */
export function validateRealSenseDescriptor(
  value: unknown,
  serial: string,
  selected: readonly RealSenseSelection[],
): RealSenseDescriptor {
  const o = realSenseObject(value, [
    "acquisition",
    "serial",
    "sdkVersion",
    "hostByteOrder",
    "deviceInfo",
    "profiles",
    "extrinsics",
  ]);
  if (o.serial !== serial) throw new RealSenseError("ownership");
  if (
    !["live", "recording", "playback", "injected"].includes(
      o.acquisition as string,
    )
  )
    throw new RealSenseError("format");
  if (o.sdkVersion !== "2.59.1.11053")
    throw new RealSenseError("backend-version");
  const info = realSenseObject(o.deviceInfo);
  if (Object.keys(info).length > 64) throw new RealSenseError("capacity");
  for (const [k, v] of Object.entries(info)) {
    realSenseText(k, 256);
    realSenseText(v);
  }
  const profiles = realSenseArray(o.profiles, 8).map((v, i) => {
    const p = realSenseObject(v, [
      "selection",
      "uniqueId",
      "nativeStream",
      "nativeFormat",
      "videoIntrinsics",
      "motionIntrinsics",
    ]);
    const s = realSenseSelection(p.selection);
    if (
      JSON.stringify(s, Object.keys(s).sort()) !==
      JSON.stringify(selected[i], Object.keys(selected[i] ?? {}).sort())
    )
      throw new RealSenseError("ownership");
    let video = null,
      motion = null;
    if (p.videoIntrinsics !== null) {
      const x = realSenseObject(p.videoIntrinsics, [
        "width",
        "height",
        "ppx",
        "ppy",
        "fx",
        "fy",
        "model",
        "coeffs",
      ]);
      if (!("width" in s) || x.width !== s.width || x.height !== s.height)
        throw new RealSenseError("format");
      for (const k of ["ppx", "ppy", "fx", "fy"]) numeric(x[k]);
      video = {
        ...x,
        model: enumeration(x.model),
        coeffs: vector(x.coeffs, 5),
      };
    }
    if (p.motionIntrinsics !== null) {
      const x = realSenseObject(p.motionIntrinsics, [
        "data",
        "noiseVariances",
        "biasVariances",
      ]);
      if (!["accel", "gyro"].includes(s.stream))
        throw new RealSenseError("format");
      const rows = realSenseArray(x.data, 3).map((row) => vector(row, 4));
      if (rows.length !== 3) throw new RealSenseError("format");
      motion = {
        data: rows,
        noiseVariances: vector(x.noiseVariances, 3),
        biasVariances: vector(x.biasVariances, 3),
      };
    }
    return {
      selection: s,
      uniqueId: realSenseInteger(p.uniqueId),
      nativeStream: enumeration(p.nativeStream),
      nativeFormat: enumeration(p.nativeFormat),
      videoIntrinsics: video,
      motionIntrinsics: motion,
    };
  });
  if (
    profiles.length !== selected.length ||
    new Set(profiles.map((p) => p.uniqueId)).size !== profiles.length
  )
    throw new RealSenseError("format");
  const extrinsics = realSenseArray(o.extrinsics, 64).map((v) => {
    const x = realSenseObject(v, ["from", "to", "value"]);
    realSenseInteger(x.from, 0, profiles.length - 1);
    realSenseInteger(x.to, 0, profiles.length - 1);
    let data = null;
    if (x.value !== null) {
      const e = realSenseObject(x.value, ["rotation", "translation"]);
      data = {
        rotation: vector(e.rotation, 9),
        translation: vector(e.translation, 3),
      };
    }
    return { from: x.from, to: x.to, value: data };
  });
  if (
    extrinsics.length !== profiles.length ** 2 ||
    new Set(extrinsics.map((x) => x.from + ":" + x.to)).size !==
      extrinsics.length
  )
    throw new RealSenseError("format");
  if (!["little", "big"].includes(o.hostByteOrder as string))
    throw new RealSenseError("format");
  return {
    acquisition: o.acquisition,
    serial,
    sdkVersion: "2.59.1.11053",
    hostByteOrder: o.hostByteOrder,
    deviceInfo: { ...info },
    profiles,
    extrinsics,
  } as unknown as RealSenseDescriptor;
}
