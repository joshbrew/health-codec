import { HealthImportError } from "../../files/binary.js";
import {
  nativePrs1Intervals,
  nativePrs1Records,
  normalPrs1Pairs,
  type Prs1RecordWidths,
} from "./records.js";
import {
  createPrs1EventBatch,
  prs1EventClockId,
  prs1TimedBreath,
} from "./event-batch.js";
import type { PhilipsPrs1Header, PhilipsPrs1Chunk } from "./types.js";
import type {
  PhilipsEventBatch,
  PhilipsEventReading,
  PhilipsEventRecord,
} from "./event-types.js";
import type {
  PhilipsVentilatorIntervalProfile,
  PhilipsVentilatorEventProfile,
  PhilipsVentilatorIntervalRecord,
  PhilipsVentilatorIntervalStatistics,
  PhilipsVentilatorTimedStatistics,
  PhilipsVentilatorTimedEventValue,
} from "./ventilator-event-types.js";
import type { PhilipsVentilatorPressure } from "./ventilator-report-types.js";

const noWidths: Prs1RecordWidths = new Map();
const minimum6 = new Map([
  [0, 2],
  [1, 3],
  [2, 14],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 4],
  [7, 5],
  [8, 3],
  [9, 5],
  [10, 3],
  [11, 3],
  [12, 2],
  [13, 2],
  [14, 2],
  [15, 2],
]);
const active6 = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
/** Validate declared geometry without reading a body. No channel-code -> sensor mapping or tentative final-interval repair. */
export function ventilatorEventWidths(
  profile: PhilipsVentilatorEventProfile,
  h: PhilipsPrs1Header,
  maxRecords = 65535,
): Prs1RecordWidths {
  if (profile === "f3v6") return normalPrs1Pairs(h);
  if (h.fileVersion !== 2 || h.headerType !== 1)
    throw new HealthImportError("unsupported");
  const bytes = h.blockBytes - h.headerBytes - 2,
    count = bytes / 16;
  if (
    bytes % 16 ||
    h.interval.count !== count ||
    h.interval.seconds !== 120 ||
    h.interval.signals.some((s) => s.samplesPerInterval !== 1)
  )
    throw new HealthImportError("format");
  if (count > maxRecords) throw new HealthImportError("capacity");
  return noWidths;
}
const u16 = (d: Uint8Array, at = 0) => d[at] + 256 * d[at + 1];
const statistic = <U extends string, G extends number>(
  digital: number,
  unit: U,
  gain: G,
) => Object.freeze({ digital, value: digital * gain, unit, gain });
function pressure<P extends PhilipsVentilatorEventProfile>(
  profile: P,
  digital: number,
): PhilipsVentilatorPressure<P> {
  const gain = profile === "f3v6" ? 0.125 : 0.1;
  return Object.freeze({
    digital,
    value: digital * gain,
    gain,
    unit: "cmH2O",
  }) as PhilipsVentilatorPressure<P>;
}
function intervalStatistics(
  profile: PhilipsVentilatorIntervalProfile,
  d: Uint8Array,
): PhilipsVentilatorIntervalStatistics {
  const old = profile === "f3v0",
    alarms = d[10];
  return Object.freeze({
    kind: "ventilator-interval-statistics",
    ipapAverage: pressure(profile, u16(d)),
    epapAverage: pressure(profile, u16(d, 2)),
    derivedPressureSupport: null,
    totalLeak: statistic(d[4], "L/min", 1),
    tidalVolume: statistic(d[5], "mL", 10),
    peakFlowCandidate: Object.freeze({
      digital: d[6],
      unit: null,
      interpretation: "unresolved",
    }),
    patientTriggeredBreaths: statistic(d[7], "%", 1),
    patientTriggeredBreathsOutsideExpectedRange: d[7] > 100,
    respiratoryRate: statistic(d[8], "breaths/min", 1),
    unknownByte9: d[9],
    minuteVentilation: statistic(d[11], "L/min", 1),
    alarms: Object.freeze({
      digital: alarms,
      apnea: old ? !!(alarms & 1) : null,
      disconnect: old ? !!(alarms & 2) : null,
      lowMinuteVentilation: old ? !!(alarms & 4) : null,
      lowPressure: !!(alarms & 8),
      unknownBits: alarms & (old ? 0xf0 : 0xf7),
    }),
    counts: Object.freeze({
      hypopnea: d[old ? 13 : 12],
      clearAirwayApnea: d[old ? 14 : 13],
      obstructiveApnea: d[old ? 15 : 14],
      interpretation: old ? "partly-tentative-reference" : "reference-reported",
    }),
    reservedByte12: old ? d[12] : null,
    unintentionalLeak: old ? null : statistic(d[15], "L/min", 1),
  });
}
const intervalTiming = Object.freeze({
  deltaSeconds: null,
  knownDeltaSumSeconds: null,
  reportRelativeSeconds: null,
  onsetSeconds: null,
  durationSeconds: null,
  onsetBasis: "unresolved",
} as const);
function decodeIntervals(
  profile: PhilipsVentilatorIntervalProfile,
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
  max: number,
): PhilipsEventBatch<PhilipsVentilatorIntervalProfile> {
  ventilatorEventWidths(profile, chunk.header, max);
  const records: PhilipsVentilatorIntervalRecord[] = [],
    unprojected: number[] = [],
    count = chunk.payload.length / 16;
  for (const native of nativePrs1Intervals(chunk, 16, max)) {
    records.push(
      Object.freeze({
        ...native,
        length: 16,
        extension: native.data.subarray(16),
        value: intervalStatistics(profile, native.data),
        timing: intervalTiming,
        interval: Object.freeze({
          index: native.index,
          nominalStartSeconds: native.index * 120,
          nominalEndSeconds: (native.index + 1) * 120,
          nominalDurationSeconds: 120,
          finalInChunk: native.index === count - 1,
          verifiedStartSeconds: null,
          verifiedEndSeconds: null,
          verifiedDurationSeconds: null,
        }),
      }),
    );
    unprojected.push(native.index);
  }
  return Object.freeze({
    kind: "philips-prs1-events",
    profile,
    records: Object.freeze(records),
    events: Object.freeze([] as []),
    unprojectedRecordIndices: Object.freeze(unprojected),
    timeline: Object.freeze({
      clockId: prs1EventClockId(chunk, source),
      clock: "native-chunk-nominal-intervals",
      originRawSeconds: chunk.header.timestampSeconds,
      knownDeltaSumSeconds: null,
      nominalIntervalSeconds: 120,
      declaredIntervals: count,
      observedIntervals: count,
      nominalDurationSeconds: count * 120,
      relativeOffsetsComplete: false,
      timingBarrierIndices: Object.freeze([] as []),
      verifiedSessionDurationSeconds: null,
    }),
  });
}
const nominalInterval = Object.freeze({
  basis: "reference-nominal",
  nominalSeconds: 120,
  verifiedStartSeconds: null,
  verifiedDurationSeconds: null,
} as const);
function timedStatistics(d: Uint8Array): PhilipsVentilatorTimedStatistics {
  return Object.freeze({
    kind: "ventilator-statistics",
    unknownByte0: d[2],
    epapAverage: pressure("f3v6", d[3]),
    ipapAverage: pressure("f3v6", d[4]),
    derivedPressureSupport: null,
    totalLeak: statistic(d[5], "L/min", 1),
    respiratoryRate: statistic(d[6], "breaths/min", 1),
    patientTriggeredBreaths: statistic(d[7], "%", 1),
    patientTriggeredBreathsOutsideExpectedRange: d[7] > 100,
    minuteVentilation: statistic(d[8], "L/min", 1),
    tidalVolume: statistic(d[9], "mL", 10),
    flowCandidateDigital: d[10],
    tmvCandidateDigital: d[11],
    snoreCount: d[12],
    unintentionalLeak: statistic(d[13], "L/min", 1),
    interval: nominalInterval,
  });
}
function decodeTimed(
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
  max: number,
): PhilipsEventBatch<"f3v6"> {
  const batch = createPrs1EventBatch("f3v6", chunk, source),
    barriers: number[] = [];
  let sum = 0,
    resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    normalPrs1Pairs(chunk.header),
    minimum6,
    max,
  )) {
    const { code, data } = native,
      recognized = active6.has(code),
      deltaSeconds = recognized ? u16(data) : null;
    if (deltaSeconds !== null) sum += deltaSeconds;
    if (!recognized) {
      resolved = false;
      barriers.push(native.index);
    }
    const reportRelativeSeconds = resolved ? sum : null,
      digital = data[2];
    let value: PhilipsVentilatorTimedEventValue,
      used = 2,
      onset = reportRelativeSeconds,
      duration: number | null = null;
    let basis: PhilipsEventRecord<"f3v6">["timing"]["onsetBasis"] =
      onset === null ? "unresolved" : "report-time";
    if (!recognized) {
      value = {
        kind: "opaque",
        rawDeltaCandidate: data.length >= 2 ? u16(data) : null,
      };
      used = 0;
      onset = null;
      basis = "unresolved";
    } else if (code === 1) {
      const timed = prs1TimedBreath(digital, reportRelativeSeconds);
      value = timed.value;
      duration = timed.durationSeconds;
      onset = timed.onsetSeconds;
      used = 3;
      basis = onset === null ? "unresolved" : "reference-end-duration";
    } else if (code === 2) {
      value = timedStatistics(data);
      used = 14;
    } else if (code === 3) {
      value = { kind: "pressure-pulse", digital, durationSeconds: null };
      used = 3;
    } else if (code === 7 || code === 9) {
      const word = u16(data, 2),
        lag = data[4];
      duration = word * 2;
      value = {
        kind: code === 7 ? "periodic-breathing" : "large-leak",
        durationWord: word,
        durationMultiplier: 2,
        durationSeconds: duration,
        lagSeconds: lag,
      };
      used = 5;
      onset = reportRelativeSeconds === null ? null : sum - lag - duration;
      basis = onset === null ? "unresolved" : "reference-lag-duration";
    } else if (code === 12 || code === 13) {
      value = {
        kind: "alarm",
        name: code === 12 ? "apnea" : "low-minute-ventilation",
        durationSeconds: null,
      };
    } else {
      const lag = code === 6 ? data[3] : digital;
      value = {
        kind: "flag",
        name:
          code === 4
            ? "obstructive-apnea"
            : code === 5
              ? "clear-airway-apnea"
              : code === 8
                ? "rera"
                : "hypopnea",
        lagSeconds: lag,
        uninterpretedByte: code === 6 ? digital : null,
      };
      used = code === 6 ? 4 : 3;
      onset = reportRelativeSeconds === null ? null : sum - lag;
      basis = onset === null ? "unresolved" : "reference-lag";
    }
    batch.add(
      Object.freeze({
        ...native,
        headerPairIndex: native.headerPairIndex!,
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
      }),
    );
  }
  return batch.finish(sum, resolved, barriers);
}
export function decodeVentilatorEvents(
  profile: PhilipsVentilatorEventProfile,
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
  max: number,
): PhilipsEventBatch<PhilipsVentilatorEventProfile> {
  return profile === "f3v6"
    ? decodeTimed(chunk, source, max)
    : decodeIntervals(profile, chunk, source, max);
}
