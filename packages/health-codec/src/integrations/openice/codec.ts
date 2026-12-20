import { OpenIceError } from "./types.js";
import type {
  OpenIceBatch,
  OpenIceSampleInfo,
  OpenIceSampleIdentity,
  OpenIceSelection,
} from "./types.js";
import type { OpenIceTime, OpenIceTopic } from "./model.js";
import { openIceSchema } from "./xml.js";
import type { IceShape } from "./xml.js";
const fail = (): never => {
  throw new OpenIceError("schema");
};
function object(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return fail();
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return fail();
  const descriptors = Object.getOwnPropertyDescriptors(v);
  if (Object.values(descriptors).some((d) => !("value" in d))) return fail();
  return v as Record<string, unknown>;
}
const int32 = (v: unknown) =>
  typeof v === "number" &&
  Number.isInteger(v) &&
  v >= -2147483648 &&
  v <= 2147483647
    ? v
    : fail();
function int64(v: unknown): bigint {
  if (typeof v !== "string" || !/^-?(?:0|[1-9][0-9]{0,18})$/.test(v))
    return fail();
  const n = BigInt(v);
  return n >= -(1n << 63n) && n < 1n << 63n ? n : fail();
}
function identity(v: unknown): OpenIceSampleIdentity | null {
  if (v === null) return null;
  const o = object(v),
    guid = o.writer_guid;
  if (
    !Array.isArray(guid) ||
    guid.length !== 16 ||
    guid.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
  )
    return fail();
  return Object.freeze({
    writer_guid: Object.freeze([...guid]),
    sequence_number: int64(o.sequence_number),
  });
}
function info(v: unknown): OpenIceSampleInfo {
  const o = object(v);
  if (
    typeof o.valid_data !== "boolean" ||
    !["ALIVE", "NOT_ALIVE_DISPOSED", "NOT_ALIVE_NO_WRITERS"].includes(
      o.instance_state as string,
    ) ||
    !["NEW", "NOT_NEW"].includes(o.view_state as string) ||
    !["READ", "NOT_READ"].includes(o.sample_state as string)
  )
    return fail();
  return Object.freeze({
    valid_data: o.valid_data,
    instance_state: o.instance_state as OpenIceSampleInfo["instance_state"],
    view_state: o.view_state as OpenIceSampleInfo["view_state"],
    sample_state: o.sample_state as OpenIceSampleInfo["sample_state"],
    source_timestamp: int64(o.source_timestamp),
    reception_timestamp: int64(o.reception_timestamp),
    sample_identity: identity(o.sample_identity),
    related_sample_identity: identity(o.related_sample_identity),
  });
}
/** Decode our bounded gateway snapshot framing,not DDS/CDR. Binary float/array fields retain NaN,Infinity and signed zero. */
export function decodeOpenIceBatch(
  meta: unknown,
  body: Uint8Array,
  selection?: OpenIceSelection,
): OpenIceBatch {
  const o = object(meta);
  if (
    !(body instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      body.buffer instanceof SharedArrayBuffer) ||
    body.length > 16777216 ||
    typeof o.reader !== "string" ||
    o.reader.length > 48 ||
    typeof o.topic !== "string" ||
    !Object.hasOwn(openIceSchema.topics, o.topic) ||
    !Array.isArray(o.samples) ||
    o.samples.length > (selection?.maxCacheSamples ?? 256)
  )
    return fail();
  const spec = selection?.readers[o.reader];
  if (selection && (!spec || spec.topic !== o.topic)) return fail();
  let cursor = 0;
  const view = new DataView(body.buffer, body.byteOffset, body.byteLength);
  const binary = (
    v: unknown,
    unit: number,
    max: number,
  ): { offset: number; length: number } => {
    const b = object(v);
    if (
      b.offset !== cursor ||
      typeof b.length !== "number" ||
      !Number.isSafeInteger(b.length) ||
      b.length < 0 ||
      b.length > max ||
      cursor + b.length * unit > body.length
    )
      return fail();
    cursor += b.length * unit;
    return { offset: b.offset as number, length: b.length };
  };
  const decode = (s: IceShape, v: unknown, keys = false): unknown => {
    if (s.kind === "ref") {
      const d = openIceSchema.definitions[s.name!];
      if (d.kind === "alias") return decode(d.value!, v, keys);
      if (d.kind === "enum")
        return typeof v === "number" &&
          Number.isInteger(v) &&
          v >= 0 &&
          v < d.values!.length
          ? v
          : fail();
      const obj = object(v),
        fields = d.fields!.filter((f) => !keys || f.key),
        out: Record<string, unknown> = Object.create(null);
      if (Object.keys(obj).length !== fields.length) return fail();
      for (const f of fields) {
        if (!Object.hasOwn(obj, f.name)) return fail();
        out[f.name] = decode(f.type, obj[f.name]);
      }
      return Object.freeze(out);
    }
    if (s.kind === "long") return int32(v);
    if (s.kind === "boolean") return typeof v === "boolean" ? v : fail();
    if (s.kind === "string" || s.kind === "wstring") {
      if (typeof v !== "string" || v.includes("\0") || [...v].length > s.max!)
        return fail();
      for (const c of v) {
        const n = c.codePointAt(0)!;
        if ((n >= 0xd800 && n <= 0xdfff) || (s.kind === "string" && n > 255))
          return fail();
      }
      return v;
    }
    if (s.kind === "float") {
      const b = binary(v, 4, 1);
      if (b.length !== 1) return fail();
      return view.getFloat32(b.offset, true);
    }
    if (s.kind === "sequence") {
      if (s.item!.kind === "float") {
        const b = binary(v, 4, s.max!),
          values = new Float32Array(b.length);
        for (let i = 0; i < b.length; i++)
          values[i] = view.getFloat32(b.offset + i * 4, true);
        return values;
      }
      if (s.item!.kind === "octet") {
        const b = binary(v, 1, s.max!);
        return body.slice(b.offset, b.offset + b.length);
      }
      if (!Array.isArray(v) || v.length > s.max!) return fail();
      return Object.freeze(v.map((x) => decode(s.item!, x)));
    }
    return fail();
  };
  const type = openIceSchema.topics[o.topic],
    samples = o.samples.map((value) => {
      const row = object(value),
        nativeInfo = info(row.info);
      let data: unknown = null,
        keys: unknown = null;
      if (nativeInfo.valid_data) {
        if (row.keys !== null) return fail();
        data = decode({ kind: "ref", name: type }, row.data);
      } else {
        if (row.data !== null) return fail();
        if (row.keys !== null) {
          if (nativeInfo.instance_state !== "NOT_ALIVE_DISPOSED") return fail();
          keys = decode({ kind: "ref", name: type }, row.keys, true);
        }
      }
      const selected = (data ?? keys) as Record<string, unknown> | null;
      if (selection && selected) {
        if (o.topic === "Patient") {
          if (selected.mrn !== selection.patientMrn) return fail();
        } else if (o.topic === "TimeSync") {
          if (
            selected.heartbeat_source !== selection.uniqueDeviceIdentifier &&
            selected.heartbeat_recipient !== selection.uniqueDeviceIdentifier
          )
            return fail();
        } else if (
          selected.unique_device_identifier !== selection.uniqueDeviceIdentifier
        )
          return fail();
        for (const [key, field] of [
          ["metricIds", "metric_id"],
          ["unitIds", "unit_id"],
          ["instanceIds", "instance_id"],
        ] as const) {
          if (
            spec?.[key] &&
            !(spec[key] as readonly unknown[]).includes(selected[field])
          )
            return fail();
        }
      }
      return Object.freeze({
        topic: o.topic as OpenIceTopic,
        info: nativeInfo,
        data,
        keys,
      });
    });
  if (cursor !== body.length) return fail();
  return Object.freeze({
    reader: o.reader,
    topic: o.topic as OpenIceTopic,
    samples: Object.freeze(samples),
  }) as OpenIceBatch;
}
/** Explicit exact conversion only for canonical Time_t nanoseconds. Native epoch/clock validity is not established. */
export function openIceTimeNs(time: OpenIceTime): bigint {
  int32(time?.sec);
  int32(time?.nanosec);
  if (time.nanosec < 0 || time.nanosec >= 1000000000)
    throw new OpenIceError("schema");
  return BigInt(time.sec) * 1000000000n + BigInt(time.nanosec);
}
