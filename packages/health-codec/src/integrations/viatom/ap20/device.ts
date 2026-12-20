import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotAp20, createViatomAp20 } from "./native.js";
import type {
  ViatomAp20DeviceOptions,
  ViatomAp20Connection,
  ViatomAp20Reading,
  ViatomAp20Metadata,
  ViatomAp20Parameters,
  ViatomAp20Wave,
  ViatomAp20BreathParameters,
  ViatomAp20BreathWave,
} from "./types.js";
export interface ViatomAp20Mapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly respiration?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomAp20Signal<K extends "oxygenSaturation" | "heartRate"> {
  readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
  readonly parameters: ViatomAp20Parameters;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1;
}
export interface ViatomAp20Ppg extends ViatomAp20Wave {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
/** Independent nasal waveform index counts retained host samples only;rate packets carry no index. */
export type ViatomAp20Respiration =
  | (ViatomAp20BreathParameters & { readonly clockBasis: "host-receipt" })
  | (ViatomAp20BreathWave & {
      readonly startIndex: number;
      readonly clockBasis: "host-retained-sample-index";
      readonly continuity: "not-established";
    });
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  | ViatomAp20Reading
  | { readonly kind: "ap20-profile"; readonly profile: ViatomAp20Metadata };
type Data<K> = K extends "oxygenSaturation" | "heartRate"
  ? ViatomAp20Signal<K>
  : K extends "ppg"
    ? ViatomAp20Ppg
    : K extends "respiration"
      ? ViatomAp20Respiration
      : K extends "events"
        ? HealthEventBatch<ViatomAp20Reading>
        : ViatomAp20Metadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomAp20Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected SpO2/HR/PPG/respiration/event/profile getters over one bounded native cursor.
 * Use one correlated parameters payload/events when values must share a packet;no replay or per-getter queue.
 */
export function viatomAp20Device<const M extends ViatomAp20Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAp20Mapping>, never>,
  input: ViatomAp20DeviceOptions,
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
          "respiration",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotAp20(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomAp20Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "ap20-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "ap20-profile") return r.profile;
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
            if (key === "respiration") {
              if (d.kind === "breath-parameters")
                return { ...d, clockBasis: "host-receipt" };
              if (d.kind === "breath-wave")
                return {
                  ...d,
                  startIndex: r.breathWaveStartIndex!,
                  clockBasis: "host-retained-sample-index",
                  continuity: "not-established",
                };
              return;
            }
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/ap20-message",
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
    ViatomAp20Connection,
    Reading,
    Routes<M>
  >({
    id: `viatom:ap20:${o.model}`,
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_v, signal) => createViatomAp20({ ...o, signal }),
  });
}
