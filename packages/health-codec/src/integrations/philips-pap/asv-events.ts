import {
  normalPrs1Pairs,
  nativePrs1Records,
  type Prs1RecordWidths,
} from "./records.js";
import { createPrs1EventBatch, prs1TimedBreath } from "./event-batch.js";
import { fixedHumidifier50 } from "./fixed-settings.js";
import { philipsEventProfiles } from "./event-profiles.js";
import type { PhilipsPrs1Header, PhilipsPrs1Chunk } from "./types.js";
import type {
  PhilipsAsvEventProfile,
  PhilipsEventReading,
  PhilipsEventRecord,
  PhilipsEventBatch,
} from "./event-types.js";
import type {
  PhilipsAsvEventValue,
  PhilipsAsvStatistic,
  PhilipsAsvStatistics,
} from "./asv-event-types.js";
import type { PhilipsAsvPressure } from "./asv-report-types.js";

// Explicit ACTIVE source cases only. A reference default size never grants support to an unhandled code.
const fixed = (
  pairs: readonly (readonly [number, number])[],
): Prs1RecordWidths =>
  new Map(pairs.map(([code, length]) => [code, { length, index: null }]));
const widths0 = fixed([
  [0, 3],
  [2, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 4],
  [9, 3],
  [10, 2],
  [11, 5],
  [12, 5],
  [13, 12],
]);
const widths1 = fixed([
  [2, 3],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 4],
  [9, 3],
  [10, 2],
  [11, 5],
  [12, 5],
  [13, 13],
]);
const widths2 = fixed([
  [2, 3],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 3],
  [10, 3],
  [11, 2],
  [12, 5],
  [14, 13],
]);
const minimum3 = new Map([
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 13],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 4],
  [8, 3],
  [9, 2],
  [10, 5],
  [11, 5],
  [12, 3],
  [13, 3],
  [14, 3],
  [15, 3],
]);
const active3 = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15]);
const noMinimums: ReadonlyMap<number, number> = new Map();
export function asvEventWidths(
  profile: PhilipsAsvEventProfile,
  h: PhilipsPrs1Header,
): Prs1RecordWidths {
  return profile === "f5v3"
    ? normalPrs1Pairs(h)
    : profile === "f5v0"
      ? widths0
      : profile === "f5v1"
        ? widths1
        : widths2;
}
const u16 = (d: Uint8Array, at = 0) => d[at] + 256 * d[at + 1];
function pressure(
  profile: PhilipsAsvEventProfile,
  digital: number,
): PhilipsAsvPressure {
  const gain = philipsEventProfiles[profile].pressureGain;
  return Object.freeze({ digital, value: digital * gain, gain, unit: "cmH2O" });
}
const statistic = <U extends string, G extends number>(
  digital: number,
  unit: U,
  gain: G,
): PhilipsAsvStatistic<U, G> =>
  Object.freeze({ digital, value: digital * gain, unit, gain });
const interval = Object.freeze({
  basis: "reference-nominal",
  nominalSeconds: 120,
  verifiedStartSeconds: null,
  verifiedDurationSeconds: null,
} as const);
function statistics(
  profile: PhilipsAsvEventProfile,
  d: Uint8Array,
): PhilipsAsvStatistics {
  return Object.freeze({
    kind: "asv-statistics",
    ipapAverage: pressure(profile, d[2]),
    ipapLow: pressure(profile, d[3]),
    ipapHigh: pressure(profile, d[4]),
    totalLeak: statistic(d[5], "L/min", 1),
    respiratoryRate: statistic(d[6], "breaths/min", 1),
    patientTriggeredBreaths: statistic(d[7], "%", 1),
    patientTriggeredBreathsOutsideExpectedRange: d[7] > 100,
    minuteVentilation: statistic(d[8], "L/min", 1),
    tidalVolume: statistic(d[9], "mL", 10),
    snoreCount: d[10],
    epapAverage: pressure(profile, d[11]),
    unintentionalLeak: profile === "f5v0" ? null : statistic(d[12], "L/min", 1),
    interval,
  });
}
export function decodeAsvEvents(
  profile: PhilipsAsvEventProfile,
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
  max: number,
): PhilipsEventBatch<PhilipsAsvEventProfile> {
  const mapped = profile === "f5v3",
    v2 = profile === "f5v2",
    batch = createPrs1EventBatch<PhilipsAsvEventProfile>(
      profile,
      chunk,
      source,
    ),
    barriers: number[] = [];
  let sum = 0,
    resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    asvEventWidths(profile, chunk.header),
    mapped ? minimum3 : noMinimums,
    max,
    mapped ? "format" : "unsupported",
  )) {
    const { code, data } = native,
      recognized = !mapped || active3.has(code),
      deltaSeconds = recognized ? u16(data) : null;
    if (deltaSeconds !== null) sum += deltaSeconds;
    if (!recognized) {
      resolved = false;
      barriers.push(native.index);
    }
    const reportRelativeSeconds = resolved ? sum : null,
      digital = data[2];
    let value: PhilipsAsvEventValue,
      used = 2,
      onset = reportRelativeSeconds,
      duration: number | null = null;
    let basis: PhilipsEventRecord["timing"]["onsetBasis"] =
      onset === null ? "unresolved" : "report-time";
    const pressureCode = mapped ? 1 : 2,
      timedCode = mapped ? 2 : 4,
      pulseCode = mapped ? 4 : 3,
      snoreCode = mapped ? 9 : v2 ? 11 : 10,
      pbCode = mapped ? 10 : v2 ? 12 : 11,
      leakCode = mapped ? 11 : 12,
      statsCode = mapped ? 3 : v2 ? 14 : 13;
    if (!recognized) {
      value = {
        kind: "opaque",
        rawDeltaCandidate: data.length >= 2 ? u16(data) : null,
      };
      used = 0;
      onset = null;
      basis = "unresolved";
    } else if (code === pressureCode) {
      value = { kind: "epap-adjustment", pressure: pressure(profile, digital) };
      used = 3;
    } else if (code === timedCode) {
      const timed = prs1TimedBreath(digital, reportRelativeSeconds);
      duration = timed.durationSeconds;
      value = timed.value;
      onset = timed.onsetSeconds;
      used = 3;
      basis = onset === null ? "unresolved" : "reference-end-duration";
    } else if (code === statsCode) {
      value = statistics(profile, data);
      used = profile === "f5v0" ? 12 : 13;
    } else if (profile === "f5v0" && code === 0) {
      value = {
        kind: "legacy-humidifier",
        digital,
        humidifier: fixedHumidifier50(data.subarray(2, 3)),
      };
      used = 3;
    } else if (code === pulseCode) {
      value = { kind: "pressure-pulse", digital, durationSeconds: null };
      used = 3;
    } else if (code === pbCode || (!v2 && code === leakCode)) {
      const durationWord = u16(data, 2),
        lagSeconds = data[4];
      duration = durationWord * 2;
      value = {
        kind: code === pbCode ? "periodic-breathing" : "large-leak",
        durationWord,
        durationMultiplier: 2,
        durationSeconds: duration,
        lagSeconds,
      };
      used = 5;
      onset =
        reportRelativeSeconds === null ? null : sum - lagSeconds - duration;
      basis = onset === null ? "unresolved" : "reference-lag-duration";
    } else if (mapped && code === 15) {
      value = {
        kind: "pressure-adjustment-candidate",
        digital,
        interpretation: "unresolved",
      };
      used = 3;
      onset = null;
      basis = "unresolved";
    } else {
      const twoBytes = code === (mapped ? 7 : 8) && !v2,
        lagSeconds = code === snoreCode ? 0 : twoBytes ? data[3] : digital;
      const name =
        code === 5
          ? "obstructive-apnea"
          : code === 6
            ? "clear-airway-apnea"
            : code === snoreCode
              ? "vibratory-snore"
              : code === (mapped ? 8 : v2 ? 10 : 9)
                ? "flow-limitation"
                : "hypopnea";
      value = {
        kind: "flag",
        name,
        lagSeconds,
        uninterpretedByte: twoBytes ? digital : null,
      };
      used = code === snoreCode ? 2 : twoBytes ? 4 : 3;
      onset = reportRelativeSeconds === null ? null : sum - lagSeconds;
      basis =
        onset === null
          ? "unresolved"
          : code === snoreCode
            ? "report-time"
            : "reference-lag";
    }
    // The checked literal profile fixes every nested pressure gain/layout;public records retain that exact generic profile.
    batch.add(
      Object.freeze({
        ...native,
        extension: data.subarray(used),
        value: Object.freeze(value),
        timing: Object.freeze({
          deltaSeconds,
          knownDeltaSumSeconds: sum,
          reportRelativeSeconds,
          onsetSeconds: onset,
          durationSeconds: duration,
          onsetBasis: basis,
        }),
      }) as PhilipsEventRecord<PhilipsAsvEventProfile>,
    );
  }
  return batch.finish(sum, resolved, barriers);
}
