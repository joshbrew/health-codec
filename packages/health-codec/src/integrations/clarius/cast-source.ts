import { pullDevice } from "../../api/pull.js";
import { LocalDeviceError as E } from "../../api/callback.js";
import { castRoutes } from "./cast-device.js";
import type { ClariusCastHost, ClariusCastEvent } from "./cast-types.js";
export interface ClariusCastSource extends ClariusCastHost {
  /** One demand removes one owned event from the host's bounded native queue. Null is an empty pull, not EOF. */
  read(): Promise<ClariusCastEvent | null>;
}
export type ClariusCastPullRoutes<C extends ClariusCastSource> = {
  readonly [K in keyof ReturnType<typeof castRoutes>]: {
    readonly read: (connection: C) => Promise<ClariusCastEvent | null>;
    readonly select: ReturnType<typeof castRoutes>[K]["select"];
  };
};
/** Demand-driven native-host route using the same getters/projections as Cast callbacks.
 * Adds no callback ring, background drain, timer acquisition or decoded history. The host owns native queue bounds.
 * Concrete source read/status/cleanup tools remain on .api.connection(). */
export function clariusCastSourceDevice<
  Input,
  C extends ClariusCastSource,
>(options: {
  readonly connect: (input: Input, signal: AbortSignal) => Promise<C>;
}) {
  if (typeof options?.connect !== "function") throw new E("invalid-output");
  const connect = options.connect;
  const routes = Object.fromEntries(
    Object.entries(castRoutes()).map(([k, route]) => [
      k,
      { read: (c: C) => c.read(), select: route.select },
    ]),
  ) as ClariusCastPullRoutes<C>;
  return pullDevice<Input, C, ClariusCastEvent, typeof routes>({
    id: "clarius:cast13.1-source",
    transport: "native",
    routes,
    connect,
    validate(c) {
      if (c.headerVersion !== "13.1.0") throw new E("invalid-output");
    },
  });
}
