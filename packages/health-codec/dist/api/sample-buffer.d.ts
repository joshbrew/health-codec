/** Each channel in a block shares the same timestamps. Use a separate buffer for each clock or cadence. */
type Numbers = Float32Array | Float64Array | Int8Array | Int16Array | Int32Array | Uint8Array | Uint16Array | Uint32Array | readonly number[];
export interface SampleChannel {
    readonly key: string;
    readonly unit?: string;
    readonly values: Numbers;
}
export interface SampleBlock {
    readonly clockId: string;
    readonly streamId?: string;
    readonly channels: readonly SampleChannel[];
    /** Explicit milliseconds. Alternatively supply native bridge seconds, or a start and rate. */
    readonly timestampsMs?: Numbers;
    /** Native LSL / BrainFlow BridgeBatch timestamps, in seconds. */
    readonly timestamps?: Float64Array;
    readonly startTimeMs?: number;
    /** Required for evenly spaced blocks. Zero or omitted means unknown for explicit timestamps. */
    readonly sampleRateHz?: number;
}
export interface SamplePoint {
    readonly clockId: string;
    readonly timeMs: number;
    readonly value: number;
    readonly key?: string;
    readonly unit?: string;
}
export interface BufferOptions {
    /** Maximum retained samples per channel. Default 4096. Older samples roll off. */
    readonly capacity?: number;
    /** Hard limit for all ring arrays together. Default 8 MiB. Checked before allocation. */
    readonly maxBytes?: number;
    /** Default float64. Choose float32 to reduce channel memory if the precision is sufficient. */
    readonly precision?: 'float32' | 'float64';
}
export interface ReadOptions {
    /** Resume at a previous batch's nextCursor. Omit to start at the oldest retained sample. */
    readonly cursor?: number;
    readonly limit?: number;
    /** Include times at or after this value, in this buffer's clock. */
    readonly fromMs?: number;
    /** Exclude times at or after this value. */
    readonly toMs?: number;
}
type Values = Float32Array | Float64Array;
export interface SampleBatch {
    readonly clockId?: string;
    readonly streamId?: string;
    readonly timestampsMs: Float64Array;
    /** Nominal rate at each sample. Zero means unknown. No interpolation or clock correction. */
    readonly sampleRatesHz: Float64Array;
    readonly channels: readonly {
        key: string;
        unit?: string;
        values: Values;
    }[];
    readonly count: number;
    readonly nextCursor: number;
    /** Samples overwritten before this reader caught up. Does not include upstream losses. */
    readonly missed: number;
}
/** Fixed memory, one writer, independent readers. No retained input arrays or per-sample objects. */
export declare function createSampleBuffer(options?: BufferOptions): {
    push: (block: SampleBlock | SamplePoint) => number;
    read: (query?: ReadOptions, reuse?: SampleBatch) => SampleBatch;
    latest: (count: number) => SampleBatch;
    stats: () => {
        capacity: number;
        count: number;
        total: number;
        overwritten: number;
        outOfOrder: number;
        bytes: number;
        clockId: string | undefined;
        streamId: string | undefined;
    };
};
/** Query several signals on the same clock. Keeps their original sampling rates and arrival order. */
export declare function readHealthWindow<T extends Record<string, Pick<ReturnType<typeof createSampleBuffer>, 'read' | 'stats'>>>(signals: T, range: {
    clockId: string;
    fromMs: number;
    toMs: number;
}): {
    [K in keyof T]: SampleBatch;
};
export {};
