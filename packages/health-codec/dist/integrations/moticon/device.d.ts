import { type PullRoute } from "../../api/pull.js";
import type { HealthEventBatch } from "../../api/types.js";
import { type MoticonMapping, type MoticonReading, type MoticonSignal, type MoticonBatch, type MoticonHeader, type MoticonTextOptions, type MoticonTextInput, type MoticonTextConnection, type MoticonUdpOptions, type MoticonUdpConnection } from "./types.js";
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
export type MoticonData<K> = K extends "activity" ? MoticonBatch : K extends "profile" ? MoticonHeader : K extends "events" ? HealthEventBatch<MoticonReading> : MoticonSignal;
export type MoticonRoutes<M, C> = {
    readonly [K in Keys<M>]: PullRoute<C, MoticonReading> & {
        select(r: MoticonReading): MoticonData<K>;
    };
};
export interface MoticonTextDeviceOptions extends Omit<MoticonTextOptions, "signal"> {
    /** Host grants an input; remote setup cannot supply a path. Custom BinaryFileSource external handles remain host-owned. */
    readonly open: (signal: AbortSignal) => MoticonTextInput | Promise<MoticonTextInput>;
}
/** File export rows share one common cursor; getActivity contains all channels/COP/events. getProfile does not advance it. */
export declare function moticonTextDevice<const M extends MoticonMapping>(mapping: M, input: MoticonTextDeviceOptions): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, MoticonTextConnection, MoticonReading, MoticonRoutes<M, MoticonTextConnection>>;
/** Open one passive desktop UDP feed. Config changes with an equal-width layout cannot be detected; pin/recheck the sender preview. */
export declare function connectMoticonUdp(input: MoticonUdpOptions): Promise<MoticonUdpConnection>;
/** Same selected getters and native .api connection as recorded files; no direct BLE,device control or private protobuf SDK is claimed. */
export declare function moticonUdpDevice<const M extends MoticonMapping>(mapping: M, input: Omit<MoticonUdpOptions, "signal">): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, MoticonUdpConnection, MoticonReading, MoticonRoutes<M, MoticonUdpConnection>>;
export {};
