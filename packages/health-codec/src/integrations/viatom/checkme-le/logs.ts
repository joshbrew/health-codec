import { ViatomError } from "../types.js";
import { viatomBytes, viatomBound } from "../codec.js";
import type {
  ViatomCheckmeLeLogKind,
  ViatomCheckmeLeLogOptions,
  ViatomCheckmeLeLog,
  ViatomCheckmeLeRow,
} from "./types.js";
import { checkmeCalendar } from "../checkme/calendar.js";
const strides = {
  ecg: 10,
  oximetry: 12,
  "daily-check": 17,
  temperature: 11,
} as const;
/** Explicit Checkme LE list bytes,not Checkme Pro/Pod and not arbitrary .dat autodetection. Original reserved bytes survive. */
export function openViatomCheckmeLeLog<const K extends ViatomCheckmeLeLogKind>(
  input: Uint8Array,
  options: ViatomCheckmeLeLogOptions<K>,
): ViatomCheckmeLeLog<K> {
  if (
    !options ||
    options.profile !== "checkme-le-fixed-records-v1" ||
    !Object.hasOwn(strides, options.kind) ||
    options.checksum !== "preserve"
  )
    throw new ViatomError("input");
  const kind = options.kind,
    stride = strides[kind],
    max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864),
    limit = viatomBound(options.maxRecords ?? 1000000, 0, 8000000);
  let bytes: Uint8Array | undefined = viatomBytes(input, 0, max);
  if (bytes.length % stride) throw new ViatomError("format");
  const records = bytes.length / stride;
  if (records > limit) throw new ViatomError("capacity");
  const header = {
    profile: options.profile,
    kind,
    bytes: bytes.length,
    records,
    stride,
    integrity: "unverified" as const,
    clockBasis: "record-index" as const,
  };
  let cursor = 0;
  const check = () => {
    if (!bytes) throw new ViatomError("closed");
  };
  return {
    get closed() {
      return !bytes;
    },
    metadata() {
      check();
      return { ...header };
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), records - cursor);
      const start = cursor;
      cursor += count;
      const raw = bytes!.slice(start * stride, cursor * stride),
        rows = [];
      for (let i = 0; i < count; i++) {
        const b = raw.subarray(i * stride, (i + 1) * stride),
          d = new DataView(b.buffer, b.byteOffset, b.length),
          base = { calendar: checkmeCalendar(b), raw: b };
        const row =
          kind === "ecg"
            ? {
                ...base,
                kind: "ecg" as const,
                measureMode: b[7],
                normalCode: b[8],
                normal: b[8] === 0,
              }
            : kind === "oximetry"
              ? {
                  ...base,
                  kind: "oximetry" as const,
                  measureMode: b[7],
                  oxygenSaturation: b[8],
                  heartRate: b[9],
                  perfusionIndexRaw: b[10],
                  perfusionIndexPercent: b[10] / 10,
                  normalCode: b[11],
                  normal: b[11] === 0,
                }
              : kind === "daily-check"
                ? {
                    ...base,
                    kind: "daily-check" as const,
                    heartRate: d.getUint16(7, true),
                    ecgNormalCode: b[9],
                    ecgNormal: b[9] === 0,
                    oxygenSaturation: b[10],
                    perfusionIndexRaw: b[11],
                    perfusionIndexPercent: b[11] / 10,
                    oxyNormalCode: b[12],
                    oxyNormal: b[12] === 0,
                  }
                : {
                    ...base,
                    kind: "temperature" as const,
                    temperatureCelsius: d.getFloat32(7, true),
                    temperatureRawBits: d.getUint32(7, true),
                  };
        rows.push(row as ViatomCheckmeLeRow<K>);
      }
      return { start, count, done: cursor === records, records: rows, raw };
    },
    close() {
      bytes = undefined;
      return { forced: false };
    },
  };
}
