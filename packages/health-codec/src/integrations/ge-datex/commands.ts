import { DatexError as E, type DatexProfile } from "./types.js";
import { fields, bounded, bytes } from "./validation.js";
import { decodeDatexRecord } from "./codec.js";
import type {
  DatexPhysiologyRequestOptions,
  DatexWaveformRequestOptions,
  DatexEncodedRecord,
  DatexSerialSettings,
  DatexSerialEncodeOptions,
  DatexNativeRequest,
} from "./control-types.js";
/** Inert host UART settings; no serial backend is imported or configured here. */
export const datexSerialSettings: DatexSerialSettings = Object.freeze({
  baudRate: 19200,
  dataBits: 8,
  stopBits: 1,
  parity: "even",
  flowControl: "hardware",
});
function profile(value: unknown): asserts value is DatexProfile {
  if (value !== "datex-dri-40byte") throw new E("input");
}
/** Frame one native record. Sum unescaped record bytes before escaping the checksum itself.
 * Only the declared40..1490-byte record envelope is validated;this sends nothing and does not repair payloads. */
export function frameDatexRecord(
  input: Uint8Array,
  config: DatexSerialEncodeOptions,
): DatexEncodedRecord {
  const o = fields(config, ["profile", "maxRecordBytes"]);
  profile(o.profile);
  const max = bounded(o.maxRecordBytes ?? 1490, 40, 1490);
  bytes(input);
  if (input.length > max) throw new E("capacity");
  if (input.length < 40) throw new E("format");
  const record = new Uint8Array(input);
  if (new DataView(record.buffer).getUint16(0, true) !== record.length)
    throw new E("format");
  const encoded = new Uint8Array(2 * (record.length + 1) + 2);
  let pos = 0,
    checksum = 0;
  encoded[pos++] = 126;
  const put = (b: number) => {
    if (b === 125 || b === 126) {
      encoded[pos++] = 125;
      encoded[pos++] = b ^ 32;
    } else encoded[pos++] = b;
  };
  for (const b of record) {
    checksum = (checksum + b) & 255;
    put(b);
  }
  put(checksum);
  encoded[pos++] = 126;
  return { record, serial: encoded.subarray(0, pos), checksum };
}
function header(length: number, driLevel: unknown, mainType: number) {
  const b = new Uint8Array(length),
    v = new DataView(b.buffer);
  v.setUint16(0, length, true);
  b[3] = bounded(driLevel, 0, 255);
  v.setUint16(14, mainType, true);
  b[21] = 255;
  return { b, v };
}
/** Native49-byte request plus canonical serial bytes. No calls,default subscriptions,retry or stop policy. */
export function encodeDatexPhysiologyRequest(
  input: DatexPhysiologyRequestOptions,
): DatexEncodedRecord {
  const o = fields(input, [
    "profile",
    "driLevel",
    "recordType",
    "intervalSeconds",
    "classMask",
  ]);
  profile(o.profile);
  const { b, v } = header(49, o.driLevel, 0);
  b[40] = bounded(o.recordType, 1, 4);
  v.setInt16(41, bounded(o.intervalSeconds, -32768, 32767), true);
  v.setUint32(43, bounded(o.classMask, 0, 0xffffffff), true);
  return frameDatexRecord(b, { profile: o.profile });
}
/** Native72-byte request. IDs keep caller order; duplicate/accessor/sparse lists fail before encoding. */
export function encodeDatexWaveformRequest(
  input: DatexWaveformRequestOptions,
): DatexEncodedRecord {
  const o = fields(input, [
    "profile",
    "driLevel",
    "requestType",
    "waveformIds",
  ]);
  profile(o.profile);
  const { b, v } = header(72, o.driLevel, 1);
  v.setInt16(40, bounded(o.requestType, 0, 2), true);
  if (!Array.isArray(o.waveformIds) || o.waveformIds.length > 8)
    throw new E("input");
  const ids: number[] = [];
  for (let i = 0; i < o.waveformIds.length; i++) {
    const d = Object.getOwnPropertyDescriptor(o.waveformIds, String(i));
    if (!d || !("value" in d)) throw new E("input");
    ids.push(bounded(d.value, 0, 254));
  }
  if (
    new Set(ids).size !== ids.length ||
    Reflect.ownKeys(o.waveformIds).some(
      (k) =>
        k !== "length" &&
        (typeof k !== "string" ||
          !/^(0|[1-9][0-9]*)$/.test(k) ||
          Number(k) >= ids.length),
    )
  )
    throw new E("input");
  b.set(ids, 44);
  if (ids.length < 8) b[44 + ids.length] = 255;
  return frameDatexRecord(b, { profile: o.profile });
}
/** Inspect one native request record,not a serial packet. Unknown field values and reserved bytes are retained.
 * The main decoder continues to expose request subrecords as opaque;this explicit view makes request interpretation opt-in. */
export function decodeDatexRequest(
  input: Uint8Array,
  config: { readonly profile: DatexProfile },
): DatexNativeRequest {
  const o = fields(config, ["profile"]);
  profile(o.profile);
  const record = decodeDatexRecord(input, { profile: o.profile });
  if (
    record.subrecords.length !== 1 ||
    record.prefix.length !== 0 ||
    record.subrecords[0].descriptor.type !== 0
  )
    throw new E("format");
  const raw = record.subrecords[0].raw,
    v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  if (record.header.mainType === 0 && raw.length === 9)
    return {
      kind: "physiology-request",
      record,
      raw,
      recordType: v.getUint8(0),
      intervalSeconds: v.getInt16(1, true),
      classMask: v.getUint32(3, true),
      reserved: v.getUint16(7, true),
    };
  if (record.header.mainType === 1 && raw.length === 32)
    return {
      kind: "waveform-request",
      record,
      raw,
      requestType: v.getInt16(0, true),
      reservedWord: v.getUint16(2, true),
      typeCodes: Array.from(raw.subarray(4, 12)) as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ],
      reserved: raw.subarray(12),
    };
  throw new E("format");
}
