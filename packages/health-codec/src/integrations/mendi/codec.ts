import { MendiError } from "./types.js";
import type {
  MendiDecodeOptions,
  MendiMessageKind,
  MendiMessages,
  MendiPacket,
  MendiWireField,
} from "./types.js";
type FieldType =
  "int32" | "uint32" | "bool" | "float" | "fixed32" | "bytes" | "adc";
type Field = readonly [string, FieldType];
const schemas: Record<MendiMessageKind, readonly Field[]> = {
  frame: [
    ["acc_x", "int32"],
    ["acc_y", "int32"],
    ["acc_z", "int32"],
    ["ang_x", "int32"],
    ["ang_y", "int32"],
    ["ang_z", "int32"],
    ["temp", "float"],
    ["ir_l", "int32"],
    ["red_l", "int32"],
    ["amb_l", "int32"],
    ["ir_r", "int32"],
    ["red_r", "int32"],
    ["amb_r", "int32"],
    ["ir_p", "int32"],
    ["red_p", "int32"],
    ["amb_p", "int32"],
  ],
  sensor: [
    ["read", "bool"],
    ["address", "uint32"],
    ["data", "fixed32"],
  ],
  imu: [
    ["read", "uint32"],
    ["address", "uint32"],
    ["data", "bytes"],
  ],
  adc: [
    ["voltage", "uint32"],
    ["charging", "bool"],
    ["usb", "bool"],
  ],
  diagnostics: [
    ["adc", "adc"],
    ["imu_ok", "bool"],
    ["sensor_ok", "bool"],
  ],
  calibration: [
    ["offset_l", "float"],
    ["offset_r", "float"],
    ["offset_p", "float"],
    ["enable", "bool"],
    ["low_power_mode", "bool"],
  ],
};
const wire: Record<FieldType, number> = {
  int32: 0,
  uint32: 0,
  bool: 0,
  float: 5,
  fixed32: 5,
  bytes: 2,
  adc: 2,
};
function bound(value: number, max: number) {
  if (!Number.isSafeInteger(value) || value < 1 || value > max)
    throw new MendiError("input");
  return value;
}
/** One cursor per message, no BigInt or growing byte history per sensor value. */
class Cursor {
  at = 0;
  low = 0;
  wide = false;
  readonly view: DataView;
  constructor(readonly raw: Uint8Array) {
    this.view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  }
  take(size: number) {
    if (size > this.raw.length - this.at) throw new MendiError("format");
    const start = this.at;
    this.at += size;
    return start;
  }
  varint() {
    let low = 0,
      wide = false;
    for (let i = 0; i < 10; i++) {
      const b = this.raw[this.take(1)],
        bits = b & 127;
      if (i === 9 && bits > 1) throw new MendiError("format");
      if (i < 4) low |= bits << (i * 7);
      else if (i === 4) {
        low |= (bits & 15) << 28;
        wide ||= bits > 15;
      } else wide ||= bits !== 0;
      if (!(b & 128)) {
        this.low = low >>> 0;
        this.wide = wide;
        return;
      }
    }
    throw new MendiError("format");
  }
  uint32() {
    this.varint();
    if (this.wide) throw new MendiError("format");
    return this.low;
  }
}
function parse<K extends MendiMessageKind>(
  kind: K,
  raw: Uint8Array,
  budget: { remaining: number },
): MendiPacket<K> {
  const schema = schemas[kind],
    cursor = new Cursor(raw),
    fields: MendiWireField[] = [],
    present = new Set<string>(),
    nested: MendiPacket<"adc">[] = [];
  const value: Record<string, unknown> = {};
  for (const [name, type] of schema)
    value[name] =
      type === "bool"
        ? false
        : type === "bytes"
          ? new Uint8Array()
          : type === "adc"
            ? undefined
            : 0;
  while (cursor.at < raw.length) {
    if (--budget.remaining < 0) throw new MendiError("capacity");
    const start = cursor.at,
      tag = cursor.uint32(),
      number = tag >>> 3,
      wt = tag & 7;
    if (!number || ![0, 1, 2, 5].includes(wt)) throw new MendiError("format");
    const spec = schema[number - 1];
    if (spec && wire[spec[1]] !== wt) throw new MendiError("format");
    let payloadStart = cursor.at,
      payloadEnd = cursor.at,
      decoded: unknown;
    if (wt === 0) {
      cursor.varint();
      decoded =
        spec?.[1] === "bool"
          ? cursor.low !== 0 || cursor.wide
          : spec?.[1] === "int32"
            ? cursor.low | 0
            : cursor.low;
      if (spec?.[1] === "uint32" && cursor.wide) throw new MendiError("format");
    } else if (wt === 1) cursor.take(8);
    else if (wt === 5) {
      const at = cursor.take(4);
      decoded =
        spec?.[1] === "float"
          ? cursor.view.getFloat32(at, true)
          : cursor.view.getUint32(at, true);
    } else {
      const length = cursor.uint32();
      payloadStart = cursor.take(length);
      payloadEnd = cursor.at;
    }
    if (spec) {
      const [name, type] = spec;
      present.add(name);
      if (type === "bytes") decoded = raw.subarray(payloadStart, payloadEnd);
      if (type === "adc") {
        const packet = parse(
          "adc",
          raw.subarray(payloadStart, payloadEnd),
          budget,
        );
        nested.push(packet);
        const merged: Record<string, unknown> = {
          ...((value[name] as MendiMessages["adc"]) ?? {
            voltage: 0,
            charging: false,
            usb: false,
          }),
        };
        for (const key of packet.present) merged[key] = packet.value[key];
        decoded = Object.freeze(merged);
      }
      value[name] = decoded;
    }
    fields.push(
      Object.freeze({
        number,
        wireType: wt as MendiWireField["wireType"],
        start,
        end: cursor.at,
        ...(spec ? { name: spec[0] } : {}),
      }),
    );
  }
  return Object.freeze({
    schema: "mendi-v4",
    kind,
    value: Object.freeze(value),
    present: Object.freeze([...present]),
    fields: Object.freeze(fields),
    raw,
    nested: Object.freeze(nested),
  }) as unknown as MendiPacket<K>;
}
/** Decode exactly one already-framed V4 characteristic value; this function never opens a radio or sends commands.
 * @param kind Explicit characteristic/message kind. A diagnostics payload is never guessed to be optical data.
 * @param bytes Complete native protobuf value. Copied once after capacity validation; no input alias is retained.
 * @param options Packet and aggregate field limits. No reassembly, implicit timestamps or sampling rate.
 * @returns Typed proto3 values plus encoded presence, all ordered fields and original owned bytes. Scalar duplicates use the last value; nested ADC duplicates merge. Nonfinite float values remain native.
 * @throws {MendiError} Invalid input, exceeded bounds, malformed/truncated wire data, known-field wire mismatch or unsupported deprecated protobuf groups. Empty Frame values reject; other empty messages retain proto3 defaults.
 */
export function decodeMendiMessage<K extends MendiMessageKind>(
  kind: K,
  bytes: Uint8Array,
  options: MendiDecodeOptions = {},
): MendiPacket<K> {
  if (
    typeof kind !== "string" ||
    !Object.hasOwn(schemas, kind) ||
    !(bytes instanceof Uint8Array) ||
    !options ||
    typeof options !== "object"
  )
    throw new MendiError("input");
  const maxBytes = bound(options.maxBytes ?? 512, 65536),
    maxFields = bound(options.maxFields ?? 128, 4096);
  if (bytes.byteLength > maxBytes) throw new MendiError("capacity");
  if (kind === "frame" && !bytes.length) throw new MendiError("format");
  return parse(kind, new Uint8Array(bytes), { remaining: maxFields });
}
