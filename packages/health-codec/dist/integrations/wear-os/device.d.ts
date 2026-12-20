import type { HealthMetric } from '../../api/types.js';
import { createWearClient } from './native/index.js';
import type { WearBatch } from './native/index.js';
export type WearClient = ReturnType<typeof createWearClient>;
export type WearSetup = Parameters<WearClient['start']>[0];
/** Foreground watch session. Explicit stream IDs keep Android/Samsung clocks,bigint timestamps,validity masks,extras and dropped counters intact.
 * Common reads pull only on demand. Normal return leaves native sampling alive; disconnect calls the native stop once and retains its report.
 */
export declare function wearDevice<const Mapping extends Partial<Record<HealthMetric, readonly string[]>>>(client: WearClient, mapping: Mapping, options?: {
    emptyPollMs?: number;
    maxEmptyPollMs?: number;
    maxSkippedReadings?: number;
}): import("../../api/pull.js").PullDeviceDefinition<import("./native/index.js").WearStartOptions, {
    sessionId: `${string}-${string}-${string}-${string}-${string}`;
    readonly closed: boolean;
    stop: () => Promise<import("./native/index.js").WearStopReport>;
    exercise: import("./native/running.js").WearRunningSession | undefined;
    read({ signal }?: {
        signal?: AbortSignal;
    }): Promise<WearBatch | null>;
} & {
    close: () => Promise<import("./native/index.js").WearStopReport>;
}, WearBatch, { [K in keyof Mapping]: {
    read: (c: {
        sessionId: `${string}-${string}-${string}-${string}-${string}`;
        readonly closed: boolean;
        stop: () => Promise<import("./native/index.js").WearStopReport>;
        exercise: import("./native/running.js").WearRunningSession | undefined;
        read({ signal }?: {
            signal?: AbortSignal;
        }): Promise<WearBatch | null>;
    } & {
        close: () => Promise<import("./native/index.js").WearStopReport>;
    }) => Promise<WearBatch | null>;
    select: (batch: WearBatch) => WearBatch | undefined;
}; }>;
