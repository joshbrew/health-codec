import { createSource } from "../../core/index.js";
import { pullDevice } from "../../api/pull.js";
import { HealthImportError } from "../../files/binary.js";
import {
  connectEdf,
  type EdfConnection,
  type EdfDeviceOptions,
  type EdfReading,
  type EdfContainer,
} from "../../files/edf-device.js";
import type { EdfHeader, EdfSignal, EdfRecord } from "../../files/edf.js";
import {
  resmedStrProfiles,
  type ResmedStrGroup,
  type ResmedStrRole,
} from "./str-profile.js";

/** One native EDF channel. Arrays alias the native record; no resampling, clipping, unit conversion or sentinel replacement.
 * `physical` uses the complete EDF affine calibration, including its offset; omitted when physical:false.
 */
export interface ResmedStrChannel<L extends string = string> {
  readonly signal: EdfSignal & { readonly label: L };
  /** Zero-based occurrence of this exact label in the full header, not a treatment-mode selection. */
  readonly labelOccurrence: number;
  /** Signed16 counts: this connection pins EDF and rejects BDF before any records are read. */
  readonly digital: Int16Array;
  readonly physical?: Float64Array;
  readonly raw: Uint8Array;
}
/** Missing roles are absent. Every matching occurrence is retained in header order, even when aliases coexist. */
export type ResmedStrFields<G extends ResmedStrGroup> = Readonly<
  Partial<{
    [R in ResmedStrRole<G>]: readonly ResmedStrChannel<
      Extract<(typeof resmedStrProfiles)[G][R], readonly string[]>[number]
    >[];
  }>
>;
export type ResmedStrSchemaFields<G extends ResmedStrGroup> = Readonly<
  Partial<{
    [R in ResmedStrRole<G>]: readonly number[];
  }>
>;
export interface ResmedStrSchema {
  readonly groups: { readonly [G in ResmedStrGroup]: ResmedStrSchemaFields<G> };
  readonly unrecognized: readonly number[];
  /** Includes unknown/annotation duplicates; no occurrence is automatically preferred. */
  readonly duplicateLabels: readonly {
    readonly label: string;
    readonly signalIndices: readonly number[];
  }[];
}
export interface ResmedStrRecord {
  readonly representation: "vendor-record-summary-not-waveform";
  readonly recordIndex: number;
  /** Printed EDF calendar and recording-relative onset only. No inferred century, zone, day date or repaired noon boundary. */
  readonly clock: {
    readonly startDate: string;
    readonly startTime: string;
    readonly recordDurationSeconds: number;
    readonly onsetSeconds: number;
    readonly onsetSource: EdfRecord["onsetSource"];
    readonly basis: "edf-local-calendar-and-recording-relative-seconds";
  };
  readonly mask: {
    /** The reference loader interprets raw on/off counts as minutes from device-local noon. We retain counts and sentinels; no intervals/epoch dates are synthesized. */
    readonly onOffReference: "raw-counts-referenced-to-unresolved-device-local-noon";
    readonly fields: ResmedStrFields<"mask">;
    /** Only checks unique on/off channel counts, not clinical validity, chronology or mask-event counts. */
    readonly alignment:
      "missing" | "ambiguous" | "different-sample-count" | "aligned";
  };
  readonly summary: {
    readonly respiration: ResmedStrFields<"respiration">;
    readonly pressure: ResmedStrFields<"pressure">;
  };
  /** Mode-specific roles coexist. Numeric flags, mode/comfort codes, sentinel values and duplicate PS occurrences stay uninterpreted. */
  readonly settings: ResmedStrFields<"settings">;
  /** Includes unknown signals and annotation channel bytes; all channels also remain in reading.raw. */
  readonly unmapped: readonly ResmedStrChannel[];
}
export interface ResmedStrReading {
  readonly source: EdfReading["source"];
  readonly data: ResmedStrRecord | null;
  readonly raw: EdfReading;
  readonly done: boolean;
}
export interface ResmedStrConnection {
  readonly closed: boolean;
  readonly ready: Promise<void>;
  metadata(): EdfHeader;
  container(): EdfContainer;
  /** Header-only label/index evidence, not a device/session authentication result. Returned metadata is independently mutable. */
  schema(): ResmedStrSchema;
  read(): Promise<ResmedStrReading>;
  close(): ReturnType<EdfConnection["close"]>;
}
export type ResmedStrOptions<Input = undefined> = Omit<
  EdfDeviceOptions<Input>,
  "events" | "format" | "id"
>;
export interface ResmedStrSummary<G extends "respiration" | "pressure"> {
  readonly representation: "vendor-record-summary-not-waveform";
  readonly recordIndex: number | null;
  readonly clock: ResmedStrRecord["clock"] | null;
  readonly fields: ResmedStrRecord["summary"][G];
  readonly done: boolean;
}
type MutableGroups = Record<ResmedStrGroup, Record<string, number[]>>;
function compile(header: EdfHeader) {
  const groups: MutableGroups = {
    mask: {},
    respiration: {},
    pressure: {},
    settings: {},
  };
  const labels = new Map<string, number[]>(),
    roles = new Map<string, { group: ResmedStrGroup; role: string }>();
  for (const group of Object.keys(resmedStrProfiles) as ResmedStrGroup[])
    for (const [role, aliases] of Object.entries(resmedStrProfiles[group]))
      for (const label of aliases) roles.set(label, { group, role });
  const unrecognized: number[] = [],
    occurrences: number[] = [];
  for (const signal of header.signals) {
    const indices = labels.get(signal.label) ?? [];
    occurrences.push(indices.length);
    indices.push(signal.index);
    labels.set(signal.label, indices);
    const selected = signal.annotation ? undefined : roles.get(signal.label);
    if (selected)
      (groups[selected.group][selected.role] ??= []).push(signal.index);
    else unrecognized.push(signal.index);
  }
  return {
    schema: {
      groups,
      unrecognized,
      duplicateLabels: [...labels]
        .filter(([, indices]) => indices.length > 1)
        .map(([label, signalIndices]) => ({ label, signalIndices })),
    } satisfies ResmedStrSchema,
    occurrences,
  };
}
/** Selected STR layout on the one canonical EDF parser/owner. No payload is prefetched; one record is projected per demanded pull.
 * Host must select a known STR file. Exact labels organize evidence; absent/unknown labels do not trigger firmware guesses.
 * All metrics share one cursor. Use getProfile() for settings and all summaries from the same record.
 */
export function connectResmedStr<Input>(
  input: Input,
  inputOptions: ResmedStrOptions<Input>,
  signal: AbortSignal,
): ResmedStrConnection {
  if (
    typeof inputOptions.open !== "function" ||
    (inputOptions.physical !== undefined &&
      typeof inputOptions.physical !== "boolean")
  )
    throw new HealthImportError("input");
  const source = createSource(inputOptions.source);
  if (source.transport !== "file") throw new HealthImportError("input");
  const native = connectEdf(
    input,
    {
      ...inputOptions,
      parser: { ...inputOptions.parser },
      source,
      format: "edf",
    },
    signal,
  );
  let compiled: ReturnType<typeof compile> | undefined;
  // Compilation cannot reject a valid EDF header: no setup-only owner or second parser is introduced.
  const schema = () => {
    if (native.closed) native.metadata();
    return (compiled ??= compile(native.metadata()));
  };
  return Object.freeze({
    ready: native.ready,
    get closed() {
      return native.closed;
    },
    metadata: () => native.metadata(),
    container: () => native.container(),
    schema: () => structuredClone(schema().schema),
    async read(): Promise<ResmedStrReading> {
      const mapping = schema(),
        raw = await native.read(),
        record = raw.record;
      if (!record)
        return { source: raw.source, data: null, raw, done: raw.done };
      const channels = record.signals.map((block): ResmedStrChannel => ({
        signal: raw.header.signals[block.signalIndex],
        labelOccurrence: mapping.occurrences[block.signalIndex],
        // The canonical parser has already enforced format:'edf' for this connection.
        digital: block.digital as Int16Array,
        ...(block.physical ? { physical: block.physical } : {}),
        raw: block.raw,
      }));
      const fields = <G extends ResmedStrGroup>(group: G): ResmedStrFields<G> =>
        Object.fromEntries(
          Object.entries(mapping.schema.groups[group]).map(
            ([role, indices]) => [
              role,
              indices.map((index) => channels[index]),
            ],
          ),
        ) as unknown as ResmedStrFields<G>;
      const mask = fields("mask"),
        on = mask.on,
        off = mask.off;
      const alignment =
        !on || !off
          ? "missing"
          : on.length !== 1 || off.length !== 1
            ? "ambiguous"
            : on[0].digital.length !== off[0].digital.length
              ? "different-sample-count"
              : "aligned";
      return {
        source: raw.source,
        raw,
        done: raw.done,
        data: {
          representation: "vendor-record-summary-not-waveform",
          recordIndex: record.index,
          clock: {
            startDate: raw.header.startDate,
            startTime: raw.header.startTime,
            recordDurationSeconds: raw.header.recordDurationSeconds,
            onsetSeconds: record.onsetSeconds,
            onsetSource: record.onsetSource,
            basis: "edf-local-calendar-and-recording-relative-seconds",
          },
          mask: {
            onOffReference:
              "raw-counts-referenced-to-unresolved-device-local-noon",
            fields: mask,
            alignment,
          },
          summary: {
            respiration: fields("respiration"),
            pressure: fields("pressure"),
          },
          settings: fields("settings"),
          unmapped: mapping.schema.unrecognized.map((index) => channels[index]),
        },
      };
    },
    close: () => native.close(),
  });
}
/** Familiar finite getProfile/getRespiration/getPressure over a host-pinned STR file. Each getter advances the same cursor.
 * getProfile returns the whole record; getPressure contains reported summary statistics, never live pressure or setting writes.
 * Full source/header/counts/annotations remain under raw and .api.connection(); no sleep/diagnosis/treatment getters are invented.
 */
export function resmedStrDevice<Input = undefined>(
  options: ResmedStrOptions<Input>,
) {
  const pinned = {
    ...options,
    source: createSource(options.source),
    parser: { ...options.parser },
    gzip: options.gzip === undefined ? undefined : { ...options.gzip },
  };
  const read = (c: ResmedStrConnection) => c.read();
  const summary = <G extends "respiration" | "pressure">(
    r: ResmedStrReading,
    group: G,
  ): ResmedStrSummary<G> => ({
    representation: "vendor-record-summary-not-waveform",
    recordIndex: r.data?.recordIndex ?? null,
    clock: r.data?.clock ?? null,
    fields: r.data?.summary[group] ?? {},
    done: r.done,
  });
  const routes = {
    profile: {
      read,
      select: (r: ResmedStrReading): ResmedStrRecord | null => r.data,
    },
    respiration: {
      read,
      select: (r: ResmedStrReading): ResmedStrSummary<"respiration"> =>
        summary(r, "respiration"),
    },
    pressure: {
      read,
      select: (r: ResmedStrReading): ResmedStrSummary<"pressure"> =>
        summary(r, "pressure"),
    },
  };
  return pullDevice<
    Input,
    ResmedStrConnection,
    ResmedStrReading,
    typeof routes
  >({
    id: "resmed:str:selected-edf",
    transport: "file",
    connect: (input, signal) => connectResmedStr(input, pinned, signal),
    isDone: (r) => r.done,
    routes,
  });
}
