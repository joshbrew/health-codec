import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotVtm20f, createViatomVtm20f } from "./native.js";
import type {
  ViatomVtm20fConnection,
  ViatomVtm20fDeviceOptions,
  ViatomVtm20fReading,
  ViatomVtm20fParameters,
  ViatomVtm20fWave,
  ViatomVtm20fMetadata,
} from "./types.js";
export interface ViatomVtm20fMapping {
  readonly oxygenSaturation?: true;
  readonly heartRate?: true;
  readonly ppg?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomVtm20fOxygen {
  readonly values: Uint8Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: "%";
  readonly parameters: ViatomVtm20fParameters;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1;
}
export interface ViatomVtm20fHeartRate {
  readonly values: Uint16Array;
  readonly invalid: Uint8Array;
  readonly outsideDocumentedRange: Uint8Array;
  readonly unit: "bpm";
  readonly parameters: ViatomVtm20fParameters;
  readonly clockBasis: "host-receipt";
  readonly documentedNominalRateHz: 1;
}
export interface ViatomVtm20fPpg extends ViatomVtm20fWave {
  readonly values: Uint8Array;
  readonly startIndex: number;
  readonly clockBasis: "host-retained-sample-index";
  readonly continuity: "not-established";
}
type Reading =
  | ViatomVtm20fReading
  | { readonly kind: "vtm20f-profile"; readonly profile: ViatomVtm20fMetadata };
type Data<K> = K extends "oxygenSaturation"
  ? ViatomVtm20fOxygen
  : K extends "heartRate"
    ? ViatomVtm20fHeartRate
    : K extends "ppg"
      ? ViatomVtm20fPpg
      : K extends "events"
        ? HealthEventBatch<ViatomVtm20fReading>
        : ViatomVtm20fMetadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomVtm20fConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected SpO2/HR/PPG/events/profile over one cursor;full correlated parameters and canonical .api.connection()/readBatch available. */
export function viatomVtm20fDevice<const M extends ViatomVtm20fMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomVtm20fMapping>, never>,
  input: ViatomVtm20fDeviceOptions,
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
  const o = snapshotVtm20f(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomVtm20fConnection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "vtm20f-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "vtm20f-profile") return r.profile;
            const d = r.data;
            if (key === "oxygenSaturation" || key === "heartRate") {
              if (d.kind !== "parameters") return;
              const oxygen = key === "oxygenSaturation";
              return {
                values: oxygen
                  ? Uint8Array.of(d.spo2Raw)
                  : Uint16Array.of(d.pulseRateRaw),
                invalid: Uint8Array.of(
                  (oxygen ? d.invalid.oxygen : d.invalid.pulse) ? 1 : 0,
                ),
                outsideDocumentedRange: Uint8Array.of(
                  (
                    oxygen
                      ? d.outsideDocumentedRange.oxygen
                      : d.outsideDocumentedRange.pulse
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
                    values: Uint8Array.of(d.waveRaw),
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
                        system: "viatom/vtm20f-report",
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
    ViatomVtm20fConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:vtm20f",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomVtm20f({ ...o, signal }),
  });
}
