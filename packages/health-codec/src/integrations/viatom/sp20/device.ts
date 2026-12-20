import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotSp20, createViatomSp20 } from "./native.js";
import type {
  ViatomSp20DeviceOptions,
  ViatomSp20Connection,
  ViatomSp20Reading,
  ViatomSp20Metadata,
  ViatomSp20Parameters,
  ViatomSp20Wave,
  ViatomSp20Temperature,
} from "./types.js";
export interface ViatomSp20Mapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly temperature?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomSp20Signal<K extends "oxygenSaturation" | "heartRate"> {
  readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
  readonly parameters: ViatomSp20Parameters;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1;
}
export interface ViatomSp20Ppg extends ViatomSp20Wave {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  | ViatomSp20Reading
  | { readonly kind: "sp20-profile"; readonly profile: ViatomSp20Metadata };
type Data<K> = K extends "oxygenSaturation" | "heartRate"
  ? ViatomSp20Signal<K>
  : K extends "ppg"
    ? ViatomSp20Ppg
    : K extends "temperature"
      ? ViatomSp20Temperature
      : K extends "events"
        ? HealthEventBatch<ViatomSp20Reading>
        : ViatomSp20Metadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomSp20Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected SpO2/HR/PPG/temperature/event/profile getters over one bounded native cursor.
 * Use one correlated parameters payload/events when values must share a packet;no replay or per-getter queue.
 */
export function viatomSp20Device<const M extends ViatomSp20Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomSp20Mapping>, never>,
  input: ViatomSp20DeviceOptions,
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
          "temperature",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotSp20(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomSp20Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "sp20-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "sp20-profile") return r.profile;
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
            if (key === "temperature")
              return d.kind === "temperature" ? d : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/sp20-message",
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
    ViatomSp20Connection,
    Reading,
    Routes<M>
  >({
    id: `viatom:sp20:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_v, signal) => createViatomSp20({ ...o, signal }),
  });
}
