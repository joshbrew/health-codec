import { ViatomError } from "../types.js";
import { viatomBytes, viatomBound } from "../codec.js";
import { checkmeCalendar } from "../checkme/calendar.js";
import type {
  ViatomCheckmePodLogOptions,
  ViatomCheckmePodLog,
} from "./types.js";
/** Exact oxi_T list;preserves duplicate records/reserved fields and invalid civil dates without a guessed UTC epoch/checksum. */
export function openViatomCheckmePodLog(
  input: Uint8Array,
  options: ViatomCheckmePodLogOptions,
): ViatomCheckmePodLog {
  if (
    !options ||
    options.profile !== "checkme-pod-oxit17-v1" ||
    options.checksum !== "preserve"
  )
    throw new ViatomError("input");
  const max = viatomBound(options.maxBytes ?? 4194304, 0, 67108864),
    limit = viatomBound(options.maxRecords ?? 1000000, 0, 8000000);
  let bytes: Uint8Array | undefined = viatomBytes(input, 0, max);
  if (bytes.length % 17) throw new ViatomError("format");
  const count = bytes.length / 17;
  if (count > limit) throw new ViatomError("capacity");
  let cursor = 0;
  const header = {
    profile: options.profile,
    records: count,
    bytes: bytes.length,
    stride: 17 as const,
    integrity: "unverified" as const,
    clockBasis: "record-index" as const,
  };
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
    readBlock(size = 256) {
      check();
      size = Math.min(viatomBound(size, 1, 4096), count - cursor);
      const start = cursor;
      cursor += size;
      const raw = bytes!.slice(start * 17, cursor * 17),
        records = [];
      for (let i = 0; i < size; i++) {
        const b = raw.subarray(i * 17, (i + 1) * 17),
          d = new DataView(b.buffer, b.byteOffset, b.length),
          temp = d.getUint16(11, true);
        records.push({
          calendar: checkmeCalendar(b),
          leadType: b[7],
          oxygenSaturation: b[8],
          heartRate: b[9],
          perfusionIndexRaw: b[10],
          perfusionIndexPercent: b[10] / 10,
          temperatureRaw: temp,
          temperatureCelsius: temp / 10,
          raw: b,
        });
      }
      return { start, count: size, done: cursor === count, records, raw };
    },
    close() {
      bytes = undefined;
      return { forced: false };
    },
  };
}
