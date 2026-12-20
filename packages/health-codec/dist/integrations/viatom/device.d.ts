import type { ViatomRawPpg } from "./oxy-models/raw-ppg.js";
import { type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type ViatomOptions, type ViatomMapping, type ViatomConnection, type ViatomReading, type ViatomSignal, type ViatomRecordOptions, type ViatomRecordHeader, type ViatomRecordReading, type ViatomMetadata, type ViatomWave, type ViatomFamily } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type ViatomData<K, P = ViatomMetadata | ViatomRecordHeader, V = true, R = ViatomRawPpg> = K extends "oxygenSaturation" | "heartRate" ? ViatomSignal<K> : K extends "ppg" ? V extends "raw-optical" ? R : readonly ViatomWave[] : K extends "events" ? HealthEventBatch<ViatomReading> : K extends "profile" ? P : ViatomReading;
export type ViatomRoutes<M, C, P = ViatomMetadata | ViatomRecordHeader> = {
    readonly [K in Keys<M>]: PullRoute<C, ViatomReading> & {
        select(r: ViatomReading): ViatomData<K, P, M[K], C extends {
            getRawPpg(): Promise<infer R>;
        } ? R extends {
            data: infer D;
        } ? D : never : never>;
    };
};
/** Explicit plaintext live commands only;does not authorize encrypted firmware or download sessions. */
export declare function viatomDevice<const M extends ViatomMapping, const F extends ViatomFamily>(mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>, input: Omit<ViatomOptions, "signal"> & {
    family: F;
}): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomConnection<F>, ViatomReading, ViatomRoutes<M, ViatomConnection<F>, ViatomMetadata<F>>>;
/** Internal common projection composition. Product bindings supply the same canonical native client with concrete metadata. */
export declare function viatomLiveDevice<const M extends ViatomMapping, const F extends ViatomFamily, C extends Omit<ViatomConnection<F>, "getConfig">, P extends ViatomMetadata<F>>(mapping: M & Record<Exclude<keyof M, keyof ViatomMapping>, never>, input: Omit<ViatomOptions, "signal"> & {
    family: F;
}, open: (input: ViatomOptions & {
    family: F;
}, signal: AbortSignal) => C): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, ViatomReading, ViatomRoutes<M, C, P>>;
export interface ViatomRecordConnection {
    readonly closed: boolean;
    metadata(): ViatomRecordHeader;
    read(): Promise<ViatomRecordReading>;
    bytes(): Uint8Array;
    close(): Promise<{
        readonly forced: false;
    }>;
}
export interface ViatomRecordingOptions extends ViatomRecordOptions {
    readonly source: ViatomOptions["source"];
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly batchSamples?: number;
}
/** Finite stored oximetry cursor;no sleep-stage/ODI inference and no native sample deduplication. */
export declare function viatomRecordingDevice<const M extends Omit<ViatomMapping, "ppg">>(mapping: M & {
    readonly ppg?: never;
} & Record<Exclude<keyof M, keyof Omit<ViatomMapping, "ppg">>, never>, input: ViatomRecordingOptions): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomRecordConnection, ViatomReading, ViatomRoutes<M, ViatomRecordConnection, ViatomRecordHeader>>;
export {};
