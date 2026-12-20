import {
  TobiiProError,
  tobiiProStreams,
  tobiiProControlGroups,
  tobiiProSubscriptions,
  type TobiiProMetadata,
  type TobiiProStream,
  type TobiiProBatch,
  type TobiiProValue,
} from "./types.js";
import { createSource, type SourceIdentity } from "../../core/index.js";
export function tobiiProInteger(v: unknown, min = 1, max = 65536): number {
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < min || v > max)
    throw new TobiiProError("input");
  return v;
}
export function tobiiProSelection(streams: readonly TobiiProStream[]) {
  if (
    !Array.isArray(streams) ||
    !streams.length ||
    streams.length > 8 ||
    new Set(streams).size !== streams.length ||
    streams.some((s) => !tobiiProStreams.includes(s))
  )
    throw new TobiiProError("input");
  return Object.freeze([...streams]);
}
/** Bounded snapshot without JSON numeric loss. Unknown SDK dictionary fields survive;classes/accessors/cycles reject. */
export function snapshotTobiiProValue(
  value: unknown,
  maxBytes = 8388608,
): TobiiProValue {
  tobiiProInteger(maxBytes, 1, 67108864);
  let bytes = 0,
    nodes = 0;
  const active = new Set<object>();
  const charge = (n: number) => {
    bytes += n;
    if (bytes > maxBytes) throw new TobiiProError("capacity");
  };
  function visit(v: unknown, depth: number): TobiiProValue {
    if (++nodes > 32768 || depth > 16) throw new TobiiProError("capacity");
    charge(16);
    if (
      v === null ||
      typeof v === "boolean" ||
      typeof v === "number" ||
      typeof v === "bigint"
    )
      return v;
    if (typeof v === "string") {
      charge(v.length * 2);
      return v;
    }
    if (!v || typeof v !== "object" || active.has(v))
      throw new TobiiProError("format");
    if (v instanceof Uint8Array) {
      if (!(v.buffer instanceof ArrayBuffer)) throw new TobiiProError("format");
      charge(v.byteLength);
      return Uint8Array.from(v);
    }
    if (
      Object.getPrototypeOf(v) !== Object.prototype &&
      Object.getPrototypeOf(v) !== null &&
      !Array.isArray(v)
    )
      throw new TobiiProError("format");
    active.add(v);
    let out: TobiiProValue;
    if (Array.isArray(v)) {
      if (v.length > 8192) throw new TobiiProError("capacity");
      if (Reflect.ownKeys(v).length !== v.length + 1)
        throw new TobiiProError("format");
      const values: TobiiProValue[] = [];
      for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d?.enumerable || !("value" in d))
          throw new TobiiProError("format");
        values.push(visit(d.value, depth + 1));
      }
      out = values;
    } else {
      const obj: Record<string, TobiiProValue> = Object.create(null);
      for (const key of Reflect.ownKeys(v)) {
        const d = Object.getOwnPropertyDescriptor(v, key)!;
        if (typeof key !== "string" || !d.enumerable || !("value" in d))
          throw new TobiiProError("format");
        charge(key.length * 2);
        obj[key] = visit(d.value, depth + 1);
      }
      out = obj;
    }
    active.delete(v);
    return out;
  }
  return visit(value, 0);
}
const object = (v: unknown): v is Record<string, any> =>
  !!v &&
  typeof v === "object" &&
  !Array.isArray(v) &&
  !(v instanceof Uint8Array);
const text = (v: unknown) =>
  typeof v === "string" && v.length <= 4096 && !/[\x00-\x1f]/.test(v);
const stamp = (v: unknown) =>
  (typeof v === "number" && Number.isSafeInteger(v)) ||
  (typeof v === "bigint" && v >= -(1n << 63n) && v < 1n << 63n);
const valid = (v: unknown) => typeof v === "boolean" || v === 0 || v === 1;
const point = (v: unknown, n: number) =>
  Array.isArray(v) && v.length === n && v.every((x) => typeof x === "number");
/** Validates selected SDK contract and exact host ownership;does not authenticate a device or infer model capability. */
export function validateTobiiProMetadata(
  input: unknown,
  serial: string,
  address: string,
  streams: readonly TobiiProStream[],
): TobiiProMetadata {
  const m: unknown = snapshotTobiiProValue(input, 262144);
  if (
    !object(m) ||
    m.packageVersion !== "2.1.0" ||
    m.queuePolicy !== "fail-closed" ||
    ![
      "address",
      "serial_number",
      "device_name",
      "model",
      "firmware_version",
      "runtime_version",
      "sdkVersion",
    ].every((k) => text(m[k])) ||
    !m.sdkVersion ||
    !Array.isArray(m.device_capabilities) ||
    m.device_capabilities.length > 64 ||
    !m.device_capabilities.every(text) ||
    !Array.isArray(m.pythonVersion) ||
    m.pythonVersion.length !== 3 ||
    !m.pythonVersion.every((x) => Number.isSafeInteger(x) && x >= 0) ||
    !Array.isArray(m.streams) ||
    JSON.stringify(m.streams) !== JSON.stringify(streams) ||
    !Array.isArray(m.controlPolicy) ||
    m.controlPolicy.length > 3 ||
    new Set(m.controlPolicy).size !== m.controlPolicy.length ||
    m.controlPolicy.some((v) => !tobiiProControlGroups.includes(v)) ||
    ![m.maxBufferedRecords, m.maxBufferedBytes, m.batchRecords].every(
      (x) => Number.isSafeInteger(x) && x > 0,
    ) ||
    m.maxBufferedRecords > 8192 ||
    m.maxBufferedBytes < 4096 ||
    m.maxBufferedBytes > 16777216 ||
    m.batchRecords > 64
  )
    throw new TobiiProError("format");
  if (m.serial_number !== serial || m.address !== address)
    throw new TobiiProError("ownership");
  return m as unknown as TobiiProMetadata;
}
/** Exact source callback dictionary shapes;invalid flags/NaN/off-display values remain raw. No eye averaging,filtering,clock repair or blink inference. */
export function snapshotTobiiProBatch<S extends TobiiProStream>(
  input: unknown,
  stream: S,
  source: SourceIdentity,
  maxRecords = 64,
  maxBytes = 8388608,
): TobiiProBatch<S> {
  tobiiProInteger(maxRecords, 1, 64);
  if (!tobiiProStreams.includes(stream)) throw new TobiiProError("input");
  const b: unknown = snapshotTobiiProValue(input, maxBytes);
  if (
    !object(b) ||
    b.stream !== stream ||
    !Array.isArray(b.records) ||
    !b.records.length ||
    b.records.length > maxRecords ||
    !object(b.source) ||
    Object.keys(createSource(source)).some(
      (k) => b.source[k] !== source[k as keyof SourceIdentity],
    )
  )
    throw new TobiiProError("format");
  let seq = -1;
  for (const r of b.records) {
    if (
      !object(r) ||
      r.stream !== stream ||
      !text(r.subscription) ||
      !(tobiiProSubscriptions[stream] as readonly string[]).includes(
        r.subscription,
      ) ||
      !Number.isSafeInteger(r.sequence) ||
      r.sequence <= seq ||
      !object(r.data)
    )
      throw new TobiiProError("format");
    seq = r.sequence;
    const d = r.data;
    if (stream === "gaze") {
      for (const eye of ["left", "right"])
        if (
          !point(d[eye + "_gaze_point_on_display_area"], 2) ||
          !point(d[eye + "_gaze_point_in_user_coordinate_system"], 3) ||
          !point(d[eye + "_gaze_origin_in_user_coordinate_system"], 3) ||
          ![
            "gaze_point_validity",
            "gaze_origin_validity",
            "pupil_validity",
          ].every((k) => valid(d[eye + "_" + k])) ||
          typeof d[eye + "_pupil_diameter"] !== "number"
        )
          throw new TobiiProError("format");
    } else if (stream === "eyeOpenness") {
      if (
        !["left", "right"].every(
          (e) =>
            typeof d[e + "_eye_openness_value"] === "number" &&
            valid(d[e + "_eye_validity"]),
        )
      )
        throw new TobiiProError("format");
    } else if (stream === "externalSignal") {
      if (!Number.isSafeInteger(d.value) || !text(d.change_type))
        throw new TobiiProError("format");
    } else if (stream === "timeSynchronization") {
      if (
        !stamp(d.system_request_time_stamp) ||
        !stamp(d.system_response_time_stamp)
      )
        throw new TobiiProError("format");
    } else if (stream === "eyeImages") {
      if (
        !(d.image_data instanceof Uint8Array) ||
        !["camera_id", "top", "left", "region_id"].every((k) =>
          Number.isSafeInteger(d[k]),
        ) ||
        !text(d.image_type)
      )
        throw new TobiiProError("format");
    } else if (stream === "userPosition") {
      if (
        !["left", "right"].every(
          (e) =>
            point(d[e + "_user_position"], 3) &&
            valid(d[e + "_user_position_validity"]),
        )
      )
        throw new TobiiProError("format");
    } else if (
      stream === "streamErrors" &&
      !["source", "error", "message"].every((k) => typeof d[k] === "string")
    )
      throw new TobiiProError("format");
    if (
      stream !== "userPosition" &&
      ((!stamp(d.device_time_stamp) &&
        stream !== "notifications" &&
        stream !== "streamErrors") ||
        (stream !== "timeSynchronization" && !stamp(d.system_time_stamp)))
    )
      throw new TobiiProError("format");
  }
  return {
    source: createSource(source),
    stream,
    records: b.records,
    clock: {
      unit: "us",
      device: "sdk-device-clock",
      system: "sdk-system-clock",
      epoch: null,
    },
  } as unknown as TobiiProBatch<S>;
}
