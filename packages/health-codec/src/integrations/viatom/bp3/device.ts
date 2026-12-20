import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import type {
  ViatomBp2Mapping,
  ViatomBp2HeartRate,
  ViatomBp2BloodPressure,
} from "../bp2/device.js";
import type { ViatomBp3Wave } from "./types.js";
import { createViatomBp3, snapshotBp3 } from "./native.js";
import type {
  ViatomBp3NativeOptions,
  ViatomBp3Connection,
  ViatomBp3Reading,
  ViatomBp3Metadata,
} from "./types.js";
export interface ViatomBp3Mapping extends ViatomBp2Mapping {
  readonly pressure?: true;
}
export interface ViatomBp3Pressure {
  readonly pressureRaw: number;
  readonly sdkPressure: number;
  readonly pressureUnit: "native";
  readonly phase: "bp-measuring" | "bp-result" | "bp-ecg-measuring";
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  ViatomBp3Reading | { kind: "bp3-profile"; profile: ViatomBp3Metadata };
type Data<K> = K extends "pressure"
  ? ViatomBp3Pressure
  : K extends "ecg"
    ? ViatomBp3Wave
    : K extends "heartRate"
      ? ViatomBp2HeartRate
      : K extends "bloodPressure"
        ? ViatomBp2BloodPressure
        : K extends "events"
          ? HealthEventBatch<ViatomBp3Reading>
          : ViatomBp3Metadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomBp3Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected getters;all live families share one exclusive demand cursor. Full native commands/frames remain on .api.connection(). */
export function viatomBp3Device<const M extends ViatomBp3Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomBp3Mapping>, never>,
  input: Omit<ViatomBp3NativeOptions, "signal">,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "pressure",
          "ecg",
          "heartRate",
          "bloodPressure",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotBp3(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomBp3Connection): Promise<Reading> =>
            key === "profile"
              ? { kind: "bp3-profile", profile: c.metadata() }
              : c.read(),
          select: (reading: Reading): unknown => {
            if (reading.kind === "bp3-profile") return reading.profile;
            const p = reading.data.parameter;
            if (key === "pressure")
              return p.kind === "bp-measuring" ||
                p.kind === "bp-result" ||
                p.kind === "bp-ecg-measuring"
                ? {
                    pressureRaw: p.pressureRaw,
                    sdkPressure: p.sdkPressure,
                    pressureUnit: p.pressureUnit,
                    phase: p.kind,
                  }
                : undefined;
            if (key === "ecg")
              return (p.kind === "ecg-measuring" ||
                p.kind === "ecg-result" ||
                p.kind === "bp-ecg-measuring") &&
                reading.data.wave.sampleCount
                ? reading.data.wave
                : undefined;
            if (key === "bloodPressure")
              return p.kind === "bp-result" ? p : undefined;
            if (key === "heartRate" && p.kind !== "opaque") {
              const ecg =
                p.kind === "ecg-measuring" ||
                p.kind === "ecg-result" ||
                p.kind === "bp-ecg-measuring";
              return {
                values: Uint16Array.of(ecg ? p.heartRate : p.pulseRate),
                unit: "bpm",
                origin: ecg ? "ecg" : "pulse",
                validity: "not-specified",
                clockBasis: "host-receipt",
              };
            }
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: reading.clock,
                      code: {
                        system: "viatom/bp3-parameter",
                        value: p.type,
                      },
                      channel: p.kind,
                    },
                  ],
                },
                raw: [reading],
              };
          },
        },
      ]),
    ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomBp3Connection,
    Reading,
    Routes<M>
  >({
    id: "viatom:bp3-sdk139-rt",
    transport: o.source.transport,
    routes,
    connect: (_values, signal) => createViatomBp3({ ...o, signal }),
  });
}
