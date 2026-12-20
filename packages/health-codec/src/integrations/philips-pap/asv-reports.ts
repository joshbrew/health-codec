import { HealthImportError } from "../../files/binary.js";
import {
  nativePrs1Records,
  normalPrs1Pairs,
  type Prs1RecordWidths,
} from "./records.js";
import {
  asvFixedSettings,
  asvTaggedSettings,
  asvTaggedAlarms,
} from "./asv-settings.js";
import { reportHumidifier } from "./report-settings.js";
import { fixedHumidifier50, fixedHumidifier60 } from "./fixed-settings.js";
import type { PhilipsPrs1Chunk, PhilipsPrs1Header } from "./types.js";
import type {
  PhilipsAsvReportProfile,
  PhilipsAsvReportRecord,
} from "./asv-report-types.js";
import type { PhilipsReportBatch, PhilipsReportKind } from "./report-types.js";

const fixed = (
  entries: readonly (readonly [number, number])[],
): Prs1RecordWidths =>
  new Map(entries.map(([code, length]) => [code, { length, index: null }]));
const v0 = fixed([
  [0, 18],
  [1, 4],
  [2, 3],
  [3, 31],
  [5, 4],
  [6, 0],
  [7, 2],
  [8, 2],
]);
const v1 = fixed([
  [0, 19],
  [1, 7],
  [2, 5],
  [3, 32],
  [5, 4],
  [6, 0],
  [7, 2],
  [8, 2],
  [9, 4],
]);
const v2 = fixed([
  [0, 19],
  [1, 7],
  [2, 5],
  [3, 34],
  [5, 4],
  [6, 0],
  [7, 2],
  [8, 2],
  [9, 4],
]);
const noMinimums: ReadonlyMap<number, number> = new Map();
// Settings are variable-length despite the source's advisory53byte settings size. Other body minimums are safety facts.
const minimums = new Map([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 4],
  [4, 2],
  [5, 4],
  [6, 30],
  [7, 2],
  [8, 4],
  [9, 9],
]);
export function asvReportWidths(
  profile: PhilipsAsvReportProfile,
  h: PhilipsPrs1Header,
): Prs1RecordWidths {
  if (profile === "f5v3") {
    if (h.blockBytes - h.headerBytes - 4 < 63)
      throw new HealthImportError("format");
    return normalPrs1Pairs(h);
  }
  return profile === "f5v0" ? v0 : profile === "f5v1" ? v1 : v2;
}
export function decodeAsvReport<
  K extends PhilipsReportKind,
  P extends PhilipsAsvReportProfile,
>(
  kind: K,
  profile: P,
  chunk: PhilipsPrs1Chunk,
  options: { maxRecords: number; maxSettings: number },
): PhilipsReportBatch<K, P> {
  const mapped = profile === "f5v3",
    records: PhilipsAsvReportRecord[] = [],
    unknownRecordIndices: number[] = [],
    budget = { remaining: options.maxSettings };
  let sum = 0,
    resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    asvReportWidths(profile, chunk.header),
    mapped ? minimums : noMinimums,
    options.maxRecords,
    mapped ? "format" : "unsupported",
  )) {
    const { code, data } = native;
    let record: PhilipsAsvReportRecord;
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
            settings: asvFixedSettings(
              profile as Exclude<PhilipsAsvReportProfile, "f5v3">,
              data,
              budget,
            ),
            extension: data.subarray(data.length),
          };
    else if (mapped && code === 1)
      record = {
        ...native,
        kind: "settings",
        settings: asvTaggedSettings(data, budget),
        extension: data.subarray(data.length),
      };
    else if (mapped && code === 9)
      record = {
        ...native,
        kind: "alarms",
        alarms: asvTaggedAlarms(data, budget),
        extension: data.subarray(data.length),
      };
    else if (!mapped && (code === 5 || code === 6)) {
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
      const timed = mapped
        ? code === 2 || code === 3 || code === 4 || code === 8
        : code === 1 ||
          code === 2 ||
          code === 3 ||
          code === 7 ||
          code === 8 ||
          code === 9;
      if (timed) {
        const deltaSeconds = data[0] + data[1] * 256;
        sum += deltaSeconds;
        const recordKind = mapped
          ? code === 2
            ? "equipment-off"
            : code === 3
              ? "mask-on"
              : code === 4
                ? "mask-off"
                : "humidifier-change"
          : code === 1
            ? "equipment-off"
            : code === 2
              ? "mask-on"
              : code === 3
                ? "mask-off"
                : code === 9
                  ? "humidifier-change"
                  : "elapsed";
        let humidifier = null,
          extension = data.subarray(2);
        if (mapped && (code === 3 || code === 8)) {
          humidifier = reportHumidifier(data.subarray(2, 4));
          extension = data.subarray(4);
        }
        if (!mapped && code === 9) {
          humidifier = fixedHumidifier60(data.subarray(2, 4));
          extension = data.subarray(4);
        }
        if (profile === "f5v0" && code === 1) {
          humidifier = fixedHumidifier50(data.subarray(3, 4));
          extension = data.subarray(2, 3);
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
      } else {
        // Known ASV statistics do not advance time. Code7 is sized in the source but has no active semantic case.
        const knownCode = mapped && (code === 5 || code === 6),
          timeEffect = knownCode ? "none-in-reference" : "unknown";
        if (timeEffect === "unknown") {
          resolved = false;
          unknownRecordIndices.push(native.index);
        }
        record = {
          ...native,
          kind: "opaque",
          knownCode,
          timeEffect,
          extension: data,
        };
      }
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
