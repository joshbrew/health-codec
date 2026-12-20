import {
  ventilatorEventWidths,
  decodeVentilatorEvents,
} from "./ventilator-events.js";
import type { PhilipsVentilatorEventProfile } from "./ventilator-event-types.js";
import { philipsEventProfiles } from "./event-profiles.js";
import { asvEventWidths, decodeAsvEvents } from "./asv-events.js";
import { createPrs1EventBatch } from "./event-batch.js";
import { createSource } from "../../core/index.js";
import { HealthImportError, importInteger } from "../../files/binary.js";
import { pullDevice } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { prs1Selector } from "./selector.js";
import { ownedPrs1Connection } from "./connection.js";
import {
  nativePrs1Records,
  normalPrs1Pairs,
  type Prs1RecordWidths,
} from "./records.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1Header,
  PhilipsPrs1Chunk,
} from "./types.js";
import type { PhilipsReportPressure } from "./report-types.js";
import type {
  PhilipsEventProfile,
  PhilipsF0EventProfile,
  PhilipsF0EventValue,
  PhilipsAsvEventProfile,
  PhilipsEventPins,
  PhilipsEventDeviceOptions,
  PhilipsEventRecord,
  PhilipsEventBatch,
  PhilipsEventReading,
  PhilipsEventConnection,
} from "./event-types.js";

export { philipsEventProfiles } from "./event-profiles.js";
const pressure = (digital: number): PhilipsReportPressure =>
  Object.freeze({ digital, value: digital * 0.1, gain: 0.1, unit: "cmH2O" });
const u16 = (data: Uint8Array, at = 0) => data[at] + 256 * data[at + 1];
const minimumV6 = new Map<number, number>([
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 3],
  [7, 3],
  [8, 3],
  [9, 2],
  [10, 3],
  [11, 4],
  [12, 3],
  [13, 2],
  [14, 5],
  [15, 5],
  [16, 5],
  [17, 5],
  [18, 4],
  [19, 3],
  [20, 3],
  [21, 3],
]);
const knownV6 = new Set([
  1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, 18, 20, 21,
]);
const knownV2 = new Set([
  0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, 18,
]);
const knownV4 = new Set([
  1, 2, 3, 4, 5, 6, 7, 10, 11, 12, 13, 14, 15, 16, 17, 18,
]);
const flagNames = Object.freeze({
  5: "rera",
  6: "obstructive-apnea",
  7: "clear-airway-apnea",
  10: "hypopnea",
  11: "hypopnea",
  12: "flow-limitation",
  13: "vibratory-snore",
  20: "hypopnea",
  21: "hypopnea",
} as const);
const noMinimums: ReadonlyMap<number, number> = new Map();
function fixedWidths(profile: "f0v2" | "f0v4"): Prs1RecordWidths {
  const overrides =
    profile === "f0v2"
      ? new Map([
          [1, 2],
          [3, 4],
          [11, 4],
          [13, 2],
          [14, 5],
          [15, 5],
          [16, 5],
          [17, 4],
          [18, 4],
        ])
      : new Map([
          [2, 4],
          [3, 3],
          [11, 4],
          [13, 2],
          [14, 5],
          [15, 5],
          [16, 5],
          [17, 5],
          [18, 4],
        ]);
  const known = profile === "f0v2" ? knownV2 : knownV4;
  return new Map(
    [...known].map((code) => [
      code,
      { length: overrides.get(code) ?? 3, index: null },
    ]),
  );
}
const fixedV2 = fixedWidths("f0v2"),
  fixedV4 = fixedWidths("f0v4");
function optionsFor<
  Input,
  P extends PhilipsEventProfile,
  S extends PhilipsPrs1Selector,
>(profile: P, input: PhilipsEventDeviceOptions<Input, S>) {
  if (!Object.hasOwn(philipsEventProfiles, profile))
    throw new HealthImportError("input");
  importInteger(input.maxRecords ?? 16384, 1, 65535);
  const spec = philipsEventProfiles[profile],
    expected = prs1Selector(input.expected),
    required = {
      fileVersion: spec.fileVersion,
      headerType: spec.headerType,
      family: spec.family,
      familyVersion: spec.familyVersion,
      extension: 2,
    };
  for (const [key, value] of Object.entries(required))
    if (
      Object.hasOwn(expected, key) &&
      expected[key as keyof PhilipsPrs1Selector] !== value
    )
      throw new HealthImportError("input");
  const options = {
    ...input,
    source: createSource(input.source),
    expected: { ...expected, ...required } as PhilipsEventPins<P, S>,
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError("input");
  return options;
}
function header(
  profile: PhilipsEventProfile,
  h: PhilipsPrs1Header,
  max = 65535,
): Prs1RecordWidths {
  const spec = philipsEventProfiles[profile];
  if (
    h.fileVersion !== spec.fileVersion ||
    h.headerType !== spec.headerType ||
    h.family !== spec.family ||
    h.familyVersion !== spec.familyVersion ||
    h.extension !== 2
  )
    throw new HealthImportError("unsupported");
  if (spec.family === 3)
    return ventilatorEventWidths(
      profile as PhilipsVentilatorEventProfile,
      h,
      max,
    );
  if (spec.family === 5)
    return asvEventWidths(profile as PhilipsAsvEventProfile, h);
  return profile === "f0v6"
    ? normalPrs1Pairs(h)
    : profile === "f0v2"
      ? fixedV2
      : fixedV4;
}
function decodeF0(
  profile: PhilipsF0EventProfile,
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
  max: number,
): PhilipsEventBatch<PhilipsF0EventProfile> {
  const widths = header(profile, chunk.header),
    spec = philipsEventProfiles[profile],
    known =
      profile === "f0v6" ? knownV6 : profile === "f0v2" ? knownV2 : knownV4;
  const batch = createPrs1EventBatch<PhilipsF0EventProfile>(
      profile,
      chunk,
      source,
    ),
    barriers: number[] = [];
  let sum = 0,
    resolved = true,
    bilevelObserved = false;
  for (const native of nativePrs1Records(
    chunk,
    widths,
    profile === "f0v6" ? minimumV6 : noMinimums,
    max,
    profile === "f0v6" ? "format" : "unsupported",
  )) {
    const { code, data } = native;
    const recognized = known.has(code),
      adjustment = profile === "f0v2" && code === 1,
      untimed = code === 18 || adjustment;
    const deltaSeconds = recognized && !untimed ? u16(data) : null;
    if (deltaSeconds !== null) sum += deltaSeconds;
    if (!recognized || adjustment) {
      resolved = false;
      barriers.push(native.index);
      bilevelObserved = false;
    }
    const reportRelativeSeconds = resolved ? sum : null;
    const start = untimed ? 0 : 2,
      digital = data[start];
    let used = start,
      value: PhilipsF0EventValue,
      onset = reportRelativeSeconds,
      duration: number | null = null;
    let basis: PhilipsEventRecord["timing"]["onsetBasis"] =
      onset === null ? "unresolved" : "report-time";
    const pressureCode = profile === "f0v2" ? 2 : 1,
      bilevelCode = profile === "f0v2" ? 3 : 2;
    if (adjustment) {
      const word = u16(data);
      value = {
        kind: "clock-adjustment-candidate",
        word,
        candidateSignedSeconds: word >= 0x8000 ? word - 65536 : word,
      };
      used = 2;
      onset = null;
      basis = "unresolved";
    } else if (code === pressureCode) {
      value = { kind: "pressure-adjustment", pressure: pressure(digital) };
      used += 1;
    } else if (code === bilevelCode) {
      value = {
        kind: "bilevel-pressure-adjustment",
        epap: pressure(digital),
        ipap: pressure(data[start + 1]),
        pressureSupport: pressure(data[start + 1] - digital),
      };
      bilevelObserved = true;
      used += 2;
    } else if (profile !== "f0v2" && code === 3) {
      value = { kind: "auto-pressure-setting", pressure: pressure(digital) };
      used++;
    } else if (profile === "f0v2" && code === 0) {
      value = { kind: "legacy-humidifier", digital };
      used++;
    } else if (code === 4) {
      value = { kind: "pressure-pulse", digital, durationSeconds: null };
      used++;
    } else if (Object.hasOwn(flagNames, code) && recognized) {
      const lag = code === 13 ? 0 : code === 11 ? data[start + 1] : digital;
      value = {
        kind: "flag",
        name: flagNames[code as keyof typeof flagNames],
        lagSeconds: lag,
        uninterpretedByte: code === 11 ? digital : null,
      };
      used += code === 13 ? 0 : code === 11 ? 2 : 1;
      onset =
        reportRelativeSeconds === null ? null : reportRelativeSeconds - lag;
      basis =
        onset === null
          ? "unresolved"
          : code === 13
            ? "report-time"
            : "reference-lag";
    } else if (code === 14 || code === 15 || code === 16) {
      const word = u16(data, start),
        lag = data[start + 2],
        multiplier = spec.durationMultiplier;
      used += 3;
      if (code === 14) {
        value = {
          kind: "variable-breathing-candidate",
          durationWord: word,
          referenceMultiplier: multiplier,
          candidateDurationSeconds: word * multiplier,
          lagSeconds: lag,
        };
        onset = null;
        basis = "unresolved";
      } else {
        duration = word * multiplier;
        value = {
          kind: code === 15 ? "periodic-breathing" : "large-leak",
          durationWord: word,
          durationMultiplier: multiplier,
          durationSeconds: duration,
          lagSeconds: lag,
        };
        onset =
          reportRelativeSeconds === null
            ? null
            : reportRelativeSeconds - lag - duration;
        basis = onset === null ? "unresolved" : "reference-lag-duration";
      }
    } else if (code === 17) {
      value = {
        kind: "statistics",
        totalLeakDigital: digital,
        totalLeakUnit: "L/min",
        snoreCount: data[start + 1],
        pressure: profile === "f0v2" ? null : pressure(data[start + 2]),
        pressureMeaning: "unresolved",
        priorBilevelObserved: bilevelObserved,
      };
      used += profile === "f0v2" ? 2 : 3;
    } else if (code === 18) {
      const channel = data[0];
      value = {
        kind: "snores-at-pressure",
        pressureChannelCode: channel,
        pressureChannel:
          channel === 0
            ? "cpap"
            : channel === 1
              ? "epap"
              : channel === 2
                ? "ipap"
                : null,
        pressure: pressure(data[1]),
        snoreCount: u16(data, 2),
      };
      used = 4;
    } else {
      value = {
        kind: "opaque",
        rawDeltaCandidate: data.length >= 2 ? u16(data) : null,
      };
      used = 0;
      onset = null;
      basis = "unresolved";
    }
    const record: PhilipsEventRecord<PhilipsF0EventProfile> = Object.freeze({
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
    });
    batch.add(record);
  }
  return batch.finish(sum, resolved, barriers);
}
function decode<P extends PhilipsEventProfile>(
  profile: P,
  chunk: PhilipsPrs1Chunk,
  source: PhilipsEventReading["source"],
  max: number,
): PhilipsEventBatch<P> {
  return (
    philipsEventProfiles[profile].family === 3
      ? decodeVentilatorEvents(
          profile as PhilipsVentilatorEventProfile,
          chunk,
          source,
          max,
        )
      : philipsEventProfiles[profile].family === 5
        ? decodeAsvEvents(profile as PhilipsAsvEventProfile, chunk, source, max)
        : decodeF0(profile as PhilipsF0EventProfile, chunk, source, max)
  ) as PhilipsEventBatch<P>;
}
/** Demand-only native .002 records. F3V0/V3 interval profiles pin headerType1/16byte geometry and retain aggregates without synthetic point events.
 * Timestamped profiles have exact codes/widths/duration semantics;unknown mapped records fence time,fixed unknown codes stop.
 * F5/F3V6 timed breaths preserve integer100ms durations/end-relative onsets. ASV statistics retain encoded gain/units with nominal interval evidence,not acquired waveform getters.
 * Native flags are vendor labels,not diagnoses. Point-event lag bytes are not apnea durations;uncertain variable breathing/clock shifts are not projected.
 */
export function connectPhilipsEvents<
  Input,
  const P extends PhilipsEventProfile,
  const S extends PhilipsPrs1Selector = {},
>(
  profile: P,
  input: Input,
  inputOptions: PhilipsEventDeviceOptions<Input, S>,
  signal: AbortSignal,
): PhilipsEventConnection<P, S> {
  const options = optionsFor(profile, inputOptions),
    max = options.maxRecords ?? 16384;
  return ownedPrs1Connection(
    input,
    options,
    signal,
    (r): PhilipsEventReading<P, S> => ({
      ...r,
      eventBatch: r.chunk ? decode(profile, r.chunk, r.source, max) : null,
    }),
    (m) => {
      if (m.firstHeader) header(profile, m.firstHeader, max);
    },
  );
}
/** Existing canonical HealthEventBatch shape. Only records with resolved vendor-relative onsets become events;durations/details/native bytes stay raw. */
export function philipsEvents<
  P extends PhilipsEventProfile,
  S extends PhilipsPrs1Selector,
>(reading: PhilipsEventReading<P, S>): HealthEventBatch<PhilipsEventRecord<P>> {
  return {
    data: { events: reading.eventBatch?.events ?? [] },
    raw: reading.eventBatch?.records ?? [],
    done: reading.done,
  };
}
/** Familiar getEvents/profile with one shared cursor and one canonical .api. A later getter advances,not replays;use raw to access all native fields together. */
export function philipsEventsDevice<
  Input = undefined,
  const P extends PhilipsEventProfile = PhilipsEventProfile,
  const S extends PhilipsPrs1Selector = {},
>(profile: P, inputOptions: PhilipsEventDeviceOptions<Input, S>) {
  const options = optionsFor(profile, inputOptions),
    read = (c: PhilipsEventConnection<P, S>) => c.read();
  const routes = {
    profile: { read, select: (r: PhilipsEventReading<P, S>) => r.eventBatch },
    events: {
      read,
      select: (r: PhilipsEventReading<P, S>) => philipsEvents(r),
    },
  };
  return pullDevice<
    Input,
    PhilipsEventConnection<P, S>,
    PhilipsEventReading<P, S>,
    typeof routes
  >({
    id: `philips-prs1:${profile}:events`,
    transport: "file",
    routes,
    connect: (input, signal) =>
      connectPhilipsEvents(profile, input, options, signal),
    isDone: (r) => r.done,
  });
}
