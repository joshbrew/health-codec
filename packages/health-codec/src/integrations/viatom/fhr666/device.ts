import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotFhr666, createViatomFhr666 } from "./native.js";
import type {
  ViatomFhr666Connection,
  ViatomFhr666DeviceOptions,
  ViatomFhr666Reading,
  ViatomFhr666Info,
  ViatomFhr666Audio,
  ViatomFhr666Metadata,
} from "./types.js";
export interface ViatomFhr666Mapping {
  readonly heartRate?: true;
  readonly audio?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomFhr666HeartRate {
  readonly values: Uint8Array;
  readonly unit: "native-hr-byte";
  readonly parameters: ViatomFhr666Info;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: null;
}
export interface ViatomFhr666AudioPacket extends ViatomFhr666Audio {
  readonly startByteIndex: number;
  readonly clockBasis: "host-retained-encoded-byte-index";
  readonly continuity: "not-established";
}
type Reading =
  | ViatomFhr666Reading
  | { readonly kind: "fhr666-profile"; readonly profile: ViatomFhr666Metadata };
type Data<K> = K extends "heartRate"
  ? ViatomFhr666HeartRate
  : K extends "audio"
    ? ViatomFhr666AudioPacket
    : K extends "events"
      ? HealthEventBatch<ViatomFhr666Reading>
      : ViatomFhr666Metadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomFhr666Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar passive HR/audio/events/profile;one shared native cursor,raw encoding retained and canonical .api.connection(). */
export function viatomFhr666Device<const M extends ViatomFhr666Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomFhr666Mapping>, never>,
  input: ViatomFhr666DeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["heartRate", "audio", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotFhr666(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomFhr666Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "fhr666-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "fhr666-profile") return r.profile;
            const d = r.data;
            if (key === "heartRate")
              return d.kind === "info"
                ? {
                    values: Uint8Array.of(d.heartRateRaw),
                    unit: "native-hr-byte",
                    parameters: d,
                    clockBasis: "host-receipt",
                    documentedNominalRateHz: null,
                  }
                : undefined;
            if (key === "audio")
              return d.kind === "audio"
                ? {
                    ...d,
                    startByteIndex: r.audioStartByteIndex!,
                    clockBasis: "host-retained-encoded-byte-index",
                    continuity: "not-established",
                  }
                : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/fhr666-report",
                        value: r.frame.command,
                      },
                      channel: d.kind,
                    },
                  ],
                },
                raw: [r],
              };
          },
        },
      ]),
    ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomFhr666Connection,
    Reading,
    Routes<M>
  >({
    id: "viatom:fhr666",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomFhr666({ ...o, signal }),
  });
}
