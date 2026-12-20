import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotPoctor, createViatomPoctor } from "./native.js";
import type {
  ViatomPoctorDeviceOptions,
  ViatomPoctorConnection,
  ViatomPoctorReading,
  ViatomPoctorGlucose,
  ViatomPoctorMetadata,
} from "./types.js";
export interface ViatomPoctorMapping {
  readonly glucose?: true;
  readonly events?: true;
  readonly profile?: true;
}
type Reading =
  | ViatomPoctorReading
  | {
      readonly kind: "poctor-profile";
      readonly source: ViatomPoctorDeviceOptions["source"];
      readonly profile: ViatomPoctorMetadata;
    };
type Data<K> = K extends "glucose"
  ? ViatomPoctorGlucose
  : K extends "events"
    ? HealthEventBatch<ViatomPoctorReading>
    : ViatomPoctorMetadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomPoctorConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar passive glucose/events/profile getters. Native .api.connection().read() retains all analytes and opaque records on the same FIFO. */
export function viatomPoctorDevice<const M extends ViatomPoctorMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomPoctorMapping>, never>,
  input: ViatomPoctorDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["glucose", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotPoctor(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomPoctorConnection): Promise<Reading | null> =>
            key === "profile"
              ? {
                  kind: "poctor-profile",
                  source: o.source,
                  profile: c.metadata(),
                }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "poctor-profile") return r.profile;
            const d = r.data;
            if (key === "glucose")
              return d.kind === "measurement" && d.analyte === "glucose"
                ? d
                : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/poctor-record",
                        value:
                          d.kind === "measurement"
                            ? (d.typeRaw ?? "unknown-analyte")
                            : "opaque-record",
                      },
                      channel:
                        d.kind === "measurement"
                          ? (d.analyte ?? "unknown")
                          : d.kind,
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
    ViatomPoctorConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:poctor-m3102",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomPoctor({ ...o, signal }),
  });
}
