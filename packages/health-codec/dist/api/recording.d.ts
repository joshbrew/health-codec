import { createSampleBuffer, type BufferOptions, type SampleBatch, type SampleBlock, type SamplePoint } from './sample-buffer.js';
import type { HealthFailure, HealthMetric } from './types.js';
/** The reason this particular subscription ended. The device may still be connected. */
export type StreamEnd = {
    reason: 'done' | 'stopped';
} | {
    reason: 'error';
    error: Error | HealthFailure;
};
export interface StreamEvents {
    /** Called once if the driver, data conversion or your callback failed. */
    onError?: (error: Error | HealthFailure) => void | Promise<void>;
    /** Called after the last callback and iterator cleanup, even after an error. */
    onStop?: (result: StreamEnd) => void | Promise<void>;
}
export interface Subscription {
    /** Resolves after cleanup. Check reason and error even when you don't use callbacks. */
    readonly done: Promise<StreamEnd>;
    /** Request cancellation. Wait for the current callback and cleanup before starting another reader. */
    stop(): Promise<StreamEnd>;
}
export type OnData<Data, Reading> = (data: Data, reading: Reading) => void | boolean | Promise<void | boolean>;
export interface SubscribeOptions<Data, Reading> extends StreamEvents {
    /** Decoded data first. The second argument contains source, receipt time and raw data.
     * Return false to finish. An async callback delays the next driver read. */
    onData: OnData<Data, Reading>;
}
export interface RecordOptions<Data, Reading> extends BufferOptions, StreamEvents {
    /** Map a native reading to one point or a block. Return undefined to skip it.
     * Keep this synchronous. By default we recognize numeric bridge batches,
     * SignalBlock, SamplePoint, same-rate EDF/BDF and standard Bluetooth heart rate. */
    select?: (data: Data, reading: Reading) => SamplePoint | SampleBlock | undefined;
    /** Samples per channel for getBatch() and onBatch. Defaults to 128 or capacity if smaller. */
    batchSize?: number;
    /** Send a partial batch this many milliseconds after the first available sample. */
    maxWaitMs?: number;
    /** Runs independently of acquisition. One callback at a time. Check batch.missed for rollover.
     * A final short batch is delivered on stop. Return false to end recording. */
    onBatch?: (batch: SampleBatch) => void | boolean | Promise<void | boolean>;
}
export interface BatchOptions {
    /** Start at an earlier read's nextCursor. Default 0 reports any loss since recording began. */
    cursor?: number;
    /** Flush a partial batch after this many milliseconds. No timer runs while empty. */
    maxWaitMs?: number;
    /** Stops just this reader. */
    signal?: AbortSignal;
}
export interface Recording extends Subscription, Omit<ReturnType<typeof createSampleBuffer>, 'push'> {
    /** Wait for the next unread samples per channel. Uses batchSize and maxWaitMs from record()
     * unless overridden. The wait timer starts with the first available sample.
     * Await one call at a time. Each successful read advances only this reader.
     * A final batch can be short. Once drained, resolves undefined on stop or completion
     * and rejects on a stream error. Aborting the wait rejects without stopping recording. */
    getBatch(size?: number, options?: Omit<BatchOptions, 'cursor'>): Promise<SampleBatch | undefined>;
    /** Each reader has its own position. Finishes with the remaining samples when recording ends. */
    batches(size: number, options?: BatchOptions): AsyncGenerator<SampleBatch>;
}
type Reading = {
    status: 'ok';
    data: Partial<Record<HealthMetric, unknown>>;
};
type Open = (metric: HealthMetric, request: unknown, signal: AbortSignal) => AsyncIterable<unknown>;
/** Shared local and remote consumer. No driver or callback is started when creating these methods. */
export declare function streamControls(open: Open): {
    subscribe(metric: HealthMetric, callbacks: SubscribeOptions<unknown, Reading> | OnData<unknown, Reading>, request?: unknown): {
        done: Promise<StreamEnd>;
        stop: () => Promise<StreamEnd>;
        getBatch: (count?: number, options?: Omit<BatchOptions, 'cursor'>) => Promise<SampleBatch | undefined>;
        batches: (count: number, config?: BatchOptions) => AsyncGenerator<SampleBatch, void, unknown>;
        read: (query?: import("./sample-buffer.js").ReadOptions, reuse?: SampleBatch) => SampleBatch;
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
    } | {
        getBatch?: undefined;
        batches?: undefined;
        read?: undefined;
        latest?: undefined;
        stats?: undefined;
        done: Promise<StreamEnd>;
        stop: () => Promise<StreamEnd>;
    };
    record(metric: HealthMetric, options?: RecordOptions<unknown, Reading>, request?: unknown): {
        done: Promise<StreamEnd>;
        stop: () => Promise<StreamEnd>;
        getBatch: (count?: number, options?: Omit<BatchOptions, 'cursor'>) => Promise<SampleBatch | undefined>;
        batches: (count: number, config?: BatchOptions) => AsyncGenerator<SampleBatch, void, unknown>;
        read: (query?: import("./sample-buffer.js").ReadOptions, reuse?: SampleBatch) => SampleBatch;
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
    } | {
        getBatch?: undefined;
        batches?: undefined;
        read?: undefined;
        latest?: undefined;
        stats?: undefined;
        done: Promise<StreamEnd>;
        stop: () => Promise<StreamEnd>;
    };
};
export {};
