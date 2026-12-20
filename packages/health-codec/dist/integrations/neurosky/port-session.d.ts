import { type SourceIdentity } from '../../core/index.js';
import { type ThinkGearPort, type ThinkGearCloseReport } from './models.js';
export interface ThinkGearPortOptions {
    readonly source: SourceIdentity;
    readonly openPort: (signal: AbortSignal) => ThinkGearPort | Promise<ThinkGearPort>;
    readonly signal?: AbortSignal; /** Whole operation,including fragmented input. */
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Explicit native nominal rate,not inferred from model name/receipt timing. */ readonly sampleRateHz?: number;
    readonly batchSamples?: number;
    readonly maxBatchBytes?: number;
}
/** Shared owned byte lifecycle; one operation at a time,no prefetch/no per-sample timer. */
export declare function openThinkGearPort(input: ThinkGearPortOptions, partial?: () => number, recording?: () => boolean): Promise<Readonly<{
    source: Readonly<SourceIdentity>;
    check: () => void;
    close: () => Promise<ThinkGearCloseReport>;
    readonly closed: boolean;
    readonly port: ThinkGearPort;
    run<T>(fn: () => Promise<T>): Promise<T>;
    write(bytes: Uint8Array): Promise<void>;
    take<T>(consume: (bytes: Uint8Array, receivedTimeMs: number) => {
        consumed: number;
        value?: T;
    }): Promise<T>;
}>>;
