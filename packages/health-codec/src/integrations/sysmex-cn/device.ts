import { pullDevice } from "../../api/pull.js";
import { AstmError } from "../astm/types.js";
import type { AstmPort } from "../astm/client.js";
import type { SysmexCnModel, SysmexCnMessage } from "./models.js";
import {
  connectSysmexCn,
  cnOptions,
  type SysmexCnOptions,
  type SysmexCnConnection,
  type SysmexCnBatch,
} from "./client.js";
/** Startup cancellation as an own data property only;inherited/accessor signals are
 * rejected. Model,source,port and ACK policy remain factory-pinned. */
export interface SysmexCnSetup {
  readonly signal?: AbortSignal;
}
/** Familiar setup/getEvents/stream/disconnect,one native report cursor. All source
 * result/comment/reference views operate on that same message;native .api retains
 * exact concrete port/socket methods,diagnostics and original cleanup receipt. */
export function sysmexCnDevice<
  P extends AstmPort = AstmPort,
  M extends SysmexCnModel = SysmexCnModel,
>(input: SysmexCnOptions<P, M>) {
  const options = cnOptions(input);
  return pullDevice<
    SysmexCnSetup,
    SysmexCnConnection<P, M>,
    SysmexCnBatch<M>,
    {
      events: {
        read: (c: SysmexCnConnection<P, M>) => Promise<SysmexCnBatch<M>>;
        select: (b: SysmexCnBatch<M>) => SysmexCnMessage<M>;
      };
    }
  >({
    id: "sysmex-cn:9.03:" + options.model,
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (
        !setup ||
        typeof setup !== "object" ||
        Array.isArray(setup) ||
        Reflect.ownKeys(setup).some((k) => k !== "signal")
      )
        throw new AstmError("ownership");
      const request = Object.getOwnPropertyDescriptor(setup, "signal");
      if (!request && "signal" in setup) throw new AstmError("input");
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
      return connectSysmexCn<P, M>({
        ...options,
        signal: signals.length === 1 ? signal : AbortSignal.any(signals),
      });
    },
  });
}
