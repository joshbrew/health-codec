import { type PullRoute } from "../../api/pull.js";
import { type KistlerDatFile, type KistlerDatHeader, type KistlerDatBatch } from "./types.js";
export type KistlerForceUnit = "N" | "kN" | "lbf" | "kgf";
export type KistlerTorqueUnit = "N*m" | "N*mm" | "lbf*in" | "lbf*ft";
/** Host assertion of a stored native channel's meaning. No summation,unit
 * conversion,calibration or net-force/vector derivation is performed. */
export interface KistlerDatChannel<Unit extends string = string> {
    readonly channel: number;
    readonly unit: Unit;
    readonly axis?: string;
}
export interface KistlerDatMapping {
    readonly activity?: true;
    readonly profile?: true;
    readonly force?: readonly KistlerDatChannel<KistlerForceUnit>[];
    readonly torque?: readonly KistlerDatChannel<KistlerTorqueUnit>[];
}
export type KistlerDatDeviceConnection = Omit<KistlerDatFile, "close"> & {
    close(): unknown;
};
export interface KistlerDatDeviceOptions<Input, C extends KistlerDatDeviceConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
/** Shared full native planar matrix. A selected sample is
 * values[channels[index].channel*stride+row],where stride is this batch's rows.
 * Unselected channels do not acquire the selected physical meaning/unit. */
export interface KistlerDatSignal<Unit extends string = string> {
    readonly source: KistlerDatBatch["source"];
    readonly header: KistlerDatHeader;
    readonly rowStart: number;
    readonly rows: number;
    readonly layout: "channel-major";
    readonly stride: number;
    readonly values: Float32Array;
    readonly finite: Uint8Array;
    readonly ranges: KistlerDatBatch["ranges"];
    readonly channels: readonly KistlerDatChannel<Unit>[];
    readonly done: boolean;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Unit<M, K extends keyof M> = M[K] extends readonly KistlerDatChannel<infer U>[] ? U : never;
export type KistlerDatRoutes<C extends KistlerDatDeviceConnection, M> = {
    readonly [K in Keys<M>]: PullRoute<C, KistlerDatBatch | KistlerDatHeader> & {
        read(c: C): Promise<K extends "profile" ? KistlerDatHeader : KistlerDatBatch>;
        select(r: K extends "profile" ? KistlerDatHeader : KistlerDatBatch): K extends "profile" ? KistlerDatHeader : K extends "activity" ? KistlerDatBatch : KistlerDatSignal<Unit<M, K>>;
    };
};
/** Familiar selected getters and complete concrete native .api over one finite
 * cursor. Profile consumes no rows. Activity exposes the original native batch.
 * Force/torque share the full planar arrays;mapping declares stored meaning. */
export declare function kistlerDatDevice<const M extends KistlerDatMapping, Input, C extends KistlerDatDeviceConnection>(mapping: M, options: KistlerDatDeviceOptions<Input, C>): import("../../api/pull.js").PullDeviceDefinition<Input, C, KistlerDatBatch | KistlerDatHeader, KistlerDatRoutes<C, M>>;
export {};
