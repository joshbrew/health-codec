import { createSource } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { snapshotMonitorPolicy } from "./monitor-policy.js";
import type { ViatomEr1Axis, ViatomEr1AxisReading } from "./axis.js";
import type {
  ViatomMonitorFamily,
  ViatomMonitorWave,
} from "./monitor-types.js";
import type {
  ViatomEcgFamily,
  ViatomEcgOptions,
  ViatomEcgConnection,
  ViatomEcgReading,
  ViatomEcgProfileReading,
  ViatomEcgWave,
  ViatomEcgMetadata,
} from "./types.js";
interface ViatomEcgMappingBase {
  readonly ecg?: true;
  readonly heartRate?: true;
  readonly activity?: true;
  readonly profile?: true;
}
export type ViatomEcgMapping<F extends ViatomEcgFamily = ViatomEcgFamily> =
  ViatomEcgMappingBase &
    (F extends ViatomMonitorFamily
      ? {
          readonly oxygenSaturation?: true;
          readonly temperature?: true;
          readonly respiration?: true;
        }
      : Record<never, never>) &
    (F extends "er1"
      ? { readonly accelerometer?: true }
      : Record<never, never>);
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading<F extends ViatomEcgFamily, P extends ViatomEcgMetadata<F>> =
  | ViatomEcgReading<F>
  | ViatomEcgProfileReading<F, P>
  | (F extends "er1" ? ViatomEr1AxisReading : never);
export type ViatomEcgData<
  K,
  F extends ViatomEcgFamily,
  P extends ViatomEcgMetadata<F> = ViatomEcgMetadata<F>,
> = K extends "accelerometer"
  ? ViatomEr1Axis
  : K extends "ecg"
    ? F extends ViatomMonitorFamily
      ? ViatomMonitorWave
      : ViatomEcgWave
    : K extends "heartRate"
      ? {
          readonly values: Uint16Array;
          readonly invalid: Uint8Array;
          readonly unit: "bpm";
          readonly clockBasis: "host-receipt";
        }
      : K extends "oxygenSaturation"
        ? {
            readonly values: Uint8Array;
            readonly unit: "%";
            readonly sensorStatus: number;
            readonly clockBasis: "host-receipt";
          }
        : K extends "temperature"
          ? {
              readonly values: Float64Array;
              readonly rawValues: Uint16Array;
              readonly unit: "degC";
              readonly present: boolean;
              readonly clockBasis: "host-receipt";
            }
          : K extends "respiration"
            ? {
                readonly values: Uint16Array;
                readonly unit: "breaths/min";
                readonly clockBasis: "host-receipt";
              }
            : K extends "profile"
              ? P
              : ViatomEcgReading<F>;
export type ViatomEcgRoutes<
  M,
  F extends ViatomEcgFamily,
  C extends ViatomEcgConnection<F> = ViatomEcgConnection<F>,
  P extends ViatomEcgMetadata<F> = ViatomEcgMetadata<F>,
> = {
  readonly [K in Keys<M>]: PullRoute<C, Reading<F, P>> & {
    select(r: Reading<F, P>): ViatomEcgData<K, F, P> | undefined;
  };
};
/** Familiar selected getters plus native .api.connection(). One exclusive demand cursor;monitor vitals and preserved/explicitly decoded ECG share the same native reading. */
export function viatomEcgLiveDevice<
  const M extends ViatomEcgMapping<F>,
  const F extends ViatomEcgFamily,
  C extends ViatomEcgConnection<F> & { metadata(): P },
  P extends ViatomEcgMetadata<F>,
>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomEcgMapping<F>>, never>,
  input: Omit<ViatomEcgOptions<F>, "signal"> & { readonly family: F },
  connect: (
    prepared: Omit<ViatomEcgOptions<F>, "signal"> & { readonly family: F },
    signal: AbortSignal,
  ) => C,
) {
  const monitor = input.family === "er3" || input.family === "lepod";
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "ecg",
          "heartRate",
          "activity",
          "profile",
          ...(input.family === "er1" ? ["accelerometer"] : []),
          ...(monitor
            ? ["oxygenSaturation", "temperature", "respiration"]
            : []),
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const source = createSource({
      ...input.source,
      deviceId: input.expectedDeviceId,
    }),
    o = {
      ...input,
      source,
      expectedFirmware: input.expectedFirmware
        ? ([...input.expectedFirmware] as [number, number, number, number])
        : undefined,
      ...(monitor
        ? {
            decode: snapshotMonitorPolicy(
              input.family as ViatomMonitorFamily,
              input.decode,
            ),
          }
        : {}),
    };
  const routes = Object.fromEntries(
    Object.keys(mapping).map((k) => [
      k,
      {
        read: async (c: C): Promise<Reading<F, P> | null> => {
          if (k === "profile")
            return { kind: "ecg-profile", source, profile: c.metadata() as P };
          if (
            k === "accelerometer" &&
            "getAxis" in c &&
            typeof c.getAxis === "function"
          ) {
            const r = await c.getAxis();
            // Let the shared pull engine back off on an empty native response.
            return r.data.values.length ? (r as Reading<F, P>) : null;
          }
          return c.read();
        },
        select: (r: Reading<F, P>): unknown => {
          if (k === "profile")
            return r.kind === "ecg-profile" ? r.profile : undefined;
          if (k === "accelerometer")
            return r.kind === "ecg-axis" ? r.data : undefined;
          if (r.kind !== "ecg-live") return;
          if (k === "ecg")
            return "values" in r.data.wave
              ? r.data.wave.values.length
                ? r.data.wave
                : undefined
              : r.data.wave;
          if (k === "heartRate")
            return {
              values: Uint16Array.of(r.data.parameters.heartRate),
              invalid: Uint8Array.of(
                r.data.parameters.heartRate === 0 ||
                  r.data.parameters.heartRate === 65535
                  ? 1
                  : 0,
              ),
              unit: "bpm",
              clockBasis: "host-receipt",
            };
          const p = r.data.parameters;
          if (k === "oxygenSaturation" && "oxygenSaturation" in p)
            return {
              values: Uint8Array.of(p.oxygenSaturation),
              unit: "%",
              sensorStatus: p.oxygenStatus,
              clockBasis: "host-receipt",
            };
          if (k === "temperature" && "temperatureRaw" in p)
            return {
              values: Float64Array.of(p.temperatureCelsius),
              rawValues: Uint16Array.of(p.temperatureRaw),
              unit: "degC",
              present: p.temperatureInserted,
              clockBasis: "host-receipt",
            };
          if (k === "respiration" && "respiratoryRate" in p)
            return {
              values: Uint16Array.of(p.respiratoryRate),
              unit: "breaths/min",
              clockBasis: "host-receipt",
            };
          return r;
        },
      },
    ]),
  ) as ViatomEcgRoutes<M, F, C, P>;
  return pullDevice<
    Record<string, never>,
    C,
    Reading<F, P>,
    ViatomEcgRoutes<M, F, C, P>
  >({
    id: `viatom:${o.family}`,
    transport: source.transport,
    routes,
    connect: (_input, signal) =>
      connect(o as Omit<ViatomEcgOptions<F>, "signal"> & { family: F }, signal),
  });
}
