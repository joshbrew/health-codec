import { type SourceIdentity } from "../../../core/index.js";
import { type PullRoute } from "../../../api/pull.js";
import type { ViatomEcgWave } from "./types.js";
import type { ViatomEcgRecordOptions, ViatomEcgRecordFamily, ViatomEcgRecording, ViatomEcgRecordHeader, ViatomEcgRecordBlock } from "./recording.js";
export interface ViatomEcgRecordingOptions<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> extends ViatomEcgRecordOptions<F> {
    readonly source: SourceIdentity;
    /** App-owned file acquisition/download;this factory never scans radios or reads filesystem paths implicitly. */
    readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
    /** Default256,max65536 output samples per demand pull. */
    readonly batchSamples?: number;
}
export type ViatomEcgRecordedReading<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> = {
    readonly kind: "ecg-recording";
    readonly source: SourceIdentity;
    readonly metadata: ViatomEcgRecordHeader<F>;
    readonly block: ViatomEcgRecordBlock<F>;
} | {
    readonly kind: "ecg-recording-profile";
    readonly source: SourceIdentity;
    readonly metadata: ViatomEcgRecordHeader<F>;
};
export interface ViatomEcgRecordConnection<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> extends ViatomEcgRecording<F> {
    read(): Promise<ViatomEcgRecordedReading<F>>;
}
type Mapping = {
    readonly ecg?: true;
    readonly profile?: true;
};
type Keys<M> = {
    [K in keyof M]-?: undefined extends M[K] ? never : K;
}[keyof M];
type Routes<M, F extends ViatomEcgRecordFamily> = {
    readonly [K in Keys<M>]: PullRoute<ViatomEcgRecordConnection<F>, ViatomEcgRecordedReading<F>> & {
        select(r: ViatomEcgRecordedReading<F>): (K extends "ecg" ? ViatomEcgWave : ViatomEcgRecordHeader<F>) | undefined;
    };
};
/** Familiar finite ECG/profile getters and streams with exact family hints and one exclusive cursor.
 * Does not infer heart-rate/diagnosis or UTC time from a file name;native tools remain in .api.connection().
 */
export declare function viatomEcgRecordingDevice<const M extends Mapping, const F extends ViatomEcgRecordFamily>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomEcgRecordingOptions<F>): import("../../../api/pull.js").PullDeviceDefinition<Record<string, never>, ViatomEcgRecordConnection<F>, ViatomEcgRecordedReading<F>, Routes<M, F>>;
export {};
