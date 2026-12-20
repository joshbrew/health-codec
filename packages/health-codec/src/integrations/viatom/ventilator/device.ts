import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomVentilator, snapshotVentilator } from "./native.js";
import type {
  ViatomVentilatorModel,
  ViatomVentilatorConnection,
  ViatomVentilatorDeviceOptions,
  ViatomVentilatorReading,
  ViatomVentilatorParameters,
  ViatomVentilatorMetadata,
} from "./types.js";
export interface ViatomVentilatorMapping {
  /** Explicit readonly parameter query. */ readonly respiration?: true;
  /** Query returns native HR,not PR;full correlated parameters retained. */ readonly heartRate?: true;
  readonly oxygenSaturation?: true;
  /** Passive reports/errors/raw waveform/event records. */ readonly events?: true;
  /** Static selected source/limits,no native info/serial query. */ readonly profile?: true;
}
export interface ViatomVentilatorHeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly sourceField: "hr";
  readonly parameters: ViatomVentilatorParameters;
}
export interface ViatomVentilatorOxygen {
  readonly values: Uint16Array;
  readonly unit: "%";
  readonly parameters: ViatomVentilatorParameters;
}
type Reading<M extends ViatomVentilatorModel> =
  | ViatomVentilatorReading
  | {
      readonly kind: "ventilator-profile";
      readonly profile: ViatomVentilatorMetadata<M>;
    };
type Data<K, M extends ViatomVentilatorModel> = K extends "respiration"
  ? ViatomVentilatorParameters
  : K extends "heartRate"
    ? ViatomVentilatorHeartRate
    : K extends "oxygenSaturation"
      ? ViatomVentilatorOxygen
      : K extends "events"
        ? HealthEventBatch<ViatomVentilatorReading>
        : ViatomVentilatorMetadata<M>;
type Routes<S, M extends ViatomVentilatorModel> = {
  readonly [K in keyof S]: PullRoute<
    ViatomVentilatorConnection<M>,
    Reading<M>
  > & { select(r: Reading<M>): Data<K, M> | undefined };
};
/** Familiar readonly getters with exact selected model/SDK hints. No feed/ventilation control or implicit polling. */
export function viatomVentilatorDevice<
  const S extends ViatomVentilatorMapping,
  const M extends ViatomVentilatorModel,
>(
  mapping: S & Record<Exclude<keyof S, keyof ViatomVentilatorMapping>, never>,
  input: ViatomVentilatorDeviceOptions<M>,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "respiration",
          "heartRate",
          "oxygenSaturation",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotVentilator(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (
            c: ViatomVentilatorConnection<M>,
          ): Promise<Reading<M> | null> =>
            key === "profile"
              ? { kind: "ventilator-profile", profile: c.metadata() }
              : key === "events"
                ? c.read()
                : c.getRtParam(),
          select: (r: Reading<M>): unknown => {
            if (r.kind === "ventilator-profile") return r.profile;
            const d = r.data;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/ventilator",
                        value:
                          d.kind === "event" ? d.eventIdRaw : r.frame.command,
                      },
                      channel: d.kind,
                    },
                  ],
                },
                raw: [r],
              };
            if (d.kind !== "parameters") return;
            if (key === "respiration") return d;
            return key === "heartRate"
              ? {
                  values: Uint16Array.of(d.values.hr),
                  unit: "bpm",
                  sourceField: "hr",
                  parameters: d,
                }
              : {
                  values: Uint16Array.of(d.values.spo2),
                  unit: "%",
                  parameters: d,
                };
          },
        },
      ]),
    ) as Routes<S, M>;
  return pullDevice<
    Record<string, never>,
    ViatomVentilatorConnection<M>,
    Reading<M>,
    Routes<S, M>
  >({
    id: "viatom:ventilator:" + o.model,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomVentilator({ ...o, signal }),
  });
}
