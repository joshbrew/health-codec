import { nativePrs1Records, type Prs1RecordWidths } from "./records.js";
import {
  fixedReportSettings,
  fixedHumidifier50,
  fixedHumidifier60,
} from "./fixed-settings.js";
import type { PhilipsPrs1Chunk } from "./types.js";
import type {
  PhilipsReportKind,
  PhilipsReportProfile,
  PhilipsF0ReportRecord,
  PhilipsReportBatch,
} from "./report-types.js";

export type FixedReportProfile = Extract<
  PhilipsReportProfile,
  "f0v2" | "f0v3" | "f0v4" | "f0v5"
>;
const widths = (
  entries: readonly (readonly [number, number])[],
): Prs1RecordWidths =>
  new Map(entries.map(([code, length]) => [code, { length, index: null }]));
const v23Summary = widths([
    [0, 15],
    [1, 5],
    [2, 2],
    [3, 33],
    [5, 4],
    [6, 0],
  ]),
  v23Compliance = widths([
    [0, 13],
    [1, 5],
    [2, 2],
    [3, 2],
  ]);
const v4Summary = widths([
    [0, 24],
    [1, 7],
    [2, 7],
    [3, 36],
    [4, 2],
    [5, 4],
    [6, 0],
    [7, 4],
    [8, 11],
  ]),
  v4Compliance = widths([
    [0, 24],
    [1, 7],
    [2, 4],
    [3, 2],
    [6, 0],
    [7, 4],
  ]);
const v5Compliance = widths([
  [0, 15],
  [1, 7],
  [2, 4],
  [3, 15],
  [5, 4],
  [7, 4],
]);
const noMinimums: ReadonlyMap<number, number> = new Map();
/** Only explicit active source cases are admitted;commented-out/unknown fixed-size records never become zero-width defaults. */
export function fixedReportWidths(
  kind: PhilipsReportKind,
  profile: FixedReportProfile,
): Prs1RecordWidths {
  return profile === "f0v2" || profile === "f0v3"
    ? kind === "summary"
      ? v23Summary
      : v23Compliance
    : profile === "f0v4"
      ? kind === "summary"
        ? v4Summary
        : v4Compliance
      : v5Compliance;
}
export function decodeFixedReport<
  K extends PhilipsReportKind,
  P extends FixedReportProfile,
>(
  kind: K,
  profile: P,
  chunk: PhilipsPrs1Chunk,
  options: { maxRecords: number; maxSettings: number },
): PhilipsReportBatch<K, P> {
  const fv =
    profile === "f0v2"
      ? 2
      : profile === "f0v3"
        ? 3
        : profile === "f0v4"
          ? 4
          : 5;
  const records: PhilipsF0ReportRecord[] = [],
    unknownRecordIndices: number[] = [],
    budget = { remaining: options.maxSettings };
  let sum = 0,
    resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    fixedReportWidths(kind, profile),
    noMinimums,
    options.maxRecords,
    "unsupported",
  )) {
    const { code, data } = native;
    let record: PhilipsF0ReportRecord;
    if (code === 0)
      record = {
        ...native,
        kind: "equipment-on",
        digital: data[0],
        settings: fixedReportSettings(fv, data, budget),
        extension: data.subarray(data.length),
      };
    else if (code === 5 || code === 6) {
      resolved = false;
      unknownRecordIndices.push(native.index);
      record =
        code === 5
          ? {
              ...native,
              kind: "clock-adjustment-candidate",
              timestampWord: new DataView(
                data.buffer,
                data.byteOffset,
                4,
              ).getUint32(0, true),
              extension: data.subarray(4),
            }
          : { ...native, kind: "clear-candidate", extension: data };
    } else {
      const deltaSeconds = data[0] + data[1] * 256;
      sum += deltaSeconds;
      const recordKind =
        code === 1
          ? "equipment-off"
          : code === 2
            ? "mask-on"
            : code === 3
              ? "mask-off"
              : code === 4
                ? "elapsed"
                : code === 7
                  ? "humidifier-change"
                  : "cpap-check-interval";
      let humidifier = null,
        extension = data.subarray(2);
      if (fv <= 3 && code === 1) {
        humidifier = fixedHumidifier50(data.subarray(4, 5));
        extension = data.subarray(2, 4);
      }
      if (fv >= 4 && (code === 2 || code === 7)) {
        const at = code === 2 && kind === "summary" ? 5 : 2;
        humidifier = fixedHumidifier60(data.subarray(at, at + 2));
        extension =
          code === 2 && kind === "summary"
            ? data.subarray(2, 5)
            : data.subarray(at + 2);
      }
      record = {
        ...native,
        kind: recordKind,
        deltaSeconds,
        knownDeltaSumSeconds: sum,
        relativeSeconds: resolved ? sum : null,
        humidifier,
        extension,
      };
    }
    records.push(Object.freeze(record));
  }
  return Object.freeze({
    kind: "philips-prs1-report",
    format: kind,
    profile,
    records: Object.freeze(records),
    settingsEntries: options.maxSettings - budget.remaining,
    timeline: Object.freeze({
      clock: "native-chunk-relative-delta-seconds",
      originRawSeconds: chunk.header.timestampSeconds,
      knownDeltaSumSeconds: sum,
      relativeOffsetsComplete: resolved,
      unknownRecordIndices: Object.freeze(unknownRecordIndices),
      verifiedSessionDurationSeconds: null,
    }),
  }) as unknown as PhilipsReportBatch<K, P>;
}
