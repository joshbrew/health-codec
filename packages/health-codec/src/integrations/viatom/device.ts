import { snapshotViatomBinaryIdentity } from "./binary-identity.js";
import { snapshotViatomIdentity } from "./identity.js";
import type { ViatomRawPpg } from "./oxy-models/raw-ppg.js";
import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { createViatom } from "./client.js";
import { openViatomRecording } from "./recording.js";
import { viatomBound } from "./codec.js";
import { snapshotViatomAccess } from "./auth.js";
import {
  ViatomError,
  type ViatomOptions,
  type ViatomMapping,
  type ViatomConnection,
  type ViatomReading,
  type ViatomSignal,
  type ViatomRecordOptions,
  type ViatomRecordHeader,
  type ViatomRecordReading,
  type ViatomRecording,
  type ViatomMetadata,
  type ViatomWave,
  type ViatomProfileReading,
  type ViatomFamily,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type ViatomData<
  K,
  P = ViatomMetadata | ViatomRecordHeader,
  V = true,
  R = ViatomRawPpg,
> = K extends "oxygenSaturation" | "heartRate"
  ? ViatomSignal<K>
  : K extends "ppg"
    ? V extends "raw-optical"
      ? R
      : readonly ViatomWave[]
    : K extends "events"
      ? HealthEventBatch<ViatomReading>
      : K extends "profile"
        ? P
        : ViatomReading;
export type ViatomRoutes<M, C, P = ViatomMetadata | ViatomRecordHeader> = {
  readonly [K in Keys<M>]: PullRoute<C, ViatomReading> & {
    select(
      r: ViatomReading,
    ): ViatomData<
      K,
      P,
      M[K],
      C extends { getRawPpg(): Promise<infer R> }
        ? R extends { data: infer D }
          ? D
          : never
        : never
    >;
  };
};
function project(k: string, r: ViatomReading): unknown {
  if (r.kind === "raw-ppg") return k === "ppg" ? r.data : undefined;
  if (k === "profile") return r.kind === "profile" ? r.profile : undefined;
  if (r.kind === "profile") return;
  if (r.kind === "recording" && r.block.count === 0) return;
  if (k === "activity") return r;
  if (k === "oxygenSaturation" || k === "heartRate") {
    const spo2 = k === "oxygenSaturation";
    if (r.kind === "recording")
      return {
        values: spo2 ? r.block.spo2 : r.block.pulseRate,
        invalid: spo2 ? r.block.spo2Invalid : r.block.pulseInvalid,
        unit: spo2 ? "%" : "bpm",
        sampleIndices: r.block.sampleIndices,
        clockBasis: "sample-index",
      };
    return {
      values: spo2
        ? Uint8Array.from(r.readings, (v) => v.spo2)
        : Uint16Array.from(r.readings, (v) => v.pulseRate),
      invalid: Uint8Array.from(r.readings, (v) =>
        (spo2 ? v.spo2Invalid : v.pulseInvalid) ? 1 : 0,
      ),
      unit: spo2 ? "%" : "bpm",
      clockBasis: "host-receipt",
    };
  }
  if (k === "ppg")
    return r.kind === "live"
      ? r.readings.flatMap((v) => (v.wave ? [v.wave] : []))
      : undefined;
  if (k === "events")
    return {
      data: {
        events:
          r.kind === "recording"
            ? Array.from(r.block.flags).flatMap((f, i) => {
                const mask = r.metadata.family === "oxy" ? 224 : 192;
                return f & mask
                  ? [
                      {
                        clock: {
                          kind: "sample",
                          index: r.block.start + i,
                          clockId: `viatom-recording:${r.source.connectionId}`,
                        },
                        code: { system: "viatom/native-flags", value: f },
                        channel: "oximetry",
                      },
                    ]
                  : [];
              })
            : r.readings.flatMap((v, i) =>
                v.sensor !== undefined
                  ? [
                      {
                        clock: r.clock,
                        code: {
                          system: "viatom/sensor-state",
                          value: v.sensor,
                        },
                        channel: i,
                      },
                    ]
                  : [],
              ),
      },
      raw: [r],
      done: r.kind === "recording" && r.block.done,
    };
}
const checkMapping = (m: ViatomMapping, file = false) => {
  if (
    !m ||
    !Object.keys(m).length ||
    Object.entries(m).some(
      ([k, v]) =>
        ![
          "oxygenSaturation",
          "heartRate",
          ...(file ? [] : ["ppg"]),
          "activity",
          "events",
          "profile",
        ].includes(k) ||
        (v !== true && !(k === "ppg" && !file && v === "raw-optical")),
    )
  )
    throw new ViatomError("input");
};
/** Explicit plaintext live commands only;does not authorize encrypted firmware or download sessions. */
export function viatomDevice<
  const M extends ViatomMapping,
  const F extends ViatomFamily,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>,
  input: Omit<ViatomOptions, "signal"> & { family: F },
) {
  return viatomLiveDevice<M, F, ViatomConnection<F>, ViatomMetadata<F>>(
    mapping,
    input,
    (o, signal) => createViatom({ ...o, signal }),
  );
}
/** Internal common projection composition. Product bindings supply the same canonical native client with concrete metadata. */
export function viatomLiveDevice<
  const M extends ViatomMapping,
  const F extends ViatomFamily,
  C extends Omit<ViatomConnection<F>, "getConfig">,
  P extends ViatomMetadata<F>,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>,
  input: Omit<ViatomOptions, "signal"> & { family: F },
  open: (input: ViatomOptions & { family: F }, signal: AbortSignal) => C,
) {
  checkMapping(mapping);
  const source = createSource({
      ...input.source,
      deviceId: input.expectedDeviceId,
    }),
    o = {
      ...input,
      hid: input.hid ? { ...input.hid } : undefined,
      source,
      fileAccess: snapshotViatomAccess(input.fileAccess),
      expectedInfo: snapshotViatomIdentity(input.expectedInfo, input.family),
      expectedInfoPayload: snapshotViatomBinaryIdentity(
        input.expectedInfoPayload,
        input.family,
      ),
    },
    selected = { ...mapping };
  if (selected.ppg === true && o.family === "oxy" && !o.waveform)
    throw new ViatomError("input");
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c: C): Promise<ViatomReading> => {
          if (k === "profile")
            return { kind: "profile", source, profile: c.metadata() };
          if (k === "ppg" && selected.ppg === "raw-optical") {
            if (!("getRawPpg" in c)) throw new ViatomError("unsupported");
            return c.getRawPpg();
          }
          return c.read();
        },
        select: (r: ViatomReading) => project(k, r),
      },
    ]),
  ) as ViatomRoutes<M, C, P>;
  return pullDevice<
    Record<string, never>,
    C,
    ViatomReading,
    ViatomRoutes<M, C, P>
  >({
    id: `viatom:${o.family}`,
    transport: source.transport,
    routes,
    connect: (_input, signal) => open(o, signal),
  });
}
export interface ViatomRecordConnection {
  readonly closed: boolean;
  metadata(): ViatomRecordHeader;
  read(): Promise<ViatomRecordReading>;
  bytes(): Uint8Array;
  close(): Promise<{ readonly forced: false }>;
}
export interface ViatomRecordingOptions extends ViatomRecordOptions {
  readonly source: ViatomOptions["source"];
  readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
  readonly batchSamples?: number;
}
/** Finite stored oximetry cursor;no sleep-stage/ODI inference and no native sample deduplication. */
export function viatomRecordingDevice<
  const M extends Omit<ViatomMapping, "ppg">,
>(
  mapping: M & { readonly ppg?: never } & Record<
      Exclude<keyof M, keyof Omit<ViatomMapping, "ppg">>,
      never
    >,
  input: ViatomRecordingOptions,
) {
  checkMapping(mapping, true);
  const o = { ...input, source: createSource(input.source) },
    batch = viatomBound(o.batchSamples ?? 256, 1, 4096),
    selected = { ...mapping };
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c: ViatomRecordConnection): Promise<ViatomReading> =>
          k === "profile"
            ? { kind: "profile", source: o.source, profile: c.metadata() }
            : c.read(),
        select: (r: ViatomReading) => project(k, r),
      },
    ]),
  ) as ViatomRoutes<M, ViatomRecordConnection, ViatomRecordHeader>;
  return pullDevice<
    Record<string, never>,
    ViatomRecordConnection,
    ViatomReading,
    ViatomRoutes<M, ViatomRecordConnection, ViatomRecordHeader>
  >({
    id: `viatom:recording:${o.family}`,
    transport: o.source.transport,
    routes,
    connect: async (_input, signal) => {
      const bytes = await o.open(signal);
      if (signal.aborted) throw new ViatomError("aborted");
      let reader: ViatomRecording | undefined = openViatomRecording(bytes, o),
        cursor = 0;
      return {
        get closed() {
          return !reader;
        },
        metadata() {
          if (!reader) throw new ViatomError("closed");
          return reader.metadata();
        },
        bytes() {
          if (!reader) throw new ViatomError("closed");
          return reader.bytes();
        },
        async read() {
          if (!reader) throw new ViatomError("closed");
          const metadata = reader.metadata(),
            block = reader.readBlock(
              cursor,
              Math.min(batch, metadata.samples - cursor),
            );
          cursor += block.count;
          return {
            kind: "recording" as const,
            source: o.source,
            metadata,
            block,
          };
        },
        async close() {
          reader = undefined;
          return { forced: false as const };
        },
      };
    },
    isDone: (r) => r.kind === "recording" && r.block.done,
  });
}
