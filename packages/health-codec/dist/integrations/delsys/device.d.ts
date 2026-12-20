import type { PullDeviceDefinition, PullRoute } from "../../api/pull.js";
import type { HealthMetric } from "../../api/types.js";
import type { TrignoPort } from "./protocol.js";
import type { TrignoConnection, TrignoBatch, TrignoPortDescriptor } from "./types.js";
export type TrignoMetricMapping = Partial<Record<HealthMetric, TrignoPort>>;
export type TrignoPortBatch<Port extends TrignoPort> = Omit<TrignoBatch, "port" | "portDescriptor"> & {
    readonly port: Port;
    readonly portDescriptor: TrignoPortDescriptor & {
        readonly port: Port;
    };
};
type Routes<Mapping extends TrignoMetricMapping, Connection extends TrignoConnection> = {
    [K in keyof Mapping]: PullRoute<Connection, TrignoBatch> & {
        select: (reading: TrignoBatch) => TrignoPortBatch<Extract<Mapping[K], TrignoPort>>;
    };
};
/** One explicit metric per owned native port. Two independent ports can be read concurrently with one shared base START/STOP.
 * Each port can contain mixed signals;all columns/raw bytes remain available and no port is automatically labelled as a physiological modality. */
export declare function trignoDevice<const Mapping extends TrignoMetricMapping, Input, Connection extends TrignoConnection>(mapping: Mapping, connect: (input: Input, signal: AbortSignal) => Connection | Promise<Connection>): PullDeviceDefinition<Input, Connection, TrignoBatch, Routes<Mapping, Connection>>;
export {};
