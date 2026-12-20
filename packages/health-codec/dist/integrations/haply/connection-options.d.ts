import type { HaplyMonitoringOptions, HaplyEventsOptions, HaplyFamily, HaplyConnectionLimits } from './connection-types.js';
/** Inert validation/snapshot also used by the common factories;does not inspect platform globals or perform I/O. */
export declare function snapshotHaplyOptions<const F extends HaplyFamily>(input: HaplyMonitoringOptions<F> | HaplyEventsOptions, mode: 'state' | 'events'): Readonly<{
    mode: "events" | "state";
    url: string;
    serviceUrl: string;
    versionUrl: string;
    expectedServiceVersion: string;
    fetch: HaplyConnectionLimits['fetch'];
    socketFactory: HaplyConnectionLimits['socketFactory'];
    signal: AbortSignal | undefined;
    observer: ((r: unknown, c: {
        readonly signal: AbortSignal;
    }) => unknown) | undefined;
    selection: Readonly<{
        family: HaplyFamily;
        deviceId: string;
    }> | undefined;
    configurationPolicy: 'pin' | 'follow';
    decode: {
        maxBytes: number;
        maxValues: number;
        maxDepth: number;
        maxValidationSteps: number;
    };
    timeoutMs: number;
    closeTimeoutMs: number;
    maxVersionBytes: number;
    maxSendBytes: number;
    maxQueuedEvents: number;
    maxQueuedEventBytes: number;
}>;
export type HaplyConnectionConfig = ReturnType<typeof snapshotHaplyOptions>;
