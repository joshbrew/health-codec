import { viatomEcgDiagnosisFlags } from "./diagnosis-flags.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import type {
  ViatomEcgLog,
  ViatomEcgLogProfile,
  ViatomEcgLogOptions,
  ViatomEcgLogHeader,
  ViatomEcgLogRecord,
  ViatomEr2Diagnosis,
} from "./log-types.js";

function diagnosis(result: number): ViatomEr2Diagnosis {
  const status =
    result === 0
      ? "regular"
      : result === 0xffffffff
        ? "poor-signal"
        : result === 0xfffffffe
          ? "short-recording"
          : result === 0xfffffffd
            ? "moving"
            : "flags";
  return {
    status,
    isRegular: status === "regular",
    isPoorSignal: status === "poor-signal",
    isLessThan30s: status === "short-recording",
    isMoving: status === "moving",
    ...viatomEcgDiagnosisFlags(result, status === "flags"),
  };
}
/** Original bounded fixed-row native logs. Requires an explicit profile/version and ER1 magic;never guesses cadence,time,units or file integrity. */
export function openViatomEcgLog<const P extends ViatomEcgLogProfile>(
  input: Uint8Array,
  options: ViatomEcgLogOptions<P> & { readonly profile: P },
): ViatomEcgLog<P> {
  if (
    !options ||
    !["er1-hr-3byte-v1", "er2-analysis-32byte-v1"].includes(options.profile) ||
    options.checksum !== "preserve"
  )
    throw new ViatomError("input");
  const hr = options.profile === "er1-hr-3byte-v1";
  if (
    options.family !== (hr ? "er1" : "er2") ||
    (!hr && options.expectedMagic !== undefined)
  )
    throw new ViatomError("input");
  const o = { ...options },
    version = viatomBound(o.expectedVersion, 0, 255),
    magic = hr ? viatomBound(o.expectedMagic!, 0, 0xffffffff) : null,
    headerBytes = hr ? 10 : 80,
    trailerBytes = hr ? 20 : 0,
    stride = hr ? 3 : 32,
    maxBytes = viatomBound(
      o.maxBytes ?? 4194304,
      headerBytes + trailerBytes,
      67108864,
    ),
    maxRecords = viatomBound(o.maxRecords ?? 1000000, 1, 8000000);
  let bytes: Uint8Array | undefined = viatomBytes(
    input,
    headerBytes + trailerBytes,
    maxBytes,
  );
  const bodyBytes = bytes.length - headerBytes - trailerBytes;
  if (bodyBytes % stride) throw new ViatomError("format");
  const records = bodyBytes / stride,
    view = new DataView(bytes.buffer),
    end = bytes.length - trailerBytes;
  if (records > maxRecords) throw new ViatomError("capacity");
  if (
    bytes[0] !== version ||
    (hr && view.getUint32(bytes.length - 4, true) !== magic)
  )
    throw new ViatomError("unsupported");
  const header = {
    profile: o.profile,
    family: o.family,
    fileVersion: version,
    records,
    stride,
    header: bytes.slice(0, headerBytes),
    trailer: bytes.slice(end),
    recordingTimeSeconds: view.getUint32(hr ? end : 10, true),
    magic,
    integrity: "unverified",
    clockBasis: "record-index",
    sampleRateHz: null,
  } as ViatomEcgLogHeader<P>;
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
      return {
        ...header,
        header: header.header.slice(),
        trailer: header.trailer.slice(),
      };
    },
    bytes() {
      check();
      return bytes!.slice();
    },
    readBlock(count = 256) {
      check();
      count = Math.min(viatomBound(count, 1, 4096), records - cursor);
      const start = cursor,
        raw = bytes!.slice(
          headerBytes + start * stride,
          headerBytes + (start + count) * stride,
        ),
        d = new DataView(raw.buffer),
        rows: ViatomEcgLogRecord[] = [];
      for (let i = 0; i < count; i++) {
        const p = i * stride,
          record = raw.subarray(p, p + stride);
        if (hr)
          rows.push({
            profile: "er1-hr-3byte-v1",
            heartRate: raw[p],
            motion: raw[p + 1],
            vibration: (raw[p + 2] & 128) !== 0,
            flagsRaw: raw[p + 2],
            raw: record,
          });
        else {
          const result = d.getUint32(p, true);
          rows.push({
            profile: "er2-analysis-32byte-v1",
            result,
            diagnosis: diagnosis(result),
            heartRate: d.getUint16(p + 4, true),
            qrsRaw: d.getUint16(p + 6, true),
            pvcsRaw: d.getUint16(p + 8, true),
            qtcRaw: d.getUint16(p + 10, true),
            stRaw: d.getInt16(p + 12, true),
            raw: record,
          });
        }
      }
      cursor += count;
      return {
        profile: o.profile as P,
        start,
        count,
        done: cursor === records,
        records: rows as ViatomEcgLogRecord<P>[],
        raw,
      };
    },
    close() {
      bytes = undefined;
      return { forced: false };
    },
  };
}
