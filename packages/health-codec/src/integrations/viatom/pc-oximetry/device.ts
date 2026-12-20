import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createPcOximetry, snapshotPcOximetry } from "./native.js";
import type {
  PcOximetryOptions,
  PcOximetryConfiguration,
  PcOximetryConnection,
  PcOximetryReading,
  PcOximetryMetadata,
  PcOximetryParameters,
  PcOximetryWave,
} from "./types.js";
export interface PcOximetryMapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface PcOximetrySignal<K extends "oxygenSaturation" | "heartRate"> {
  readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
  /** All correlated perfusion/status/battery/native words retained with the selected quantity. */ readonly parameters: PcOximetryParameters;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1;
}
export interface PcOximetryPpg extends PcOximetryWave {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading<P extends string, N extends string, F extends string> =
  | PcOximetryReading<F>
  | {
      readonly kind: `${F}-profile`;
      readonly profile: PcOximetryMetadata<P, N, F>;
    };
type Data<K, P extends string, N extends string, F extends string> = K extends
  "oxygenSaturation" | "heartRate"
  ? PcOximetrySignal<K>
  : K extends "ppg"
    ? PcOximetryPpg
    : K extends "events"
      ? HealthEventBatch<PcOximetryReading<F>>
      : PcOximetryMetadata<P, N, F>;
type Routes<M, P extends string, N extends string, F extends string> = {
  readonly [K in Keys<M>]: PullRoute<
    PcOximetryConnection<P, N, F>,
    Reading<P, N, F>
  > & {
    select(r: Reading<P, N, F>): Data<K, P, N, F> | undefined;
  };
};
/** Selected familiar SpO2/pulse/PPG/event/profile getters over one native FIFO. No replay,prefetch or hidden control loop.
 * Read events or one correlated parameter payload when multiple values must refer to the same native packet.
 */
export function pcOximetryDevice<
  const M extends PcOximetryMapping,
  P extends string,
  N extends string,
  F extends string,
>(
  mapping: M & Record<Exclude<keyof M, keyof PcOximetryMapping>, never>,
  input: PcOximetryOptions<P, N>,
  configuration: PcOximetryConfiguration<P, N, F>,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["oxygenSaturation", "heartRate", "ppg", "events", "profile"].includes(
          k,
        ) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotPcOximetry(input, configuration),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (
            c: PcOximetryConnection<P, N, F>,
          ): Promise<Reading<P, N, F> | null> =>
            key === "profile"
              ? {
                  kind: `${configuration.family}-profile`,
                  profile: c.metadata(),
                }
              : c.read(),
          select: (r: Reading<P, N, F>): unknown => {
            if ("profile" in r) return r.profile;
            const d = r.data;
            if (key === "oxygenSaturation" || key === "heartRate") {
              if (d.kind !== "parameters") return;
              const oxygen = key === "oxygenSaturation";
              return {
                values: oxygen
                  ? Uint8Array.of(d.spo2)
                  : Uint16Array.of(d.pulseRate),
                invalid: Uint8Array.of(
                  (oxygen ? d.spo2Invalid : d.pulseInvalid) ? 1 : 0,
                ),
                outsideDocumentedRange: Uint8Array.of(
                  (
                    oxygen
                      ? d.spo2OutsideDocumentedRange
                      : d.pulseOutsideDocumentedRange
                  )
                    ? 1
                    : 0,
                ),
                unit: oxygen ? "%" : "bpm",
                parameters: d,
                clockBasis: "host-receipt",
                documentedNominalRateHz: 1,
              };
            }
            if (key === "ppg")
              return d.kind === "wave"
                ? {
                    ...d,
                    startIndex: r.waveStartIndex!,
                    clockBasis: "host-retained-sample-index",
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
                        system: `viatom/${configuration.family}-message`,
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
    ) as Routes<M, P, N, F>;
  return pullDevice<
    Record<string, never>,
    PcOximetryConnection<P, N, F>,
    Reading<P, N, F>,
    Routes<M, P, N, F>
  >({
    id: `viatom:${configuration.profile}:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) =>
      createPcOximetry({ ...o, signal }, configuration),
  });
}
