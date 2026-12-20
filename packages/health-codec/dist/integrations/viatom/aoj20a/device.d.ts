import { type PullRoute } from "../../../api/pull.js";
import type { ViatomAoj20aOptions, ViatomAoj20aConnection, ViatomAoj20aMetadata, ViatomAoj20aReading, ViatomAoj20aDeviceError, ViatomAoj20aTemperature } from "./types.js";
export interface ViatomAoj20aMapping {
    readonly temperature?: true;
    readonly events?: true;
    readonly profile?: true;
}
type Reading = ViatomAoj20aReading | {
    readonly kind: "aoj20a-profile";
    readonly source: ViatomAoj20aOptions["source"];
    readonly profile: ViatomAoj20aMetadata;
};
export type ViatomAoj20aData<K> = K extends "temperature" ? ViatomAoj20aTemperature | ViatomAoj20aDeviceError : K extends "events" ? ViatomAoj20aDeviceError : ViatomAoj20aMetadata;
export type ViatomAoj20aRoutes<M> = {
    readonly [K in keyof M]: PullRoute<ViatomAoj20aConnection, Reading> & {
        select(r: Reading): ViatomAoj20aData<K> | undefined;
    };
};
/** Selected familiar getters and native .api.connection(). One passive FIFO; measurement errors are explicit temperature-result variants,never fake numbers. */
export declare function viatomAoj20aDevice<const M extends ViatomAoj20aMapping>(mapping: M & Record<Exclude<keyof M, keyof ViatomAoj20aMapping>, never>, input: Omit<ViatomAoj20aOptions, "signal">): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomAoj20aConnection, Reading, ViatomAoj20aRoutes<M>>;
export {};
