import type { ViatomS3RecordOptions, ViatomS3Recording } from "./recording-types.js";
export declare function sleepRecordingPolicy<P extends string>(o: ViatomS3RecordOptions<P>, profile: P): ViatomS3RecordOptions<P> & {
    maxBytes: number;
    maxSamples: number;
};
export declare function s3RecordingPolicy(o: ViatomS3RecordOptions): ViatomS3RecordOptions<"oxy-s3-stored-sdk139"> & {
    maxBytes: number;
    maxSamples: number;
};
/** Selected S3 policy over the one shared native sleep-file reader. */
export declare function openViatomS3Recording(input: Uint8Array, options: ViatomS3RecordOptions): ViatomS3Recording;
/** Internal canonical doae.dofc format,shared S2/S3 policies without retagging another device's output. */
export declare function openOxySleepRecording<P extends string, N extends string, I extends number>(input: Uint8Array, options: ViatomS3RecordOptions<P>, policy: {
    profile: P;
    model: N;
    sdkModelId: I;
}): ViatomS3Recording<P, N, I>;
