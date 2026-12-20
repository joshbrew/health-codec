import { pullDevice } from "../../api/pull.js";
import { AstmError } from "../astm/types.js";
import {
  connectAtellica,
  type AtellicaOptions,
  type AtellicaConnection,
  type AtellicaBatch,
} from "./client.js";
/** One ordered laboratory-report reader. getEvents/stream('events') yields each complete typed H...L message once.
 * Select every desired result/QC/comment from this same message with atellicaResults;no per-assay polling or hidden replay caches.
 * Full connection/stats/close report remain under .api;source,port,mode and policy are pinned by the host factory.
 */
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type AtellicaDeviceOptions = WithoutSignal<AtellicaOptions>;
export function atellicaDevice(input: AtellicaDeviceOptions) {
  const options = { ...input, source: { ...input.source } };
  return pullDevice<
    Record<string, never>,
    AtellicaConnection,
    AtellicaBatch,
    {
      events: {
        read: (c: AtellicaConnection) => Promise<AtellicaBatch>;
        select: (b: AtellicaBatch) => AtellicaBatch["message"];
      };
    }
  >({
    id: "atellica:lis-rev12",
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new AstmError("ownership");
      return connectAtellica({ ...options, signal });
    },
  });
}
