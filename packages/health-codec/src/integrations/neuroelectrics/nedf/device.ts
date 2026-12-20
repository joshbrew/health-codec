import { createSource } from "../../../core/index.js";
import { createOwnedFileSession } from "../../../files/owned-input.js";
import {
  HealthImportError as E,
  importInteger,
} from "../../../files/binary.js";
import { LocalDeviceError } from "../../../api/callback.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEvent } from "../../../api/types.js";
import { openNeuroelectricsNedf } from "./reader.js";
import type {
  NeuroelectricsNedfDeviceOptions,
  NeuroelectricsNedfConnection,
  NeuroelectricsNedfReading,
  NeuroelectricsNedfEeg,
  NeuroelectricsNedfMotion,
  NeuroelectricsNedfCalibration,
} from "./types.js";
const claimed = new WeakSet<object>();
function calibration(
  input?: NeuroelectricsNedfCalibration,
): Readonly<NeuroelectricsNedfCalibration> | undefined {
  if (input === undefined) return undefined;
  if (
    !input ||
    typeof input.unit !== "string" ||
    !input.unit.trim() ||
    input.unit.length > 256 ||
    !Number.isFinite(input.scale) ||
    !Number.isFinite(input.offset)
  )
    throw new E("input");
  return Object.freeze({
    unit: input.unit,
    scale: input.scale,
    offset: input.offset,
  });
}
/** Preserves ADC counts. Physical values,when explicitly requested,are additional Float64 arrays with their caller-supplied calibration. */
export function neuroelectricsNedfEeg(
  r: NeuroelectricsNedfReading,
  input?: NeuroelectricsNedfCalibration,
  maxBytes = 8388608,
): NeuroelectricsNedfEeg {
  const c = calibration(input),
    block = r.block;
  importInteger(maxBytes, 10240, 67108864);
  let physical;
  if (c && block) {
    const buffers = new Set<ArrayBuffer>([
      block.bytes.buffer as ArrayBuffer,
      block.markers.buffer as ArrayBuffer,
    ]);
    for (const row of [
      ...block.eeg,
      ...(block.stimulation?.channels ?? []),
      ...(block.accelerometer?.channels ?? []),
    ])
      buffers.add(row.values.buffer as ArrayBuffer);
    let bytes = block.eeg.length * block.sampleCount * 8;
    for (const b of buffers) {
      bytes += b.byteLength;
      if (bytes > maxBytes) throw new E("capacity");
    }
    physical = Object.freeze({
      unit: c.unit,
      calibration: c,
      channels: Object.freeze(
        block.eeg.map((row) =>
          Object.freeze({
            channelIndex: row.channelIndex,
            label: row.label,
            values: Float64Array.from(row.values, (n) => {
              const v = n * c.scale + c.offset;
              if (!Number.isFinite(v)) throw new E("format");
              return v;
            }),
          }),
        ),
      ),
    });
  }
  return {
    source: r.source,
    unit: "adc-count",
    firstSample: block?.firstSample ?? 0,
    sampleCount: block?.sampleCount ?? 0,
    sampleRateHz: 500,
    clockId: r.clockId,
    channels: block?.eeg ?? [],
    ...(physical ? { physical } : {}),
    done: r.done,
  };
}
/** Every nonzero unsigned source marker word becomes an event,including held values. Source sample index is used;header start time is never expanded into alleged stored timestamps. */
export function neuroelectricsNedfEvents(
  r: NeuroelectricsNedfReading,
  maxEvents = 4096,
): readonly HealthEvent[] {
  importInteger(maxEvents, 1, 65535);
  const events: HealthEvent[] = [];
  if (!r.block) return events;
  for (let i = 0; i < r.block.markers.length; i++) {
    const value = r.block.markers[i];
    if (value !== 0) {
      if (events.length === maxEvents) throw new E("capacity");
      events.push({
        clock: {
          kind: "sample",
          index: r.block.firstSample + i,
          sampleRateHz: 500,
          clockId: r.clockId,
        },
        code: { system: "neuroelectrics-nic-marker", value },
      });
    }
  }
  return events;
}
export function neuroelectricsNedfMotion(
  r: NeuroelectricsNedfReading,
): NeuroelectricsNedfMotion {
  const motion = r.block?.accelerometer;
  return {
    source: r.source,
    unit: "device-native-count",
    firstEegSample: motion?.firstEegSample ?? 0,
    stride: 5,
    sampleRateHz: 100,
    channels: motion?.channels ?? [],
    clockId: r.clockId,
    done: r.done,
  };
}
/** One owned finite cursor using the canonical deadline/abort/late-open file lifecycle. Readiness reads only the header and checks exact declared file length. */
export function connectNeuroelectricsNedf<Input>(
  input: Input,
  settings: NeuroelectricsNedfDeviceOptions<Input, boolean>,
  signal: AbortSignal,
): NeuroelectricsNedfConnection {
  const o = {
    ...settings,
    source: createSource(settings.source),
    parser: { ...settings.parser },
    expected: settings.expected
      ? {
          ...settings.expected,
          eegLabels: settings.expected.eegLabels
            ? [...settings.expected.eegLabels]
            : undefined,
        }
      : undefined,
  };
  if (
    typeof o.open !== "function" ||
    (o.accelerometer !== undefined && typeof o.accelerometer !== "boolean")
  )
    throw new E("input");
  const session = createOwnedFileSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (v, life) => {
        const candidate = await o.open(v, life);
        if (!candidate || !candidate.input) throw new E("input");
        const data = candidate.input,
          memory =
            data instanceof Uint8Array ||
            (typeof Blob !== "undefined" && data instanceof Blob);
        const resource = memory
          ? candidate.close === undefined
            ? undefined
            : candidate
          : data;
        if (resource && typeof resource === "object") {
          if (claimed.has(resource)) throw new LocalDeviceError("busy");
          claimed.add(resource);
        }
        return candidate;
      },
      initialize: async (owned, life) => {
        const parsed = await openNeuroelectricsNedf(owned, {
            ...o.parser,
            signal: life,
          }),
          h = parsed.header,
          e = o.expected;
        if (
          e &&
          ((e.version !== undefined && e.version !== h.version) ||
            (e.hasAccelerometer !== undefined &&
              e.hasAccelerometer !== h.hasAccelerometer) ||
            (e.hasStimulation !== undefined &&
              e.hasStimulation !== h.hasStimulation) ||
            (e.eegLabels !== undefined &&
              (e.eegLabels.length !== h.eegChannels.length ||
                e.eegLabels.some(
                  (label, i) => label !== h.eegChannels[i].label,
                ))))
        )
          throw new E("format");
        if (o.accelerometer && !h.hasAccelerometer) throw new E("unsupported");
        return {
          parsed,
          iterator: parsed.blocks({ signal: life })[Symbol.asyncIterator](),
          exhausted: false,
        };
      },
      finalize: async (state) => {
        await state.iterator.return?.(undefined);
      },
    },
    signal,
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().parsed.header,
    headerBytes: () => session.state().parsed.headerBytes(),
    read: () =>
      session.run(async (state) => {
        if (state.exhausted) throw new LocalDeviceError("closed");
        const value = await state.iterator.next(),
          block = value.done ? null : value.value,
          header = state.parsed.header;
        const done =
          value.done ||
          (!!block &&
            block.firstSample + block.sampleCount === header.sampleCount);
        if (done) {
          if (!value.done && !(await state.iterator.next()).done)
            throw new E("format");
          state.exhausted = true;
        }
        return {
          source: o.source,
          header,
          block,
          clockId: `neuroelectrics-nedf:${JSON.stringify([o.source.targetUserId, o.source.connectionId, o.source.deviceId])}`,
          clock: "recording-sample-index-header-start-not-expanded" as const,
          done,
        };
      }),
    close: session.close,
  });
}
type Route<D> = PullRoute<
  NeuroelectricsNedfConnection,
  NeuroelectricsNedfReading
> & { select(r: NeuroelectricsNedfReading): D };
export type NeuroelectricsNedfRoutes<M extends boolean> = {
  readonly eeg: Route<NeuroelectricsNedfEeg>;
  readonly events: Route<readonly HealthEvent[]>;
} & (M extends true
  ? { readonly accelerometer: Route<NeuroelectricsNedfMotion> }
  : {});
/** Finite common EEG/events and explicitly selected motion;all getters/streams advance one shared cursor. Raw stimulation logs and every native word remain available regardless of selected getters. */
export function neuroelectricsNedfDevice<
  Input,
  const M extends boolean = false,
>(
  settings: NeuroelectricsNedfDeviceOptions<Input, M> & {
    readonly maxEvents?: number;
  },
) {
  const o = {
      ...settings,
      source: createSource(settings.source),
      parser: { ...settings.parser },
      expected: settings.expected
        ? {
            ...settings.expected,
            eegLabels: settings.expected.eegLabels
              ? Object.freeze([...settings.expected.eegLabels])
              : undefined,
          }
        : undefined,
      calibration: calibration(settings.calibration),
    },
    maxEvents = importInteger(o.maxEvents ?? 4096, 1, 65535),
    maxBytes = o.parser.maxBlockBytes ?? 8388608;
  if (
    typeof o.open !== "function" ||
    (o.accelerometer !== undefined && typeof o.accelerometer !== "boolean")
  )
    throw new E("input");
  const read = (c: NeuroelectricsNedfConnection) => c.read();
  const routes = {
    eeg: {
      read,
      select: (r: NeuroelectricsNedfReading) =>
        neuroelectricsNedfEeg(r, o.calibration, maxBytes),
    },
    events: {
      read,
      select: (r: NeuroelectricsNedfReading) =>
        neuroelectricsNedfEvents(r, maxEvents),
    },
    ...(o.accelerometer
      ? { accelerometer: { read, select: neuroelectricsNedfMotion } }
      : {}),
  } as NeuroelectricsNedfRoutes<M>;
  return pullDevice<
    Input,
    NeuroelectricsNedfConnection,
    NeuroelectricsNedfReading,
    NeuroelectricsNedfRoutes<M>
  >({
    id: "neuroelectrics:nedf",
    transport: "file",
    connect: (input, signal) => connectNeuroelectricsNedf(input, o, signal),
    routes,
    isDone: (r) => r.done,
  });
}
