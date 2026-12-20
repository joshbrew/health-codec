import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotPf10Aw1, createViatomPf10Aw1 } from "./native.js";
import type {
  ViatomPf10Aw1DeviceOptions,
  ViatomPf10Aw1Connection,
  ViatomPf10Aw1Reading,
  ViatomPf10Aw1Metadata,
  ViatomPf10Aw1Parameters,
  ViatomPf10Aw1Wave,
} from "./types.js";
export interface ViatomPf10Aw1Mapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomPf10Aw1Signal<
  K extends "oxygenSaturation" | "heartRate",
> {
  readonly values: Uint8Array;
  readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
  readonly parameters: ViatomPf10Aw1Parameters;
  readonly validity: "not-specified";
  readonly clockBasis: "host-receipt";
  readonly sampleRateHz: null;
}
export interface ViatomPf10Aw1Ppg extends ViatomPf10Aw1Wave {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  | ViatomPf10Aw1Reading
  | {
      readonly kind: "pf10aw1-profile";
      readonly profile: ViatomPf10Aw1Metadata;
    };
type Data<K> = K extends "oxygenSaturation" | "heartRate"
  ? ViatomPf10Aw1Signal<K>
  : K extends "ppg"
    ? ViatomPf10Aw1Ppg
    : K extends "events"
      ? HealthEventBatch<ViatomPf10Aw1Reading>
      : ViatomPf10Aw1Metadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomPf10Aw1Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Selected familiar getters over one passive queue. Read one correlated parameters object for simultaneous SpO2/pulse/PI.
 * Native tools are available through .api.connection();no duplicate cached getter queues or autonomous polling.
 */
export function viatomPf10Aw1Device<const M extends ViatomPf10Aw1Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPf10Aw1Mapping>, never>,
  input: ViatomPf10Aw1DeviceOptions,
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
  const o = snapshotPf10Aw1(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomPf10Aw1Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "pf10aw1-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "pf10aw1-profile") return r.profile;
            const d = r.data;
            if (key === "oxygenSaturation" || key === "heartRate")
              return d.kind === "parameters"
                ? {
                    values: Uint8Array.of(
                      key === "oxygenSaturation" ? d.spo2 : d.pulseRate,
                    ),
                    unit: key === "oxygenSaturation" ? "%" : "bpm",
                    parameters: d,
                    validity: "not-specified",
                    clockBasis: "host-receipt",
                    sampleRateHz: null,
                  }
                : undefined;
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
                        system: "viatom/pf10aw1-command",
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
    ViatomPf10Aw1Connection,
    Reading,
    Routes<M>
  >({
    id: `viatom:pf10aw1:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_v, signal) => createViatomPf10Aw1({ ...o, signal }),
  });
}
