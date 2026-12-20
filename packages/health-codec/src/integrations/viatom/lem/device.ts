import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { createViatomLem, snapshotLem } from "./native.js";
import type {
  ViatomLemConnection,
  ViatomLemDeviceOptions,
  ViatomLemReading,
  ViatomLemInfo,
  ViatomLemMetadata,
} from "./types.js";
export interface ViatomLemMapping {
  /** Unsolicited full native status/battery/setting/opaque reports; no query or setting write. */ readonly events?: true;
  /** One explicit readonly status query per getter; includes complete current settings and native frame. */ readonly profile?: true;
}
export interface ViatomLemProfile extends ViatomLemMetadata {
  readonly info: ViatomLemInfo;
}
type Data<K> = K extends "events"
  ? HealthEventBatch<ViatomLemReading>
  : ViatomLemProfile;
type Routes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomLemConnection, ViatomLemReading> & {
    select(r: ViatomLemReading, c: ViatomLemConnection): Data<K> | undefined;
  };
};
/** Compact readonly setup; getProfile queries device status, events consumes one unsolicited FIFO. Native queries live on .api.connection(). */
export function viatomLemDevice<const M extends ViatomLemMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomLemMapping>, never>,
  input: ViatomLemDeviceOptions,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) => !["events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotLem(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((key) => [
        key,
        {
          read: (c: ViatomLemConnection) =>
            key === "profile" ? c.getInfo() : c.read(),
          select: (r: ViatomLemReading, c: ViatomLemConnection): unknown => {
            if (key === "profile")
              return r.data.kind === "info"
                ? { ...c.metadata(), info: r.data }
                : undefined;
            return {
              data: {
                events: [
                  {
                    clock: r.clock,
                    code: {
                      system: "viatom/lem1-report",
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
    ViatomLemConnection,
    ViatomLemReading,
    Routes<M>
  >({
    id: "viatom:lem1",
    transport: o.source.transport,
    routes,
    maxSkippedReadings: 4096,
    connect: (_input, signal) => createViatomLem({ ...o, signal }),
  });
}
