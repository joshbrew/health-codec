import { type BinaryFileSource } from './binary.js';
import { type XmlNode } from './xml.js';
export { binaryFile, HealthImportError, type BinaryFileSource } from './binary.js';
export type XdfFormat = 'int8' | 'int16' | 'int32' | 'int64' | 'float32' | 'double64' | 'string';
export interface XdfStreamInfo {
    readonly streamId: number;
    readonly channelCount: number;
    readonly nominalSampleRateHz: number;
    readonly format: XdfFormat | (string & {});
    readonly name?: string;
    readonly type?: string;
    readonly node: XmlNode;
    readonly xml: string;
}
export interface XdfValuesByFormat {
    int8: Int8Array;
    int16: Int16Array;
    int32: Int32Array;
    int64: BigInt64Array;
    float32: Float32Array;
    double64: Float64Array;
    string: readonly string[];
}
export type XdfValues = XdfValuesByFormat[XdfFormat];
export type XdfSamples = {
    [F in XdfFormat]: {
        readonly kind: 'samples';
        readonly streamId: number;
        readonly sampleCount: number;
        readonly channelCount: number;
        readonly format: F;
        readonly values: XdfValuesByFormat[F];
        /** Source-clock seconds. Missing values are NaN with mask=0; no interpolation,dejitter,clock repair or UTC conversion. */
        readonly timestamps: Float64Array;
        readonly timestampPresent: Uint8Array;
        readonly raw: Uint8Array;
        readonly offset: number;
    };
}[XdfFormat];
export type XdfEvent = {
    readonly kind: 'file-header';
    readonly version: number;
    readonly xml: string;
    readonly node: XmlNode;
    readonly offset: number;
} | {
    readonly kind: 'stream-header';
    readonly stream: XdfStreamInfo;
    readonly offset: number;
} | XdfSamples | {
    readonly kind: 'clock-offset';
    readonly streamId: number;
    readonly collectionTimeSeconds: number;
    readonly offsetSeconds: number;
    readonly raw: Uint8Array;
    readonly offset: number;
} | {
    readonly kind: 'stream-footer';
    readonly streamId: number;
    readonly xml: string;
    readonly node: XmlNode;
    readonly offset: number;
} | {
    readonly kind: 'boundary';
    readonly raw: Uint8Array;
    readonly offset: number;
} | {
    readonly kind: 'unknown';
    readonly tag: number;
    readonly raw: Uint8Array;
    readonly offset: number;
} | {
    readonly kind: 'end';
    readonly chunks: number;
    readonly complete: boolean;
    readonly unclosedStreamIds: readonly number[];
    readonly offset: number;
};
export interface XdfOptions {
    readonly maxFileBytes?: number;
    readonly maxChunkBytes?: number;
    readonly maxChunks?: number;
    readonly maxStreams?: number;
    readonly maxChannels?: number;
    readonly maxSamplesPerChunk?: number;
    readonly maxValuesPerChunk?: number;
    readonly maxStringBytes?: number;
    /** Unknown tags are emitted raw. Unknown sample formats fail explicitly rather than being decoded with a guessed element size. */
    readonly requireFooters?: boolean;
    readonly signal?: AbortSignal;
}
/** XDF1 baseline reader. Exact int64/string values and clock observations remain native. No sample dropping, resampling or speculative clock repair. */
export declare function readXdf(input: BinaryFileSource | Uint8Array | Blob, options?: XdfOptions): AsyncGenerator<XdfEvent>;
