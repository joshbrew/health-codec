import { pullDevice } from "../../api/pull.js";
import { AstmError } from "../astm/types.js";
import {
  connectCobasC311,
  type CobasC311Options,
  type CobasC311Connection,
  type CobasC311Batch,
} from "./client.js";
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type CobasC311DeviceOptions = WithoutSignal<CobasC311Options>;
/** One common report cursor. getEvents()/stream('events') yields a complete typed report;
 * select all assays,QC,comments and native M records from that same message. Native
 * connection,diagnostics and close report remain under .api. Setup cannot retarget the host.
 */
export function cobasC311Device(input: CobasC311DeviceOptions) {
  const options = { ...input, source: { ...input.source } };
  return pullDevice<
    Record<string, never>,
    CobasC311Connection,
    CobasC311Batch,
    {
      events: {
        read: (c: CobasC311Connection) => Promise<CobasC311Batch>;
        select: (b: CobasC311Batch) => CobasC311Batch["message"];
      };
    }
  >({
    id: "cobas-c311:new-mode-v1.3",
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new AstmError("ownership");
      return connectCobasC311({ ...options, signal });
    },
  });
}
