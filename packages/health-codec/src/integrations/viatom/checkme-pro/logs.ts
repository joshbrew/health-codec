import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { checkmeCalendar } from "../checkme/calendar.js";
import{viatomCheckmeProRecordingName}from"./names.js";
import type { ViatomCheckmeProLogKind, ViatomCheckmeProSelection, ViatomCheckmeProLogOptions, ViatomCheckmeProLog, ViatomCheckmeProRow, ViatomCheckmeProLogHeader } from "./types.js";

const layouts = {
  users: [27, "usr.dat"], ecg: [10, "ecg.dat"], oximetry: [12, "oxi.dat"],
  temperature: [11, "tmp.dat"], sleep: [18, "slm.dat"],
  "blood-pressure": [11, "nibp.dat"], "daily-check": [17, "dlc.dat"],
  pedometer: [29, "ped.dat"], glucose: [32, "glu.dat"],
} as const;
const scoped = new Set<ViatomCheckmeProLogKind>(["blood-pressure", "daily-check", "pedometer", "glucose"]);
/** Internal validation/snapshot shared by file policy and common setup. No account-ID coercion/default user. */
export function snapshotProSelection<K extends ViatomCheckmeProLogKind>(selection: ViatomCheckmeProSelection<K>): ViatomCheckmeProSelection<K> & { readonly kind: K } {
  if (!selection || !Object.hasOwn(layouts, selection.kind)) throw new ViatomError("input");
  if (scoped.has(selection.kind)) {
    viatomBound(selection.deviceUserId as number, 0, 255);
    return { kind: selection.kind, deviceUserId: selection.deviceUserId } as ViatomCheckmeProSelection<K> & { readonly kind: K };
  }
  if (selection.deviceUserId !== undefined) throw new ViatomError("input");
  return { kind: selection.kind } as ViatomCheckmeProSelection<K> & { readonly kind: K };
}
/** Native Pro list filename only. Scoped kinds require an explicit u8 device user ID;unscoped kinds reject it. Does not download/verify ownership. */
export function viatomCheckmeProLogName<K extends ViatomCheckmeProLogKind>(selection: ViatomCheckmeProSelection<K>): string {
  const s = snapshotProSelection<K>(selection);
  return `${scoped.has(s.kind) ? s.deviceUserId : ""}${layouts[s.kind][1]}`;
}
/** Internal canonical no-copy preflight for complete list bytes;not radio frames or ECG/sleep recording bodies. */
export function inspectProLog<const K extends ViatomCheckmeProLogKind>(input: Uint8Array, options: ViatomCheckmeProLogOptions<K>): ViatomCheckmeProLogHeader<K> {
  if (!options || options.profile !== "checkme-pro-fixed-records-v1" || options.checksum !== "preserve") throw new ViatomError("input");
  const selection = snapshotProSelection<K>(options.selection), kind: ViatomCheckmeProLogKind = selection.kind,
    stride = layouts[kind][0], max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864),
    limit = viatomBound(options.maxRecords ?? 1000000, 0, 8000000);
  if (!(input instanceof Uint8Array) || (typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer)) throw new ViatomError("input");
  if (input.length > max) throw new ViatomError("capacity");
  if (input.length % stride) throw new ViatomError("format");
  const records = input.length / stride;
  if (records > limit) throw new ViatomError("capacity");
  return { profile: options.profile, selection, fileName: viatomCheckmeProLogName<K>(selection), bytes: input.length, records, stride, integrity: "unverified", ownership: "caller-selection-not-verified", clockBasis: "record-index" };
}
/** Independently implemented selected Pro list reader. Snapshot once after no-copy preflight,decode only requested bounded blocks.
 * Preserves raw/reserved fields and civil calendars without invented epoch/validity masks. Not a live or ECG/sleep-point recording decoder.
 */
export function openViatomCheckmeProLog<const K extends ViatomCheckmeProLogKind>(input: Uint8Array, options: ViatomCheckmeProLogOptions<K>): ViatomCheckmeProLog<K> {
  const header = inspectProLog<K>(input, options), selection = header.selection,
    kind: ViatomCheckmeProLogKind = selection.kind, { stride, records } = header;
  let bytes: Uint8Array | undefined = viatomBytes(input, 0, header.bytes);
  let cursor = 0;
  const nameDecoder = kind === "users" ? new TextDecoder("utf-8", { ignoreBOM: true }) : undefined;
  const check = () => { if (!bytes) throw new ViatomError("closed"); };
  return {
    get closed() { return !bytes; },
    metadata() { check(); return { ...header, selection: { ...selection } }; },
    bytes() { check(); return bytes!.slice(); },
    readBlock(count = 256) {
      check(); count = Math.min(viatomBound(count, 1, 4096), records - cursor);
      const start = cursor, end = cursor + count, raw = bytes!.slice(start * stride, end * stride), rows: ViatomCheckmeProRow<K>[] = [];
      for (let i = 0; i < count; i++) {
        const b = raw.subarray(i * stride, (i + 1) * stride), d = new DataView(b.buffer, b.byteOffset, b.length),
          u16 = (offset: number) => d.getUint16(offset, true), u32 = (offset: number) => d.getUint32(offset, true),
          base = { raw: b, calendar: kind === "users" ? undefined : checkmeCalendar(b) };
        let row: ViatomCheckmeProRow;
        switch (kind) {
          case "users": {
            const nameRaw = b.slice(1, 17), zero = nameRaw.indexOf(0), birth = new Uint8Array(7);
            birth.set(b.subarray(19, 23));
            row = { kind, raw: b, deviceUserId: b[0], nameRaw,
              name: nameDecoder!.decode(nameRaw.subarray(0, zero < 0 ? 16 : zero)),
              iconCode: b[17], sexCode: b[18], birthDate: checkmeCalendar(birth), weightRaw: u16(23), weightKg: u16(23) / 10, heightCm: u16(25) };
            break;
          }
          case "ecg": row = { ...base, calendar: base.calendar!, kind,recordingName:base.calendar!.valid?viatomCheckmeProRecordingName(base.calendar!):null, measureMode: b[7], resultCode: b[8], normal: b[8] === 0, voiceCode: b[9], voice: b[9] === 1 }; break;
          case "oximetry": row = { ...base, calendar: base.calendar!, kind, measureMode: b[7], oxygenSaturation: b[8], pulseRate: b[9], perfusionIndexRaw: b[10], perfusionIndexPercent: b[10] / 10, resultCode: b[11], normal: b[11] === 0 }; break;
          case "temperature": row = { ...base, calendar: base.calendar!, kind, measureMode: b[7], temperatureRaw: u16(8), temperatureCelsius: u16(8) / 10, resultCode: b[10], normal: b[10] === 0 }; break;
          case "sleep": row = { ...base, calendar: base.calendar!, kind,recordingName:base.calendar!.valid?viatomCheckmeProRecordingName(base.calendar!):null, durationRaw: u32(7), durationNativeInt: d.getInt32(7, true), lowOxygenSeconds: u16(11), lowOxygenCount: u16(13), minimumOxygenSaturation: b[15], meanOxygenSaturation: b[16], resultCode: b[17], normal: b[17] === 0 }; break;
          case "blood-pressure": row = { ...base, calendar: base.calendar!, kind, systolicRaw: u16(7), diastolicRaw: b[9], pulseRate: b[10] }; break;
          case "daily-check": row = { ...base, calendar: base.calendar!, kind,recordingName:base.calendar!.valid?viatomCheckmeProRecordingName(base.calendar!):null, heartRate: u16(7), ecgResultCode: b[9], ecgNormal: b[9] === 0, oxygenSaturation: b[10], perfusionIndexRaw: b[11], perfusionIndexPercent: b[11] / 10, oxygenResultCode: b[12], oxygenNormal: b[12] === 0,
            bloodPressureRaw: b.slice(13, 15), sdkBloodPressure: b[13] === 0 ? { bpi: 100, diastolic: 255, systolic: 255 } : b[13] === 255 ? { bpi: 255, diastolic: 255, systolic: 255 } : { bpi: 255, diastolic: b[13], systolic: b[14] },
            bloodPressureResultCode: b[15], voiceCode: b[16], voice: b[16] === 1 }; break;
          case "pedometer": row = { ...base, calendar: base.calendar!, kind, steps: u32(7), distanceRaw: u32(11), distanceKm: u32(11) / 100, averageSpeedRaw: u32(15), averageSpeedKmPerSecond: u32(15) / 10, energyRaw: u32(19), energyKcal: u32(19) / 100, fatRaw: u16(23), fatGrams: u16(23) / 100, durationSeconds: u16(25), reserved: b.slice(27, 29) }; break;
          case "glucose": row = { ...base, calendar: base.calendar!, kind, glucoseMgDl: u16(7), reserved: b.slice(9, 32) }; break;
          default: throw new ViatomError("input");
        }
        rows.push(row as ViatomCheckmeProRow<K>);
      }
      cursor = end;
      return { start, count, done: cursor === records, records: rows, raw };
    },
    close() { bytes = undefined; return { forced: false }; },
  };
}
