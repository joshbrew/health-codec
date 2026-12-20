import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { snapshotLpm311, createViatomLpm311 } from "./native.js";
import type {
  ViatomLpm311Connection,
  ViatomLpm311DeviceOptions,
  ViatomLpm311Reading,
  ViatomLpm311Data,
  ViatomLpm311Metadata,
} from "./types.js";
export interface ViatomLpm311Mapping {
  /** Complete source lipid panel with reported analytes, separate SDK calculations, raw text and local date. */ readonly lipids?: true;
  /** Same FIFO;one event per original44-byte record, full native/raw report retained. */ readonly events?: true;
  /** Static selected model/profile/limits. No native serial or data query invented. */ readonly profile?: true;
}
type Reading =
  | ViatomLpm311Reading
  | { readonly kind: "lpm311-profile"; readonly profile: ViatomLpm311Metadata };
type Data<K> = K extends "lipids"
  ? ViatomLpm311Data
  : K extends "events"
    ? HealthEventBatch<ViatomLpm311Reading>
    : ViatomLpm311Metadata;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomLpm311Connection, Reading> & {
    select(r: Reading): Data<K> | undefined;
  };
};
/** Familiar typed getLipids/events/profile and canonical .api.connection(),one retained source FIFO. */
export function viatomLpm311Device<const M extends ViatomLpm311Mapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomLpm311Mapping>, never>,
  input: ViatomLpm311DeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["lipids", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotLpm311(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: async (c: ViatomLpm311Connection): Promise<Reading | null> =>
            key === "profile"
              ? { kind: "lpm311-profile", profile: c.metadata() }
              : c.read(),
          select: (r: Reading): unknown =>
            r.kind === "lpm311-profile"
              ? r.profile
              : key === "lipids"
                ? r.data
                : {
                    data: {
                      events: [
                        {
                          clock: r.clock,
                          code: {
                            system: "viatom/lpm311-record",
                            value: "lipids",
                          },
                          channel: "lipids",
                        },
                      ],
                    },
                    raw: [r],
                  },
        },
      ]),
    ) as Routes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomLpm311Connection,
    Reading,
    Routes<M>
  >({
    id: "viatom:lpm311",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomLpm311({ ...o, signal }),
  });
}
