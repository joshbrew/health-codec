import { healthGetters } from './types.js';
export type * from './recording.js';
export * from './sample-buffer.js';
import type { HealthApiOptions, HealthDeviceDefinition, HealthDeviceHandle, HealthFailure, HealthMetric, HealthOperation, HealthPayload } from './types.js';
export * from './types.js';
export { consumeHealthStream } from './stream.js';
export type { HealthStreamCallback } from './stream.js';
type ValidReaders<T> = {
    [K in keyof T as K extends (typeof healthGetters)[HealthMetric] ? K : never]: T[K] extends HealthOperation ? Awaited<ReturnType<T[K]>> extends HealthPayload<unknown, unknown, unknown> | HealthFailure ? T[K] : never : never;
};
type ValidSetup<T extends HealthDeviceDefinition> = {
    readonly setup: Awaited<ReturnType<T['setup']>> extends import('./types.js').HealthSetupResult<unknown> | HealthFailure ? T['setup'] : never;
};
type ValidCommands<T> = T extends {
    readonly commands: infer C;
} ? {
    readonly commands: {
        readonly [K in keyof C]: C[K] extends HealthOperation ? C[K] : never;
    };
} : unknown;
type ValidStreams<T> = T extends {
    readonly streams: infer Streams;
} ? {
    readonly streams: {
        [K in keyof Streams]: Streams[K] extends HealthOperation ? Awaited<ReturnType<Streams[K]>> extends AsyncIterable<HealthPayload<unknown, unknown, unknown> | HealthFailure> ? Streams[K] : never : never;
    };
} : unknown;
/** Preserve every concrete setup/request/output/native method type. No source, radio, SDK or background job is loaded here. */
export declare function defineHealthDevice<T extends HealthDeviceDefinition>(definition: T & ValidReaders<T> & ValidSetup<T> & ValidStreams<T> & ValidCommands<T>): Readonly<T>;
/** Mark a completed source setup without widening its concrete session type. */
export declare function healthReady<Session>(session: Session): {
    readonly status: 'ready';
    readonly session: Session;
};
/** Request a source-specific user action without logging credentials or initiating an implicit connection. */
export declare function healthAction(action: import('./types.js').HealthSetupAction): {
    readonly status: 'action-required';
    readonly action: import('./types.js').HealthSetupAction;
};
/** Wrap native data unchanged. Supply a separate projection only when the adapter can justify its meaning and units. */
export declare function healthReading<Raw>(raw: Raw): HealthPayload<Raw, Raw>;
export declare function healthReading<Data, Raw, Standard = never>(data: Data, raw: Raw, standard?: Standard): HealthPayload<Data, Raw, Standard>;
/** Concrete keys select concrete device types: api.device('polar') retains that plug-in's setup, outputs and native API operations. */
export declare function createHealthApi<S extends Record<string, HealthDeviceDefinition>>(sources: S & {
    [K in keyof S]: ValidCommands<S[K]>;
}, options?: HealthApiOptions): Readonly<{
    devices: Readonly<{ [K in keyof S]: HealthDeviceHandle<S[K]>; }>;
    device: <K extends keyof S>(key: K) => HealthDeviceHandle<S[K]>;
    start<K extends keyof S>(key: K, ...args: Parameters<HealthDeviceHandle<S[K]>['setup']>): Promise<HealthDeviceHandle<S[K]>>;
    close(): Promise<void>;
}>;
