import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomAirBp, snapshotAirBp } from "./native.js";
import type {
  ViatomAirBpOptions,
  ViatomAirBpConnection,
  ViatomAirBpReading,
  ViatomAirBpMetadata,
  ViatomAirBpPressure,
  ViatomAirBpResult,
} from "./types.js";
export interface ViatomAirBpMapping {
  readonly pressure?: true;
  readonly bloodPressure?: true;
  readonly heartRate?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomAirBpHeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "measurement-result";
  readonly validity: "not-specified";
  readonly clockBasis: "device-civil";
  readonly calendar: ViatomAirBpResult["calendar"];
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  ViatomAirBpReading | { kind: "airbp-profile"; profile: ViatomAirBpMetadata };
type Data<K> = K extends "pressure"
  ? ViatomAirBpPressure
  : K extends "bloodPressure"
    ? ViatomAirBpResult
    : K extends "heartRate"
      ? ViatomAirBpHeartRate
      : K extends "events"
        ? HealthEventBatch<ViatomAirBpReading>
        : ViatomAirBpMetadata;
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomAirBpConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected pressure/BP/result-pulse/events/profile getters on one passive device cursor.
 * getBloodPressure waits for a NEW native result,never starts a measurement or substitutes current cuff pressure.
 * Other packet types skipped by one getter are counted;use events/native read to retain every message.
 */
export function viatomAirBpDevice<const M extends ViatomAirBpMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAirBpMapping>, never>,
  input: Omit<ViatomAirBpOptions, "signal">,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        ![
          "pressure",
          "bloodPressure",
          "heartRate",
          "events",
          "profile",
        ].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotAirBp(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomAirBpConnection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "airbp-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "airbp-profile") return r.profile;
            if (key === "pressure")
              return r.data.kind === "pressure" ? r.data : undefined;
            if (key === "bloodPressure")
              return r.data.kind === "result" ? r.data : undefined;
            if (key === "heartRate")
              return r.data.kind === "result"
                ? {
                    values: Uint16Array.of(r.data.pulseRate),
                    unit: "bpm",
                    origin: "measurement-result",
                    validity: "not-specified",
                    clockBasis: "device-civil",
                    calendar: r.data.calendar,
                  }
                : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/airbp-command",
                        value: r.frame.command,
                      },
                      channel: r.data.kind,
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
    ViatomAirBpConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:airbp-sdk139",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) => createViatomAirBp({ ...o, signal }),
  });
}
