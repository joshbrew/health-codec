import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomPc68, snapshotPc68 } from "./native.js";
import type {
  ViatomPc68DeviceOptions,
  ViatomPc68Connection,
  ViatomPc68Reading,
  ViatomPc68Metadata,
  ViatomPc68Parameters,
  ViatomPc68Wave,
} from "./types.js";
export interface ViatomPc68Mapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomPc68Signal<K extends "oxygenSaturation" | "heartRate"> {
  readonly values: K extends "oxygenSaturation" ? Uint8Array : Uint16Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: K extends "oxygenSaturation" ? "%" : "bpm";
  readonly parameters: ViatomPc68Parameters;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1;
}
export interface ViatomPc68Ppg extends ViatomPc68Wave {
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  | ViatomPc68Reading
  | { readonly kind: "pc68-profile"; readonly profile: ViatomPc68Metadata };
type Data<K> = K extends "oxygenSaturation" | "heartRate"
  ? ViatomPc68Signal<K>
  : K extends "ppg"
    ? ViatomPc68Ppg
    : K extends "events"
      ? HealthEventBatch<ViatomPc68Reading>
      : ViatomPc68Metadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomPc68Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected live getters;full PC68 voltage/probe/status parameters accompany normalized quantities. One shared FIFO. */
export function viatomPc68Device<const M extends ViatomPc68Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPc68Mapping>, never>,
  input: ViatomPc68DeviceOptions,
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
  const o = snapshotPc68(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomPc68Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "pc68-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "pc68-profile") return r.profile;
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
                        system: "viatom/pc68-message",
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
    ViatomPc68Connection,
    Reading,
    Routes<M>
  >({
    id: "viatom:pc68-sdk139",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) => createViatomPc68({ ...o, signal }),
  });
}
