import { type PullRoute } from "../../api/pull.js";
import { type TekscanMovieConnection, type TekscanMovieReading, type TekscanMovieHeader } from "./types.js";
export type TekscanPressureUnit = "PSI" | "psi" | "KPa" | "kPa" | "Pa" | "MPa" | "bar" | "mbar" | "N/cm2" | "N/cm²" | "N/mm2" | "N/mm²" | "mmHg";
/** Explicit physical-unit fence. Raw counts remain available through activity/native reads. */
export interface TekscanMovieMapping {
    readonly activity?: true;
    readonly profile?: true;
    readonly pressure?: {
        readonly unit: TekscanPressureUnit;
    };
}
/** Concrete native close receipts may include forced worker cleanup. */
export type TekscanDeviceConnection = Omit<TekscanMovieConnection, "close"> & {
    close(): unknown;
};
export interface TekscanMovieDeviceOptions<Input, C extends TekscanDeviceConnection> {
    readonly connect: (input: Input, signal: AbortSignal) => C | Promise<C>;
}
export interface TekscanPressureReading {
    readonly source: TekscanMovieReading["source"];
    readonly header: TekscanMovieHeader;
    readonly frame: TekscanMovieReading["frame"];
    readonly unit: TekscanPressureUnit;
    readonly done: boolean;
}
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type TekscanMovieRoutes<C extends TekscanDeviceConnection, M> = {
    readonly [K in Keys<M>]: PullRoute<C, TekscanMovieReading | TekscanMovieHeader> & {
        read(c: C): Promise<K extends "profile" ? TekscanMovieHeader : TekscanMovieReading>;
        select(r: K extends "profile" ? TekscanMovieHeader : TekscanMovieReading): K extends "profile" ? TekscanMovieHeader : K extends "pressure" ? TekscanPressureReading : TekscanMovieReading;
    };
};
/** Familiar typed profile/activity/pressure handles over one existing native
 * reader. No prefetch/history/calibration/conversion; profile reads do not advance
 * frames. Returning an iterator leaves the connection open; disconnect owns close.
 * The concrete connector's native methods remain available on .api.connection(). */
export declare function tekscanMovieDevice<const M extends TekscanMovieMapping, Input, C extends TekscanDeviceConnection>(mapping: M, options: TekscanMovieDeviceOptions<Input, C>): import("../../api/pull.js").PullDeviceDefinition<Input, C, TekscanMovieHeader | TekscanMovieReading, TekscanMovieRoutes<C, M>>;
export {};
