import { type PullRoute } from "../../api/pull.js";
import { type AmtiBsfFile, type AmtiBsfBatch, type AmtiBsfHeader } from "./types.js";
export type AmtiForceUnit = "N" | "kN" | "lbf" | "kgf";
export type AmtiTorqueUnit = "N*m" | "N*mm" | "lbf*in" | "lbf*ft";
/** Explicit host assertion of the stored column's meaning. No unit conversion,
 * native instrument-channel remapping or calibration is implied. */
export interface AmtiBsfColumn<Unit extends string = string> {
    readonly column: number;
    readonly unit: Unit;
    readonly axis?: string;
}
export interface AmtiBsfMapping {
    readonly activity?: true;
    readonly profile?: true;
    readonly force?: readonly AmtiBsfColumn<AmtiForceUnit>[];
    readonly torque?: readonly AmtiBsfColumn<AmtiTorqueUnit>[];
}
export type AmtiBsfDeviceConnection = Omit<AmtiBsfFile, "close"> & {
    close(): unknown;
};
export interface AmtiBsfDeviceOptions<Input, C extends AmtiBsfDeviceConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
/** Zero-copy native matrix plus explicit selected column descriptors. Read a
 * selected value as values[row*stride+channels[index].column]. Other columns
 * remain native and are not assigned the selected unit. */
export interface AmtiBsfSignal<Unit extends string = string> {
    readonly source: AmtiBsfBatch["source"];
    readonly header: AmtiBsfHeader;
    readonly rowStart: number;
    readonly rows: number;
    readonly stride: number;
    readonly values: Float64Array;
    readonly finite: Uint8Array;
    readonly channels: readonly AmtiBsfColumn<Unit>[];
    readonly done: boolean;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Unit<M, K extends keyof M> = M[K] extends readonly AmtiBsfColumn<infer U>[] ? U : never;
export type AmtiBsfRoutes<C extends AmtiBsfDeviceConnection, M> = {
    readonly [K in Keys<M>]: PullRoute<C, AmtiBsfBatch | AmtiBsfHeader> & {
        read(c: C): Promise<K extends "profile" ? AmtiBsfHeader : AmtiBsfBatch>;
        select(r: K extends "profile" ? AmtiBsfHeader : AmtiBsfBatch): K extends "profile" ? AmtiBsfHeader : K extends "activity" ? AmtiBsfBatch : AmtiBsfSignal<Unit<M, K>>;
    };
};
/** Familiar typed getters over one finite recording cursor. Profile does not
 * consume rows;activity retains the whole batch. Concrete native .api methods
 * remain visible. Force/torque mappings declare stored semantics,never convert. */
export declare function amtiBsfDevice<const M extends AmtiBsfMapping, Input, C extends AmtiBsfDeviceConnection>(mapping: M, options: AmtiBsfDeviceOptions<Input, C>): import("../../api/pull.js").PullDeviceDefinition<Input, C, AmtiBsfBatch | AmtiBsfHeader, AmtiBsfRoutes<C, M>>;
export {};
