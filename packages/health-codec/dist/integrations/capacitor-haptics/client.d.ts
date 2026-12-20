import { type CapacitorHapticsPlugin, type CapacitorHapticsOptions, type CapacitorHapticsConnection } from "./types.js";
export declare const capacitorHapticsFields: (v: unknown, keys: readonly string[]) => Record<string, unknown>;
export declare function capacitorHapticsOptions<P extends CapacitorHapticsPlugin>(input: CapacitorHapticsOptions<P>): CapacitorHapticsOptions<P> & {
    maxDurationMs: number;
    operationTimeoutMs: number;
    closeTimeoutMs: number;
    minOutputIntervalMs: number;
};
/** Explicit opt-in SDK acquisition;no plugin import,installation or positive output is performed here. */
export declare function connectCapacitorHaptics<P extends CapacitorHapticsPlugin = CapacitorHapticsPlugin>(input: CapacitorHapticsOptions<P>, life?: AbortSignal): Promise<CapacitorHapticsConnection<P>>;
