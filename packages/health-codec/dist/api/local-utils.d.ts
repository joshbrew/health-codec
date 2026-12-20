import type { HealthMetric } from './types.js';
/** Count backing allocations once, including pooled buffers. */
export declare const allocationBytes: (buffers: readonly ArrayBufferLike[], overhead?: number) => number;
export declare const signalBytes: (batch: {
    channels: readonly {
        values: {
            buffer: ArrayBufferLike;
        };
    }[];
}) => number;
export declare function metricKeys(mapping: object): HealthMetric[];
export type WithoutCallbacks<T> = Omit<T, 'onBlock' | 'onReading' | 'onMeasurement' | 'onError' | 'onDisconnect' | 'signal'> & {
    readonly signal?: AbortSignal;
};
