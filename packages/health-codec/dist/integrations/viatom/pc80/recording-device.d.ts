import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import { type ViatomPc80RecordOptions, type ViatomPc80Recording, type ViatomPc80RecordHeader, type ViatomPc80RecordBlock } from "./recording.js";
export interface ViatomPc80RecordingOptions extends ViatomPc80RecordOptions {
    readonly source: SourceIdentity;
    /** Caller-selected/authorized bytes. Abort is checked again after this provider resolves. */
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    /** Finite demand cursor size,default256,max4096 samples. No complete decoded history. */
    readonly batchSamples?: number;
}
export type ViatomPc80RecordedReading = {
    readonly kind: "pc80-recording";
    readonly source: SourceIdentity;
    readonly metadata: ViatomPc80RecordHeader;
    readonly block: ViatomPc80RecordBlock;
} | {
    readonly kind: "pc80-recording-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomPc80RecordHeader;
};
export interface ViatomPc80RecordConnection extends ViatomPc80Recording {
    read(): Promise<ViatomPc80RecordedReading>;
}
type Mapping = {
    readonly ecg?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPc80RecordConnection, ViatomPc80RecordedReading> & {
        select(r: ViatomPc80RecordedReading): (K extends "ecg" ? ViatomPc80RecordBlock["wave"] : ViatomPc80RecordHeader) | undefined;
    };
};
/** Finite SCP ECG/profile cursor. Native result/summary HR stay in metadata,not invented sampled HR or clinical events. */
export declare function viatomPc80RecordingDevice<const M extends Mapping>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomPc80RecordingOptions): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPc80RecordConnection, ViatomPc80RecordedReading, Routes<M>>;
export {};
