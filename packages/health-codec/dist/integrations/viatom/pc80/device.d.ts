import { type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import type { ViatomPc80NativeOptions, ViatomPc80NativeTools, ViatomPc80NativeMetadata } from "./native-types.js";
import type { ViatomPc80FeedOptions, ViatomPc80Reading, ViatomPc80Wave, ViatomPc80Packet, ViatomPc80DecodeOptions } from "./types.js";
export type ViatomPc80DeviceNativeOptions = Omit<ViatomPc80NativeOptions, "signal"> & Pick<ViatomPc80FeedOptions, "calibration" | "maxChunkBytes" | "maxChunksPerRead"> & {
    readonly open?: never;
};
export type ViatomPc80DeviceOptions = ViatomPc80FeedOptions | ViatomPc80DeviceNativeOptions;
export interface ViatomPc80Metadata {
    readonly profile: "pc80b-150hz-v1";
    readonly deviceId: string;
    readonly info: Extract<ViatomPc80Packet, {
        kind: "info";
    }> | null;
    readonly transfer: Extract<ViatomPc80Packet, {
        kind: "transfer";
    }> | null;
    readonly transferMode: NonNullable<ViatomPc80DecodeOptions["transferMode"]>;
    readonly sampleRateHz: null;
    readonly documentedNominalRateHz: 150;
    readonly nativeAckOwner: "host-provider" | "health-codec";
    readonly nativeSession: ViatomPc80NativeMetadata | null;
}
type Metadata<O> = ViatomPc80Metadata & (O extends ViatomPc80DeviceNativeOptions ? {
    readonly nativeAckOwner: "health-codec";
    readonly nativeSession: ViatomPc80NativeMetadata;
} : {
    readonly nativeAckOwner: "host-provider";
    readonly nativeSession: null;
});
type Reading = ViatomPc80Reading | {
    readonly kind: "pc80-profile";
    readonly metadata: ViatomPc80Metadata;
};
interface ViatomPc80ConnectionBase<O> {
    readonly closed: boolean;
    metadata(): Metadata<O>;
    read(): Promise<ViatomPc80Reading | null>;
    stats(): {
        readonly readings: number;
        readonly pendingFrames: number;
        readonly pendingBytes: number;
        readonly discardedFrames: number;
        readonly discardedPartialBytes: number;
    };
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export type ViatomPc80Connection<O extends ViatomPc80DeviceOptions = ViatomPc80FeedOptions> = ViatomPc80ConnectionBase<O> & (O extends ViatomPc80DeviceNativeOptions ? ViatomPc80NativeTools : Record<never, never>);
type Mapping = {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly events?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Data<K, O> = K extends "ecg" ? ViatomPc80Wave : K extends "profile" ? Metadata<O> : K extends "events" ? HealthEventBatch<ViatomPc80Reading> : {
    readonly values: Uint8Array;
    readonly invalid: Uint8Array;
    readonly unit: "bpm";
    readonly clockBasis: "host-receipt";
};
type Routes<M, O extends ViatomPc80DeviceOptions> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPc80Connection<O>, Reading> & {
        select(r: Reading): Data<K, O> | undefined;
    };
};
/** Canonical PC80 factory for authorized host feeds or explicit native continuous/opt-in fixed SCP sessions.
 * Native mode owns pinned INFO/serial verification and ACKs;host-feed mode retains its provider's own workflow.
 */
export declare function viatomPc80Device<const M extends Mapping, const O extends ViatomPc80DeviceOptions>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: O): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPc80Connection<O>, Reading, Routes<M, O>>;
export {};
