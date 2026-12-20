import { type CobasC311Options, type CobasC311Connection, type CobasC311Batch } from "./client.js";
type WithoutSignal<T> = T extends unknown ? Omit<T, "signal"> : never;
export type CobasC311DeviceOptions = WithoutSignal<CobasC311Options>;
/** One common report cursor. getEvents()/stream('events') yields a complete typed report;
 * select all assays,QC,comments and native M records from that same message. Native
 * connection,diagnostics and close report remain under .api. Setup cannot retarget the host.
 */
export declare function cobasC311Device(input: CobasC311DeviceOptions): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, CobasC311Connection, CobasC311Batch, {
    events: {
        read: (c: CobasC311Connection) => Promise<CobasC311Batch>;
        select: (b: CobasC311Batch) => CobasC311Batch["message"];
    };
}>;
export {};
