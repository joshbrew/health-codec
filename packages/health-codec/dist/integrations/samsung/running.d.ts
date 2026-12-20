import { type WearClient } from '../wear-os/device.js';
import type { WearStartOptions, WearSamsungUserProfile, WearSweatBatch, WearCadenceInput, WearRunningSession } from '../wear-os/native/index.js';
import type { HealthOperationContext, HealthPayload } from '../../api/types.js';
export type SamsungRunningSetup = Omit<WearStartOptions, 'streams' | 'samsungUserProfile'> & {
    readonly samsungUserProfile: WearSamsungUserProfile;
};
/** Explicit running-only sweat prediction. The host owns its exercise/cadence source;this factory
 * selects one native tracker,preserves mL/STATUS/clocks,and supplies typed request/response commands.
 * Finish keeps the result listener alive. Read getActivity(),then disconnect;disconnect alone aborts.
 */
export declare function samsungRunningDevice(client: WearClient, options?: {
    emptyPollMs?: number;
    maxEmptyPollMs?: number;
    maxSkippedReadings?: number;
}): Readonly<{
    transport: import("../../api/types.js").HealthSourceInfo["transport"];
    disconnect: (context: HealthOperationContext<{
        sessionId: `${string}-${string}-${string}-${string}-${string}`;
        readonly closed: boolean;
        stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        exercise: WearRunningSession | undefined;
        read({ signal }?: {
            signal?: AbortSignal;
        }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
    } & {
        close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
    }>) => Promise<void>;
    id: "samsung-running";
    api: Readonly<{
        connection(): ({
            sessionId: `${string}-${string}-${string}-${string}-${string}`;
            readonly closed: boolean;
            stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
            exercise: WearRunningSession | undefined;
            read({ signal }?: {
                signal?: AbortSignal;
            }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
        } & {
            close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        }) & {
            readonly exercise: WearRunningSession;
        };
        stats: () => Readonly<{
            pulls: number;
            emptyPulls: number;
            ignored: number;
            delivered: number;
        }>;
        readonly lastCloseResult: import("../wear-os/native/index.js").WearStopReport | undefined;
    }>;
    streams: Readonly<{
        activity(query: Parameters<(request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<{
            sessionId: `${string}-${string}-${string}-${string}-${string}`;
            readonly closed: boolean;
            stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
            exercise: WearRunningSession | undefined;
            read({ signal }?: {
                signal?: AbortSignal;
            }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
        } & {
            close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        }>) => AsyncGenerator<HealthPayload<import("../wear-os/native/index.js").WearBatch, import("../wear-os/native/index.js").WearBatch, import("../../api/types.js").HealthStandardProjection>, any, any>>[0], context: Parameters<(request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<{
            sessionId: `${string}-${string}-${string}-${string}-${string}`;
            readonly closed: boolean;
            stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
            exercise: WearRunningSession | undefined;
            read({ signal }?: {
                signal?: AbortSignal;
            }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
        } & {
            close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        }>) => AsyncGenerator<HealthPayload<import("../wear-os/native/index.js").WearBatch, import("../wear-os/native/index.js").WearBatch, import("../../api/types.js").HealthStandardProjection>, any, any>>[1]): AsyncGenerator<HealthPayload<WearSweatBatch, WearSweatBatch, import("../../api/types.js").HealthStandardProjection>, void, unknown>;
    }>;
    setup(input: SamsungRunningSetup, context: HealthOperationContext): Promise<{
        readonly status: "ready";
        readonly session: {
            sessionId: `${string}-${string}-${string}-${string}-${string}`;
            readonly closed: boolean;
            stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
            exercise: WearRunningSession | undefined;
            read({ signal }?: {
                signal?: AbortSignal;
            }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
        } & {
            close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        };
    }>;
    getActivity(query: Parameters<(request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<{
        sessionId: `${string}-${string}-${string}-${string}-${string}`;
        readonly closed: boolean;
        stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        exercise: WearRunningSession | undefined;
        read({ signal }?: {
            signal?: AbortSignal;
        }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
    } & {
        close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
    }>) => Promise<HealthPayload<import("../wear-os/native/index.js").WearBatch, import("../wear-os/native/index.js").WearBatch, import("../../api/types.js").HealthStandardProjection>>>[0], context: Parameters<(request: import("../../api/callback.js").LocalReadRequest | undefined, context: HealthOperationContext<{
        sessionId: `${string}-${string}-${string}-${string}-${string}`;
        readonly closed: boolean;
        stop: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
        exercise: WearRunningSession | undefined;
        read({ signal }?: {
            signal?: AbortSignal;
        }): Promise<import("../wear-os/native/index.js").WearBatch | null>;
    } & {
        close: () => Promise<import("../wear-os/native/index.js").WearStopReport>;
    }>) => Promise<HealthPayload<import("../wear-os/native/index.js").WearBatch, import("../wear-os/native/index.js").WearBatch, import("../../api/types.js").HealthStandardProjection>>>[1]): Promise<HealthPayload<WearSweatBatch, WearSweatBatch>>;
    commands: Readonly<{
        beginRunning(_input: undefined, context: HealthOperationContext): Promise<import("../wear-os/native/running.js").WearExerciseReceipt>;
        feedCadence(input: Omit<WearCadenceInput, 'signal'>, context: HealthOperationContext): Promise<import("../wear-os/native/running.js").WearExerciseReceipt>;
        finishRunning(_input: undefined, context: HealthOperationContext): Promise<import("../wear-os/native/running.js").WearExerciseReceipt>;
        retryExercise(_input: undefined, context: HealthOperationContext): Promise<import("../wear-os/native/running.js").WearExerciseReceipt>;
    }>;
}>;
