import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import type {
  ViatomBp2Mapping,
  ViatomBp2HeartRate,
  ViatomBp2BloodPressure,
} from "../bp2/device.js";
import type { ViatomBp2Wave } from "../bp2/types.js";
import { createViatomLpBp2w, snapshotLpBp2w } from "./native.js";
import type {
  ViatomLpBp2wNativeOptions,
  ViatomLpBp2wConnection,
  ViatomLpBp2wReading,
  ViatomLpBp2wMetadata,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  | ViatomLpBp2wReading
  | { kind: "lpbp2w-profile"; profile: ViatomLpBp2wMetadata };
type Data<K> = K extends "ecg"
  ? ViatomBp2Wave
  : K extends "heartRate"
    ? ViatomBp2HeartRate
    : K extends "bloodPressure"
      ? ViatomBp2BloodPressure
      : K extends "events"
        ? HealthEventBatch<ViatomLpBp2wReading>
        : ViatomLpBp2wMetadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomLpBp2wConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected getters;all live families share one exclusive demand cursor. Full native commands/frames remain on .api.connection(). */
export function viatomLpBp2wDevice<const M extends ViatomBp2Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomBp2Mapping>, never>,
  input: Omit<ViatomLpBp2wNativeOptions, "signal">,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["ecg", "heartRate", "bloodPressure", "events", "profile"].includes(
          k,
        ) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotLpBp2w(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomLpBp2wConnection): Promise<Reading> =>
            key === "profile"
              ? { kind: "lpbp2w-profile", profile: c.metadata() }
              : c.read(),
          select: (reading: Reading): unknown => {
            if (reading.kind === "lpbp2w-profile") return reading.profile;
            const p = reading.data.parameter;
            if (key === "ecg")
              return (p.kind === "ecg-measuring" || p.kind === "ecg-result") &&
                reading.data.wave.sampleCount
                ? reading.data.wave
                : undefined;
            if (key === "bloodPressure")
              return p.kind === "bp-result" ? p : undefined;
            if (key === "heartRate" && p.kind !== "opaque") {
              const ecg = p.kind === "ecg-measuring" || p.kind === "ecg-result";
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
                        system: "viatom/lpbp2w-parameter",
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
    ViatomLpBp2wConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:lpbp2w-sdk139-rt",
    transport: o.source.transport,
    routes,
    connect: (_values, signal) => createViatomLpBp2w({ ...o, signal }),
  });
}
