import { type ViatomPulsebitAcquisition, type ViatomPulsebitRecordingSource } from "./acquire.js";
import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import { type ViatomPulsebitModel, type ViatomPulsebitRecordingOptions, type ViatomPulsebitRecording, type ViatomPulsebitRecordingMetadata, type ViatomPulsebitWave, type ViatomPulsebitHeartRate, type ViatomPulsebitBlock } from "./types.js";
export type ViatomPulsebitRecordingDeviceOptions<N extends ViatomPulsebitModel = ViatomPulsebitModel> = ViatomPulsebitRecordingOptions<N> & {
    readonly source: SourceIdentity;
    /** Default256,max4096 output samples/HR rows per pull;independent cursors. */
    readonly batchSamples?: number;
} & ViatomPulsebitRecordingSource<N>;
export type ViatomPulsebitRecordedReading<N extends ViatomPulsebitModel = ViatomPulsebitModel> = {
    readonly kind: "pulsebit-ecg";
    readonly source: SourceIdentity;
    readonly metadata: ViatomPulsebitRecordingMetadata<N>;
    readonly block: ViatomPulsebitBlock<ViatomPulsebitWave>;
} | {
    readonly kind: "pulsebit-heart-rate";
    readonly source: SourceIdentity;
    readonly metadata: ViatomPulsebitRecordingMetadata<N>;
    readonly block: ViatomPulsebitBlock<ViatomPulsebitHeartRate>;
} | {
    readonly kind: "pulsebit-recording-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomPulsebitRecordingMetadata<N>;
};
export interface ViatomPulsebitRecordingConnection<N extends ViatomPulsebitModel = ViatomPulsebitModel> extends ViatomPulsebitRecording<N> {
    acquisition(): ViatomPulsebitAcquisition<N> | null;
    read(metric: "ecg" | "heartRate"): Promise<ViatomPulsebitRecordedReading<N>>;
}
type Mapping = {
    readonly ecg?: true;
    readonly heartRate?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M, N extends ViatomPulsebitModel> = {
    readonly [K in Keys<M>]: PullRoute<ViatomPulsebitRecordingConnection<N>, ViatomPulsebitRecordedReading<N>> & {
        select(r: ViatomPulsebitRecordedReading<N>): (K extends "profile" ? ViatomPulsebitRecordingMetadata<N> : K extends "ecg" ? ViatomPulsebitWave : ViatomPulsebitHeartRate) | undefined;
    };
};
/** Compact finite file setup with familiar getters and canonical native reader tools. ECG and HR have separate clocks/cursors;no background I/O or implicit SDK display expansion. */
export declare function viatomPulsebitRecordingDevice<const M extends Mapping, const N extends ViatomPulsebitModel>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomPulsebitRecordingDeviceOptions<N>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomPulsebitRecordingConnection<N>, ViatomPulsebitRecordedReading<N>, Routes<M, N>>;
export {};
