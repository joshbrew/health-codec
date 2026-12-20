import type { SourceIdentity } from "../../core/index.js";
import {
  OrbbecError,
  type OrbbecSelection,
  type OrbbecDescriptor,
  type OrbbecBatch,
} from "./types.js";
export function orbbecObject(
  v: unknown,
  keys?: readonly string[],
): Record<string, unknown> {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(v))
  )
    throw new OrbbecError("format");
  const out: Record<string, unknown> = Object.create(null);
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k)!;
    if (
      typeof k !== "string" ||
      !d.enumerable ||
      !("value" in d) ||
      d.value === undefined
    )
      throw new OrbbecError("format");
    out[k] = d.value;
  }
  if (
    keys &&
    (Object.keys(out).length !== keys.length ||
      keys.some((k) => !Object.hasOwn(out, k)))
  )
    throw new OrbbecError("format");
  return out;
}
export function orbbecArray(v: unknown, max: number): unknown[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    throw new OrbbecError("format");
  return Array.from({ length: v.length }, (_, i) => {
    const d = Object.getOwnPropertyDescriptor(v, String(i));
    if (!d?.enumerable || !("value" in d)) throw new OrbbecError("format");
    return d.value;
  });
}
export function orbbecInteger(
  v: unknown,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new OrbbecError("format");
  return v;
}
export function orbbecText(v: unknown, max = 4096): string {
  if (typeof v !== "string" || v.length > max) throw new OrbbecError("format");
  return v;
}
function number(v: unknown): number {
  if (typeof v !== "number") throw new OrbbecError("format");
  return v;
}
function vector(v: unknown, n: number): number[] {
  const a = orbbecArray(v, n).map(number);
  if (a.length !== n) throw new OrbbecError("format");
  return a;
}
export function orbbecEnum(v: unknown) {
  const o = orbbecObject(v, ["id", "name"]);
  return {
    id: orbbecInteger(o.id, -2147483648, 2147483647),
    name: orbbecText(o.name, 256),
  };
}
function wide(v: unknown, signed = false) {
  if (
    typeof v === "bigint" &&
    v >= (signed ? -(1n << 63n) : 0n) &&
    v < (signed ? 1n << 63n : 1n << 64n)
  )
    return v;
  return orbbecInteger(v, signed ? Number.MIN_SAFE_INTEGER : 0);
}
export function orbbecSource(v: unknown): Readonly<SourceIdentity> {
  const o = orbbecObject(v, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  if (
    Object.values(o).some((x) => !orbbecText(x, 2048).trim()) ||
    o.transport !== "native"
  )
    throw new OrbbecError("input");
  return Object.freeze({ ...o }) as unknown as Readonly<SourceIdentity>;
}
export const orbbecVideoStreams = Object.freeze([
  "depth",
  "color",
  "colorLeft",
  "colorRight",
  "infrared",
  "infraredLeft",
  "infraredRight",
] as const);
export function orbbecSelection(v: unknown): OrbbecSelection {
  const o = orbbecObject(v);
  const video = (orbbecVideoStreams as readonly unknown[]).includes(o.stream);
  orbbecObject(
    v,
    video
      ? ["sensorIndex", "stream", "format", "width", "height", "fps"]
      : ["sensorIndex", "stream", "format", "sampleRate", "fullScaleRange"],
  );
  orbbecInteger(o.sensorIndex, 0, 15);
  if (video) {
    orbbecInteger(o.width, 1, 8192);
    orbbecInteger(o.height, 1, 8192);
    orbbecInteger(o.fps, 1, 4000);
    if (
      !["Y16", "Z16", "Y8", "RGB", "BGR", "RGBA", "BGRA"].includes(
        o.format as string,
      ) ||
      (o.stream === "depth" && !["Y16", "Z16"].includes(o.format as string))
    )
      throw new OrbbecError("unsupported");
  } else {
    if (
      !["accel", "gyro"].includes(o.stream as string) ||
      o.format !== (o.stream === "accel" ? "ACCEL" : "GYRO")
    )
      throw new OrbbecError("unsupported");
    orbbecInteger(o.sampleRate, 1, 65535);
    orbbecInteger(o.fullScaleRange, 1, 65535);
  }
  return Object.freeze({ ...o }) as OrbbecSelection;
}
export function orbbecSelections(v: unknown) {
  const a = orbbecArray(v, 8).map(orbbecSelection);
  if (!a.length || new Set(a.map((s) => s.sensorIndex)).size !== a.length)
    throw new OrbbecError("input");
  return Object.freeze(a);
}
export function orbbecDeviceInfo(v: unknown) {
  const o = orbbecObject(v, [
    "name",
    "serial",
    "uid",
    "connectionType",
    "pid",
    "vid",
  ]);
  return {
    name: o.name === null ? null : orbbecText(o.name),
    serial: orbbecText(o.serial, 256),
    uid: orbbecText(o.uid, 256),
    connectionType:
      o.connectionType === null ? null : orbbecText(o.connectionType, 256),
    pid: orbbecInteger(o.pid, 0, 65535),
    vid: orbbecInteger(o.vid, 0, 65535),
  };
}
export function validateOrbbecDescriptor(
  v: unknown,
  serial: string,
  streams: readonly OrbbecSelection[],
): OrbbecDescriptor {
  const o = orbbecObject(v, [
    "sdk",
    "wrapperVersion",
    "sdkVersion",
    "acquisition",
    "hostByteOrder",
    "device",
    "firmwareVersion",
    "hardwareVersion",
    "state",
    "profiles",
    "extrinsics",
  ]);
  if (
    !(
      o.sdk === "v2" &&
      o.wrapperVersion === "2.1.3" &&
      o.sdkVersion === "2.10.6"
    ) &&
    !(o.sdk === "v1" && o.wrapperVersion === null && o.sdkVersion === "1.10.16")
  )
    throw new OrbbecError("backend-version");
  if (
    !["live", "recording", "playback", "injected"].includes(
      o.acquisition as string,
    ) ||
    !["little", "big"].includes(o.hostByteOrder as string)
  )
    throw new OrbbecError("format");
  const device = orbbecDeviceInfo(o.device);
  if (device.serial !== serial) throw new OrbbecError("ownership");
  const profiles = orbbecArray(o.profiles, 8).map((v, i) => {
    const p = orbbecObject(v, [
        "selection",
        "nativeStream",
        "nativeFormat",
        "nativeSensor",
        "video",
        "motion",
      ]),
      s = orbbecSelection(p.selection);
    if (
      JSON.stringify(s, Object.keys(s).sort()) !==
      JSON.stringify(streams[i], Object.keys(streams[i] ?? {}).sort())
    )
      throw new OrbbecError("ownership");
    let video = null,
      motion = null;
    if (p.video !== null) {
      if (!("width" in s)) throw new OrbbecError("format");
      const x = orbbecObject(p.video, ["intrinsic", "distortion"]);
      let intrinsic = null,
        distortion = null;
      if (x.intrinsic !== null) {
        const q = orbbecObject(x.intrinsic, [
          "width",
          "height",
          "fx",
          "fy",
          "cx",
          "cy",
        ]);
        if (q.width !== s.width || q.height !== s.height)
          throw new OrbbecError("format");
        for (const k of ["fx", "fy", "cx", "cy"]) number(q[k]);
        intrinsic = { ...q };
      }
      if (x.distortion !== null) {
        const q = orbbecObject(x.distortion, [
          "k1",
          "k2",
          "k3",
          "k4",
          "k5",
          "k6",
          "p1",
          "p2",
          "model",
        ]);
        for (const k of ["k1", "k2", "k3", "k4", "k5", "k6", "p1", "p2"])
          number(q[k]);
        distortion = {
          ...q,
          model: q.model === null ? null : orbbecEnum(q.model),
        };
      }
      video = { intrinsic, distortion };
    }
    if (p.motion !== null) {
      if ("width" in s) throw new OrbbecError("format");
      const x = orbbecObject(p.motion, [
        "noiseDensity",
        "randomWalk",
        "referenceTemperature",
        "bias",
        "gravity",
        "scaleMisalignment",
        "temperatureSlope",
      ]);
      motion = {
        noiseDensity: number(x.noiseDensity),
        randomWalk: number(x.randomWalk),
        referenceTemperature: number(x.referenceTemperature),
        bias: vector(x.bias, 3),
        gravity: x.gravity === null ? null : vector(x.gravity, 3),
        scaleMisalignment: vector(x.scaleMisalignment, 9),
        temperatureSlope: vector(x.temperatureSlope, 9),
      };
      if ((s.stream === "gyro") !== (x.gravity === null))
        throw new OrbbecError("format");
    }
    return {
      selection: s,
      nativeStream: orbbecEnum(p.nativeStream),
      nativeFormat: orbbecEnum(p.nativeFormat),
      nativeSensor: orbbecEnum(p.nativeSensor),
      video,
      motion,
    };
  });
  if (profiles.length !== streams.length) throw new OrbbecError("format");
  const extrinsics = orbbecArray(o.extrinsics, 64).map((v) => {
    const x = orbbecObject(v, ["from", "to", "value"]);
    orbbecInteger(x.from, 0, streams.length - 1);
    orbbecInteger(x.to, 0, streams.length - 1);
    let value = null;
    if (x.value !== null) {
      const e = orbbecObject(x.value, ["rotation", "translationMm"]),
        rotation = orbbecArray(e.rotation, 3).map((r) => vector(r, 3));
      if (rotation.length !== 3) throw new OrbbecError("format");
      value = { rotation, translationMm: vector(e.translationMm, 3) };
    }
    return { from: x.from, to: x.to, value };
  });
  if (
    extrinsics.length !== streams.length ** 2 ||
    new Set(extrinsics.map((e) => e.from + ":" + e.to)).size !==
      extrinsics.length
  )
    throw new OrbbecError("format");
  return {
    ...o,
    device,
    profiles,
    extrinsics,
    state: wide(o.state),
    firmwareVersion: orbbecText(o.firmwareVersion),
    hardwareVersion: orbbecText(o.hardwareVersion),
  } as unknown as OrbbecDescriptor;
}
function bytes(v: unknown): Uint8Array {
  if (
    !(v instanceof Uint8Array) ||
    Object.getPrototypeOf(v) !== Uint8Array.prototype ||
    ["buffer", "byteLength", "length", "byteOffset"].some((k) =>
      Object.getOwnPropertyDescriptor(v, k),
    ) ||
    !(v.buffer instanceof ArrayBuffer) ||
    Object.getOwnPropertyDescriptor(v.buffer, "byteLength")
  )
    throw new OrbbecError("format");
  return v;
}
/** Validates bounded headers and borrows immutable owned byte snapshots. Injected producers must never recycle admitted arrays. */
export function validateOrbbecBatch(
  v: unknown,
  owner: SourceIdentity,
  streams: readonly OrbbecSelection[],
  maxBytes = 67108864,
): OrbbecBatch {
  orbbecInteger(maxBytes, 1, 67108864);
  const o = orbbecObject(v, ["source", "records"]),
    source = orbbecSource(o.source),
    expected = orbbecSource(owner);
  if (
    Object.keys(source).some(
      (k) =>
        source[k as keyof SourceIdentity] !==
        expected[k as keyof SourceIdentity],
    )
  )
    throw new OrbbecError("ownership");
  const records = orbbecArray(o.records, 32);
  if (!records.length) throw new OrbbecError("format");
  let last = -1,
    total = 0;
  const out = records.map((v) => {
    const r = orbbecObject(v);
    orbbecInteger(r.sequence);
    if ((r.sequence as number) <= last) throw new OrbbecError("format");
    last = r.sequence as number;
    if (r.kind === "playback") {
      orbbecObject(v, ["kind", "sequence", "status"]);
      total += 1024;
      return { ...r, status: orbbecEnum(r.status) };
    }
    if (r.kind === "state") {
      orbbecObject(v, ["kind", "sequence", "state", "message"]);
      const message = orbbecText(r.message, 8192);
      total += 1024 + message.length * 2;
      return { ...r, state: wide(r.state), message };
    }
    const s = streams[orbbecInteger(r.profileIndex, 0, streams.length - 1)],
      common = [
        "kind",
        "sequence",
        "profileIndex",
        "nativeFrameType",
        "frameIndex",
        "deviceTimestampUs",
        "systemTimestampUs",
        "globalTimestampUs",
        "metadata",
        "bytes",
        "stream",
        "format",
      ];
    orbbecObject(
      v,
      r.kind === "video"
        ? [
            ...common,
            "width",
            "height",
            "pixelType",
            "dataSource",
            "availableBits",
            "strideBytes",
            "rawMetadata",
            "depthScaleMm",
          ]
        : [...common, "xyz", "temperatureCelsius", "unit"],
    );
    if (r.stream !== s.stream || r.format !== s.format)
      throw new OrbbecError("ownership");
    const raw = bytes(r.bytes);
    if (raw.length < 1) throw new OrbbecError("format");
    total += raw.buffer.byteLength + 1024;
    const metadata = orbbecArray(r.metadata, 64).map((v) => {
      const x = orbbecObject(v, ["id", "name", "supported", "value"]);
      orbbecInteger(x.id, 0, 65535);
      if (
        typeof x.supported !== "boolean" ||
        (x.supported ? x.value === null : x.value !== null)
      )
        throw new OrbbecError("format");
      return {
        id: x.id,
        name: orbbecText(x.name, 256),
        supported: x.supported,
        value: x.value === null ? null : wide(x.value, true),
      };
    });
    total += metadata.length * 1024;
    if (new Set(metadata.map((m) => m.id)).size !== metadata.length)
      throw new OrbbecError("format");
    const base = {
      ...r,
      bytes: raw,
      nativeFrameType: orbbecEnum(r.nativeFrameType),
      frameIndex: wide(r.frameIndex),
      deviceTimestampUs: wide(r.deviceTimestampUs),
      systemTimestampUs: wide(r.systemTimestampUs),
      globalTimestampUs: wide(r.globalTimestampUs),
      metadata,
    };
    if (r.kind === "video" && "width" in s) {
      if (
        r.width !== s.width ||
        r.height !== s.height ||
        r.strideBytes !== null
      )
        throw new OrbbecError("format");
      if (
        raw.length <
        s.width *
          s.height *
          { Y16: 2, Z16: 2, Y8: 1, RGB: 3, BGR: 3, RGBA: 4, BGRA: 4 }[s.format]
      )
        throw new OrbbecError("format");
      if (
        r.dataSource !== null &&
        !["infrared", "infraredLeft", "infraredRight"].includes(s.stream)
      )
        throw new OrbbecError("format");
      orbbecInteger(r.availableBits, 0, 32);
      const m = r.rawMetadata === null ? null : bytes(r.rawMetadata);
      if (m) {
        if (m.length > 65536) throw new OrbbecError("capacity");
        total += m.buffer.byteLength;
      }
      if (
        s.stream === "depth"
          ? typeof r.depthScaleMm !== "number" ||
            !Number.isFinite(r.depthScaleMm) ||
            r.depthScaleMm <= 0
          : r.depthScaleMm !== null
      )
        throw new OrbbecError("format");
      return {
        ...base,
        pixelType: r.pixelType === null ? null : orbbecEnum(r.pixelType),
        dataSource: r.dataSource === null ? null : orbbecEnum(r.dataSource),
        rawMetadata: m,
      };
    }
    if (r.kind !== "motion" || "width" in s || r.unit !== "sdk-native")
      throw new OrbbecError("format");
    return {
      ...base,
      xyz: vector(r.xyz, 3),
      temperatureCelsius: number(r.temperatureCelsius),
    };
  });
  if (total > maxBytes) throw new OrbbecError("capacity");
  return { source, records: out } as unknown as OrbbecBatch;
}
