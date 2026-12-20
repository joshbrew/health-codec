import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { createViatomAoj20a, snapshotAoj20a } from "./native.js";
import type {
  ViatomAoj20aOptions,
  ViatomAoj20aConnection,
  ViatomAoj20aMetadata,
  ViatomAoj20aReading,
  ViatomAoj20aDeviceError,
  ViatomAoj20aTemperature,
} from "./types.js";
export interface ViatomAoj20aMapping {
  readonly temperature?: true;
  readonly events?: true;
  readonly profile?: true;
}
type Reading =
  | ViatomAoj20aReading
  | {
      readonly kind: "aoj20a-profile";
      readonly source: ViatomAoj20aOptions["source"];
      readonly profile: ViatomAoj20aMetadata;
    };
export type ViatomAoj20aData<K> = K extends "temperature"
  ? ViatomAoj20aTemperature | ViatomAoj20aDeviceError
  : K extends "events"
    ? ViatomAoj20aDeviceError
    : ViatomAoj20aMetadata;
export type ViatomAoj20aRoutes<M> = {
  readonly [K in keyof M]: PullRoute<ViatomAoj20aConnection, Reading> & {
    select(r: Reading): ViatomAoj20aData<K> | undefined;
  };
};
/** Selected familiar getters and native .api.connection(). One passive FIFO; measurement errors are explicit temperature-result variants,never fake numbers. */
export function viatomAoj20aDevice<const M extends ViatomAoj20aMapping>(
  mapping: M & Record<Exclude<keyof M, keyof ViatomAoj20aMapping>, never>,
  input: Omit<ViatomAoj20aOptions, "signal">,
) {
  if (
    !mapping ||
    !Object.keys(mapping).length ||
    Object.entries(mapping).some(
      ([k, v]) =>
        !["temperature", "events", "profile"].includes(k) || v !== true,
    )
  )
    throw new ViatomError("input");
  const o = snapshotAoj20a(input),
    routes = Object.fromEntries(
      Object.keys(mapping).map((k) => [
        k,
        {
          read: async (c: ViatomAoj20aConnection): Promise<Reading | null> =>
            k === "profile"
              ? {
                  kind: "aoj20a-profile",
                  source: o.source,
                  profile: c.metadata(),
                }
              : c.read(),
          select: (r: Reading) =>
            k === "profile"
              ? r.kind === "aoj20a-profile"
                ? r.profile
                : undefined
              : r.kind === "aoj20a-live"
                ? k === "temperature" || r.data.kind === "device-error"
                  ? r.data
                  : undefined
                : undefined,
        },
      ]),
    ) as ViatomAoj20aRoutes<M>;
  return pullDevice<
    Record<string, never>,
    ViatomAoj20aConnection,
    Reading,
    ViatomAoj20aRoutes<M>
  >({
    id: "viatom:aoj20a",
    transport: o.source.transport,
    routes,
    connect: (_input, signal) => createViatomAoj20a({ ...o, signal }),
  });
}
