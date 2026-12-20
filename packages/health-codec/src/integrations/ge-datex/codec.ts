import {
  DatexError as E,
  type DatexDecodeOptions,
  type DatexRecord,
  type DatexDescriptor,
  type DatexSubrecord,
  type DatexWaveformName,
  type DatexSpecialValue,
} from "./types.js";
import { bytes, options, bounded } from "./validation.js";
import { decodePhysiology } from "./physiology.js";
const decoded = new WeakSet<object>();
/** Internal provenance check for the common device; no structural cast is treated as decoded data. */
export function assertDatexRecord(
  value: unknown,
): asserts value is DatexRecord {
  if (!value || typeof value !== "object" || !decoded.has(value))
    throw new E("format");
}
const waves: Readonly<Record<number, DatexWaveformName>> = {
  1: "ECG1",
  2: "ECG2",
  3: "ECG3",
  4: "INVP1",
  5: "INVP2",
  6: "INVP3",
  7: "INVP4",
  8: "PLETH",
  9: "CO2",
  10: "O2",
  11: "N2O",
  12: "AA",
  13: "AWP",
  14: "FLOW",
  15: "RESP",
  16: "INVP5",
  17: "INVP6",
  18: "EEG1",
  19: "EEG2",
  20: "EEG3",
  21: "EEG4",
  23: "VOL",
  24: "TONO_PRESS",
  29: "SPI_LOOP_STATUS",
  32: "ENT_100",
  35: "EEG_BIS",
};
export const datexWaveformNames: readonly string[] = Object.freeze(
  Object.values(waves),
);

/** Recognize six pinned special words only. Undefined is unclassified, not a validity assertion. */
export function datexSpecialValue(word: number): DatexSpecialValue | undefined {
  bounded(word, -32768, 32767);
  switch (word) {
    case -32767:
      return "invalid";
    case -32766:
      return "not-updated";
    case -32765:
      return "discontinuity";
    case -32764:
      return "under-range";
    case -32763:
      return "over-range";
    case -32762:
      return "not-calibrated";
  }
  return undefined;
}
/** Strict already-deframed DRI record. No port setup, identification, requests or clock/scaling guesses. */
export function decodeDatexRecord(
  input: Uint8Array,
  config: DatexDecodeOptions,
): DatexRecord {
  const o = options(config);
  bytes(input);
  if (input.byteLength > o.maxRecordBytes) throw new E("capacity");
  if (input.byteLength < 40) throw new E("format");
  const raw = new Uint8Array(input),
    v = new DataView(raw.buffer);
  if (v.getUint16(0, true) !== raw.length) throw new E("format");
  const descriptors: DatexDescriptor[] = [],
    active: DatexDescriptor[] = [];
  let ended = false;
  for (let i = 0; i < 8; i++) {
    const offset = v.getUint16(16 + i * 3, true),
      type = v.getUint8(18 + i * 3);
    if (type === 255) ended = true;
    const d = { index: i, offset, type, active: !ended };
    descriptors.push(d);
    if (d.active) active.push(d);
  }
  if (active.length > o.maxSubrecords) throw new E("capacity");
  const sorted = active.slice().sort((a, b) => a.offset - b.offset),
    data = raw.subarray(40);
  for (let i = 0; i < sorted.length; i++)
    if (
      sorted[i].offset >= data.length ||
      (i > 0 && sorted[i].offset === sorted[i - 1].offset)
    )
      throw new E("format");
  const mainType = v.getUint16(14, true),
    subrecords: DatexSubrecord[] = [];
  for (const d of active) {
    const next = sorted.find((s) => s.offset > d.offset)?.offset ?? data.length,
      part = data.subarray(d.offset, next),
      name = Object.hasOwn(waves, d.type) ? waves[d.type] : undefined;
    if (mainType === 0 && d.type >= 1 && d.type <= 3) {
      subrecords.push(decodePhysiology(part, d));
      continue;
    }
    if (mainType !== 1 || name === undefined) {
      subrecords.push({ kind: "opaque", descriptor: d, raw: part });
      continue;
    }
    if (part.length < 6) throw new E("format");
    const pv = new DataView(part.buffer, part.byteOffset, part.byteLength),
      count = pv.getInt16(0, true),
      status = pv.getUint16(2, true);
    if (count < 0 || 6 + count * 2 > part.length) throw new E("format");
    const sampleBytes = part.subarray(6, 6 + count * 2),
      samples = new Int16Array(count);
    for (let i = 0; i < count; i++) samples[i] = pv.getInt16(6 + i * 2, true);
    subrecords.push({
      kind: "waveform",
      descriptor: d,
      name,
      raw: part,
      sampleCount: count,
      status,
      reserved: pv.getUint16(4, true),
      gap: (status & 1) !== 0,
      samples,
      sampleBytes,
      trailing: part.subarray(6 + count * 2),
    });
  }
  const record: DatexRecord = {
    profile: o.profile,
    raw,
    header: {
      length: raw.length,
      recordNumber: v.getUint8(2),
      driLevel: v.getUint8(3),
      plugId: v.getUint16(4, true),
      timeSeconds: v.getUint32(6, true),
      reserved: [v.getUint8(10), v.getUint8(11), v.getUint16(12, true)],
      mainType,
      descriptors,
    },
    subrecords,
    prefix: data.subarray(0, sorted[0]?.offset ?? data.length),
  };
  decoded.add(record);
  return record;
}
