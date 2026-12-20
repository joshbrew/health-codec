import { HealthImportError } from "../../files/binary.js";
import {
  nativePrs1Records,
  normalPrs1Pairs,
  type Prs1RecordWidths,
} from "./records.js";
import {
  ventilatorFixedSettings,
  ventilatorTaggedSettings,
  ventilatorTaggedAlarms,
  ventilatorHumidifier3,
} from "./ventilator-settings.js";
import { reportHumidifier } from "./report-settings.js";
import type { PhilipsPrs1Chunk, PhilipsPrs1Header } from "./types.js";
import type {
  PhilipsVentilatorReportProfile,
  PhilipsVentilatorReportRecord,
} from "./ventilator-report-types.js";
import type { PhilipsReportBatch, PhilipsReportKind } from "./report-types.js";

const fixed = (
  entries: readonly (readonly [number, number])[],
): Prs1RecordWidths =>
  new Map(entries.map(([code, length]) => [code, { length, index: null }]));
const widths0 = fixed([
    [0, 25],
    [1, 3],
    [2, 3],
    [3, 9],
  ]),
  widths3 = fixed([
    [0, 27],
    [1, 3],
    [2, 5],
    [3, 9],
  ]);
const minimum6 = new Map([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 7],
  [4, 4],
  [5, 2],
  [6, 1],
  [7, 2],
  [8, 2],
  [9, 1],
  [10, 24],
  [11, 2],
  [12, 4],
]);
const noMinimums: ReadonlyMap<number, number> = new Map();
export function ventilatorReportWidths(
  profile: PhilipsVentilatorReportProfile,
  h: PhilipsPrs1Header,
): Prs1RecordWidths {
  if (profile !== "f3v6") return profile === "f3v0" ? widths0 : widths3;
  if (h.blockBytes - h.headerBytes - 4 < 47)
    throw new HealthImportError("format");
  return normalPrs1Pairs(h);
}
export function decodeVentilatorReport<
  K extends PhilipsReportKind,
  P extends PhilipsVentilatorReportProfile,
>(
  kind: K,
  profile: P,
  chunk: PhilipsPrs1Chunk,
  options: { maxRecords: number; maxSettings: number },
): PhilipsReportBatch<K, P> {
  const mapped = profile === "f3v6",
    records: PhilipsVentilatorReportRecord[] = [],
    unresolved: number[] = [],
    budget = { remaining: options.maxSettings };
  let sum = 0,
    complete = true,
    lastWord: number | null = null;
  for (const native of nativePrs1Records(
    chunk,
    ventilatorReportWidths(profile, chunk.header),
    mapped ? minimum6 : noMinimums,
    options.maxRecords,
    mapped ? "format" : "unsupported",
  )) {
    const { code, data } = native;
    let record: PhilipsVentilatorReportRecord;
    if (code === 0)
      record = mapped
        ? {
            ...native,
            kind: "equipment-on",
            digital: data[0],
            extension: data.subarray(1),
          }
        : {
            ...native,
            kind: "equipment-on",
            digital: data[0],
            settings: ventilatorFixedSettings(
              profile as "f3v0" | "f3v3",
              data,
              budget,
            ),
            extension: data.subarray(data.length),
          };
    else if (mapped && code === 1)
      record = {
        ...native,
        kind: "settings",
        settings: ventilatorTaggedSettings(data, budget),
        extension: data.subarray(data.length),
      };
    else if (mapped && code === 2)
      record = {
        ...native,
        kind: "alarms",
        alarms: ventilatorTaggedAlarms(data, budget),
        extension: data.subarray(data.length),
      };
    else if (!mapped) {
      // Source assigns the low16 reported offset;the third byte is only a tentative high byte,not an established24bit clock.
      const reportedWord16 = data[0] + 256 * data[1],
        thirdByte = data[2],
        nonMonotonic = lastWord !== null && reportedWord16 < lastWord;
      if (thirdByte !== 0 || nonMonotonic) {
        complete = false;
        unresolved.push(native.index);
      }
      lastWord = reportedWord16;
      const humidifier =
        profile === "f3v3" && code === 2
          ? ventilatorHumidifier3(data.subarray(3, 5))
          : null;
      record = {
        ...native,
        kind:
          code === 1 ? "equipment-off" : code === 2 ? "mask-on" : "mask-off",
        reportedWord16,
        thirdByte,
        word24Candidate: reportedWord16 + 65536 * thirdByte,
        nonMonotonic,
        relativeSeconds: complete ? reportedWord16 : null,
        humidifier,
        extension: data.subarray(humidifier ? 5 : 3),
      };
    } else if (code === 3 || code === 4 || code === 5 || code === 12) {
      const deltaSeconds = data[0] + 256 * data[1];
      sum += deltaSeconds;
      const humidifier =
        code === 4 || code === 12
          ? reportHumidifier(data.subarray(2, 4))
          : null;
      record = {
        ...native,
        kind:
          code === 3
            ? "equipment-off"
            : code === 4
              ? "mask-on"
              : code === 5
                ? "mask-off"
                : "humidifier-change",
        deltaSeconds,
        knownDeltaSumSeconds: sum,
        relativeSeconds: complete ? sum : null,
        humidifier,
        extension: data.subarray(humidifier ? 4 : 2),
      };
    } else {
      const knownCode = code === 6 || code === 7 || code === 8 || code === 10,
        timeEffect = knownCode ? "none-in-reference" : "unknown";
      if (!knownCode) {
        complete = false;
        unresolved.push(native.index);
      }
      record = {
        ...native,
        kind: "opaque",
        knownCode,
        timeEffect,
        extension: data,
      };
    }
    records.push(Object.freeze(record));
  }
  const timeline = mapped
    ? Object.freeze({
        clock: "native-chunk-relative-delta-seconds",
        originRawSeconds: chunk.header.timestampSeconds,
        knownDeltaSumSeconds: sum,
        relativeOffsetsComplete: complete,
        unknownRecordIndices: Object.freeze(unresolved),
        verifiedSessionDurationSeconds: null,
      })
    : Object.freeze({
        clock: "native-chunk-reported-relative-seconds",
        originRawSeconds: chunk.header.timestampSeconds,
        knownDeltaSumSeconds: null,
        reportedLastWord16: lastWord,
        reportedEndSeconds: complete ? lastWord : null,
        relativeOffsetsComplete: complete,
        unresolvedRecordIndices: Object.freeze(unresolved),
        verifiedSessionDurationSeconds: null,
      });
  return Object.freeze({
    kind: "philips-prs1-report",
    format: kind,
    profile,
    records: Object.freeze(records),
    settingsEntries: options.maxSettings - budget.remaining,
    timeline,
  }) as unknown as PhilipsReportBatch<K, P>;
}
