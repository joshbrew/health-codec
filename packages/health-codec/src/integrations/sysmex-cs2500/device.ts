import type {
  SysmexCs2500Profile,
  SysmexCs2500DefaultProfile,
} from "./profiles.js";
import { pullDevice } from "../../api/pull.js";
import { AstmError } from "../astm/types.js";
import type { AstmPort } from "../astm/client.js";
import {
  connectSysmexCs2500,
  cs2500Options,
  type SysmexCs2500Options,
  type SysmexCs2500Connection,
  type SysmexCs2500Batch,
} from "./client.js";
/** Common startup cancellation only. Endpoint,source,mode and receiver policy are
 * pinned in factory options and cannot be replaced by a setup request. */
export interface SysmexCs2500Setup {
  readonly signal?: AbortSignal;
}
/** One native message per common getEvents()/stream('events') call. Select every
 * assay,QC,CAL/LOT and attachment reference from that same report. The exact native
 * connection/port,diagnostics and original cleanup receipt remain on .api. */
export function sysmexCs2500Device<
  P extends AstmPort = AstmPort,
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
>(input: SysmexCs2500Options<P, Q>) {
  const options = cs2500Options<P, Q>(input);
  return pullDevice<
    SysmexCs2500Setup,
    SysmexCs2500Connection<P, Q>,
    SysmexCs2500Batch<Q>,
    {
      events: {
        read: (
          c: SysmexCs2500Connection<P, Q>,
        ) => Promise<SysmexCs2500Batch<Q>>;
        select: (b: SysmexCs2500Batch<Q>) => SysmexCs2500Message<Q>;
      };
    }
  >({
    id: options.profile.replace("sysmex-cs2500-", "sysmex-cs2500:"),
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (
        !setup ||
        typeof setup !== "object" ||
        Array.isArray(setup) ||
        Reflect.ownKeys(setup).some((key) => key !== "signal")
      )
        throw new AstmError("ownership");
      const request = Object.getOwnPropertyDescriptor(setup, "signal");
      if (
        request &&
        (!("value" in request) ||
          (request.value !== undefined &&
            !(request.value instanceof AbortSignal)))
      )
        throw new AstmError("input");
      const signals = [
        signal,
        ...(options.signal ? [options.signal] : []),
        ...(request?.value ? [request.value as AbortSignal] : []),
      ];
      return connectSysmexCs2500<P, Q>({
        ...options,
        signal: signals.length === 1 ? signal : AbortSignal.any(signals),
      });
    },
  });
}
import type { SysmexCs2500Message } from "./models.js";
