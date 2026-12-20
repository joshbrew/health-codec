import { createSource } from "../../core/index.js";
import { pullDevice, type PullRoute } from "../../api/pull.js";
import { OpenLifuError as E, type OpenLifuComponent } from "./types.js";
import {
  fields,
  type OpenLifuQueryName,
  type OpenLifuQueryObservation,
} from "./queries.js";
import {
  connectOpenLifu,
  type OpenLifuOptions,
  type OpenLifuConnection,
  type OpenLifuPort,
  type OpenLifuReply,
  type OpenLifuReading,
} from "./client.js";
export interface OpenLifuMapping<C extends OpenLifuComponent> {
  /** Device/module temperature,not body/patient temperature. No automatic sensor sweep. */
  readonly temperature?: C extends "transmitter"
    ? "core" | "ambient"
    : "primary" | "secondary";
  /** Raw version or hardware-ID observation,not an authenticated user/device profile. */
  readonly profile?: "version" | "hardwareId";
}
type Query<C extends OpenLifuComponent, M, K extends keyof M> = Extract<
  K extends "profile"
    ? M[K]
    : M[K] extends string
      ? `${M[K]}Temperature`
      : never,
  OpenLifuQueryName<C>
>;
export type OpenLifuRoutes<
  C extends OpenLifuComponent,
  P extends OpenLifuPort,
  M,
> = {
  readonly [K in keyof M]: PullRoute<
    OpenLifuConnection<C, P>,
    OpenLifuReading<C>
  > & {
    read(
      c: OpenLifuConnection<C, P>,
    ): Promise<OpenLifuReply<C, Query<C, M, K>>>;
    select(
      r: OpenLifuReply<C, Query<C, M, K>>,
    ): OpenLifuQueryObservation<C, Query<C, M, K>>;
  };
};
/** Familiar start({})/getTemperature/getProfile with the complete native session on .api.connection().
 * Only explicitly mapped getters are advertised. All other reviewed reads remain on the native query() API.
 * Setup sends no query;stream demand makes one read request per consumer pull,without interval polling.
 * Host pins source/opener/component here;remote setup/getter input cannot retarget a port or enable control writes. */
export function openLifuDevice<
  const C extends OpenLifuComponent,
  P extends OpenLifuPort,
  const M extends OpenLifuMapping<NoInfer<C>>,
>(input: Omit<OpenLifuOptions<C, P>, "signal">, mapping: M) {
  const o = fields(input, [
    "component",
    "source",
    "openPort",
    "timeoutMs",
    "closeTimeoutMs",
    "maxChunkBytes",
    "maxPayloadBytes",
    "initialPacketId",
    "maxUnmatchedPackets",
    "onPacket",
  ]);
  const identity = fields(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport",
  ]);
  const options = Object.freeze({
    ...o,
    source: createSource(
      identity as unknown as OpenLifuOptions<C, P>["source"],
    ),
  }) as unknown as Omit<OpenLifuOptions<C, P>, "signal">;
  if (
    !["console", "transmitter"].includes(options.component) ||
    typeof options.openPort !== "function"
  )
    throw new E("input");
  const m = fields(mapping, ["temperature", "profile"]);
  if (
    !Object.keys(m).length ||
    (m.profile !== undefined &&
      !["version", "hardwareId"].includes(m.profile as string)) ||
    (Object.hasOwn(m, "temperature") &&
      !(
        options.component === "transmitter"
          ? ["core", "ambient"]
          : ["primary", "secondary"]
      ).includes(m.temperature as string)) ||
    (Object.hasOwn(m, "profile") && m.profile === undefined)
  )
    throw new E("input");
  const routes = Object.fromEntries(
    Object.entries(m).map(([key, value]) => {
      const name = (
        key === "temperature" ? `${value}Temperature` : value
      ) as OpenLifuQueryName<C>;
      return [
        key,
        {
          read: (c: OpenLifuConnection<C, P>) =>
            (
              c.query as unknown as (
                n: OpenLifuQueryName<C>,
              ) => Promise<OpenLifuReply<C, OpenLifuQueryName<C>>>
            )(name),
          select: (r: OpenLifuReply<C, OpenLifuQueryName<C>>) => r.observation,
        },
      ];
    }),
  ) as OpenLifuRoutes<C, P, M>;
  return pullDevice<
    Record<string, never>,
    OpenLifuConnection<C, P>,
    OpenLifuReading<C>,
    OpenLifuRoutes<C, P, M>
  >({
    id: `openlifu:${options.component}`,
    transport: options.source.transport,
    routes,
    connect(setup, signal) {
      fields(setup, []);
      return connectOpenLifu({ ...options, signal });
    },
    validate(c) {
      if (c.component !== options.component) throw new E("ownership");
    },
  });
}
