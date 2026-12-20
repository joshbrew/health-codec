import { createSource } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import {
  claimLslProfile,
  readLslProfile,
  snapshotLslBatch,
} from "../../../bridges/lsl-profile.js";
import type {
  LslDescriptor,
  LslStringBatch,
  LslInt32Batch,
} from "../../../bridges/types.js";
import {
  smartingFields as fields,
  smartingText as text,
  smartingInteger,
} from "./config.js";
import {
  SmartingLslError as E,
  type SmartingLslChannel,
  type SmartingLslConnection,
  type SmartingLslOptions,
} from "./types.js";
export type SmartingLslMarkerFormat = "string" | "int32";
/** Actual observed single-row irregular marker outlet;string follows the vendor's functional LSL example,int32 is explicit interoperability only. Names are never guessed. */
export interface SmartingLslMarkerConfig {
  readonly uid: string;
  readonly sourceId: string;
  readonly name: string;
  readonly type: "Markers";
  readonly sampleRateHz: 0;
  readonly format: SmartingLslMarkerFormat;
  readonly channels: readonly [SmartingLslChannel];
}
export type SmartingLslMarkerBatch<
  F extends SmartingLslMarkerFormat = SmartingLslMarkerFormat,
> = F extends "int32" ? LslInt32Batch : LslStringBatch;
export interface SmartingLslMarkerMetadata {
  readonly profile: "host-pinned-smarting-lsl-markers";
  readonly descriptor: Readonly<LslDescriptor>;
  readonly clock: "original-lsl-seconds-not-utc";
  readonly interpretation: "opaque-native-codes-no-trimming-parsing-or-edge-filter";
  readonly origin: "selected-publisher-not-assumed-headset-events";
}
export interface SmartingLslMarkerReading<
  F extends SmartingLslMarkerFormat = SmartingLslMarkerFormat,
> {
  readonly batch: SmartingLslMarkerBatch<F>;
  readonly smarting: SmartingLslMarkerMetadata;
}
/** Canonical HealthEvent with a precise native code type. Empty strings,zero and held codes remain events. */
export interface SmartingLslMarkerEvent<
  F extends SmartingLslMarkerFormat = SmartingLslMarkerFormat,
> extends HealthEvent {
  readonly clock: {
    readonly kind: "device";
    readonly value: number;
    readonly unit: "s";
    readonly clockId: string;
  };
  readonly code: {
    readonly system: "smarting-lsl-marker";
    readonly value: F extends "int32" ? number : string;
  };
}
export type SmartingLslMarkerOptions<
  Input,
  C extends SmartingLslConnection,
> = SmartingLslOptions<Input, C> & {
  /** Default4096,max65536;overflow fails before publication. Native pull may already have consumed the batch;no retry or event truncation. */ readonly maxEvents?: number;
};
/** Copies exact observed marker pins. No default stream name/source or guessed enum. */
export function validateSmartingLslMarkerConfig<
  const S extends SmartingLslMarkerConfig,
>(input: S): Readonly<S> {
  const c = fields(input, [
    "uid",
    "sourceId",
    "name",
    "type",
    "sampleRateHz",
    "format",
    "channels",
  ]);
  if (
    c.type !== "Markers" ||
    c.sampleRateHz !== 0 ||
    !["string", "int32"].includes(c.format as string) ||
    !Array.isArray(c.channels) ||
    c.channels.length !== 1
  )
    throw new E("input");
  const row = fields(c.channels[0], ["key", "label", "unit"]);
  if (row.key !== "channel:0") throw new E("input");
  return Object.freeze({
    uid: text(c.uid),
    sourceId: text(c.sourceId, 4096),
    name: text(c.name, 4096),
    type: "Markers",
    sampleRateHz: 0,
    format: c.format,
    channels: Object.freeze([
      Object.freeze({
        key: "channel:0",
        label: text(row.label),
        unit: text(row.unit),
      }),
    ]),
  }) as unknown as Readonly<S>;
}
export async function readSmartingLslMarkerMetadata(
  d: LslDescriptor,
  input: SmartingLslMarkerConfig,
): Promise<SmartingLslMarkerMetadata> {
  const c = validateSmartingLslMarkerConfig(input),
    p = await readLslProfile(
      d,
      {
        uid: c.uid,
        sourceId: c.sourceId,
        type: "Markers",
        format: c.format,
        irregular: true,
        metadataRows: "optional",
        descFields: [],
        channelFields: [],
        optionalChannelFields: ["label", "name", "unit"],
      },
      (code) => new E(code),
    );
  if (
    p.descriptor.name !== c.name ||
    p.descriptor.channels.length !== 1 ||
    p.descriptor.channels[0].key !== c.channels[0].key ||
    p.descriptor.channels[0].label !== c.channels[0].label ||
    p.descriptor.channels[0].unit !== c.channels[0].unit ||
    p.channels.some(
      (row, i) =>
        row.label === undefined &&
        row.name !== undefined &&
        row.name !== c.channels[i].label,
    )
  )
    throw new E("metadata");
  return Object.freeze({
    profile: "host-pinned-smarting-lsl-markers",
    descriptor: p.descriptor,
    clock: "original-lsl-seconds-not-utc",
    interpretation: "opaque-native-codes-no-trimming-parsing-or-edge-filter",
    origin: "selected-publisher-not-assumed-headset-events",
  });
}
/** Pure bounded projection;does not consume another inlet sample. Never parses string codes as JSON/numbers or filters empty/held/zero markers. */
export function smartingLslEvents<F extends SmartingLslMarkerFormat>(
  reading: SmartingLslMarkerReading<F>,
  maxEvents = 4096,
): readonly SmartingLslMarkerEvent<F>[] {
  smartingInteger(maxEvents, 1, 65536);
  const b = reading?.batch,
    values = b?.channels?.[0]?.values,
    format = reading?.smarting?.descriptor?.metadata?.format;
  if (
    reading?.smarting?.profile !== "host-pinned-smarting-lsl-markers" ||
    !b ||
    b.sampleRateHz !== 0 ||
    b.channels.length !== 1 ||
    !(b.timestamps instanceof Float64Array) ||
    !(b.timestamps.buffer instanceof ArrayBuffer) ||
    !b.clockId ||
    typeof b.clockId !== "string" ||
    b.clockId.length > 1024 ||
    b.timestamps.length < 1 ||
    values?.length !== b.timestamps.length ||
    (format === "string"
      ? !Array.isArray(values)
      : format !== "int32" ||
        !(values instanceof Int32Array) ||
        !(values.buffer instanceof ArrayBuffer))
  )
    throw new E("format");
  if (b.timestamps.length > maxEvents) throw new E("capacity");
  return Array.from(b.timestamps, (t, i) => {
    const value = values![i];
    if (
      !Number.isFinite(t) ||
      (format === "string"
        ? typeof value !== "string"
        : typeof value !== "number")
    )
      throw new E("format");
    return {
      clock: { kind: "device", value: t, unit: "s", clockId: b.clockId },
      code: { system: "smarting-lsl-marker", value },
    } as SmartingLslMarkerEvent<F>;
  });
}
type Route<C, F extends SmartingLslMarkerFormat> = PullRoute<
  C,
  SmartingLslMarkerReading<F>
> & {
  select(r: SmartingLslMarkerReading<F>): readonly SmartingLslMarkerEvent<F>[];
};
/** One independent marker cursor. Numeric EEG/motion outlets remain separate;no joining or implicit clock correction. Concrete inlet tools stay on .api.connection(). */
export function smartingLslMarkerSourceDevice<
  const S extends SmartingLslMarkerConfig,
  Input,
  C extends SmartingLslConnection,
>(input: S, options: SmartingLslMarkerOptions<Input, C>) {
  const config = validateSmartingLslMarkerConfig(input),
    connect = options.connect,
    maxSamples = smartingInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = smartingInteger(options.maxValues ?? 262144, 1, 1048576),
    maxRetainedBytes = smartingInteger(
      options.maxRetainedBytes ?? 8388608,
      1024,
      67108864,
    ),
    maxEvents = smartingInteger(options.maxEvents ?? 4096, 1, 65536);
  if (typeof connect !== "function") throw new E("input");
  const states = new WeakMap<
    C,
    {
      source: ReturnType<typeof createSource>;
      metadata: SmartingLslMarkerMetadata;
      sequence?: number;
    }
  >();
  const read = async (
    c: C,
  ): Promise<SmartingLslMarkerReading<S["format"]> | null> => {
    const input = await c.read();
    if (input === null) return null;
    const s = states.get(c);
    if (!s) throw new E("ownership");
    const expected = {
      source: s.source,
      descriptor: s.metadata.descriptor,
      sequence: s.sequence,
      maxSamples: Math.min(maxSamples, maxEvents),
      maxValues,
      maxRetainedBytes,
    };
    const batch =
      config.format === "int32"
        ? snapshotLslBatch(
            input,
            { ...expected, format: "int32" },
            (code) => new E(code),
          )
        : snapshotLslBatch(
            input,
            { ...expected, format: "string" },
            (code) => new E(code),
          );
    s.sequence = input.sequence;
    return { batch, smarting: s.metadata } as SmartingLslMarkerReading<
      S["format"]
    >;
  };
  return pullDevice<
    Input,
    C,
    SmartingLslMarkerReading<S["format"]>,
    { readonly events: Route<C, S["format"]> }
  >({
    id: "smarting:host-pinned-lsl-markers",
    transport: "lsl",
    routes: {
      events: { read, select: (r) => smartingLslEvents(r, maxEvents) },
    },
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    connect: async (v, signal) => {
      const c = await connect(v, signal);
      claimLslProfile(c, (code) => new E(code));
      return c;
    },
    validate: async (c) => {
      const source = createSource(c.source),
        ready = await c.ready;
      if (
        !ready ||
        !Array.isArray(ready.descriptors) ||
        ready.descriptors.length !== 1
      )
        throw new E("metadata");
      const metadata = await readSmartingLslMarkerMetadata(
        ready.descriptors[0] as LslDescriptor,
        config,
      );
      states.set(c, { source, metadata });
    },
  });
}
