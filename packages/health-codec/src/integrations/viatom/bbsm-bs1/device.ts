import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomBs1, snapshotBs1 } from "./native.js";
import type {
  ViatomBs1DeviceOptions,
  ViatomBs1Connection,
  ViatomBs1Reading,
  ViatomBs1Realtime,
  ViatomBs1Metadata,
} from "./types.js";
export interface ViatomBs1Mapping {
  /** Explicit one-shot live0x02 query; full correlated posture/flags/battery/source counters retained. */ readonly respiration?: true;
  /** Same0x02 query, Celsius projection plus complete original data. */ readonly temperature?: true;
  /** Passive complete native responses, errors and unknown reports; no polling. */ readonly events?: true;
  /** Selected link/profile/limits only; no serial query or authenticated identity claim. */ readonly profile?: true;
}
export interface ViatomBs1Temperature {
  readonly values: Float64Array;
  readonly unit: "Cel";
  readonly realtime: ViatomBs1Realtime;
}
type Reading =
  | ViatomBs1Reading
  | { readonly kind: "bbsm-bs1-profile"; readonly profile: ViatomBs1Metadata };
type Data<K> = K extends "respiration"
  ? ViatomBs1Realtime
  : K extends "temperature"
    ? ViatomBs1Temperature
    : K extends "events"
      ? HealthEventBatch<ViatomBs1Reading>
      : ViatomBs1Metadata;
type Routes<S> = {
  readonly [K in keyof S]: PullRoute<ViatomBs1Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected getters and complete native tools at .api.connection(); no implicit polling or clock writes. */
export function viatomBs1Device<const S extends ViatomBs1Mapping>(
  mapping: S & Record<Exclude<keyof S, keyof ViatomBs1Mapping>, never>,
  input: ViatomBs1DeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["respiration", "temperature", "events", "profile"].includes(k) ||
        v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotBs1(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomBs1Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "bbsm-bs1-profile", profile: c.metadata() }
              : key === "events"
                ? c.read()
                : c.getRtData(),
          select: (r: Reading): unknown => {
            if (r.kind === "bbsm-bs1-profile") return r.profile;
            if (key === "events")
              return {
                done: false,
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/bbsm-bs1",
                        value: r.frame.command,
                      },
                      channel: r.data.kind,
                    },
                  ],
                },
                raw: [r],
              };
            if (r.data.kind !== "realtime") return;
            return key === "respiration"
              ? r.data
              : {
                  values: Float64Array.of(r.data.temperatureCelsius),
                  unit: "Cel",
                  realtime: r.data,
                };
          },
        },
      ]),
    ) as Routes<S>;
  return pullDevice<
    Record<string, never>,
    ViatomBs1Connection,
    Reading,
    Routes<S>
  >({
    id: "viatom:bbsm-bs1",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomBs1({ ...o, signal }),
  });
}
