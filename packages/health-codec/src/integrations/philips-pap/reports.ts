import {
  ventilatorReportWidths,
  decodeVentilatorReport,
} from "./ventilator-reports.js";
import { asvReportWidths, decodeAsvReport } from "./asv-reports.js";
import { createSource } from "../../core/index.js";
import { HealthImportError, importInteger } from "../../files/binary.js";
import { pullDevice } from "../../api/pull.js";
import { prs1Selector } from "./selector.js";
import { ownedPrs1Connection } from "./connection.js";
import { reportSettings, reportHumidifier } from "./report-settings.js";
import { philipsReportProfiles } from "./report-profiles.js";
import { fixedReportWidths, decodeFixedReport } from "./fixed-reports.js";
import { normalPrs1Pairs, nativePrs1Records } from "./records.js";
import type {
  PhilipsPrs1Selector,
  PhilipsPrs1Header,
  PhilipsPrs1Chunk,
} from "./types.js";
import type {
  PhilipsReportKind,
  PhilipsReportProfile,
  PhilipsReportProfileFor,
  PhilipsReportPins,
  PhilipsReportLimits,
  PhilipsReportDeviceOptions,
  PhilipsReportConnection,
  PhilipsReportReading,
  PhilipsReportBatch,
  PhilipsReportRecord,
} from "./report-types.js";

export { philipsReportProfiles } from "./report-profiles.js";
const limits = (options: PhilipsReportLimits) => ({
  maxRecords: importInteger(options.maxRecords ?? 16384, 1, 65535),
  maxSettings: importInteger(options.maxSettings ?? 4096, 1, 32767),
});
function optionsFor<
  Input,
  K extends PhilipsReportKind,
  P extends PhilipsReportProfileFor<K>,
  S extends PhilipsPrs1Selector,
>(kind: K, profile: P, input: PhilipsReportDeviceOptions<Input, S>) {
  if (
    (kind !== "summary" && kind !== "compliance") ||
    !Object.hasOwn(philipsReportProfiles, profile)
  )
    throw new HealthImportError("input");
  const spec = philipsReportProfiles[profile];
  if (!(spec.kinds as readonly PhilipsReportKind[]).includes(kind))
    throw new HealthImportError("unsupported");
  limits(input);
  const expected = prs1Selector(input.expected),
    required = {
      fileVersion: spec.fileVersion,
      headerType: 0,
      family: spec.family,
      familyVersion: spec.familyVersion,
      extension: kind === "summary" ? 1 : 0,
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
    expected: { ...expected, ...required } as PhilipsReportPins<K, P, S>,
  };
  if (options.source.transport !== "file" || typeof options.open !== "function")
    throw new HealthImportError("input");
  return options;
}
// Native minimum body widths are safety facts. Unknown fields/suffixes stay opaque;settings have their own strict nested TLV bounds.
const summaryWidths = new Map<number, number>([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 4],
  [4, 2],
  [5, 4],
  [6, 1],
  [7, 4],
  [8, 27],
  [9, 2],
  [10, 4],
  [11, 11],
  [12, 1],
  [13, 2],
  [14, 6],
]);
const complianceWidths = new Map<number, number>([
  [0, 1],
  [1, 0],
  [2, 9],
  [3, 4],
  [4, 2],
  [5, 2],
  [6, 4],
  [7, 8],
]);
function header(
  kind: PhilipsReportKind,
  profile: PhilipsReportProfile,
  h: PhilipsPrs1Header,
) {
  const spec = philipsReportProfiles[profile];
  if (
    h.fileVersion !== spec.fileVersion ||
    h.headerType !== 0 ||
    h.family !== spec.family ||
    h.familyVersion !== spec.familyVersion ||
    h.extension !== (kind === "summary" ? 1 : 0)
  )
    throw new HealthImportError("unsupported");
  if (
    profile === "f5v0" ||
    profile === "f5v1" ||
    profile === "f5v2" ||
    profile === "f5v3"
  )
    return asvReportWidths(profile, h);
  if (profile === "f3v0" || profile === "f3v3" || profile === "f3v6")
    return ventilatorReportWidths(profile, h);
  if (profile !== "f0v6") return fixedReportWidths(kind, profile);
  if (h.blockBytes - h.headerBytes - 4 < (kind === "summary" ? 51 : 82))
    throw new HealthImportError("format");
  return normalPrs1Pairs(h);
}
export function decodePhilipsReport<
  K extends PhilipsReportKind,
  P extends PhilipsReportProfile,
>(
  kind: K,
  profile: P,
  chunk: PhilipsPrs1Chunk,
  options: ReturnType<typeof limits>,
): PhilipsReportBatch<K, P> {
  if (
    profile === "f5v0" ||
    profile === "f5v1" ||
    profile === "f5v2" ||
    profile === "f5v3"
  )
    return decodeAsvReport(
      kind,
      profile,
      chunk,
      options,
    ) as unknown as PhilipsReportBatch<K, P>;
  if (profile === "f3v0" || profile === "f3v3" || profile === "f3v6")
    return decodeVentilatorReport(
      kind,
      profile,
      chunk,
      options,
    ) as unknown as PhilipsReportBatch<K, P>;
  if (profile !== "f0v6")
    return decodeFixedReport(
      kind,
      profile,
      chunk,
      options,
    ) as unknown as PhilipsReportBatch<K, P>;
  const pairs = header(kind, profile, chunk.header),
    widths = kind === "summary" ? summaryWidths : complianceWidths;
  const records: PhilipsReportRecord<"f0v6">[] = [],
    unknownRecordIndices: number[] = [],
    budget = { remaining: options.maxSettings };
  let sum = 0,
    resolved = true;
  for (const native of nativePrs1Records(
    chunk,
    pairs,
    widths,
    options.maxRecords,
  )) {
    const { code, data } = native;
    const base = { ...native, headerPairIndex: native.headerPairIndex! };
    let record: PhilipsReportRecord<"f0v6">;
    if (code === 1)
      record = {
        ...base,
        extension: data.subarray(data.length),
        kind: "settings",
        settings: reportSettings(data, budget),
      };
    else if (code === 0)
      record = {
        ...base,
        extension: data.subarray(1),
        kind: kind === "summary" ? "equipment-on" : "equipment-on-candidate",
        digital: data[0],
      };
    else {
      const humidifierChange = code === (kind === "summary" ? 10 : 6);
      const timed =
        code === 2 ||
        code === 3 ||
        code === 4 ||
        humidifierChange ||
        (kind === "summary" && (code === 9 || code === 11));
      if (timed) {
        const deltaSeconds = data[0] + data[1] * 256;
        sum += deltaSeconds;
        const humidifier =
          code === 3 || humidifierChange
            ? reportHumidifier(data.subarray(2, 4))
            : null;
        const recordKind =
          code === 2
            ? "equipment-off"
            : code === 3
              ? "mask-on"
              : code === 4
                ? "mask-off"
                : humidifierChange
                  ? "humidifier-change"
                  : code === 9
                    ? "elapsed"
                    : "cpap-check-interval";
        record = {
          ...base,
          kind: recordKind,
          extension: data.subarray(humidifier ? 4 : 2),
          deltaSeconds,
          knownDeltaSumSeconds: sum,
          relativeSeconds: resolved ? sum : null,
          humidifier,
        };
      } else {
        const knownCode = widths.has(code),
          timeEffect =
            knownCode && !(kind === "compliance" && code === 5)
              ? "none-in-reference"
              : "unknown";
        if (timeEffect === "unknown") {
          resolved = false;
          unknownRecordIndices.push(records.length);
        }
        record = {
          ...base,
          kind: "opaque",
          extension: data,
          knownCode,
          timeEffect,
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
/** Native selected fixed/V3 F0 summary/compliance and F5 ASV/F3 ventilator summary cursor. Header-only setup;each demanded CRC-checked chunk yields ordered records/settings.
 * Unknown size-declared records remain opaque and fence relative timing. No inferred counters,clinical events,night merge or configuration writes.
 */
export function connectPhilipsReports<
  Input,
  const K extends PhilipsReportKind,
  const P extends PhilipsReportProfileFor<K>,
  const S extends PhilipsPrs1Selector = {},
>(
  kind: K,
  profile: P,
  input: Input,
  inputOptions: PhilipsReportDeviceOptions<Input, S>,
  signal: AbortSignal,
): PhilipsReportConnection<K, P, S> {
  const options = optionsFor(kind, profile, inputOptions),
    o = limits(options);
  return ownedPrs1Connection(
    input,
    options,
    signal,
    (r): PhilipsReportReading<K, P, S> => ({
      ...r,
      report: r.chunk ? decodePhilipsReport(kind, profile, r.chunk, o) : null,
    }),
    (m) => {
      if (m.firstHeader) header(kind, profile, m.firstHeader);
    },
  );
}
/** Finite getProfile/stream('profile') with native .api.connection().metadata/read/close. Reported settings never become measured pressure/sleep/events.
 * Every pull advances one shared cursor;raw carries the complete checked original chunk/source with all unknown/duplicate record bytes.
 */
export function philipsReportsDevice<
  Input = undefined,
  const K extends PhilipsReportKind = PhilipsReportKind,
  const P extends PhilipsReportProfileFor<K> = PhilipsReportProfileFor<K>,
  const S extends PhilipsPrs1Selector = {},
>(kind: K, profile: P, inputOptions: PhilipsReportDeviceOptions<Input, S>) {
  const options = optionsFor(kind, profile, inputOptions);
  const routes = {
    profile: {
      read: (c: PhilipsReportConnection<K, P, S>) => c.read(),
      select: (r: PhilipsReportReading<K, P, S>) => r.report,
    },
  };
  return pullDevice<
    Input,
    PhilipsReportConnection<K, P, S>,
    PhilipsReportReading<K, P, S>,
    typeof routes
  >({
    id: `philips-prs1:${profile}:${kind}`,
    transport: "file",
    routes,
    connect: (input, signal) =>
      connectPhilipsReports(kind, profile, input, options, signal),
    isDone: (r) => r.done,
  });
}
