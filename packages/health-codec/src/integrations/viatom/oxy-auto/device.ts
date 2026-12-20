import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomAutomatic, snapshotViatomAutomatic } from "./native.js";
import type {
  ViatomAutomaticOptions,
  ViatomAutomaticConnection,
  ViatomAutomaticMetadata,
  ViatomAutomaticReading,
  ViatomAutomaticPolicy,
} from "./types.js";
import type {
  ViatomS3Parameters,
  ViatomS3Wave,
  ViatomS3Ppg,
  ViatomS3Accelerometer,
  ViatomS3Sleep,
} from "../oxy-s3/types.js";
export interface ViatomAutomaticMapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true | "raw-optical";
  readonly accelerometer?: true;
  readonly sleep?: true;
  readonly activity?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomAutomaticSignal<K> {
  readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
  readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
  readonly parameters: ViatomS3Parameters;
  readonly validity: "native-flags";
  readonly clockBasis: "host-receipt";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading<
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
  T = ViatomAutomaticMetadata<P, N, I, F>,
> =
  | ViatomAutomaticReading<F>
  | {
      readonly kind: "profile";
      readonly profile: T;
    };
type Data<
  K,
  V,
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
  T = ViatomAutomaticMetadata<P, N, I, F>,
> = K extends "oxygenSaturation" | "heartRate"
  ? ViatomAutomaticSignal<K>
  : K extends "ppg"
    ? V extends "raw-optical"
      ? ViatomS3Ppg
      : ViatomS3Wave
    : K extends "accelerometer"
      ? ViatomS3Accelerometer
      : K extends "sleep"
        ? ViatomS3Sleep
        : K extends "activity"
          ? ViatomS3Parameters
          : K extends "events"
            ? HealthEventBatch<ViatomAutomaticReading<F>>
            : T;
type Routes<
  M,
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
  C extends ViatomAutomaticConnection<P, N, I, F>,
> = {
  readonly [K in Keys<M>]: PullRoute<
    C,
    Reading<P, N, I, F, ReturnType<C["metadata"]>>
  > & {
    select(
      r: Reading<P, N, I, F, ReturnType<C["metadata"]>>,
    ): Data<K, M[K], P, N, I, F, ReturnType<C["metadata"]>> | undefined;
  };
};
/** Familiar selected getters over one bounded native FIFO. Feed settings are explicit,not inferred from mapping.
 * Read one native/event packet for correlated channels;skipped unrelated packets are counted by the common cursor.
 */
export function viatomAutomaticDevice<
  const M extends ViatomAutomaticMapping,
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
  C extends ViatomAutomaticConnection<P, N, I, F> = ViatomAutomaticConnection<
    P,
    N,
    I,
    F
  >,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAutomaticMapping>, never>,
  input: Omit<ViatomAutomaticOptions<P, N>, "signal">,
  policy: ViatomAutomaticPolicy<P, N, I, F>,
  open?: (input: ViatomAutomaticOptions<P, N>, signal: AbortSignal) => C,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "oxygenSaturation",
          "heartRate",
          "ppg",
          "accelerometer",
          "sleep",
          "activity",
          "events",
          "profile",
        ].includes(k) ||
        (v !== true && !(k === "ppg" && v === "raw-optical")),
    )
  )
    throw new ViatomError("input");
  const o = snapshotViatomAutomatic(input, policy),
    selected = { ...mapping },
    routes = Object.fromEntries(
      Object.keys(mapping).map((k) => [
        k,
        {
          read: async (
            c: C,
          ): Promise<Reading<P, N, I, F, ReturnType<C["metadata"]>> | null> =>
            k === "profile"
              ? {
                  kind: "profile",
                  profile: c.metadata() as ReturnType<C["metadata"]>,
                }
              : c.read(),
          select: (
            r: Reading<P, N, I, F, ReturnType<C["metadata"]>>,
          ): unknown => {
            if ("profile" in r) return r.profile;
            const d = r.data;
            if (k === "oxygenSaturation" || k === "heartRate") {
              if (d.kind !== "parameters") return;
              const oxy = k === "oxygenSaturation";
              return {
                values: oxy
                  ? Uint8Array.of(d.spo2)
                  : Uint16Array.of(d.pulseRate),
                unit: oxy ? "%" : "bpm",
                parameters: d,
                validity: "native-flags",
                clockBasis: "host-receipt",
              };
            }
            if (k === "ppg")
              return d.kind ===
                (selected.ppg === "raw-optical" ? "ppg" : "wave")
                ? d
                : undefined;
            if (k === "accelerometer")
              return d.kind === "accelerometer" ? d : undefined;
            if (k === "sleep")
              return d.kind === "parameters"
                ? (d.sleep ?? undefined)
                : undefined;
            if (k === "activity")
              return d.kind === "parameters" ? d : undefined;
            if (k === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: `viatom/${policy.family}-message`,
                        value: r.frame.command,
                      },
                      channel: d.kind,
                    },
                  ],
                },
                raw: [r],
                done: false,
              };
          },
        },
      ]),
    ) as Routes<M, P, N, I, F, C>;
  return pullDevice<
    Record<string, never>,
    C,
    Reading<P, N, I, F, ReturnType<C["metadata"]>>,
    Routes<M, P, N, I, F, C>
  >({
    id: `viatom:${policy.family}`,
    transport: o.source.transport,
    routes,
    connect: (_input, signal) =>
      open
        ? open(o, signal)
        : (createViatomAutomatic({ ...o, signal }, policy) as C),
    maxSkippedReadings: 4096,
  });
}
