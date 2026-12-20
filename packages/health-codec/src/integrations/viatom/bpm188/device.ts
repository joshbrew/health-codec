import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomBpm188, snapshotBpm188 } from "./native.js";
import type {
  ViatomBpm188Options,
  ViatomBpm188Connection,
  ViatomBpm188Reading,
  ViatomBpm188Metadata,
  ViatomBpm188Record,
  ViatomBpm188Data,
} from "./types.js";
export interface ViatomBpm188Mapping {
  readonly pressure?: true;
  readonly bloodPressure?: true;
  readonly heartRate?: true;
  readonly events?: true;
  readonly profile?: true;
}
export interface ViatomBpm188HeartRate {
  readonly values: Uint16Array;
  readonly unit: "bpm";
  readonly origin: "measurement-result";
  readonly validity: "not-specified";
  readonly clockBasis: "device-civil";
  readonly calendar: ViatomBpm188Record["calendar"];
}
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Reading =
  | ViatomBpm188Reading
  | {
      readonly kind: "bpm188-profile";
      readonly profile: ViatomBpm188Metadata & {
        readonly selectedDeviceUserId: 0 | 1;
      };
    };
type Data<K> = K extends "pressure"
  ? Extract<ViatomBpm188Data, { kind: "pressure" }>
  : K extends "bloodPressure"
    ? ViatomBpm188Record
    : K extends "heartRate"
      ? ViatomBpm188HeartRate
      : K extends "events"
        ? HealthEventBatch<ViatomBpm188Reading>
        : ViatomBpm188Metadata & { readonly selectedDeviceUserId: 0 | 1 };
type Routes<M> = {
  readonly [K in Keys<M>]: PullRoute<ViatomBpm188Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar live getters;results are explicitly filtered by native user bank in BOTH common data and raw output.
 * Pressure/state/error carry no user ID;the host must establish the active participant. One shared live cursor,no replay.
 */
export function viatomBpm188Device<const M extends ViatomBpm188Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomBpm188Mapping>, never>,
  input: Omit<ViatomBpm188Options, "signal"> & { readonly deviceUserId: 0 | 1 },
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
    ) ||
    ![0, 1].includes(input.deviceUserId)
  )
    throw new ViatomError("input");
  const o = snapshotBpm188(input),
    uid = input.deviceUserId,
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomBpm188Connection): Promise<Reading | null> =>
            key === "profile"
              ? {
                  kind: "bpm188-profile",
                  profile: { ...c.metadata(), selectedDeviceUserId: uid },
                }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "bpm188-profile") return r.profile;
            const d = r.data;
            if (
              (d.kind === "result" || d.kind === "history-record") &&
              d.record.deviceUserIdRaw !== uid
            )
              return;
            if (key === "pressure")
              return d.kind === "pressure" ? d : undefined;
            if (key === "bloodPressure")
              return d.kind === "result" ? d.record : undefined;
            if (key === "heartRate")
              return d.kind === "result"
                ? {
                    values: Uint16Array.of(d.record.pulseRate),
                    unit: "bpm",
                    origin: "measurement-result",
                    validity: "not-specified",
                    clockBasis: "device-civil",
                    calendar: d.record.calendar,
                  }
                : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/bpm188-message",
                        value: r.frame.messageCodeRaw,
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
    ViatomBpm188Connection,
    Reading,
    Routes<M>
  >({
    id: "viatom:bpm188-sdk139",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_values, signal) => createViatomBpm188({ ...o, signal }),
  });
}
