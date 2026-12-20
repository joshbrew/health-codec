import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { createSensel } from "./client.js";
import {
  SenselError,
  type SenselOptions,
  type SenselMapping,
  type SenselConnection,
  type SenselReading,
  type SenselMetadata,
  type SenselForce,
  type SenselAcceleration,
  type SenselFrame,
} from "./types.js";
type Keys<M> = {
  [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type SenselData<K> = K extends "force"
  ? SenselForce
  : K extends "accelerometer"
    ? SenselAcceleration
    : K extends "events"
      ? HealthEventBatch<SenselReading>
      : K extends "profile"
        ? SenselMetadata
        : SenselFrame;
export type SenselRoutes<M> = {
  readonly [K in Keys<M>]: PullRoute<SenselConnection, SenselReading> & {
    select(r: SenselReading): SenselData<K>;
  };
};
/** Device-native force image/contact data and acceleration counts. No kPa getter is fabricated from the force grid. */
export function senselDevice<const M extends SenselMapping>(
  mapping: M,
  input: Omit<SenselOptions, "signal">,
) {
  const o = { ...input, source: createSource(input.source) },
    selected = { ...mapping };
  if (
    !Object.keys(selected).length ||
    Object.entries(selected).some(
      ([k, v]) =>
        !["force", "accelerometer", "activity", "events", "profile"].includes(
          k,
        ) || v !== true,
    ) ||
    (selected.force && !(o.contentMask & 5)) ||
    (selected.accelerometer && !(o.contentMask & 8)) ||
    (selected.events && !(o.contentMask & 4))
  )
    throw new SenselError("input");
  const routes = Object.fromEntries(
    Object.keys(selected).map((k) => [
      k,
      {
        read: async (c: SenselConnection) =>
          k === "profile"
            ? {
                kind: "profile",
                source: o.source,
                receivedTimeMs: Date.now(),
                index: c.stats().frames,
                metadata: c.metadata(),
              }
            : c.read(),
        select: (r: SenselReading) => {
          if (k === "profile")
            return r.kind === "profile" ? r.metadata : undefined;
          if (r.kind !== "frame") return;
          if (k === "activity") return r.frame;
          if (k === "force")
            return {
              image: r.frame.forceImage,
              contacts: r.frame.contacts,
              clock: r.clock,
            };
          if (k === "accelerometer")
            return {
              values: r.frame.accelerometer!,
              unit: "native-count",
              clock: r.clock,
            };
          return {
            data: {
              events: (r.frame.contacts ?? []).map((c) => ({
                clock: r.clock,
                code: { system: "sensel/contact-state", value: c.state },
                channel: c.id,
              })),
            },
            raw: [r],
            done: false,
          };
        },
      },
    ]),
  ) as SenselRoutes<M>;
  return pullDevice<
    Record<string, never>,
    SenselConnection,
    SenselReading,
    SenselRoutes<M>
  >({
    id: "sensel:morph",
    transport: o.source.transport,
    routes,
    connect: (_input, signal) => createSensel({ ...o, signal }),
  });
}
