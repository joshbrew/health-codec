import { createSource } from "../../../core/index.js";
import { createOwnedFileSession } from "../../../files/owned-input.js";
import { HealthImportError as E } from "../../../files/binary.js";
import { LocalDeviceError } from "../../../api/callback.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import {
  emWaveResources,
  emWaveSettings,
  openEmWaveSession,
} from "./reader.js";
import type {
  EmWaveDeviceOptions,
  EmWaveConnection,
  EmWaveReading,
  EmWaveHrvData,
  EmWavePulseData,
  EmWaveSessionInput,
  EmWaveBlobField,
} from "./types.js";
const claimed = new WeakSet<object>();
function settings<Input, P extends boolean>(
  input: EmWaveDeviceOptions<Input, P>,
) {
  if (
    !input ||
    typeof input.open !== "function" ||
    (input.ibiUnit !== null && input.ibiUnit !== "ms") ||
    (input.sampledIbiRateHz !== null &&
      (!Number.isFinite(input.sampledIbiRateHz) ||
        input.sampledIbiRateHz <= 0 ||
        input.sampledIbiRateHz > 10000000)) ||
    (input.ppg !== undefined && typeof input.ppg !== "boolean")
  )
    throw new E("input");
  return Object.freeze({
    ...input,
    source: createSource(input.source),
    parser: emWaveSettings(input.parser),
  });
}
/** A raw/common session on the same generic owned-input deadline/abort/late-open/acknowledged-close implementation as file adapters. */
export function connectEmWaveSession<Input, P extends boolean>(
  input: Input,
  options: EmWaveDeviceOptions<Input, P>,
  signal: AbortSignal,
): EmWaveConnection {
  const o = settings(options);
  const session = createOwnedFileSession(
    input,
    {
      timeoutMs: o.timeoutMs,
      closeTimeoutMs: o.closeTimeoutMs,
      open: async (v, life) => {
        const owned = await o.open(v, life);
        if (!owned?.input) return owned;
        let resources: readonly object[];
        try {
          resources = emWaveResources(owned.input);
        } catch {
          return owned;
        } // Canonical initialization owns cleanup of invalid receipts.
        if (!resources.length && owned.close) resources = [owned];
        if (resources.some((r) => claimed.has(r)))
          throw new LocalDeviceError("busy");
        for (const r of resources) claimed.add(r);
        return owned;
      },
      initialize: async (input: EmWaveSessionInput, life) => {
        const file = openEmWaveSession(input, { ...o.parser, signal: life });
        if (o.ppg && !file.metadata.fields.Pulse) throw new E("unsupported");
        return { file };
      },
    },
    signal,
  );
  return Object.freeze({
    ready: session.ready,
    get closed() {
      return session.closed;
    },
    metadata: () => session.state().file.metadata,
    readBytes: (field: EmWaveBlobField, offset: number, length: number) =>
      session.run((s) => s.file.readBytes(field, offset, length)),
    read: () =>
      session.run(async (s) => {
        const block = await s.file.read(),
          native = s.file.metadata.native;
        return {
          ...block,
          source: o.source,
          metadata: s.file.metadata,
          clockId: `emwave9:${JSON.stringify([o.source.targetUserId, o.source.connectionId, o.source.deviceId, String(native.ClientRecID), String(native.TestRecID)])}`,
        };
      }),
    close: session.close,
  });
}
/** No filtering,scaling,beat-time synthesis or proprietary coherence/HRV calculation. Both IBI series keep independent native index domains. */
export function emWaveHrv(
  reading: EmWaveReading,
  ibiUnit: "ms" | null,
  sampledIbiRateHz: number | null,
): EmWaveHrvData {
  return {
    liveIbi: {
      native: reading.tracks.LiveIBI,
      provenance: "per-beat",
      unit: ibiUnit,
      clockId: reading.clockId + "/LiveIBI",
      timing: "native-index-no-utc-no-cumulative-beat-times",
    },
    sampledIbi: {
      native: reading.tracks.SampledIBI,
      provenance: "uniformly-sampled",
      unit: ibiUnit,
      clockId: reading.clockId + "/SampledIBI",
      timing: "native-index-no-utc-no-cumulative-beat-times",
      sampleRateHz: sampledIbiRateHz,
    },
    done: reading.done,
  };
}
export function emWavePulse(reading: EmWaveReading): EmWavePulseData {
  if (!reading.tracks.Pulse) throw new E("unsupported");
  return {
    native: reading.tracks.Pulse,
    unit: null,
    sampleRateHz: null,
    clockId: reading.clockId + "/Pulse",
    timing: "native-index-no-utc",
    done: reading.done,
  };
}
type Route<D> = PullRoute<EmWaveConnection, EmWaveReading> & {
  select(r: EmWaveReading): D;
};
export type EmWaveSessionRoutes<P extends boolean> = {
  readonly hrv: Route<EmWaveHrvData>;
} & (P extends true ? { readonly ppg: Route<EmWavePulseData> } : {});
/** One finite all-field cursor. All native fields remain raw;ppg:true explicitly adds getPpg(),and requires nonnull Pulse at readiness. */
export function emWaveSessionDevice<Input, const P extends boolean = false>(
  options: EmWaveDeviceOptions<Input, P>,
) {
  const o = settings(options),
    read = (c: EmWaveConnection) => c.read();
  const routes = {
    hrv: {
      read,
      select: (r: EmWaveReading) => emWaveHrv(r, o.ibiUnit, o.sampledIbiRateHz),
    },
    ...(o.ppg ? { ppg: { read, select: emWavePulse } } : {}),
  } as EmWaveSessionRoutes<P>;
  return pullDevice<
    Input,
    EmWaveConnection,
    EmWaveReading,
    EmWaveSessionRoutes<P>
  >({
    id: "heartmath:emwave9",
    transport: "file",
    connect: (input, signal) => connectEmWaveSession(input, o, signal),
    routes,
    isDone: (r) => r.done,
  });
}
