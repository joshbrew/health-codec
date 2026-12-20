import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotBioland, createViatomBioland } from "./native.js";
import type {
  ViatomBiolandDeviceOptions,
  ViatomBiolandConnection,
  ViatomBiolandReading,
  ViatomBiolandGlucose,
  ViatomBiolandData,
  ViatomBiolandMetadata,
} from "./types.js";
export interface ViatomBiolandMapping {
  readonly glucose?: true;
  readonly events?: true;
  readonly profile?: true;
}
/** A source no-data report remains a typed variant;never a zero or missing glucose value. */
export type ViatomBiolandGlucoseResult =
  ViatomBiolandGlucose | Extract<ViatomBiolandData, { kind: "no-data" }>;
type Reading =
  | ViatomBiolandReading
  | {
      readonly kind: "bioland-profile";
      readonly source: ViatomBiolandDeviceOptions["source"];
      readonly profile: ViatomBiolandMetadata;
    };
type Data<K> = K extends "glucose"
  ? ViatomBiolandGlucoseResult
  : K extends "events"
    ? HealthEventBatch<ViatomBiolandReading>
    : ViatomBiolandMetadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomBiolandConnection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar selected passive getGlucose/events/profile with full native .api.connection() tools. One FIFO;getters never generate a clock or command. */
export function viatomBiolandDevice<const M extends ViatomBiolandMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomBiolandMapping>, never>,
  input: ViatomBiolandDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["glucose", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotBioland(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomBiolandConnection): Promise<Reading | null> =>
            key === "profile"
              ? {
                  kind: "bioland-profile",
                  source: o.source,
                  profile: c.metadata(),
                }
              : c.read(),
          select: (r: Reading): unknown => {
            if (r.kind === "bioland-profile") return r.profile;
            const d = r.data;
            if (key === "glucose")
              return d.kind === "glucose" || d.kind === "no-data"
                ? d
                : undefined;
            if (key === "events")
              return {
                data: {
                  events: [
                    {
                      clock: r.clock,
                      code: {
                        system: "viatom/bioland-bgm-message",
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
    ViatomBiolandConnection,
    Reading,
    Routes<M>
  >({
    id: "viatom:bioland-bgm",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomBioland({ ...o, signal }),
  });
}
