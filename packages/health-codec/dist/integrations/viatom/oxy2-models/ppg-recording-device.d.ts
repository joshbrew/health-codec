import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import { type ViatomOxy2PpgRecordOptions, type ViatomOxy2PpgRecording, type ViatomOxy2PpgRecordHeader, type ViatomOxy2PpgRecordBlock, type ViatomNativeWordBlock } from "./ppg-recording.js";
export interface ViatomOxy2PpgRecordingDeviceOptions extends ViatomOxy2PpgRecordOptions {
    readonly source: SourceIdentity;
    /** App-owned acquisition. For native files,await full F4/clean link close before returning bytes.
     * Honor the signal;no implicit radio scanning,filesystem reads or native backend loading. */
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    readonly batchWords?: number;
}
export type ViatomOxy2PpgRecordedReading = {
    readonly source: SourceIdentity;
    readonly metadata: ViatomOxy2PpgRecordHeader;
} & ({
    readonly kind: "ppg-recording";
    readonly block: ViatomOxy2PpgRecordBlock;
} | {
    readonly kind: "ppg-recording-profile";
});
type Mapping = {
    readonly ppg?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomOxy2PpgRecording, ViatomOxy2PpgRecordedReading> & {
        select(r: ViatomOxy2PpgRecordedReading): (K extends "ppg" ? ViatomNativeWordBlock : ViatomOxy2PpgRecordHeader) | undefined;
    };
};
/** Finite getPpg/getProfile and streams with raw recorded headers/blocks alongside common data.
 * One native cursor in .api.connection();no duplicate prefetch queue,channel conversion or inferred physiology. */
export declare function viatomOxy2PpgRecordingDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomOxy2PpgRecordingDeviceOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomOxy2PpgRecording, ViatomOxy2PpgRecordedReading, Routes<M>>;
export {};
