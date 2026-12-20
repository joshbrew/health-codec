import { createOwnedFileSession, type OwnedFileInput } from "./owned-input.js";
import { decodeGzip, type GzipOptions, type GzipMetadata } from "./gzip.js";
export type { GzipOptions, GzipMetadata } from "./gzip.js";
export { decodeGzip } from "./gzip.js";
export type EdfContainerMetadata = { readonly kind: "plain" } | GzipMetadata;
export interface EdfContainer {
  readonly metadata: EdfContainerMetadata;
  /** Original gzip bytes once per connection;null for lazy plain EDF/BDF. Native arrays are shared,copy before modifying. */
  readonly raw: Uint8Array | null;
}
import { createSource, type SourceIdentity } from "../core/index.js";
import {
  pullDevice,
  type PullDeviceDefinition,
  type PullRoute,
} from "../api/pull.js";
import { LocalDeviceError } from "../api/callback.js";
import type { HealthEvent, HealthEventBatch } from "../api/types.js";
import {
  openEdf,
  type EdfHeader,
  type EdfSignal,
  type EdfSignalBlock,
  type EdfRecord,
  type EdfAnnotation,
  type EdfOptions,
} from "./edf.js";
import {
  HealthImportError,
  importInteger,
  type BinaryFileSource,
} from "./binary.js";
export type EdfInput = Uint8Array | Blob | BinaryFileSource;
/** Host owns opening; this connection owns close exactly once, including late setup/cancellation. Paths never come from remote setup. */
export interface EdfOwnedInput extends OwnedFileInput {}
export type EdfMetric =
  | "eeg"
  | "ecg"
  | "eog"
  | "emg"
  | "ppg"
  | "eda"
  | "temperature"
  | "pressure"
  | "bloodPressure"
  | "respiration"
  | "heartRate"
  | "hrv"
  | "oxygenSaturation"
  | "accelerometer"
  | "gyroscope"
  | "magnetometer"
  | "activity"
  | "power"
  | "nirs";
export interface EdfSelection {
  readonly signalIndex: number;
  /** Exact EDF label pin; labels do not define physiology automatically. */ readonly label: string;
}
export type EdfMapping = Partial<Record<EdfMetric, readonly EdfSelection[]>>;
export interface EdfEventRaw {
  readonly recordIndex: number;
  readonly signalIndex: number;
  readonly annotation: EdfAnnotation;
}
export interface EdfReading {
  readonly source: Readonly<SourceIdentity>;
  readonly header: EdfHeader;
  /** Wrapper evidence only;full original gzip bytes remain available from .api.connection().container().raw without repeating them per record. */
  readonly container: EdfContainerMetadata;
  readonly record: EdfRecord | null;
  readonly done: boolean;
  readonly range: { readonly fromRecord: number; readonly toRecord: number };
}
export interface EdfWaveform<M extends EdfMetric = EdfMetric> {
  readonly metric: M;
  readonly source: Readonly<SourceIdentity>;
  readonly recordIndex: number | null;
  readonly onsetSeconds: number | null;
  readonly onsetSource: EdfRecord["onsetSource"] | null;
  readonly clockId: string;
  readonly channels: readonly {
    readonly signal: EdfSignal;
    readonly digital: EdfSignalBlock["digital"];
    readonly physical?: Float64Array;
    readonly raw: Uint8Array;
  }[];
  readonly done: boolean;
}
export interface EdfConnection {
  readonly closed: boolean;
  readonly ready: Promise<void>;
  metadata(): EdfHeader;
  container(): EdfContainer;
  read(): Promise<EdfReading>;
  close(): Promise<{ readonly forced: boolean }>;
}
export interface EdfDeviceOptions<Input, E extends boolean = false> {
  readonly source: SourceIdentity;
  readonly open: (
    input: Input,
    signal: AbortSignal,
  ) => EdfOwnedInput | Promise<EdfOwnedInput>;
  readonly parser?: Omit<EdfOptions, "signal">;
  /** Presence explicitly prepares a bounded gzip input inside the same owned-file deadline/cleanup before canonical EDF parsing. */
  readonly gzip?: GzipOptions;
  readonly physical?: boolean;
  readonly events?: E;
  readonly fromRecord?: number;
  readonly toRecord?: number;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  /** Optional exact container pin. EDF/BDF support here does not establish any vendor/device provenance. */ readonly format?:
    "edf" | "bdf";
  readonly id?: string;
}
type Keys<M extends EdfMapping> = {
  [K in keyof M & EdfMetric]-?: undefined extends M[K] ? never : K;
}[keyof M & EdfMetric];
export type EdfRoutes<M extends EdfMapping, E extends boolean> = {
  readonly [K in Keys<M>]: PullRoute<EdfConnection, EdfReading> & {
    select(r: EdfReading): EdfWaveform<K>;
  };
} & ([E] extends [true]
  ? {
      readonly events: PullRoute<EdfConnection, EdfReading> & {
        select(r: EdfReading): HealthEventBatch<EdfEventRaw>;
      };
    }
  : {});
const clockId = (source: SourceIdentity) =>
  `edf-recording-seconds:${JSON.stringify([source.targetUserId, source.connectionId, source.deviceId])}`;
/** All nonempty annotation texts become canonical events at native recording-relative onset seconds. Duration/timekeeping TALs remain raw. */
export function edfEvents(reading: EdfReading): HealthEventBatch<EdfEventRaw> {
  const raw: EdfEventRaw[] = [],
    events: HealthEvent[] = [];
  for (const block of reading.record?.signals ?? [])
    for (const annotation of block.annotations ?? []) {
      raw.push({
        recordIndex: reading.record!.index,
        signalIndex: block.signalIndex,
        annotation,
      });
      for (const value of annotation.texts)
        if (value !== "")
          events.push({
            clock: {
              kind: "device",
              value: annotation.onsetSeconds,
              unit: "s",
              clockId: clockId(reading.source),
            },
            code: { system: "EDF-TAL-text", value },
            channel: block.signalIndex,
          });
    }
  return { data: { events }, raw, done: reading.done };
}
/** One record at a time; different native sample rates and calibration/prefilter fields stay explicit. */
export function edfWaveform<M extends EdfMetric>(
  reading: EdfReading,
  metric: M,
  selection: readonly EdfSelection[],
): EdfWaveform<M> {
  const wanted = new Set(selection.map((s) => s.signalIndex));
  return {
    metric,
    source: reading.source,
    recordIndex: reading.record?.index ?? null,
    onsetSeconds: reading.record?.onsetSeconds ?? null,
    onsetSource: reading.record?.onsetSource ?? null,
    clockId: clockId(reading.source),
    done: reading.done,
    channels: (reading.record?.signals ?? [])
      .filter((b) => wanted.has(b.signalIndex))
      .map((b) => ({
        signal: reading.header.signals[b.signalIndex],
        digital: b.digital,
        ...(b.physical ? { physical: b.physical } : {}),
        raw: b.raw,
      })),
  };
}
/** Canonical EDF parser on the shared owned-file lifecycle. Await ready before metadata/read. */
export function connectEdf<Input>(
  input: Input,
  inputOptions: EdfDeviceOptions<Input, boolean>,
  signal: AbortSignal,
): EdfConnection {
  if (
    inputOptions.gzip !== undefined &&
    (!inputOptions.gzip ||
      typeof inputOptions.gzip !== "object" ||
      Array.isArray(inputOptions.gzip))
  )
    throw new HealthImportError("input");
  const options = {
    ...inputOptions,
    source: createSource(inputOptions.source),
    parser: { ...inputOptions.parser },
    gzip:
      inputOptions.gzip === undefined ? undefined : { ...inputOptions.gzip },
  };
  const session = createOwnedFileSession(
    input,
    {
      open: options.open,
      timeoutMs: options.timeoutMs,
      closeTimeoutMs: options.closeTimeoutMs,
      initialize: async (owned, lifeSignal) => {
        const prepared =
          options.gzip === undefined
            ? undefined
            : await decodeGzip(
                owned,
                {
                  ...options.gzip,
                  maxDecodedBytes: Math.min(
                    options.gzip.maxDecodedBytes ?? 64 * 1024 ** 2,
                    options.parser.maxFileBytes ?? 256 * 1024 ** 2,
                  ),
                },
                lifeSignal,
              );
        const container: EdfContainer = prepared
          ? Object.freeze({ metadata: prepared.metadata, raw: prepared.raw })
          : Object.freeze({
              metadata: Object.freeze({ kind: "plain" as const }),
              raw: null,
            });
        const parsed = await openEdf(prepared?.bytes ?? owned, {
          ...options.parser,
          signal: lifeSignal,
        });
        if (options.format && parsed.header.format !== options.format)
          throw new HealthImportError("unsupported");
        if (
          parsed.header.signals.some(
            (s) => !Number.isFinite(s.sampleRateHz) || s.sampleRateHz <= 0,
          )
        )
          throw new HealthImportError("format");
        const from = importInteger(
            options.fromRecord ?? 0,
            0,
            parsed.header.records,
          ),
          to = importInteger(
            options.toRecord ?? parsed.header.records,
            from,
            parsed.header.records,
          ),
          iterator = parsed
            .records({
              fromRecord: from,
              toRecord: to,
              physical: options.physical,
              signal: lifeSignal,
            })
            [Symbol.asyncIterator]();
        return {
          parsed,
          iterator,
          from,
          to,
          next: from,
          exhausted: false,
          container,
        };
      },
      finalize: async (state) => state.iterator.return?.(undefined),
    },
    signal,
  );
  return Object.freeze({
    ready: session.ready.then(() => {}),
    get closed() {
      return session.closed;
    },
    metadata: () => structuredClone(session.state().parsed.header),
    container: () => session.state().container,
    read: () =>
      session.run(async (state) => {
        if (!state || state.exhausted) throw new LocalDeviceError("closed");
        const value = await state.iterator.next(),
          record = value.done ? null : value.value;
        if (record) state.next++;
        const done = value.done || state.next === state.to;
        if (done) state.exhausted = true;
        return {
          source: options.source,
          header: structuredClone(state.parsed.header),
          container: state.container.metadata,
          record,
          done,
          range: { fromRecord: state.from, toRecord: state.to },
        };
      }),
    close: session.close,
  });
}
/** Familiar finite getters over one shared record cursor. Setup opens only the header; each stream finishes after its checked final record. */
export function edfDevice<
  Input,
  const M extends EdfMapping,
  const E extends boolean = false,
>(
  mapping: M,
  options: EdfDeviceOptions<Input, E>,
): PullDeviceDefinition<Input, EdfConnection, EdfReading, EdfRoutes<M, E>> {
  const metrics: readonly EdfMetric[] = [
    "eeg",
    "ecg",
    "eog",
    "emg",
    "ppg",
    "eda",
    "temperature",
    "pressure",
    "bloodPressure",
    "respiration",
    "heartRate",
    "hrv",
    "oxygenSaturation",
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "activity",
    "power",
    "nirs",
  ];
  if (
    !mapping ||
    typeof mapping !== "object" ||
    Array.isArray(mapping) ||
    typeof options.open !== "function" ||
    (options.events !== undefined && typeof options.events !== "boolean") ||
    (options.physical !== undefined && typeof options.physical !== "boolean") ||
    (options.format !== undefined && !["edf", "bdf"].includes(options.format))
  )
    throw new HealthImportError("input");
  const entries = Object.entries(mapping).map(([metric, selection]) => {
    if (
      !metrics.includes(metric as EdfMetric) ||
      !Array.isArray(selection) ||
      !selection.length ||
      selection.length > 4096
    )
      throw new HealthImportError("input");
    const seen = new Set<number>();
    return [
      metric,
      selection.map((s) => {
        importInteger(s?.signalIndex, 0, 4095);
        if (
          seen.has(s.signalIndex) ||
          typeof s.label !== "string" ||
          !s.label.length ||
          s.label.length > 16
        )
          throw new HealthImportError("input");
        seen.add(s.signalIndex);
        return Object.freeze({ signalIndex: s.signalIndex, label: s.label });
      }),
    ] as const;
  });
  if (!entries.length && !options.events) throw new HealthImportError("input");
  const pinned = {
    ...options,
    source: createSource(options.source),
    parser: { ...options.parser },
    gzip: options.gzip === undefined ? undefined : { ...options.gzip },
  };
  if (pinned.source.transport !== "file") throw new HealthImportError("input");
  const routes: Record<string, unknown> = Object.fromEntries(
    entries.map(([metric, selection]) => [
      metric,
      {
        read: (c: EdfConnection) => c.read(),
        select: (r: EdfReading) =>
          edfWaveform(r, metric as EdfMetric, selection),
      },
    ]),
  );
  if (options.events)
    routes.events = { read: (c: EdfConnection) => c.read(), select: edfEvents };
  return pullDevice({
    id: options.id ?? "edf-recording",
    transport: "file",
    connect: (input, signal) => connectEdf(input, pinned, signal),
    isDone: (r) => r.done,
    routes: routes as EdfRoutes<M, E>,
    validate(c) {
      const header = c.metadata();
      for (const [, selection] of entries)
        for (const pin of selection) {
          const s = header.signals[pin.signalIndex];
          if (!s || s.annotation || s.label !== pin.label)
            throw new HealthImportError("format");
        }
    },
  });
}
