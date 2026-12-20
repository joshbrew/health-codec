import {
  claimLslProfile,
  snapshotLslBatch,
} from "../../bridges/lsl-profile.js";
import { createSource } from "../../core/index.js";
import {
  pullDevice,
  type PullRoute,
  type PullDeviceDefinition,
} from "../../api/pull.js";
import type { BridgeBatch, LslDescriptor } from "../../bridges/types.js";
import type { HealthEvent } from "../../api/types.js";
import {
  DsiError,
  type DsiConfig,
  type DsiDeviceOptions,
  type DsiLslConnection,
  type DsiReading,
  type DsiMetadata,
  type DsiEeg,
} from "./types.js";
import { dsiInteger, validateDsiConfig, readDsiMetadata } from "./metadata.js";

interface State {
  source: ReturnType<typeof createSource>;
  metadata: DsiMetadata;
  sequence?: number;
}
type EegRoute<C> = PullRoute<C, DsiReading> & {
  select: (reading: DsiReading) => DsiEeg;
};
type EventRoute<C> = PullRoute<C, DsiReading> & {
  select: (reading: DsiReading) => readonly HealthEvent[] | undefined;
};
export type DsiRoutes<Config extends DsiConfig, C> = {
  readonly eeg: EegRoute<C>;
} & (Config extends { readonly triggers: readonly unknown[] }
  ? { readonly events: EventRoute<C> }
  : {});

/** The source clocks are publisher push times: dsi2lsl does not forward its callback's device-offset time.
 * Exactly one canonical event per nonzero selected trigger sample; repeated held levels are not hidden. */
export function dsiTriggerEvents(
  reading: DsiReading,
  input: DsiConfig,
  options: { readonly maxEvents?: number } = {},
): readonly HealthEvent[] {
  const config = validateDsiConfig(input),
    maxEvents = dsiInteger(options.maxEvents ?? 4096, 1, 65536),
    b = reading.batch,
    events: HealthEvent[] = [];
  if (
    !b ||
    !Array.isArray(b.channels) ||
    !b.channels.length ||
    b.channels.length > 256 ||
    !(b.timestamps instanceof Float64Array) ||
    !(b.timestamps.buffer instanceof ArrayBuffer) ||
    b.timestamps.length > 65536
  )
    throw new DsiError("format");
  if (b.streamId !== config.uid) throw new DsiError("ownership");
  for (const selected of config.triggers ?? []) {
    const ch = b.channels.find((c) => c.key === selected.key);
    if (
      !ch ||
      ch.label !== selected.label ||
      ch.unit !== "microvolts" ||
      !(ch.values instanceof Float32Array) ||
      !(ch.values.buffer instanceof ArrayBuffer) ||
      ch.values.length !== b.timestamps.length
    )
      throw new DsiError("format");
    for (let i = 0; i < ch.values.length; i++) {
      const value = ch.values[i];
      if (
        !Number.isInteger(value) ||
        value < 0 ||
        value > 2 ** selected.bits - 1
      )
        throw new DsiError("format");
      if (!Number.isFinite(b.timestamps[i])) throw new DsiError("format");
      if (value !== 0) {
        if (events.length >= maxEvents) throw new DsiError("capacity");
        events.push({
          clock: {
            kind: "device",
            value: b.timestamps[i],
            unit: "s",
            clockId: b.clockId,
          },
          code: { system: "wearable-sensing-dsi-trigger", value },
          channel: ch.key,
        });
      }
    }
  }
  return events;
}
/** One explicitly selected vendor-linked dsi2lsl inlet, with raw clocks/rows retained.
 * No native SDK/device discovery, montage rewriting, source-level stop, reconnection or optical conversion.
 * The host connection's exact native methods remain on .api.connection(). */
export function dsiLslDevice<
  const Config extends DsiConfig,
  Input,
  C extends DsiLslConnection,
>(
  input: Config,
  options: DsiDeviceOptions<Input, C>,
): PullDeviceDefinition<Input, C, DsiReading, DsiRoutes<Config, C>> {
  const config = validateDsiConfig(input),
    connect = options.connect,
    maxSamples = dsiInteger(options.maxSamples ?? 4096, 1, 65536),
    maxValues = dsiInteger(options.maxValues ?? 262144, 1, 1048576),
    maxEvents = dsiInteger(options.maxEvents ?? 4096, 1, 65536),
    maxBytes = dsiInteger(options.maxRetainedBytes ?? 8388608, 1024, 67108864),
    states = new WeakMap<C, State>();
  if (typeof connect !== "function") throw new DsiError("input");
  const read = async (connection: C): Promise<DsiReading | null> => {
    const b = await connection.read();
    if (b === null) return null;
    const state = states.get(connection);
    if (!state) throw new DsiError("metadata");
    const batch = snapshotLslBatch(
      b,
      {
        source: state.source,
        descriptor: state.metadata.descriptor,
        sequence: state.sequence,
        maxSamples,
        maxValues,
        maxRetainedBytes: maxBytes,
      },
      (code) => new DsiError(code),
    );
    // Check trigger interpretation on every common pull, even if the EEG route was selected.
    for (const selected of config.triggers ?? []) {
      const ch = batch.channels.find((c) => c.key === selected.key)!;
      for (const value of ch.values as Float32Array)
        if (
          !Number.isInteger(value) ||
          value < 0 ||
          value > 2 ** selected.bits - 1
        )
          throw new DsiError("format");
    }
    state.sequence = b.sequence;
    return { batch, dsi: state.metadata };
  };
  const select = (r: DsiReading): DsiEeg => ({
    source: r.batch.source,
    streamId: r.batch.streamId,
    sequence: r.batch.sequence,
    sampleRateHz: r.batch.sampleRateHz,
    clockId: r.batch.clockId,
    timestamps: r.batch.timestamps,
    channels: config.eeg.map((c) =>
      r.batch.channels.find((n) => n.key === c.key)!,
    ) as DsiEeg["channels"],
    dsi: r.dsi,
  });
  const routes = {
    eeg: { read, select },
    ...(config.triggers
      ? {
          events: {
            read,
            select: (r: DsiReading) => {
              const events = dsiTriggerEvents(r, config, { maxEvents });
              return events.length ? events : undefined;
            },
          },
        }
      : {}),
  } as unknown as DsiRoutes<Config, C>;
  return pullDevice({
    id: "wearable-sensing:dsi2lsl-2020",
    transport: "lsl",
    connect: async (input: Input, signal: AbortSignal) => {
      const connection = await connect(input, signal);
      claimLslProfile(connection, (code) => new DsiError(code));
      return connection;
    },
    emptyPollMs: options.emptyPollMs,
    maxEmptyPollMs: options.maxEmptyPollMs,
    validate: async (connection: C) => {
      const ready = await connection.ready;
      if (
        !ready ||
        !Array.isArray(ready.descriptors) ||
        ready.descriptors.length !== 1
      )
        throw new DsiError("metadata");
      const source = createSource(connection.source),
        metadata = await readDsiMetadata(
          ready.descriptors[0] as LslDescriptor,
          config,
        );
      states.set(connection, { source, metadata });
    },
    routes,
  });
}
